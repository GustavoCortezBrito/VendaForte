/**
 * Proposta comercial (/admin/propostas): campos, contas e conferência. Vale para a tela, para a folha que vira
 * PDF e para as rotas da API. Dinheiro é sempre um número inteiro de centavos.
 */
import { CONTATO } from '@/components/promo/promo.config'

/** Rodapé da folha. Razão social e CNPJ só aparecem depois de preenchidos aqui. */
export const COMPANY = {
  razaoSocial: '',
  cnpj: '',
  endereco: 'Rua Xanxerê, 267e, Líder, Chapecó - SC, 89805-270',
  contatos: [`Chapecó ${CONTATO.chapeco}`, `Joinville ${CONTATO.joinville}`, CONTATO.email, 'grupovendaforte.com'],
} as const

const CLIENT_KEYS = ['empresa', 'documento', 'contato', 'telefone', 'email', 'cidade'] as const
const CONSULTANT_KEYS = ['nome', 'telefone', 'email'] as const

/** Condições em texto livre, na ordem da tela e da folha. Os exemplos são só o texto cinza do campo vazio. */
export const CONDITIONS = [
  { key: 'periodo', label: 'Período de locação', example: 'Ex.: 12 meses', rentalOnly: true },
  { key: 'pagamento', label: 'Pagamento', example: 'Ex.: 30% no pedido e 70% na entrega', rentalOnly: false },
  { key: 'entrega', label: 'Prazo de entrega', example: 'Ex.: 10 dias após a aprovação', rentalOnly: false },
  { key: 'frete', label: 'Frete', example: 'Ex.: por conta do cliente', rentalOnly: false },
  { key: 'garantia', label: 'Garantia', example: 'Ex.: 12 meses', rentalOnly: false },
] as const

export type ConditionKey = (typeof CONDITIONS)[number]['key']

export interface ProposalItem {
  id: string
  /** Modelo do catálogo, de onde vem a foto. Vazio em peça, serviço ou item escrito à mão. */
  slug: string
  nome: string
  detalhes: string
  quantidade: number
  /** Valor unitário em centavos (por mês, na locação). `null` = falta informar; 0 = incluso. */
  valor: number | null
}

export interface Proposal {
  numero: string
  /** AAAA-MM-DD */
  data: string
  /** Dias de validade a partir da data. `null` = não informado. */
  validade: number | null
  modalidade: 'venda' | 'locacao'
  cliente: Record<(typeof CLIENT_KEYS)[number], string>
  itens: ProposalItem[]
  desconto: number
  condicoes: Record<ConditionKey, string>
  observacoes: string
  consultor: Record<(typeof CONSULTANT_KEYS)[number], string>
}

export const LIMITS = { linha: 120, condicao: 300, detalhes: 600, observacoes: 3000, itens: 30, quantidade: 999, validade: 365 } as const

// ---------- dinheiro e datas ----------

const CURRENCY = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const AMOUNT = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "R$ 19.900,00" */
export const formatMoney = (cents: number) => CURRENCY.format(cents / 100)

/** "19.900,00", como aparece no campo. */
export const formatAmount = (cents: number) => AMOUNT.format(cents / 100)

/** Lê "19.900", "19.900,50", "19900.5" ou "R$ 19.900" em centavos. `null` quando não é um valor. */
export function parseMoney(input: string): number | null {
  const value = input.replace(/[R$\s]/g, '')
  if (!/^\d[\d.,]*$/.test(value)) return null
  // Com até 2 dígitos depois dele, o último separador é o dos centavos; com 3, é o de milhar
  const decimal = value.match(/[.,](\d{1,2})$/)
  const whole = (decimal ? value.slice(0, -decimal[0].length) : value).replace(/\D/g, '')
  const cents = Number(whole + (decimal ? decimal[1].padEnd(2, '0') : '00'))
  return Number.isSafeInteger(cents) ? cents : null
}

/** Data de hoje em Chapecó, AAAA-MM-DD, qualquer que seja o relógio do servidor. */
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())

export const formatDate = (iso: string) => iso.split('-').reverse().join('/')

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

// ---------- contas e conferência ----------

export function totals(proposal: Pick<Proposal, 'itens' | 'desconto'>) {
  const subtotal = proposal.itens.reduce((sum, item) => sum + (item.valor ?? 0) * item.quantidade, 0)
  return { subtotal, total: Math.max(0, subtotal - proposal.desconto) }
}

/**
 * Confere os dois últimos dígitos de um CNPJ ou CPF. Desde julho de 2026 o CNPJ pode ter letras: cada
 * caractere vale o seu código ASCII menos 48, o que dá o próprio número quando é dígito.
 */
export function validDocument(value: string): boolean {
  const code = value.toUpperCase().replace(/[^0-9A-Z]/g, '')
  const cpf = code.length === 11
  if (!(cpf ? /^\d{11}$/ : /^[0-9A-Z]{12}\d{2}$/).test(code) || /^(.)\1+$/.test(code)) return false
  const digit = (length: number) => {
    let sum = 0
    for (let i = 0; i < length; i++) {
      const fromRight = length - 1 - i
      sum += (code.charCodeAt(i) - 48) * ((cpf ? fromRight : fromRight % 8) + 2)
    }
    const rest = sum % 11
    return rest < 2 ? 0 : 11 - rest
  }
  const base = cpf ? 9 : 12
  return [base, base + 1].every((length) => digit(length) === Number(code[length]))
}

/** `field` é o id do campo na tela, para levar o foco até ele. */
export interface Problem {
  field: string
  text: string
}

/** O que impede a proposta de sair (`falta`) e o que só merece uma olhada antes de enviar (`aviso`). */
export function checkProposal(proposal: Proposal): { falta: Problem[]; aviso: string[] } {
  const { cliente, itens, condicoes, consultor, desconto, validade } = proposal
  const falta: Problem[] = []
  if (!cliente.empresa.trim()) falta.push({ field: 'empresa', text: 'Informe a empresa ou o nome do cliente.' })
  if (!itens.length) falta.push({ field: 'modelo', text: 'Adicione pelo menos um item.' })
  itens.forEach((item, index) => {
    const name = item.nome.trim()
    if (!name) falta.push({ field: `nome-${item.id}`, text: `Dê um nome ao item ${index + 1}.` })
    if (item.valor === null) falta.push({ field: `valor-${item.id}`, text: `Informe o valor de ${name || `item ${index + 1}`}. Use 0 se for incluso.` })
  })
  if (desconto > totals(proposal).subtotal) falta.push({ field: 'desconto', text: 'O desconto é maior que a soma dos itens.' })

  const aviso: string[] = []
  if (cliente.documento.trim() && !validDocument(cliente.documento)) aviso.push('O CNPJ ou CPF do cliente não confere: veja se falta ou sobra um número.')
  const empty = [
    validade === null && 'validade',
    !condicoes.pagamento.trim() && 'pagamento',
    !condicoes.entrega.trim() && 'prazo de entrega',
    !consultor.nome.trim() && 'nome do consultor',
  ].filter(Boolean)
  if (empty.length) aviso.push(`Ficou em branco: ${empty.join(', ')}.`)
  return { falta, aviso }
}

/** Próximo número do ano: "2026-007" depois de "2026-006". */
export function nextNumber(used: string[], year = today().slice(0, 4)): string {
  const last = used.reduce((max, numero) => {
    const match = numero.match(/^(\d{4})-(\d+)$/)
    return match?.[1] === year ? Math.max(max, Number(match[2])) : max
  }, 0)
  return `${year}-${String(last + 1).padStart(3, '0')}`
}

/** Nome sugerido para o PDF, sem os caracteres que o Windows recusa e sem o ponto de "Ltda." antes do ".pdf". */
export const proposalTitle = ({ numero, cliente }: Pick<Proposal, 'numero' | 'cliente'>) =>
  ['Proposta', numero, '-', cliente.empresa].join(' ').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').replace(/[\s.]+$/, '')

// ---------- leitura ----------

const newId = () => Math.random().toString(36).slice(2, 10)

export const newItem = (fields: Partial<ProposalItem> = {}): ProposalItem => ({
  id: newId(),
  slug: '',
  nome: '',
  detalhes: '',
  quantidade: 1,
  valor: null,
  ...fields,
})

const record = (value: unknown) => (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '')
const whole = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max ? value : null
const cents = (value: unknown) => whole(value, 0, Number.MAX_SAFE_INTEGER)

const pick = <K extends string>(keys: readonly K[], value: unknown, max: number) =>
  Object.fromEntries(keys.map((key) => [key, text(record(value)[key], max)])) as Record<K, string>

/** Proposta completa a partir do que veio do banco, da rota ou do navegador, sem confiar no formato. Vazia com `{}`. */
export function readProposal(input: unknown): Proposal {
  const raw = record(input)
  const data = text(raw.data, 10)
  return {
    numero: text(raw.numero, 20),
    data: /^\d{4}-\d{2}-\d{2}$/.test(data) && !Number.isNaN(Date.parse(data)) ? data : today(),
    validade: whole(raw.validade, 1, LIMITS.validade),
    modalidade: raw.modalidade === 'locacao' ? 'locacao' : 'venda',
    cliente: pick(CLIENT_KEYS, raw.cliente, LIMITS.linha),
    itens: (Array.isArray(raw.itens) ? raw.itens : []).slice(0, LIMITS.itens).map((value) => {
      const item = record(value)
      return {
        id: text(item.id, 20) || newId(),
        slug: text(item.slug, LIMITS.linha),
        nome: text(item.nome, LIMITS.linha),
        detalhes: text(item.detalhes, LIMITS.detalhes),
        quantidade: whole(item.quantidade, 1, LIMITS.quantidade) ?? 1,
        valor: cents(item.valor),
      }
    }),
    desconto: cents(raw.desconto) ?? 0,
    condicoes: pick(
      CONDITIONS.map(({ key }) => key),
      raw.condicoes,
      LIMITS.condicao
    ),
    observacoes: text(raw.observacoes, LIMITS.observacoes),
    consultor: pick(CONSULTANT_KEYS, raw.consultor, LIMITS.linha),
  }
}

// ---------- histórico ----------

/** Linha da lista de propostas salvas. */
export interface SavedProposal {
  id: string
  numero: string
  cliente: string
  modalidade: Proposal['modalidade']
  total: number
  created_by_name: string
  updated_at: string
  /** Quem criou a proposta e o administrador podem excluir. */
  canDelete: boolean
}

export const MISSING_TABLE_HINT =
  'O histórico ainda não está ligado: rode o arquivo supabase/migrations/2026-12-23-propostas.sql no SQL Editor do Supabase. Sem ele, dá para montar a proposta e gerar o PDF, mas não para salvar.'
