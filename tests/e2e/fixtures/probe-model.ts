import type { Context } from '@deepseek-ai/cordis'
import { LlmAdapter, type GenerateOptions, type StreamChunk, type ToolCallId } from '@deepseek-ai/dsh-llm'

export const name = 'karval-fixture-model'
export const inject = ['llm']
const provider = 'karval-browser-fixture'
const id = 'karval-browser-call' as ToolCallId

class ProbeModel extends LlmAdapter {
  override async listModels() { return [{ provider, id: 'probe', name: 'Browser test model' }] }

  override async *stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    options.signal?.throwIfAborted()
    const user = options.messages.findLast(message => message.role === 'user')
    const prompt = user?.content.find(block => block.type === 'text')?.text ?? ''
    const scoped = options.messages.slice(user ? options.messages.lastIndexOf(user) : 0)
    const result = scoped.findLast(message => message.role === 'tool' && message.toolCallId === id)
    const tools = options.tools?.map(tool => tool.name) ?? []
    const revision = Number(/revisão (\d+)/i.exec(prompt)?.[1] ?? '0')
    const read = /consultar/i.test(prompt)
    const tool = tools.find(name => name.startsWith('read_') === read)
    if (!result && tool) {
      const args = JSON.stringify(read ? { objectId: 'neutral' } : { objectId: 'neutral', expectedRevision: revision, value: 'verificado pelo agente' })
      yield { type: 'block-start', index: 0, blockType: 'tool-call' }
      yield { type: 'tool-call-delta', index: 0, id, name: tool, argumentsDelta: args }
      yield { type: 'block-end', index: 0, block: { type: 'tool-call', id, name: tool, arguments: args } }
      yield { type: 'finish', reason: { kind: 'tool-calls' } }
      return
    }
    const content = result?.content.find(block => block.type === 'text')
    const text = content?.text ?? 'Nenhuma ferramenta nesta composição.'
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

export function apply(ctx: Context) { ctx.llm.registerAdapter([provider], new ProbeModel()) }
