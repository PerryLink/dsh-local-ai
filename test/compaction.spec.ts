/**
 * Regression coverage for issue #30: a local provider saturated by subagents
 * must not kill compaction. Compaction gets its own (independent) idle
 * timeout, the local provider admits a bounded number of concurrent streams,
 * queued compaction goes ahead of queued chat, and a local failure before any
 * content falls back to the cloud so the session can continue.
 * @module dsh-local-ai/test/compaction.spec
 */

import { createUserMessage } from '@deepseek-ai/dsh-llm'
import type { GenerateOptions, StreamChunk } from '@deepseek-ai/dsh-llm'
import { describe, expect, it } from 'vitest'
import { OllamaAdapter } from '../src/adapter.ts'
import { resolveConfig } from '../src/config.ts'
import type { FetchLike } from '../src/ollama.ts'
import { OpenAICompatibleAdapter } from '../src/openai-adapter.ts'
import { routeLocal } from '../src/route.ts'

const encoder = new TextEncoder()

/** A complete Ollama NDJSON chat response, optionally after `delayMs`. */
function ollamaResponse(delayMs = 0): Response {
  return new Response(new ReadableStream<Uint8Array>({
    start(controller) {
      setTimeout(() => {
        controller.enqueue(encoder.encode('{"message":{"role":"assistant","content":"ok"},"done":false}\n'))
        controller.enqueue(encoder.encode('{"message":{},"done":true,"done_reason":"stop"}\n'))
        controller.close()
      }, delayMs)
    },
  }), { status: 200 })
}

/** A complete OpenAI-compatible SSE chat completion, optionally after `delayMs`. */
function openaiResponse(delayMs = 0): Response {
  return new Response(new ReadableStream<Uint8Array>({
    start(controller) {
      setTimeout(() => {
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"ok"},"finish_reason":null}]}\n\n'))
        controller.enqueue(encoder.encode('data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n'))
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      }, delayMs)
    },
  }), { status: 200 })
}

function options(purpose?: string, model = 'local', signal?: AbortSignal): GenerateOptions {
  return {
    provider: 'ollama',
    model,
    messages: [createUserMessage({ content: [{ type: 'text', text: 'hi' }], source: { kind: 'user' } })],
    ...purpose === undefined ? {} : { purpose },
    ...signal === undefined ? {} : { signal },
  } as unknown as GenerateOptions
}

async function collect(stream: AsyncIterable<StreamChunk>): Promise<StreamChunk[]> {
  const chunks: StreamChunk[] = []
  for await (const chunk of stream) chunks.push(chunk)
  return chunks
}

/** Poll until `predicate` holds or the (test-only) deadline expires. */
async function waitFor(predicate: () => boolean, timeoutMs = 2_000): Promise<void> {
  const started = Date.now()
  while (!predicate()) {
    if (Date.now() - started > timeoutMs) throw new Error('waitFor deadline exceeded')
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

function finishReason(chunks: StreamChunk[]): unknown {
  return chunks.at(-1)
}

describe('compaction timeout isolation (#30)', () => {
  it('does not apply requestTimeoutMs to an Ollama compaction', async () => {
    // Chat's 50 ms idle deadline would kill this 200 ms body; compaction's
    // independent 1 s deadline lets the same body finish.
    const adapter = new OllamaAdapter({
      config: () => resolveConfig({ requestTimeoutMs: 50, compactionTimeoutMs: 1_000 }),
      fetchImpl: async () => ollamaResponse(200),
    })
    await expect(collect(adapter.stream(options()))).rejects.toMatchObject({ code: 'TIMEOUT' })
    expect(finishReason(await collect(adapter.stream(options('compaction'))))).toEqual({ type: 'finish', reason: { kind: 'stop' } })
  })

  it('does not apply requestTimeoutMs to an OpenAI-compatible compaction', async () => {
    const backend = resolveConfig({
      requestTimeoutMs: 50,
      compactionTimeoutMs: 1_000,
      backends: [{ name: 'vllm', baseURL: 'http://127.0.0.1:8000/v1' }],
    }).backends[0]!
    const adapter = new OpenAICompatibleAdapter({ config: () => backend, fetchImpl: async () => openaiResponse(200) })
    const compaction = { ...options('compaction'), provider: 'openai:vllm', model: 'qwen' }
    await expect(collect(adapter.stream({ ...options(), provider: 'openai:vllm', model: 'qwen' }))).rejects.toMatchObject({ code: 'TIMEOUT' })
    expect(finishReason(await collect(adapter.stream(compaction)))).toEqual({ type: 'finish', reason: { kind: 'stop' } })
  })
})

describe('local-provider concurrency gate (#30)', () => {
  it('caps concurrent Ollama generations and runs the queued ones afterwards', async () => {
    let active = 0
    let maxActive = 0
    const releases: Array<() => void> = []
    const fetchImpl: FetchLike = async () => {
      active += 1
      maxActive = Math.max(maxActive, active)
      await new Promise<void>(resolve => releases.push(resolve))
      active -= 1
      return ollamaResponse()
    }
    const adapter = new OllamaAdapter({
      config: () => resolveConfig({ maxConcurrentRequests: 2, requestTimeoutMs: 10_000 }),
      fetchImpl,
    })
    const streams = Array.from({ length: 4 }, () => collect(adapter.stream(options())))

    // Only the first two requests may reach the transport.
    await waitFor(() => releases.length === 2)
    expect(maxActive).toBe(2)

    // Free one slot at a time; each queued request starts only after a release.
    for (let index = 0; index < 4; index++) {
      await waitFor(() => releases.length > index)
      releases[index]!()
    }
    const chunks = await Promise.all(streams)
    expect(maxActive).toBe(2)
    expect(chunks.map(finishReason)).toEqual(Array.from({ length: 4 }, () => ({ type: 'finish', reason: { kind: 'stop' } })))
  })

  it('grants a queued compaction ahead of queued chat', async () => {
    const started: string[] = []
    const releases: Array<() => void> = []
    const fetchImpl: FetchLike = async (_input, init) => {
      const body = JSON.parse(String(init?.body)) as { model: string }
      started.push(body.model)
      await new Promise<void>(resolve => releases.push(resolve))
      return ollamaResponse()
    }
    const adapter = new OllamaAdapter({
      config: () => resolveConfig({ maxConcurrentRequests: 1, requestTimeoutMs: 10_000 }),
      fetchImpl,
    })
    const occupied = collect(adapter.stream(options(undefined, 'first')))
    await waitFor(() => started.length === 1)
    const compaction = collect(adapter.stream(options('compaction', 'compaction')))
    const chat = collect(adapter.stream(options(undefined, 'chat')))

    // The compaction waiter was queued after chat only in wall-clock order;
    // priority puts it in the next slot.
    releases[0]!()
    await waitFor(() => started.length === 2)
    expect(started).toEqual(['first', 'compaction'])
    releases[1]!()
    await waitFor(() => started.length === 3)
    expect(started).toEqual(['first', 'compaction', 'chat'])
    releases[2]!()
    await Promise.all([occupied, compaction, chat])
  })
})

describe('saturated local provider falls back and recovers (#30)', () => {
  it('falls back to the cloud instead of hanging, then serves the next compaction locally', async () => {
    const controller = new AbortController()
    let calls = 0
    const fetchImpl: FetchLike = async (_input, init) => {
      calls += 1
      if (calls === 1) {
        // The saturated request never produces a byte; it only ends when the
        // test cancels it after the compaction fallback has been observed.
        return await new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
        })
      }
      return ollamaResponse()
    }
    const adapter = new OllamaAdapter({
      config: () => resolveConfig({
        maxConcurrentRequests: 1,
        requestTimeoutMs: 10_000,
        compactionTimeoutMs: 100,
        queueTimeoutMs: 100,
      }),
      fetchImpl,
    })

    // One local generation holds the only slot.
    const held = collect(adapter.stream(options(undefined, 'held', controller.signal)))
    await waitFor(() => calls === 1)

    async function* cloud(): AsyncGenerator<StreamChunk> {
      yield { type: 'text-delta', index: 0, text: 'cloud' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    }
    const started = Date.now()
    const chunks = await collect(routeLocal(
      (reRouted: GenerateOptions) => adapter.stream(reRouted),
      options('compaction'),
      { provider: 'ollama', model: 'local' },
      () => cloud(),
    ))
    expect(chunks).toContainEqual({ type: 'text-delta', index: 0, text: 'cloud' })
    expect(finishReason(chunks)).toEqual({ type: 'finish', reason: { kind: 'stop' } })
    // The queue deadline (100 ms), not the 10 s stream timeout, settled the
    // blocked compaction; the test would hang or take 10 s otherwise.
    expect(Date.now() - started).toBeLessThan(2_000)

    // Recover the session: once the held request releases the slot, a fresh
    // compaction is served locally again.
    controller.abort()
    await expect(held).rejects.toMatchObject({ code: 'ABORTED' })
    const recovered = await collect(adapter.stream(options('compaction')))
    expect(finishReason(recovered)).toEqual({ type: 'finish', reason: { kind: 'stop' } })
  })

  it('applies the same fallback to an OpenAI-compatible backend', async () => {
    const controller = new AbortController()
    let calls = 0
    const fetchImpl: FetchLike = async (_input, init) => {
      calls += 1
      if (calls === 1) {
        return await new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
        })
      }
      return openaiResponse()
    }
    const backend = resolveConfig({
      maxConcurrentRequests: 1,
      requestTimeoutMs: 10_000,
      compactionTimeoutMs: 100,
      queueTimeoutMs: 100,
      backends: [{ name: 'vllm', baseURL: 'http://127.0.0.1:8000/v1' }],
    }).backends[0]!
    const adapter = new OpenAICompatibleAdapter({ config: () => backend, fetchImpl })
    const localOptions = (purpose?: string, signal?: AbortSignal): GenerateOptions =>
      ({ ...options(purpose, 'qwen', signal), provider: 'openai:vllm' })

    const held = collect(adapter.stream(localOptions(undefined, controller.signal)))
    await waitFor(() => calls === 1)

    async function* cloud(): AsyncGenerator<StreamChunk> {
      yield { type: 'text-delta', index: 0, text: 'cloud' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    }
    const chunks = await collect(routeLocal(
      (reRouted: GenerateOptions) => adapter.stream(reRouted),
      localOptions('compaction'),
      { provider: 'openai:vllm', model: 'qwen' },
      () => cloud(),
    ))
    expect(chunks).toContainEqual({ type: 'text-delta', index: 0, text: 'cloud' })
    expect(finishReason(chunks)).toEqual({ type: 'finish', reason: { kind: 'stop' } })

    controller.abort()
    await expect(held).rejects.toMatchObject({ code: 'ABORTED' })
    expect(finishReason(await collect(adapter.stream(localOptions('compaction'))))).toEqual({ type: 'finish', reason: { kind: 'stop' } })
  })
})
