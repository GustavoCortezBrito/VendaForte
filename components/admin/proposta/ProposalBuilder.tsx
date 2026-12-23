'use client'

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Check, FileDown, Loader2, Plus, Save } from 'lucide-react'
import AdminNav from '@/components/admin/AdminNav'
import { askConfirm, notify } from '@/components/admin/Feedback'
import ProposalForm from '@/components/admin/proposta/ProposalForm'
import ProposalSheet, { printProposal } from '@/components/admin/proposta/ProposalSheet'
import SavedProposals from '@/components/admin/proposta/SavedProposals'
import { BTN_GHOST, BTN_PRIMARY, CHIP_OFF, CHIP_ON, EYEBROW, PAGE_TITLE } from '@/components/admin/ui'
import { checkProposal, nextNumber, proposalTitle, readProposal, today, type Proposal, type SavedProposal } from '@/lib/proposal'
import type { CatalogModel } from '@/lib/proposal-catalog'

// O rascunho some ao fechar a aba (tem dados do cliente); o consultor fica para a próxima proposta
const DRAFT_KEY = 'vendaforte-proposta'
const CONSULTANT_KEY = 'vendaforte-consultor'

/** Navegador sem armazenamento (aba anônima, por exemplo): a tela funciona, só não guarda. */
const recall = (storage: 'localStorage' | 'sessionStorage', key: string) => {
  try {
    return JSON.parse(window[storage].getItem(key) ?? 'null')
  } catch {
    return null
  }
}
const keep = (storage: 'localStorage' | 'sessionStorage', key: string, value: unknown) => {
  try {
    window[storage].setItem(key, JSON.stringify(value))
  } catch {}
}

/** A proposta aberta: o conteúdo, o id no histórico (`null` = nunca salva) e o texto dela quando foi salva. */
interface Open {
  proposal: Proposal
  id: string | null
  saved: string
}

const blank = (numero = ''): Open => ({ proposal: { ...readProposal({ consultor: recall('localStorage', CONSULTANT_KEY) }), numero }, id: null, saved: '' })

function restore(): Open {
  const draft = recall('sessionStorage', DRAFT_KEY)
  return draft ? { proposal: readProposal(draft.proposal), id: draft.id ?? null, saved: draft.saved ?? '' } : blank()
}

async function request(url: string, method = 'GET', body?: unknown) {
  try {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, data: { error: 'Não foi possível concluir. Tente de novo.', ...data } }
  } catch {
    return { ok: false, data: { error: 'Sem conexão com o servidor.' } }
  }
}

const neverChanges = () => () => {}

export default function ProposalBuilder({ models }: { models: CatalogModel[] }) {
  // Rascunho, consultor e data de hoje são do navegador de quem usa: a tela só é montada nele
  const inBrowser = useSyncExternalStore(
    neverChanges,
    () => true,
    () => false
  )
  return (
    <div className="min-h-screen bg-ink">
      {inBrowser ? (
        <Workspace models={models} />
      ) : (
        <>
          <AdminNav active="propostas" />
          <p role="status" className="flex items-center justify-center gap-3 py-32 text-sm font-medium text-neutral-400">
            <Loader2 size={18} className="animate-spin text-red-500" aria-hidden="true" />
            Carregando…
          </p>
        </>
      )}
    </div>
  )
}

function Workspace({ models }: { models: CatalogModel[] }) {
  const [open, setOpen] = useState<Open>(restore)
  const [view, setView] = useState<'montar' | 'salvas'>('montar')
  /** `rows: null` = ainda carregando; `error` = sem histórico (tabela não criada ou banco fora do ar). */
  const [history, setHistory] = useState<{ rows: SavedProposal[] | null; next: string; error: string }>({ rows: null, next: '', error: '' })
  const [tried, setTried] = useState<'' | 'salvar' | 'pdf'>('')
  const [busy, setBusy] = useState(false)

  const { proposal, id, saved } = open
  const modelOf = useMemo(() => new Map(models.map((model) => [model.slug, model])), [models])
  const { falta, aviso } = checkProposal(proposal)
  const problems = tried === 'pdf' ? falta : tried === 'salvar' ? falta.filter(({ field }) => field === 'empresa') : []
  const started = Boolean(proposal.cliente.empresa.trim() || proposal.itens.length)
  const dirty = started && JSON.stringify(proposal) !== saved

  const update = (change: Partial<Proposal>) => setOpen((current) => ({ ...current, proposal: { ...current.proposal, ...change } }))

  const loadHistory = useCallback(async () => {
    const { ok, data } = await request('/api/propostas')
    setHistory(ok ? { rows: data.propostas, next: data.proximo, error: '' } : { rows: [], next: '', error: data.error })
    if (ok) setOpen((current) => (current.id || current.proposal.numero ? current : { ...current, proposal: { ...current.proposal, numero: data.proximo } }))
  }, [])

  useEffect(() => {
    void Promise.resolve().then(loadHistory)
  }, [loadHistory])

  useEffect(() => keep('sessionStorage', DRAFT_KEY, open), [open])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function save(): Promise<'salva' | 'numero' | 'erro'> {
    setBusy(true)
    const { ok, data } = await request(id ? `/api/propostas/${id}` : '/api/propostas', id ? 'PUT' : 'POST', proposal)
    setBusy(false)
    if (ok) {
      keep('localStorage', CONSULTANT_KEY, proposal.consultor)
      setOpen((current) => ({ ...current, id: data.id, saved: JSON.stringify(proposal) }))
      // O próximo número já anda aqui: "Nova proposta" não pode repetir este enquanto a lista recarrega
      setHistory((current) => ({ ...current, next: nextNumber([proposal.numero, ...(current.rows ?? []).map(({ numero }) => numero)]) }))
      void loadHistory()
      return 'salva'
    }
    if (data.proximo) {
      update({ numero: data.proximo })
      notify(`${data.error} Mudei para ${data.proximo}: confira e tente de novo.`, 'erro')
      return 'numero'
    }
    notify(data.error, 'erro')
    return 'erro'
  }

  async function onSave() {
    if (!proposal.cliente.empresa.trim()) {
      setTried('salvar')
      document.getElementById('empresa')?.focus()
    } else if ((await save()) === 'salva') {
      notify('Proposta salva.', 'ok')
    }
  }

  /** Todo PDF que sai fica no histórico. Se só o banco falhar, o PDF sai mesmo assim, com o aviso na tela. */
  async function onPrint() {
    if (falta.length) {
      setTried('pdf')
      document.getElementById(falta[0].field)?.focus()
      return
    }
    keep('localStorage', CONSULTANT_KEY, proposal.consultor)
    if (!history.error && dirty && (await save()) === 'numero') return
    await printProposal(proposalTitle(proposal))
  }

  const show = (next: Open) => {
    setOpen(next)
    setTried('')
    setView('montar')
    window.scrollTo({ top: 0 })
  }

  const mayDiscard = async () => !dirty || askConfirm('A proposta aberta tem mudanças que não foram salvas. Descartar?', { confirmLabel: 'Descartar' })

  async function openSaved(row: SavedProposal, copy: boolean) {
    if (!(await mayDiscard())) return
    setBusy(true)
    const { ok, data } = await request(`/api/propostas/${row.id}`)
    setBusy(false)
    if (!ok) return notify(data.error, 'erro')
    const loaded = readProposal(data.proposta)
    show(copy ? { proposal: { ...loaded, numero: history.next, data: today() }, id: null, saved: '' } : { proposal: loaded, id: row.id, saved: JSON.stringify(loaded) })
  }

  async function remove(row: SavedProposal) {
    if (!(await askConfirm(`Excluir a proposta de ${row.cliente}? Não dá para desfazer.`, { confirmLabel: 'Excluir' }))) return
    setBusy(true)
    const { ok, data } = await request(`/api/propostas/${row.id}`, 'DELETE')
    setBusy(false)
    if (!ok) return notify(data.error, 'erro')
    if (row.id === id) setOpen((current) => ({ ...current, id: null, saved: '' }))
    setHistory((current) => ({ ...current, rows: (current.rows ?? []).filter((other) => other.id !== row.id) }))
    notify('Proposta excluída.', 'ok')
    void loadHistory()
  }

  return (
    <>
      <AdminNav active="propostas" crumb={view === 'montar' ? proposal.numero || 'Nova' : undefined}>
        {view === 'montar' && (
          <>
            {!history.error && (
              <button type="button" onClick={onSave} disabled={busy || !dirty} aria-label={dirty || !id ? 'Salvar' : 'Salva'} className={`${BTN_GHOST} max-sm:w-10 max-sm:px-0`}>
                {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : dirty || !id ? <Save size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                <span className="max-sm:hidden">{dirty || !id ? 'Salvar' : 'Salva'}</span>
              </button>
            )}
            <button type="button" onClick={onPrint} disabled={busy} className={BTN_PRIMARY}>
              <FileDown size={16} aria-hidden="true" />
              <span>
                <span className="max-[380px]:sr-only">Gerar </span>PDF
              </span>
            </button>
          </>
        )}
      </AdminNav>

      <main className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className={EYEBROW}>Comercial</p>
            <h1 className={`mt-3 ${PAGE_TITLE}`}>Propostas</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={view === 'montar'} onClick={() => setView('montar')} className={`h-11 ${view === 'montar' ? CHIP_ON : CHIP_OFF}`}>
              Montar
            </button>
            {!history.error && (
              <button type="button" aria-pressed={view === 'salvas'} disabled={!history.rows} onClick={() => setView('salvas')} className={`h-11 ${view === 'salvas' ? CHIP_ON : CHIP_OFF}`}>
                Salvas {history.rows?.length || ''}
              </button>
            )}
            {(started || view === 'salvas') && (
              <button type="button" disabled={busy} onClick={async () => (await mayDiscard()) && show(blank(history.next))} className={`${BTN_GHOST} h-11`}>
                <Plus size={16} aria-hidden="true" />
                Nova proposta
              </button>
            )}
          </div>
        </header>

        {history.error && (
          <p role="status" className="mt-8 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-sm leading-relaxed text-amber-200">
            {history.error}
          </p>
        )}

        {view === 'salvas' ? (
          <div className="mt-10">
            <SavedProposals rows={history.rows ?? []} busy={busy} onOpen={(row) => openSaved(row, false)} onDuplicate={(row) => openSaved(row, true)} onDelete={remove} />
          </div>
        ) : (
          <div className="mt-10 grid items-start gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1fr)_30rem]">
            <ProposalForm proposal={proposal} models={models} modelOf={modelOf} problems={problems} onChange={update} />
            <aside className="min-w-0 xl:sticky xl:top-24 xl:max-h-[calc(100dvh-7rem)] xl:overflow-y-auto xl:pr-3">
              {!falta.length && aviso.length > 0 && (
                <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-sm leading-relaxed text-amber-200">
                  <p className="font-semibold">Confira antes de enviar</p>
                  {aviso.map((text) => (
                    <p key={text} className="mt-1">
                      {text}
                    </p>
                  ))}
                </div>
              )}
              <ProposalSheet proposal={proposal} models={modelOf} />
            </aside>
          </div>
        )}
      </main>
    </>
  )
}
