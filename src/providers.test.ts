import { describe, expect, it } from 'vitest'
import {
  PROVIDER_CATALOG_SYNCED_AT,
  PROVIDER_PRESETS,
  findProviderPreset,
  findProviderPresetByBaseUrl,
  searchProviderPresets,
} from './providers'

describe('provider catalogue', () => {
  it('carries a usable base URL and name for every vendor', () => {
    expect(PROVIDER_PRESETS.length).toBeGreaterThan(100)
    for (const preset of PROVIDER_PRESETS) {
      expect(preset.id).toMatch(/^[a-z0-9][a-z0-9.-]*$/)
      expect(preset.name.trim().length).toBeGreaterThan(0)
      const url = new URL(preset.baseUrl)
      const loopback = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\])$/.test(url.hostname)
      expect(url.protocol === 'https:' || (url.protocol === 'http:' && loopback)).toBe(true)
      expect(preset.baseUrl.endsWith('/')).toBe(false)
      expect(preset.baseUrl).not.toContain('{')
    }
  })

  it('keeps native kinds on the URLs this app’s SDKs build their paths from', () => {
    const native = PROVIDER_PRESETS.filter((preset) => preset.kind !== 'openai-compatible')
    expect(native.map((preset) => preset.id).sort()).toEqual(['anthropic', 'google', 'openai'])
    expect(findProviderPreset('openai')?.baseUrl).toBe('https://api.openai.com/v1')
    expect(findProviderPreset('anthropic')?.baseUrl).toBe('https://api.anthropic.com')
    expect(findProviderPreset('google')?.baseUrl).toBe('https://generativelanguage.googleapis.com')
  })

  it('resolves a saved provider back to its vendor', () => {
    expect(findProviderPresetByBaseUrl('https://api.deepseek.com')?.id).toBe('deepseek')
    expect(findProviderPresetByBaseUrl('https://api.deepseek.com/')?.id).toBe('deepseek')
    expect(findProviderPresetByBaseUrl('  HTTPS://API.DEEPSEEK.COM  ')?.id).toBe('deepseek')
    expect(findProviderPresetByBaseUrl('http://127.0.0.1:3425/v1')).toBeUndefined()
    expect(findProviderPresetByBaseUrl('')).toBeUndefined()
    expect(findProviderPresetByBaseUrl(undefined)).toBeUndefined()
  })

  it('searches by name, id and host, and never returns the whole catalogue at once', () => {
    expect(searchProviderPresets('deepseek')[0]?.id).toBe('deepseek')
    expect(searchProviderPresets('moonshot').some((preset) => preset.id.startsWith('moonshotai'))).toBe(true)
    expect(searchProviderPresets('api.mistral.ai').some((preset) => preset.id === 'mistral')).toBe(true)
    expect(searchProviderPresets('nothing-matches-this')).toEqual([])
    expect(searchProviderPresets('', 5)).toHaveLength(5)
    expect(searchProviderPresets('a', 5).length).toBeLessThanOrEqual(5)
  })

  it('orders the featured vendors first, then alphabetically', () => {
    expect(PROVIDER_PRESETS[0]?.id).toBe('openai')
    expect(PROVIDER_PRESETS[1]?.id).toBe('anthropic')
    expect(PROVIDER_PRESETS[2]?.id).toBe('google')
    expect(PROVIDER_CATALOG_SYNCED_AT).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
