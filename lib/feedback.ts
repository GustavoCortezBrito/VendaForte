/**
 * Pesquisa de satisfação (/feedback): perguntas, limites e leitura das respostas. Vale para a tela, para a
 * rota /api/feedback e para o e-mail, então mudar uma pergunta aqui muda nos três.
 */

export const ASPECTS = [
  { key: 'atendimento', label: 'Atendimento da equipe' },
  { key: 'prazo', label: 'Cumprimento do prazo' },
  { key: 'entrega', label: 'Equipamento ou serviço entregue' },
  { key: 'suporte', label: 'Suporte depois da entrega' },
] as const

export type AspectKey = (typeof ASPECTS)[number]['key']

/** Os quatro serviços do site, na ordem da página Sobre. */
export const SERVICES = ['Compra de equipamento', 'Locação', 'Peças', 'Assistência técnica'] as const

/** Uma palavra para cada número de estrelas; a posição 0 é "sem nota". */
export const STAR_WORDS = ['', 'Ruim', 'Regular', 'Bom', 'Muito bom', 'Excelente'] as const

export const LIMITS = { linha: 120, texto: 2000 } as const

/**
 * Tela de avaliação do perfil do Google (o código do lugar é o do perfil da matriz). O convite aparece para
 * todos que respondem, qualquer que seja a nota: o Google proíbe pedir avaliação só a quem gostou.
 */
export const GOOGLE_REVIEW_URL = 'https://search.google.com/local/writereview?placeid=ChIJe_B22sC35JQRdPAM24iTbGo'

export interface Feedback {
  nota: number | null
  aspectos: Record<AspectKey, number | null>
  servico: string
  melhorar: string
  comentario: string
  autoriza: boolean
  cargo: string
  nome: string
  empresa: string
  contato: string
}

export const EMPTY_FEEDBACK: Feedback = {
  nota: null,
  aspectos: { atendimento: null, prazo: null, entrega: null, suporte: null },
  servico: '',
  melhorar: '',
  comentario: '',
  autoriza: false,
  cargo: '',
  nome: '',
  empresa: '',
  contato: '',
}

/** WhatsApp ou e-mail num campo só. `null` quando o texto não é nenhum dos dois; vazio é aceito. */
export function readContact(value: string): { email: string; telefone: string } | null {
  const contact = value.trim()
  if (!contact) return { email: '', telefone: '' }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return { email: contact, telefone: '' }
  const digits = contact.replace(/\D/g, '').length
  return /^[\d\s()+.-]+$/.test(contact) && digits >= 10 && digits <= 13 ? { email: '', telefone: contact } : null
}

export const CONTACT_ERROR = 'Confira o WhatsApp (com DDD) ou o e-mail.'

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const line = (value: unknown) => text(value, LIMITS.linha).replace(/\s+/g, ' ')
const score = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : null

/** Lê o que chegou na rota, sem confiar em nada. Devolve o motivo quando falta algo obrigatório. */
export function parseFeedback(body: Record<string, unknown>): { feedback: Feedback & { nota: number } } | { error: string } {
  const nota = score(body.nota, 0, 10)
  if (nota === null) return { error: 'Escolha uma nota de 0 a 10.' }

  const nome = line(body.nome)
  const empresa = line(body.empresa)
  if (!nome || !empresa) return { error: 'Informe o seu nome e a empresa.' }

  const contato = line(body.contato)
  if (!readContact(contato)) return { error: CONTACT_ERROR }

  const aspectos = (body.aspectos ?? {}) as Record<string, unknown>
  const comentario = text(body.comentario, LIMITS.texto)
  // Só existe autorização se houver o que publicar
  const autoriza = body.autoriza === true && comentario !== ''
  const servico = line(body.servico)

  return {
    feedback: {
      nota,
      aspectos: Object.fromEntries(ASPECTS.map(({ key }) => [key, score(aspectos[key], 1, 5)])) as Feedback['aspectos'],
      servico: (SERVICES as readonly string[]).includes(servico) ? servico : '',
      melhorar: text(body.melhorar, LIMITS.texto),
      comentario,
      autoriza,
      cargo: autoriza ? line(body.cargo) : '',
      nome,
      empresa,
      contato,
    },
  }
}
