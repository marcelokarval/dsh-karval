import type { Context } from '@deepseek-ai/cordis'
import { LlmAdapter, type GenerateOptions, type StreamChunk, type ToolCallId } from '@deepseek-ai/dsh-llm'
import { defineTool } from '@deepseek-ai/dsh-tools'

export const name = 'karval-qualification'
export const inject = ['llm', 'tools']

const provider = 'karval-qualification'
const tool = 'karval_qualification_probe'
const callId = 'karval-qualification-1' as ToolCallId

class QualificationAdapter extends LlmAdapter {
  override async listModels() {
    return [{ provider, id: 'fixture', name: 'Qualification fixture' }]
  }

  override async *stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    options.signal?.throwIfAborted()
    const names = options.tools?.map(definition => definition.name) ?? []
    const result = options.messages.findLast(message => message.role === 'tool' && message.toolCallId === callId)
    if (names.length === 1 && names[0] === tool && !result) {
      const args = '{"nonce":"nonce-19"}'
      yield { type: 'block-start', index: 0, blockType: 'tool-call' }
      yield { type: 'tool-call-delta', index: 0, id: callId, name: tool, argumentsDelta: args }
      yield { type: 'block-end', index: 0, block: { type: 'tool-call', id: callId, name: tool, arguments: args } }
      yield { type: 'finish', reason: { kind: 'tool-calls' } }
      return
    }
    const content = result?.content.find(block => block.type === 'text')
    const text = names.length !== 1 || names[0] !== tool
      ? 'dsh-karval/qualification-refused:tool-inventory'
      : content?.text ?? ''
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

export function apply(ctx: Context, config: { extraTool: boolean }) {
  const probe = defineTool({
    name: tool,
    description: 'Return the qualification marker for the provided nonce.',
    parameters: { nonce: { type: 'string', required: true } },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute({ nonce }) {
      return `dsh-karval/qualified:${nonce}`
    },
  })
  ctx.tools.register(probe)
  if (config.extraTool) ctx.tools.register({ ...probe, name: 'karval_qualification_unexpected' })
  ctx.llm.registerAdapter([provider], new QualificationAdapter())
}
