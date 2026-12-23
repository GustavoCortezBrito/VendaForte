/**
 * O que as rotas /api/propostas têm em comum (tabela `propostas`, ver
 * supabase/migrations/2026-12-23-propostas.sql). Só para o servidor.
 */
import { NextResponse } from 'next/server'
import type { AuthUser } from '@/lib/auth'
import { isAdmin } from '@/lib/permissions'
import { MISSING_TABLE_HINT, totals, type Proposal } from '@/lib/proposal'
import { isMissingTable } from '@/lib/social'

/** Código do Postgres para valor repetido num índice único: aqui, o número da proposta. */
export const DUPLICATE = '23505'

export const mayDelete = (user: AuthUser, createdBy: string | null) => createdBy === user.id || isAdmin(user)

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export const notLoggedIn = () => fail('Sua sessão expirou. Entre de novo no painel: a proposta continua nesta aba.', 401)

/** Resposta para erro do banco: avisa quando a tabela ainda não foi criada. */
export function readFailure(error: { message: string }) {
  if (isMissingTable(error.message)) return NextResponse.json({ error: MISSING_TABLE_HINT, missingTables: true }, { status: 503 })
  console.error('Propostas: o banco recusou a operação.', error.message)
  return fail('O banco de dados não respondeu. Tente de novo em instantes.', 503)
}

/** Colunas gravadas a partir da proposta. O total sai das contas do servidor, nunca do navegador. */
export const proposalRow = (proposal: Proposal) => ({
  numero: proposal.numero.trim(),
  cliente: proposal.cliente.empresa.trim(),
  modalidade: proposal.modalidade,
  total: totals(proposal).total,
  dados: proposal,
})
