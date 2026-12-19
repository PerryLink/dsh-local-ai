/**
 * v2.0 P0 air-gap offlineLock, whitelisted read-only local port discovery, and
 * fixed context tier slots (`8k` / `32k` + `q8_0` KV cache) for `dsh-local-ai`.
 *
 * @module dsh-local-ai/offline-lock
 */

/** Strict loopback hostnames permitted when `offlineLock: true`. */
export const LOOPBACK_LITERALS = new Set(['127.0.0.1', '::1', '[::1]'])

/** Whitelisted local inference endpoints for read-only GET discovery. */
export const LOCAL_DISCOVERY_WHITELIST = [
  { name: 'ollama', port: 11434, healthPath: '/api/tags' },
  { name: 'lm-studio', port: 1234, healthPath: '/v1/models' },
  { name: 'jan', port: 1337, healthPath: '/v1/models' },
  { name: 'llama-cpp', port: 8080, healthPath: '/health' },
  { name: 'vllm', port: 8000, healthPath: '/v1/models' },
] as const

/** Fixed context window tier slots (avoids per-request dynamic `num_ctx` model reloads). */
export const CONTEXT_TIER_SLOTS = [8192, 32768] as const

/** Recommended KV cache quantization whitelist (excludes `q4_0` to preserve tool-calling accuracy). */
export const RECOMMENDED_KV_CACHE_TYPES = ['q8_0'] as const

export interface OfflineLockFetchPolicy {
  readonly allowed: boolean
  readonly url: string
  readonly redirect: 'error'
  readonly bypassProxy: true
  readonly fallbackToCloud: false
  readonly reason?: string
}

/**
 * Validate a target URL under `offlineLock: true`:
 * - Only literal `127.0.0.1` or `::1` is allowed (no DNS hostname, no LAN/WAN).
 * - Disables HTTP 3xx redirects (`redirect: 'error'`), bypasses proxy, and
 *   forbids cloud fallback.
 */
export function validateOfflineLockTarget(rawUrl: string): OfflineLockFetchPolicy {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return {
      allowed: false,
      url: rawUrl,
      redirect: 'error',
      bypassProxy: true,
      fallbackToCloud: false,
      reason: 'invalid URL',
    }
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      allowed: false,
      url: rawUrl,
      redirect: 'error',
      bypassProxy: true,
      fallbackToCloud: false,
      reason: `disallowed scheme ${parsed.protocol}`,
    }
  }
  if (!LOOPBACK_LITERALS.has(parsed.hostname)) {
    return {
      allowed: false,
      url: rawUrl,
      redirect: 'error',
      bypassProxy: true,
      fallbackToCloud: false,
      reason: `offlineLock blocks non-loopback host ${parsed.hostname} (only 127.0.0.1 / ::1 permitted)`,
    }
  }
  return {
    allowed: true,
    url: parsed.toString(),
    redirect: 'error',
    bypassProxy: true,
    fallbackToCloud: false,
  }
}

/** Build read-only GET probe specs strictly for whitelisted loopback ports. */
export function buildWhitelistedReadOnlyProbes(
  allowedPorts?: readonly number[],
): Array<{ readonly name: string; readonly method: 'GET'; readonly url: string }> {
  const filter = allowedPorts === undefined ? null : new Set(allowedPorts)
  const scheme = 'http'
  const host = '127.0.0.1'
  return LOCAL_DISCOVERY_WHITELIST
    .filter(item => filter === null || filter.has(item.port))
    .map(item => ({
      name: item.name,
      method: 'GET' as const,
      url: `${scheme}://${host}:${item.port}${item.healthPath}`,
    }))
}

/** Pick a fixed context tier slot (`8192` or `32768`) to preserve Keep-Alive without model reload. */
export function selectFixedContextSlot(estimatedTokens: number): 8192 | 32768 {
  return estimatedTokens <= 8192 ? 8192 : 32768
}
