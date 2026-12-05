import { Check, ChevronDown, Plus, Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type Ref } from 'react'
import { useTranslation } from 'react-i18next'

interface ProviderModelSelectProps {
  /** Models the provider reported, in the order they were fetched. */
  availableModels: string[]
  /** Currently picked model ids, in pick order. */
  value: string[]
  onChange: (models: string[]) => void
  /** Ids typed by hand, so the parent can keep them in the catalogue. */
  onAddModels?: (models: string[]) => void
  onOpenChange?: (open: boolean) => void
  invalid?: boolean
  describedBy?: string
  triggerRef?: Ref<HTMLButtonElement>
}

const unique = (models: readonly string[]) => {
  const seen = new Set<string>()
  const next: string[] = []
  for (const model of models) {
    if (seen.has(model)) continue
    seen.add(model)
    next.push(model)
  }
  return next
}

const parseModelIds = (raw: string) =>
  raw
    .split(/[\n,]/)
    .map((model) => model.trim())
    .filter(Boolean)

export function ProviderModelSelect({
  availableModels,
  value,
  onChange,
  onAddModels,
  onOpenChange,
  invalid = false,
  describedBy,
  triggerRef,
}: ProviderModelSelectProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const triggerNodeRef = useRef<HTMLButtonElement | null>(null)
  const listboxId = useId()

  // Selected ids that the provider no longer lists still deserve a row of their own.
  const allModels = useMemo(() => unique([...availableModels, ...value]), [availableModels, value])
  const selectedSet = useMemo(() => new Set(value), [value])
  const filteredModels = useMemo(() => {
    const search = query.trim().toLocaleLowerCase()
    if (!search) return allModels
    return allModels.filter((model) => model.toLocaleLowerCase().includes(search))
  }, [allModels, query])

  const onOpenChangeRef = useRef(onOpenChange)
  onOpenChangeRef.current = onOpenChange

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => searchRef.current?.focus())
    // The dialog around us closes on Escape from a document listener; catching it
    // while the list is open keeps the dialog and folds the list instead.
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      setQuery('')
      onOpenChangeRef.current?.(false)
      triggerNodeRef.current?.focus()
    }
    window.addEventListener('keydown', handleEscape, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', handleEscape, true)
    }
  }, [open])

  const setOpenState = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (!nextOpen) setQuery('')
    onOpenChange?.(nextOpen)
  }

  const setTriggerNode = (node: HTMLButtonElement | null) => {
    triggerNodeRef.current = node
    if (typeof triggerRef === 'function') triggerRef(node)
    else if (triggerRef) (triggerRef as { current: HTMLButtonElement | null }).current = node
  }

  const toggleModel = (model: string) => {
    onChange(selectedSet.has(model) ? value.filter((item) => item !== model) : [...value, model])
  }

  const addManualModels = () => {
    const added = parseModelIds(draft).filter((model) => !allModels.includes(model))
    if (!added.length) {
      setDraft('')
      return
    }
    onAddModels?.(added)
    onChange(unique([...value, ...added]))
    setDraft('')
  }

  const label =
    value.length > 0
      ? `${t('dialog.modelsSelected', { count: value.length })} / ${allModels.length}`
      : t('dialog.modelsNone')
  const allFilteredSelected = filteredModels.length > 0 && filteredModels.every((model) => selectedSet.has(model))

  return (
    <div className="flex flex-col gap-1.5">
      <button
        ref={setTriggerNode}
        id="provider-models"
        type="button"
        className="flex min-h-[42px] w-full items-center gap-2 rounded-md border border-line bg-surface-soft px-2.5 py-1.5 text-left text-xs text-ink outline-none transition-colors hover:bg-surface-hover focus-visible:border-mint/50 aria-[invalid=true]:border-red"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={t('dialog.models')}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onClick={() => setOpenState(!open)}
      >
        <span className="min-w-0 flex-1 truncate text-[11px] text-ink">{label}</span>
        <ChevronDown
          aria-hidden="true"
          className={`shrink-0 text-[#707980] transition-transform ${open ? 'rotate-180' : ''}`}
          size={15}
        />
      </button>
      {value.length > 0 && (
        <div className="flex max-h-[72px] flex-wrap gap-1 overflow-y-auto [overscroll-behavior:contain]">
          {value.map((model) => (
            <span
              key={model}
              className="inline-flex max-w-full items-center gap-1 rounded border border-line bg-surface-soft py-0.5 pl-1.5 pr-1 font-mono text-[10px] text-muted"
            >
              <span className="truncate">{model}</span>
              <button
                type="button"
                className="grid size-4 shrink-0 place-items-center rounded text-[#737b82] transition-colors hover:bg-surface-hover hover:text-ink"
                aria-label={t('dialog.modelsRemove', { model })}
                onClick={() => onChange(value.filter((item) => item !== model))}
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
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
              placeholder={t('dialog.modelsSearch')}
              autoComplete="off"
              spellCheck={false}
              aria-label={t('dialog.modelsSearch')}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div
            id={listboxId}
            role="listbox"
            aria-multiselectable="true"
            aria-label={t('dialog.models')}
            className="max-h-[200px] overflow-y-auto [overscroll-behavior:contain]"
          >
            {filteredModels.length === 0 ? (
              <p className="m-0 px-1 py-3 text-[10px] leading-[1.5] text-[#687078]">
                {allModels.length === 0 ? t('dialog.modelsEmpty') : t('dialog.modelsNoMatch')}
              </p>
            ) : (
              filteredModels.map((model) => {
                const selected = selectedSet.has(model)
                return (
                  <button
                    key={model}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`flex w-full items-center gap-2 rounded px-1.5 py-1.5 text-left transition-colors hover:bg-surface-hover ${
                      selected ? 'text-ink' : 'text-muted'
                    }`}
                    onClick={() => toggleModel(model)}
                  >
                    <span
                      className={`grid size-[15px] shrink-0 place-items-center rounded border ${
                        selected ? 'border-mint bg-mint text-[#112019]' : 'border-[#4b535b]'
                      }`}
                    >
                      {selected && <Check aria-hidden="true" size={11} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-mono text-[10px]">{model}</span>
                  </button>
                )
              })
            )}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-line-soft pt-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="inline-flex items-center rounded px-1.5 py-1 text-[10px] text-mint transition-colors hover:bg-surface-hover disabled:opacity-40"
                disabled={filteredModels.length === 0 || allFilteredSelected}
                onClick={() => onChange(unique([...value, ...filteredModels]))}
              >
                {query.trim() ? t('dialog.modelsSelectMatch') : t('dialog.modelsSelectAll')}
              </button>
              <button
                type="button"
                className="inline-flex items-center rounded px-1.5 py-1 text-[10px] text-[#8c9499] transition-colors hover:bg-surface-hover hover:text-ink disabled:opacity-40"
                disabled={value.length === 0}
                onClick={() => onChange([])}
              >
                {t('dialog.modelsClear')}
              </button>
            </div>
            <span aria-live="polite" className="shrink-0 font-mono text-[9px] text-[#687078]">
              {value.length}/{allModels.length}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              className="min-w-0 flex-1 rounded border border-line bg-surface px-2 py-1.5 font-mono text-[10px] text-ink outline-none placeholder:text-[#5f676e] focus:border-mint/50"
              value={draft}
              placeholder={t('dialog.modelsAddPlaceholder')}
              autoComplete="off"
              spellCheck={false}
              aria-label={t('dialog.modelsAddPlaceholder')}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                event.preventDefault()
                addManualModels()
              }}
            />
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-1 rounded border border-line bg-surface px-2 py-1.5 text-[10px] text-ink transition-colors hover:bg-surface-hover disabled:opacity-40"
              disabled={draft.trim().length === 0}
              onClick={addManualModels}
            >
              <Plus size={11} />
              {t('dialog.modelsAdd')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
