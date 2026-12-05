import { Check, ChevronDown, Globe, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { searchProviderPresets, type ProviderPreset } from '../providers'

interface ProviderPresetPickerProps {
  /** The catalogue entry the current base URL matches, if any. */
  preset?: ProviderPreset
  onSelect: (preset: ProviderPreset | null) => void
  describedBy?: string
}

const hostOf = (baseUrl: string) => {
  try {
    return new URL(baseUrl).host
  } catch {
    return baseUrl
  }
}

export function ProviderPresetPicker({ preset, onSelect, describedBy }: ProviderPresetPickerProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listboxId = useId()
  const results = useMemo(() => searchProviderPresets(query, 60), [query])
  const kindLabel = preset ? t(`providerKind.${preset.kind}`) : ''
  // "Anthropic · Anthropic" says nothing; the badge is for the noisy cases.
  const showKindBadge = Boolean(preset) && preset?.name.toLocaleLowerCase() !== kindLabel.toLocaleLowerCase()

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => searchRef.current?.focus())
    // The dialog around us closes on Escape from a document listener; catching it
    // while the list is open keeps the dialog and folds the list instead.
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      setQuery('')
      triggerRef.current?.focus()
    }
    window.addEventListener('keydown', handleEscape, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', handleEscape, true)
    }
  }, [open])

  const choose = (next: ProviderPreset | null) => {
    onSelect(next)
    setOpen(false)
    setQuery('')
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        ref={triggerRef}
        id="provider-preset"
        type="button"
        className="flex min-h-10 w-full items-center gap-2 rounded-md border border-line bg-surface-soft px-2.5 py-2 text-left text-xs text-ink outline-none transition-colors hover:bg-surface-hover focus-visible:border-mint/50"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-describedby={describedBy}
        onClick={() => setOpen((current) => !current)}
      >
        <Globe aria-hidden="true" className="shrink-0 text-[#707980]" size={15} />
        <span className="min-w-0 flex-1 truncate text-[11px]">
          {preset ? preset.name : t('dialog.presetCustom')}
        </span>
        {preset && showKindBadge && (
          <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 font-mono text-[9px] text-[#8c9499]">
            {t(`providerKind.${preset.kind}`)}
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={`shrink-0 text-[#707980] transition-transform ${open ? 'rotate-180' : ''}`}
          size={15}
        />
      </button>
      {open && (
        <div className="flex flex-col gap-2 rounded-md border border-line bg-surface-soft p-2">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[#707980]"
              size={13}
            />
            <input
              ref={searchRef}
              className="w-full rounded border border-line bg-surface px-2 py-1.5 pl-7 text-[11px] text-ink outline-none placeholder:text-[#5f676e] focus:border-mint/50"
              type="search"
              value={query}
              placeholder={t('dialog.presetSearch')}
              autoComplete="off"
              spellCheck={false}
              aria-label={t('dialog.presetSearch')}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div
            id={listboxId}
            role="listbox"
            aria-label={t('dialog.preset')}
            className="max-h-[220px] overflow-y-auto [overscroll-behavior:contain]"
          >
            {!query.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={!preset}
                className={`flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left transition-colors hover:bg-surface-hover ${
                  preset ? 'text-muted' : 'text-ink'
                }`}
                onClick={() => choose(null)}
              >
                <span
                  className={`grid size-[15px] shrink-0 place-items-center rounded border ${
                    preset ? 'border-[#4b535b]' : 'border-mint bg-mint text-[#112019]'
                  }`}
                >
                  {!preset && <Check aria-hidden="true" size={11} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-[11px]">{t('dialog.presetCustom')}</span>
              </button>
            )}
            {results.length === 0 ? (
              <p className="m-0 px-1 py-3 text-[10px] leading-[1.5] text-[#687078]">{t('dialog.presetNoMatch')}</p>
            ) : (
              results.map((candidate) => {
                const selected = preset?.id === candidate.id
                return (
                  <button
                    key={candidate.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left transition-colors hover:bg-surface-hover ${
                      selected ? 'text-ink' : 'text-muted'
                    }`}
                    onClick={() => choose(candidate)}
                  >
                    <span
                      className={`grid size-[15px] shrink-0 place-items-center rounded border ${
                        selected ? 'border-mint bg-mint text-[#112019]' : 'border-[#4b535b]'
                      }`}
                    >
                      {selected && <Check aria-hidden="true" size={11} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[11px]">{candidate.name}</span>
                    <span className="shrink-0 truncate font-mono text-[9px] text-[#687078]">
                      {hostOf(candidate.baseUrl)}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
