'use client'

import { useState } from 'react'
import { Copy, Search, Trash2 } from 'lucide-react'
import { BTN_ICON, INPUT } from '@/components/admin/ui'
import { normalizeText } from '@/lib/blog-search'
import { formatMoney, type SavedProposal } from '@/lib/proposal'

const DAY = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' })

interface SavedProposalsProps {
  rows: SavedProposal[]
  busy: boolean
  onOpen: (row: SavedProposal) => void
  onDuplicate: (row: SavedProposal) => void
  onDelete: (row: SavedProposal) => void
}

export default function SavedProposals({ rows, busy, onOpen, onDuplicate, onDelete }: SavedProposalsProps) {
  const [query, setQuery] = useState('')
  const term = normalizeText(query).trim()
  const visible = rows.filter((row) => normalizeText(`${row.numero} ${row.cliente} ${row.created_by_name}`).includes(term))

  if (!rows.length) return <p className="text-neutral-400">Nenhuma proposta salva ainda.</p>

  return (
    <>
      <div className="relative max-w-md">
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          type="search"
          aria-label="Buscar proposta"
          placeholder="Cliente, número ou consultor"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className={`${INPUT} pl-11`}
        />
      </div>

      {visible.length === 0 && (
        <p role="status" className="mt-8 text-neutral-400">
          Nenhuma proposta com esse texto.
        </p>
      )}

      <ul className="mt-6 divide-y divide-white/10">
        {visible.map((row) => (
          <li key={row.id} className="flex items-center gap-3 py-3 sm:gap-5">
            <button
              type="button"
              disabled={busy}
              onClick={() => onOpen(row)}
              className="flex min-w-0 flex-1 cursor-pointer flex-col gap-x-6 gap-y-1 rounded-xl py-2 text-left transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0">
                <span className="block truncate text-base font-semibold text-white">{row.cliente}</span>
                <span className="mt-0.5 block text-sm text-ink-muted">
                  {[row.numero || 'Sem número', row.modalidade === 'locacao' ? 'Locação' : 'Venda', DAY.format(new Date(row.updated_at)), row.created_by_name].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-white">
                {formatMoney(row.total)}
                {row.modalidade === 'locacao' && <span className="font-normal text-neutral-400"> por mês</span>}
              </span>
            </button>
            <button type="button" disabled={busy} onClick={() => onDuplicate(row)} aria-label={`Duplicar a proposta de ${row.cliente}`} title="Duplicar" className={BTN_ICON}>
              <Copy size={16} aria-hidden="true" />
            </button>
            {row.canDelete && (
              <button type="button" disabled={busy} onClick={() => onDelete(row)} aria-label={`Excluir a proposta de ${row.cliente}`} title="Excluir" className={BTN_ICON}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
