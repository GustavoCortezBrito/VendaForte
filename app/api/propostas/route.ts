import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { nextNumber, readProposal, type SavedProposal } from '@/lib/proposal'
import { DUPLICATE, fail, mayDelete, notLoggedIn, proposalRow, readFailure } from '@/lib/proposal-store'
import { supabaseAdmin } from '@/lib/supabase'

async function list() {
  const { data, error } = await supabaseAdmin
    .from('propostas')
    .select('id, numero, cliente, modalidade, total, created_by, created_by_name, updated_at')
    .order('created_at', { ascending: false })
    .limit(500)
  const rows = data ?? []
  return { rows, proximo: nextNumber(rows.map(({ numero }) => numero)), error }
}

/** GET - Propostas salvas, da mais nova para a mais antiga, e o próximo número livre. Qualquer perfil logado. */
export async function GET(request: NextRequest) {
  const user = getUserFromRequest(request)
  if (!user) return notLoggedIn()

  const { rows, proximo, error } = await list()
  if (error) return readFailure(error)
  const propostas: SavedProposal[] = rows.map(({ created_by, ...row }) => ({ ...row, canDelete: mayDelete(user, created_by) }))
  return NextResponse.json({ propostas, proximo })
}

/** POST - Salva uma proposta nova. Número repetido devolve 409 com o próximo livre. */
export async function POST(request: NextRequest) {
  const user = getUserFromRequest(request)
  if (!user) return notLoggedIn()

  const proposal = readProposal(await request.json().catch(() => null))
  if (!proposal.cliente.empresa.trim()) return fail('Informe a empresa ou o nome do cliente antes de salvar.', 400)

  const { data, error } = await supabaseAdmin
    .from('propostas')
    .insert({ ...proposalRow(proposal), created_by: user.id, created_by_name: user.name })
    .select('id')
    .single()

  if (error?.code === DUPLICATE) {
    const { proximo } = await list()
    return NextResponse.json({ error: `O número ${proposal.numero.trim()} já está em outra proposta.`, proximo }, { status: 409 })
  }
  return error ? readFailure(error) : NextResponse.json({ id: data.id }, { status: 201 })
}
