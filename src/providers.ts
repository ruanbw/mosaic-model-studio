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

/** Vendors pulled to the top of the picker; the rest follow alphabetically. */
export const FEATURED_PRESET_COUNT = 32

const presetsById = new Map(PROVIDER_PRESETS.map((preset) => [preset.id, preset]))

export const findProviderPreset = (id: string | null | undefined): ProviderPreset | undefined =>
  id ? presetsById.get(id) : undefined

export const featuredProviderPresets = PROVIDER_PRESETS.slice(0, FEATURED_PRESET_COUNT)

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
