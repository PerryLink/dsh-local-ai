/**
 * Admission control for local providers. A local server (one Ollama daemon or
 * one OpenAI-compatible backend) has a fixed generation capacity; firing every
 * conversation, subagent, and auxiliary call at it at once turns a healthy
 * server into an overloaded one and starves the call that matters most —
 * compaction, whose failure can leave a session unable to continue. Every
 * adapter therefore screens its streams through one {@link RequestGate}:
 *
 * - at most `maxConcurrentRequests` generations run at once;
 * - excess requests wait FIFO, except `purpose: 'compaction'`, which enters at
 *   the front of the normal lane so it is the next slot instead of the last;
 * - a queued request gives up after `queueTimeoutMs` and the routing layer can
 *   then fall back to the cloud before any content exists.
 *
 * Compaction also uses its own idle timeout: `compactionTimeoutMs` is
 * deliberately not derived from `requestTimeoutMs`, because a local
 * compaction of a large context legitimately runs for minutes.
 * @module dsh-local-ai/limits
 */

import { LlmError } from '@deepseek-ai/dsh-llm'
import type { GenerateOptions } from '@deepseek-ai/dsh-llm'
import type { ResolvedConfig, ResolvedOpenAIBackend } from './config.ts'

/** The auxiliary request purpose that gets the reserved queue lane and timeout. */
export const COMPACTION_PURPOSE = 'compaction'

/** One queued generation waiting for a provider slot. */
interface Waiter {
  /** Compaction waiters are inserted ahead of ordinary chat waiters. */
  readonly priority: boolean
  /** Transfer the released slot to this waiter (its lease is already counted). */
  readonly grant: () => void
  /** Remove and settle this waiter with an abort or queue-timeout failure. */
  readonly reject: (error: unknown) => void
}

/** Options for one gate acquisition. */
export interface AcquireOptions {
  /** Caller cancellation; a queued request is removed promptly when this aborts. */
  signal?: AbortSignal | undefined
  /** Maximum queue wait in milliseconds (`queueTimeoutMs`). */
  timeoutMs: number
  /** Enter ahead of ordinary waiters (used for compaction). */
  priority?: boolean
  /** Human-readable provider label for failure messages. */
  label?: string
}

/**
 * A per-provider FIFO semaphore with a priority lane for compaction. Call the
 * returned release function exactly once; it is safe (idempotent) if called
 * again by a `finally` after an early stop.
 */
export class RequestGate {
  /** Number of currently held slots. */
  private active = 0
  /** Queued waiters, in grant order. */
  private readonly waiters: Waiter[] = []

  /**
   * @param capacity - maximum concurrent generations; must be a positive safe integer.
   */
  constructor(private readonly capacity: number) {
    if (!Number.isSafeInteger(capacity) || capacity <= 0) {
      throw new TypeError(`maxConcurrentRequests must be a positive safe integer, got ${String(capacity)}`)
    }
  }

  /** Slots currently in use (diagnostics/tests). */
  get activeCount(): number {
    return this.active
  }

  /** Generations currently waiting for a slot (diagnostics/tests). */
  get waitingCount(): number {
    return this.waiters.length
  }

  /**
   * Acquire one provider slot, waiting behind the queue when all are busy.
   * @param options - caller signal, queue deadline, priority, and label.
   * @returns an idempotent release function.
   * @throws {@link LlmError} `ABORTED` when the caller aborts while queued, or
   *   `TIMEOUT` when no slot frees within `timeoutMs`.
   */
  async acquire(options: AcquireOptions): Promise<() => void> {
    const { signal, timeoutMs, priority = false, label = 'Local model' } = options
    if (signal?.aborted === true) {
      throw new LlmError(`${label} request aborted while waiting for a provider slot`, 'ABORTED')
    }
    if (this.active < this.capacity) {
      this.active += 1
      return this.lease()
    }

    return await new Promise<() => void>((resolve, reject) => {
      let settled = false
      let timer: ReturnType<typeof setTimeout> | undefined
      let waiter: Waiter

      const cleanup = (): void => {
        if (timer !== undefined) {
          clearTimeout(timer)
          timer = undefined
        }
        signal?.removeEventListener('abort', onAbort)
        const index = this.waiters.indexOf(waiter)
        if (index !== -1) this.waiters.splice(index, 1)
      }
      const settle = (action: () => void): void => {
        if (settled) return
        settled = true
        cleanup()
        action()
      }
      const grant = (): void => settle(() => resolve(this.lease()))
      const fail = (error: unknown): void => settle(() => reject(error))
      const onAbort = (): void => fail(new LlmError(
        `${label} request aborted while waiting for a provider slot`,
        'ABORTED',
        { cause: signal?.reason },
      ))
      waiter = { priority, grant, reject: fail }

      if (signal !== undefined) signal.addEventListener('abort', onAbort, { once: true })
      timer = setTimeout(() => fail(new LlmError(
        `${label} queue wait exceeded ${timeoutMs}ms with all ${this.capacity} provider slot(s) busy (maxConcurrentRequests)`,
        'TIMEOUT',
      )), timeoutMs)

      // Priority waiters stay FIFO among themselves but always precede chat.
      const firstOrdinary = priority ? this.waiters.findIndex(entry => !entry.priority) : -1
      if (firstOrdinary === -1) this.waiters.push(waiter)
      else this.waiters.splice(firstOrdinary, 0, waiter)
    })
  }

  /**
   * Create the idempotent release handle for one held slot.
   * @returns the release function.
   */
  private lease(): () => void {
    let released = false
    return (): void => {
      if (released) return
      released = true
      const next = this.waiters.shift()
      if (next === undefined) {
        this.active -= 1
        return
      }
      // Transfer the slot without touching `active`: the released stream and
      // the newly granted one swap ownership atomically.
      next.grant()
    }
  }
}

/**
 * Whether a request is the harness's compaction call.
 * @param options - the request.
 * @returns true for `purpose: 'compaction'`.
 */
export function isCompactionRequest(options: GenerateOptions): boolean {
  // The declared-purpose map is augmented by producer packages, so the
  // adapter seam reads it through the open `GenerateOptions<string>` shape.
  return (options as GenerateOptions<string>).purpose === COMPACTION_PURPOSE
}

/**
 * The stream idle deadline for one request: compaction never inherits the
 * chat timeout.
 * @param options - the request.
 * @param resolved - resolved Ollama config or one resolved backend.
 * @returns `compactionTimeoutMs` for compaction, `requestTimeoutMs` otherwise.
 */
export function effectiveTimeoutMs(
  options: GenerateOptions,
  resolved: Pick<ResolvedConfig | ResolvedOpenAIBackend, 'requestTimeoutMs' | 'compactionTimeoutMs'>,
): number {
  return isCompactionRequest(options) ? resolved.compactionTimeoutMs : resolved.requestTimeoutMs
}
