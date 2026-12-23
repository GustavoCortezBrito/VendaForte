'use client'

import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Search } from 'lucide-react'
import { INPUT, LABEL } from '@/components/admin/ui'
import { normalizeText } from '@/lib/blog-search'
import type { CatalogModel } from '@/lib/proposal-catalog'

const MAX_RESULTS = 40

/** Busca no catálogo por modelo, tipo, capacidade ou bateria. Setas escolhem, Enter adiciona e Esc fecha. */
export default function ProductPicker({ models, error, onPick }: { models: CatalogModel[]; error?: string; onPick: (model: CatalogModel) => void }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(0)
  const list = useRef<HTMLUListElement>(null)

  const index = useMemo(
    // Com e sem o ponto de milhar, para "1500" achar "1.500 kg"
    () => models.map((model) => ({ model, text: normalizeText(`${model.nome} ${model.resumo} ${model.resumo.replace(/\./g, '')}`) })),
    [models]
  )
  const results = useMemo(() => {
    const term = normalizeText(query).trim()
    const words = term.split(/\s+/)
    const found = index.filter(({ text }) => words.every((word) => text.includes(word)))
    // "F4" traz primeiro os modelos que começam por F4
    const starts = ({ text }: { text: string }) => Number(text.includes(` ep ${term}`))
    return found.sort((a, b) => starts(b) - starts(a)).slice(0, MAX_RESULTS)
  }, [index, query])

  /** Abre a lista e rola a página só o necessário para ela aparecer inteira. */
  const show = () => {
    setOpen(true)
    requestAnimationFrame(() => list.current?.scrollIntoView({ block: 'nearest' }))
  }

  const pick = (model: CatalogModel) => {
    setQuery('')
    setCursor(0)
    setOpen(false)
    onPick(model)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = open ? Math.min(results.length - 1, Math.max(0, cursor + (event.key === 'ArrowDown' ? 1 : -1))) : 0
      setOpen(true)
      setCursor(next)
      list.current?.children[next]?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter' && open) {
      event.preventDefault()
      if (results[cursor]) pick(results[cursor].model)
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="relative">
      <label htmlFor="modelo" className={LABEL}>
        Adicionar do catálogo
      </label>
      <div className="relative">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          id="modelo"
          role="combobox"
          aria-expanded={open}
          aria-controls="modelo-lista"
          aria-autocomplete="list"
          aria-activedescendant={open && results[cursor] ? `modelo-${results[cursor].model.slug}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'modelo-erro' : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Modelo, tipo ou capacidade"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setCursor(0)
            setOpen(true)
          }}
          onFocus={show}
          onClick={show}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className={`${INPUT} pl-11 ${error ? '!border-red-500/70' : ''}`}
        />
      </div>
      {error && (
        <p id="modelo-erro" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}

      <ul
        ref={list}
        id="modelo-lista"
        role="listbox"
        aria-label="Modelos do catálogo"
        hidden={!open || !results.length}
        // Sem isto, o clique tiraria o foco do campo e a lista fecharia antes de escolher
        onMouseDown={(event) => event.preventDefault()}
        className="absolute inset-x-0 z-30 mt-2 max-h-80 overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-ink-raised p-2 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]"
      >
        {results.map(({ model }, position) => (
          <li
            key={model.slug}
            id={`modelo-${model.slug}`}
            role="option"
            aria-selected={position === cursor}
            onClick={() => pick(model)}
            onMouseMove={() => setCursor(position)}
            className={`cursor-pointer rounded-xl px-4 py-2.5 ${position === cursor ? 'bg-white/10' : ''}`}
          >
            <span className="block text-[15px] font-medium text-white">{model.nome}</span>
            <span className="block text-sm text-neutral-400">{model.resumo}</span>
          </li>
        ))}
      </ul>
      <p role="status" className={open && !results.length ? 'mt-2 text-sm text-neutral-400' : 'sr-only'}>
        {open && !results.length && 'Nenhum modelo encontrado. Use "Adicionar outro item" para escrever à mão.'}
      </p>
    </div>
  )
}
