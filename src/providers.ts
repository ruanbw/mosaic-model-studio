import catalog from './providers.catalog.json'
import type { ProviderKind } from './types'

export interface ProviderPreset {
  /** models.dev id, stable across syncs. */
  id: string
  name: string
  kind: ProviderKind
  baseUrl: string
  /** Environment variable names the vendor documents, shown as a hint. */
  env?: string[]
  doc?: string
}

export const PROVIDER_PRESETS = catalog.providers as ProviderPreset[]
export const PROVIDER_CATALOG_SYNCED_AT = catalog.syncedAt

const presetsById = new Map(PROVIDER_PRESETS.map((preset) => [preset.id, preset]))

export const findProviderPreset = (id: string | null | undefined): ProviderPreset | undefined =>
  id ? presetsById.get(id) : undefined

const trimUrl = (value: string) => value.trim().replace(/\/+$/, '').toLocaleLowerCase()

// The base URL is what identifies a saved provider, so the picker reads it back
// from the form instead of storing a preset id next to it. Sorted popular-first,
// so a vendor that shares a URL with a reseller resolves to the vendor.
const presetsByBaseUrl = new Map<string, ProviderPreset>()
for (const preset of PROVIDER_PRESETS) {
  const key = trimUrl(preset.baseUrl)
  if (!presetsByBaseUrl.has(key)) presetsByBaseUrl.set(key, preset)
}

export const findProviderPresetByBaseUrl = (baseUrl: string | undefined): ProviderPreset | undefined => {
  if (!baseUrl) return undefined
  return presetsByBaseUrl.get(trimUrl(baseUrl))
}

export const searchProviderPresets = (query: string, limit = 50): ProviderPreset[] => {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return PROVIDER_PRESETS.slice(0, limit)
  return PROVIDER_PRESETS.filter(
    (preset) =>
      preset.name.toLocaleLowerCase().includes(needle) ||
      preset.id.includes(needle) ||
      preset.baseUrl.toLocaleLowerCase().includes(needle),
  ).slice(0, limit)
}
