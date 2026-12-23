import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { readProposal } from '@/lib/proposal'
import { DUPLICATE, fail, mayDelete, notLoggedIn, proposalRow, readFailure } from '@/lib/proposal-store'
import { supabaseAdmin } from '@/lib/supabase'

type Context = { params: Promise<{ id: string }> }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const notFound = () => fail('Proposta não encontrada. Ela pode ter sido excluída.', 404)

/** GET - Uma proposta salva, inteira. Qualquer perfil logado. */
export async function GET(request: NextRequest, { params }: Context) {
  if (!getUserFromRequest(request)) return notLoggedIn()
  const { id } = await params
  if (!UUID.test(id)) return notFound()

  const { data, error } = await supabaseAdmin.from('propostas').select('dados').eq('id', id).maybeSingle()
  if (error) return readFailure(error)
  return data ? NextResponse.json({ proposta: readProposal(data.dados) }) : notFound()
}

/** PUT - Grava por cima de uma proposta salva. Qualquer perfil logado: Paulo pode ajustar a do Rodrigo. */
export async function PUT(request: NextRequest, { params }: Context) {
  if (!getUserFromRequest(request)) return notLoggedIn()
  const { id } = await params
  if (!UUID.test(id)) return notFound()

  const proposal = readProposal(await request.json().catch(() => null))
  if (!proposal.cliente.empresa.trim()) return fail('Informe a empresa ou o nome do cliente antes de salvar.', 400)

  const { data, error } = await supabaseAdmin
    .from('propostas')
    .update({ ...proposalRow(proposal), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error?.code === DUPLICATE) return fail(`O número ${proposal.numero.trim()} já está em outra proposta. Use outro.`, 409)
  if (error) return readFailure(error)
  return data ? NextResponse.json({ id }) : notFound()
}

/** DELETE - Exclui de vez. Só quem criou a proposta ou o administrador. */
export async function DELETE(request: NextRequest, { params }: Context) {
  const user = getUserFromRequest(request)
  if (!user) return notLoggedIn()
  const { id } = await params
  if (!UUID.test(id)) return notFound()

  const { data, error } = await supabaseAdmin.from('propostas').select('created_by').eq('id', id).maybeSingle()
  if (error) return readFailure(error)
  if (!data) return notFound()
  if (!mayDelete(user, data.created_by)) return fail('Só quem criou a proposta ou o administrador pode excluir.', 403)

  const { error: deleteError } = await supabaseAdmin.from('propostas').delete().eq('id', id)
  return deleteError ? readFailure(deleteError) : NextResponse.json({ ok: true })
}
