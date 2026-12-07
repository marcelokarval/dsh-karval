import type { Context } from '@deepseek-ai/cordis'
import { LlmAdapter, type GenerateOptions, type StreamChunk } from '@deepseek-ai/dsh-llm'
import { defineTool } from '@deepseek-ai/dsh-tools'
import { rename, writeFile } from 'node:fs/promises'

export const name = 'karval-product-tools'
export const inject = ['llm', 'tools', 'loader']

class UnconfiguredModel extends LlmAdapter {
  override async listModels() {
    return [{ provider: 'karval-local', id: 'unconfigured', name: 'Unconfigured model' }]
  }

  override async *stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    options.signal?.throwIfAborted()
    const text = 'Nenhum modelo externo configurado.'
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

export function apply(ctx: Context) {
  ctx.llm.registerAdapter(['karval-local'], new UnconfiguredModel())
  const names: string[] = JSON.parse(process.env.KARVAL_TOOL_NAMES ?? '[]')
  const readTools = new Set<string>(JSON.parse(process.env.KARVAL_READ_TOOLS ?? '[]'))
  const endpoint = process.env.KARVAL_TOOL_ENDPOINT
  const token = process.env.KARVAL_TOOL_TOKEN
  async function invoke(tool: string, command: object) {
    if (!endpoint || !token) throw new Error('Domain command binding missing')
    const response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(6_000),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ tool, command }),
    })
    if (!response.ok) throw new Error(`Domain command rejected (${response.status})`)
    return response.text()
  }
  for (const toolName of names) {
    if (readTools.has(toolName)) {
      ctx.tools.register(defineTool({
        name: toolName,
        description: 'Read the currently persisted domain object and its revision.',
        parameters: { objectId: { type: 'string', required: true } },
        output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
        execute: command => invoke(toolName, command),
      }))
      continue
    }
    ctx.tools.register(defineTool({
      name: toolName,
      description: 'Apply a domain command to the object at its expected revision.',
      parameters: {
        objectId: { type: 'string', required: true },
        expectedRevision: { type: 'integer', required: true },
        value: { type: 'string', required: true },
      },
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
      execute: command => invoke(toolName, command),
    }))
  }

  const destination = process.env.KARVAL_TOOL_INVENTORY
  if (!destination) throw new Error('Tool inventory destination missing')
  ctx.effect(() => {
    const timer = setImmediate(() => {
      // The native registry is installed by a sibling plugin. Observe it after loader settlement.
      void (async () => {
        await ctx.get('loader').await()
        const observed = ctx.tools.getAll().map(tool => tool.name).sort()
        const pending = `${destination}.pending`
        await writeFile(pending, JSON.stringify(observed), { flag: 'wx', mode: 0o600 })
        await rename(pending, destination)
      })().catch(() => { process.stderr.write('DSH worker could not publish its tool inventory\n') })
    })
    return () => clearImmediate(timer)
  })
}
