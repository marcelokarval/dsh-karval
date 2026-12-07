import type { Context } from '@deepseek-ai/cordis'
import { LlmAdapter, type GenerateOptions, type StreamChunk } from '@deepseek-ai/dsh-llm'

export const inject = ['llm']
const provider = 'interrupted-fixture'

class InterruptedModel extends LlmAdapter {
  override async listModels() { return [{ provider, id: 'fixture', name: 'Interrupted turn fixture' }] }

  override async *stream(options: GenerateOptions): AsyncIterable<StreamChunk> {
    const prompts = options.messages.flatMap(message => message.role === 'user'
      ? message.content.flatMap(block => block.type === 'text' ? [block.text] : []) : [])
      .filter(text => text === 'interrupt after admission' || text === 'explicit second input')
    if (prompts.at(-1) === 'interrupt after admission') process.exit(23)
    const text = prompts.join(' | ')
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

export function apply(ctx: Context) { ctx.llm.registerAdapter([provider], new InterruptedModel()) }
