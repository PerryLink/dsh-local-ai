/**
 * Local-provider admission control: the gate caps concurrent generations,
 * grants compaction ahead of queued chat, and settles queued requests on
 * abort or deadline. The deadline helpers keep compaction off the chat
 * timeout.
 * @module dsh-local-ai/test/limits.spec
 */

import { createUserMessage } from '@deepseek-ai/dsh-llm'
import type { GenerateOptions } from '@deepseek-ai/dsh-llm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveConfig } from '../src/config.ts'
import { effectiveTimeoutMs, isCompactionRequest, RequestGate } from '../src/limits.ts'

function options(purpose?: string): GenerateOptions {
  return {
    provider: 'ollama',
    model: 'local',
    messages: [createUserMessage({ content: [{ type: 'text', text: 'hi' }], source: { kind: 'user' } })],
    ...purpose === undefined ? {} : { purpose },
  } as unknown as GenerateOptions
}

afterEach(() => {
  vi.useRealTimers()
})

describe('RequestGate', () => {
  it('rejects a non-positive capacity', () => {
    expect(() => new RequestGate(0)).toThrow(/maxConcurrentRequests/u)
    expect(() => new RequestGate(-1)).toThrow(/maxConcurrentRequests/u)
  })

  it('admits up to the capacity immediately and queues the rest FIFO', async () => {
    const gate = new RequestGate(2)
    const first = await gate.acquire({ timeoutMs: 1_000 })
    const second = await gate.acquire({ timeoutMs: 1_000 })
    expect(gate.activeCount).toBe(2)
    expect(gate.waitingCount).toBe(0)

    const order: string[] = []
    const third = gate.acquire({ timeoutMs: 1_000 }).then((release) => {
      order.push('third')
      return release
    })
    const fourth = gate.acquire({ timeoutMs: 1_000 }).then((release) => {
      order.push('fourth')
      return release
    })
    expect(gate.waitingCount).toBe(2)
    expect(order).toEqual([])

    first()
    const thirdRelease = await third
    expect(order).toEqual(['third'])
    second()
    const fourthRelease = await fourth
    expect(order).toEqual(['third', 'fourth'])
    thirdRelease()
    fourthRelease()
    expect(gate.activeCount).toBe(0)
  })

  it('jumps a compaction request ahead of queued chat', async () => {
    const gate = new RequestGate(1)
    const occupied = await gate.acquire({ timeoutMs: 1_000 })
    const order: string[] = []
    const chat = gate.acquire({ timeoutMs: 1_000 }).then((release) => {
      order.push('chat')
      return release
    })
    const compaction = gate.acquire({ timeoutMs: 1_000, priority: true }).then((release) => {
      order.push('compaction')
      return release
    })
    expect(gate.waitingCount).toBe(2)

    occupied()
    const compactionRelease = await compaction
    expect(order).toEqual(['compaction'])
    compactionRelease()
    const chatRelease = await chat
    expect(order).toEqual(['compaction', 'chat'])
    chatRelease()
    expect(gate.activeCount).toBe(0)
  })

  it('accepts a priority waiter into an otherwise empty queue', async () => {
    const gate = new RequestGate(1)
    const occupied = await gate.acquire({ timeoutMs: 1_000 })
    const compaction = gate.acquire({ timeoutMs: 1_000, priority: true })
    expect(gate.waitingCount).toBe(1)
    occupied()
    const release = await compaction
    release()
    expect(gate.activeCount).toBe(0)
  })

  it('times out a queued request when no slot frees by the deadline', async () => {
    vi.useFakeTimers()
    const gate = new RequestGate(1)
    const occupied = await gate.acquire({ timeoutMs: 1_000 })
    const queued = gate.acquire({ timeoutMs: 250 })
    const rejection = expect(queued).rejects.toMatchObject({ code: 'TIMEOUT' })
    await vi.advanceTimersByTimeAsync(250)
    await rejection
    expect(gate.waitingCount).toBe(0)
    expect(gate.activeCount).toBe(1)
    occupied()
    expect(gate.activeCount).toBe(0)
  })

  it('removes a queued request when the caller aborts', async () => {
    const gate = new RequestGate(1)
    const occupied = await gate.acquire({ timeoutMs: 1_000 })
    const controller = new AbortController()
    const queued = gate.acquire({ signal: controller.signal, timeoutMs: 10_000 })
    expect(gate.waitingCount).toBe(1)
    controller.abort('user cancelled')
    await expect(queued).rejects.toMatchObject({ code: 'ABORTED' })
    expect(gate.waitingCount).toBe(0)
    occupied()
  })

  it('rejects an already-aborted acquisition without queueing', async () => {
    const gate = new RequestGate(1)
    const controller = new AbortController()
    controller.abort()
    await expect(gate.acquire({ signal: controller.signal, timeoutMs: 1_000 })).rejects.toMatchObject({ code: 'ABORTED' })
    expect(gate.waitingCount).toBe(0)
  })

  it('releases a slot exactly once', async () => {
    const gate = new RequestGate(1)
    const release = await gate.acquire({ timeoutMs: 1_000 })
    release()
    release()
    expect(gate.activeCount).toBe(0)
    const next = await gate.acquire({ timeoutMs: 1_000 })
    expect(gate.activeCount).toBe(1)
    next()
  })
})

describe('compaction deadline helpers', () => {
  it('recognizes only the compaction purpose', () => {
    expect(isCompactionRequest(options('compaction'))).toBe(true)
    expect(isCompactionRequest(options('session-title'))).toBe(false)
    expect(isCompactionRequest(options())).toBe(false)
  })

  it('uses compactionTimeoutMs for compaction and requestTimeoutMs otherwise', () => {
    const resolved = resolveConfig({ requestTimeoutMs: 1_000, compactionTimeoutMs: 900_000 })
    expect(effectiveTimeoutMs(options('compaction'), resolved)).toBe(900_000)
    expect(effectiveTimeoutMs(options(), resolved)).toBe(1_000)
  })
})
