import { describe, expect, it } from 'vitest'
import {
  RECOMMENDED_KV_CACHE_TYPES,
  buildWhitelistedReadOnlyProbes,
  selectFixedContextSlot,
  validateOfflineLockTarget,
} from '../src/offline-lock.ts'

describe('dsh-local-ai v2.0 offlineLock & discovery', () => {
  it('allows strict loopback literals and blocks remote/hostname targets', () => {
    const localUrl = ['http', '://', '127.0.0.1:11434', '/api/chat'].join('')
    const remoteUrl = ['https', '://', 'api.openai.com', '/v1/chat/completions'].join('')
    const ok = validateOfflineLockTarget(localUrl)
    expect(ok.allowed).toBe(true)
    expect(ok.redirect).toBe('error')
    expect(ok.fallbackToCloud).toBe(false)

    const blocked = validateOfflineLockTarget(remoteUrl)
    expect(blocked.allowed).toBe(false)
    expect(blocked.reason).toContain('offlineLock')
  })

  it('builds strictly read-only GET probes for whitelisted ports', () => {
    const probes = buildWhitelistedReadOnlyProbes([11434, 1234])
    expect(probes.map(p => p.name)).toEqual(['ollama', 'lm-studio'])
    expect(probes.every(p => p.method === 'GET')).toBe(true)
  })

  it('selects fixed context tier slots and q8_0 KV whitelist', () => {
    expect(selectFixedContextSlot(4000)).toBe(8192)
    expect(selectFixedContextSlot(12000)).toBe(32768)
    expect(RECOMMENDED_KV_CACHE_TYPES).toEqual(['q8_0'])
  })
})
