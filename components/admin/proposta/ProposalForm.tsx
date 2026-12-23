'use client'

import { useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import Image from 'next/image'
import { Plus, Trash2 } from 'lucide-react'
import ProductPicker from '@/components/admin/proposta/ProductPicker'
import { BTN_GHOST, BTN_ICON, CARD, CHIP_OFF, CHIP_ON, INPUT, LABEL } from '@/components/admin/ui'
import { PRODUCT_STAGE } from '@/components/site/styles'
import {
  CONDITIONS,
  LIMITS,
  addDays,
  formatAmount,
  formatDate,
  formatMoney,
  newItem,
  parseMoney,
  totals,
  type Problem,
  type Proposal,
  type ProposalItem,
} from '@/lib/proposal'
import type { CatalogModel } from '@/lib/proposal-catalog'

const CLIENT_FIELDS = [
  { key: 'empresa', label: 'Empresa ou nome', wide: true },
  { key: 'documento', label: 'CNPJ ou CPF', wide: false },
  { key: 'cidade', label: 'Cidade', wide: false },
  { key: 'contato', label: 'Pessoa de contato', wide: false },
  { key: 'telefone', label: 'WhatsApp ou telefone', wide: false },
  { key: 'email', label: 'E-mail', wide: true },
] as const

const CONSULTANT_FIELDS = [
  { key: 'nome', label: 'Nome' },
  { key: 'telefone', label: 'WhatsApp ou telefone' },
  { key: 'email', label: 'E-mail' },
] as const

interface ProposalFormProps {
  proposal: Proposal
  models: CatalogModel[]
  modelOf: Map<string, CatalogModel>
  /** O que falta preencher, marcado depois da primeira tentativa de gerar o PDF ou salvar. */
  problems: Problem[]
  onChange: (change: Partial<Proposal>) => void
}

export default function ProposalForm({ proposal, models, modelOf, problems, onChange }: ProposalFormProps) {
  const { cliente, consultor, condicoes, itens, desconto, validade } = proposal
  const rental = proposal.modalidade === 'locacao'
  const { total } = totals(proposal)
  const errorOf = (field: string) => problems.find((problem) => problem.field === field)?.text

  /** Coloca o item no fim da lista e leva o foco para o que falta digitar nele. */
  const add = (item: ProposalItem, field: 'nome' | 'valor') => {
    flushSync(() => onChange({ itens: [...itens, item] }))
    document.getElementById(`${field}-${item.id}`)?.focus()
  }
  const change = (id: string, fields: Partial<ProposalItem>) => onChange({ itens: itens.map((item) => (item.id === id ? { ...item, ...fields } : item)) })
  const full = itens.length >= LIMITS.itens

  return (
    <div className="space-y-12">
      <Section>
        <fieldset className="sm:col-span-6">
          <legend className="sr-only">Tipo de proposta</legend>
          <div className="flex gap-2">
            {(['venda', 'locacao'] as const).map((option) => (
              <label key={option} className="cursor-pointer">
                <input type="radio" name="modalidade" checked={proposal.modalidade === option} onChange={() => onChange({ modalidade: option })} className="peer sr-only" />
                <span
                  className={`flex h-11 items-center peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white ${proposal.modalidade === option ? CHIP_ON : CHIP_OFF}`}
                >
                  {option === 'venda' ? 'Venda' : 'Locação'}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field id="numero" label="Número" span="sm:col-span-2" maxLength={20} value={proposal.numero} onChange={(numero) => onChange({ numero })} />
        <Field id="data" label="Data" span="sm:col-span-2" type="date" value={proposal.data} onChange={(data) => data && onChange({ data })} />
        <DraftField
          id="validade"
          label="Validade, em dias"
          span="sm:col-span-2"
          inputMode="numeric"
          hint={validade ? `Até ${formatDate(addDays(proposal.data, validade))}` : undefined}
          value={validade === null ? '' : String(validade)}
          onChange={(text) => onChange({ validade: Math.min(LIMITS.validade, parseInt(text, 10) || 0) || null })}
        />
      </Section>

      <Section title="Cliente">
        {CLIENT_FIELDS.map(({ key, label, wide }) => (
          <Field
            key={key}
            id={key}
            label={label}
            span={wide ? 'sm:col-span-6' : 'sm:col-span-3'}
            value={cliente[key]}
            error={errorOf(key)}
            onChange={(value) => onChange({ cliente: { ...cliente, [key]: value } })}
          />
        ))}
      </Section>

      <Section title="Itens">
        <div className="space-y-4 sm:col-span-6">
          {itens.length > 0 && (
            <ul className="space-y-4">
              {itens.map((item, index) => {
                const model = modelOf.get(item.slug)
                return (
                  <li key={item.id} className={`${CARD} p-5`}>
                    <div className="flex items-end gap-4">
                      {model && (
                        <span className={`relative hidden h-[54px] w-[86px] shrink-0 overflow-hidden rounded-xl sm:block ${PRODUCT_STAGE}`}>
                          <Image src={model.foto} alt="" fill sizes="86px" className={model.palco ? 'object-cover' : 'object-contain p-1'} />
                        </span>
                      )}
                      <Field
                        id={`nome-${item.id}`}
                        label={`Item ${index + 1}`}
                        span="min-w-0 flex-1"
                        value={item.nome}
                        error={errorOf(`nome-${item.id}`)}
                        onChange={(nome) => change(item.id, { nome })}
                      />
                      <button
                        type="button"
                        onClick={() => onChange({ itens: itens.filter(({ id }) => id !== item.id) })}
                        aria-label={`Remover ${item.nome || `item ${index + 1}`}`}
                        className={`${BTN_ICON} mb-1.5`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-6">
                      <Field
                        id={`detalhes-${item.id}`}
                        label="Detalhes"
                        rows={4}
                        maxLength={LIMITS.detalhes}
                        hint={model?.detalhes.includes('máxima') ? 'A elevação é a maior que o modelo alcança: troque pela da máquina proposta.' : undefined}
                        value={item.detalhes}
                        onChange={(detalhes) => change(item.id, { detalhes })}
                      />
                      <DraftField
                        id={`quantidade-${item.id}`}
                        label="Quantidade"
                        span="sm:col-span-2"
                        inputMode="numeric"
                        value={String(item.quantidade)}
                        onChange={(text) => change(item.id, { quantidade: Math.min(LIMITS.quantidade, Math.max(1, parseInt(text, 10) || 1)) })}
                      />
                      <DraftField
                        id={`valor-${item.id}`}
                        label={rental ? 'Valor unitário por mês, em R$' : 'Valor unitário, em R$'}
                        span="sm:col-span-4"
                        inputMode="decimal"
                        hint={item.valor === 0 ? 'Sai como "Incluso".' : item.valor && item.quantidade > 1 ? `Total do item: ${formatMoney(item.valor * item.quantidade)}` : undefined}
                        value={item.valor === null ? '' : formatAmount(item.valor)}
                        error={errorOf(`valor-${item.id}`)}
                        onChange={(text) => change(item.id, { valor: parseMoney(text) })}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {full ? (
            <p className="text-sm text-neutral-400">A proposta chegou ao limite de {LIMITS.itens} itens.</p>
          ) : (
            <>
              <ProductPicker models={models} error={errorOf('modelo')} onPick={({ slug, nome, detalhes }) => add(newItem({ slug, nome, detalhes }), 'valor')} />
              <button type="button" onClick={() => add(newItem(), 'nome')} className={BTN_GHOST}>
                <Plus size={16} aria-hidden="true" />
                Adicionar outro item
              </button>
            </>
          )}
        </div>
        <DraftField
          id="desconto"
          label={rental ? 'Desconto por mês, em R$' : 'Desconto, em R$'}
          span="sm:col-span-3"
          inputMode="decimal"
          value={desconto ? formatAmount(desconto) : ''}
          error={errorOf('desconto')}
          onChange={(text) => onChange({ desconto: parseMoney(text) ?? 0 })}
        />
        <p className="self-end pb-3 text-right sm:col-span-3">
          <span className="text-sm text-neutral-400">{rental ? 'Total por mês' : 'Total'}</span>
          <span className="ml-3 text-2xl font-bold tabular-nums tracking-[-0.03em] text-white">{formatMoney(total)}</span>
        </p>
      </Section>

      <Section title="Condições">
        {CONDITIONS.filter(({ rentalOnly }) => rental || !rentalOnly).map(({ key, label, example }) => (
          <Field
            key={key}
            id={key}
            label={label}
            span="sm:col-span-3"
            maxLength={LIMITS.condicao}
            placeholder={example}
            value={condicoes[key]}
            onChange={(value) => onChange({ condicoes: { ...condicoes, [key]: value } })}
          />
        ))}
        <Field
          id="observacoes"
          label="Observações"
          rows={4}
          maxLength={LIMITS.observacoes}
          value={proposal.observacoes}
          onChange={(observacoes) => onChange({ observacoes })}
        />
      </Section>

      <Section title="Consultor" hint="Fica guardado neste navegador para a próxima proposta.">
        {CONSULTANT_FIELDS.map(({ key, label }) => (
          <Field
            key={key}
            id={`consultor-${key}`}
            label={label}
            span="sm:col-span-2"
            value={consultor[key]}
            onChange={(value) => onChange({ consultor: { ...consultor, [key]: value } })}
          />
        ))}
      </Section>
    </div>
  )
}

function Section({ title, hint, children }: { title?: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-5 text-xl font-semibold tracking-tight text-white">{title}</h2>}
      {hint && <p className="-mt-4 mb-5 text-sm text-neutral-400">{hint}</p>}
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-6">{children}</div>
    </section>
  )
}

interface FieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  /** Largura do campo na grade de 6 colunas. */
  span?: string
  /** Com `rows`, o campo é de várias linhas. */
  rows?: number
  type?: 'text' | 'date'
  inputMode?: 'numeric' | 'decimal'
  placeholder?: string
  maxLength?: number
  hint?: string
  error?: string
}

function Field({ id, label, value, onChange, onBlur, span = 'sm:col-span-6', rows, type, inputMode, placeholder, maxLength = LIMITS.linha, hint, error }: FieldProps) {
  const note = error || hint
  const shared = {
    id,
    value,
    onBlur,
    inputMode,
    placeholder,
    maxLength,
    autoComplete: 'off',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': note ? `${id}-nota` : undefined,
    className: `${INPUT} [color-scheme:dark] ${error ? '!border-red-500/70' : ''}`,
  }
  return (
    <div className={span}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      {rows ? (
        <textarea {...shared} rows={rows} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input {...shared} type={type} onChange={(event) => onChange(event.target.value)} />
      )}
      {note && (
        <p id={`${id}-nota`} className={`mt-2 text-sm ${error ? 'text-red-400' : 'text-ink-muted'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

/** Campo de número: enquanto a pessoa digita, mostra o texto dela; ao sair, mostra o valor já formatado. */
function DraftField({ value, onChange, ...field }: FieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <Field
      {...field}
      value={draft ?? value}
      onChange={(text) => {
        setDraft(text)
        onChange(text)
      }}
      onBlur={() => setDraft(null)}
    />
  )
}
