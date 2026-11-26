import { supabaseAdmin } from './supabase'

/**
 * Cópia de segurança dos contatos dos formulários, na tabela `leads` do Supabase
 * (ver supabase/migrations/2026-11-26-contatos-dos-formularios.sql).
 *
 * Nada aqui pode impedir o envio do e-mail: sem a tabela ou com o banco fora do ar,
 * as funções só registram o erro no log, sem os dados da pessoa.
 */

const TIMEOUT_MS = 3000

/** Tamanho máximo guardado de cada campo. */
const LIMITS = {
  nome: 200,
  email: 200,
  telefone: 60,
  empresa: 200,
  cidade: 120,
  equipamento: 120,
  mensagem: 5000,
  origem: 80,
} as const

const configured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)

const reason = (error: unknown) => (error as { message?: string })?.message ?? String(error)

/** Grava o contato antes do envio. Devolve o id, ou `null` se não deu para gravar. */
export async function saveLead(fields: Record<string, unknown>): Promise<string | null> {
  if (!configured()) return null
  const lead = Object.fromEntries(
    Object.entries(LIMITS).map(([name, max]) => [name, String(fields[name] ?? '').slice(0, max) || null])
  )
  try {
    const { data, error } = await supabaseAdmin
      .from('leads')
      .insert(lead)
      .select('id')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .single()
    if (error) throw error
    return data.id as string
  } catch (error) {
    console.error('Contato não foi salvo no banco:', reason(error))
    return null
  }
}

/** Anota no contato se o e-mail saiu. `failure` nulo significa enviado. */
export async function recordLeadDelivery(id: string | null, failure: string | null): Promise<void> {
  if (!id) return
  try {
    const { error } = await supabaseAdmin
      .from('leads')
      .update({ email_enviado: failure === null, erro_envio: failure })
      .eq('id', id)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    if (error) throw error
  } catch (error) {
    console.error('Não foi possível anotar o envio do contato:', reason(error))
  }
}
