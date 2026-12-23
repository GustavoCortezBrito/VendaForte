import { NextRequest, NextResponse } from 'next/server'
import { EMAIL_TO, resend, sender } from '@/lib/email'
import { parseFeedback, readContact } from '@/lib/feedback'
import { feedbackEmail } from '@/lib/feedback-email'
import { recordLeadDelivery, saveLead } from '@/lib/leads'

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })
const SEND_ERROR = 'Não foi possível enviar agora. Suas respostas continuam aqui: tente de novo em instantes.'

// Freio simples contra envio em massa: conta por endereço na memória desta instância
const WINDOW_MS = 10 * 60 * 1000
const MAX_PER_WINDOW = 5
const hits = new Map<string, number[]>()

function tooMany(ip: string) {
  const now = Date.now()
  for (const [key, times] of hits) if (times.every((time) => now - time >= WINDOW_MS)) hits.delete(key)
  const recent = [...(hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS), now]
  hits.set(ip, recent)
  return recent.length > MAX_PER_WINDOW
}

/**
 * POST - Resposta da pesquisa de satisfação (/feedback). Vai por e-mail para a equipe e, como os outros
 * formulários, deixa uma cópia na tabela `leads` antes do envio.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return fail('Resposta inválida. Recarregue a página e tente de novo.', 400)

  // Campo escondido na tela: só robô preenche. Recebe um "ok" e nada é enviado
  if (body.referencia) return NextResponse.json({ ok: true })

  const parsed = parseFeedback(body)
  if ('error' in parsed) return fail(parsed.error, 400)

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'sem-ip'
  if (tooMany(ip)) return fail('Muitos envios seguidos. Aguarde alguns minutos e tente de novo.', 429)

  const { feedback } = parsed
  const { email, telefone } = readContact(feedback.contato)!
  const { subject, html, text } = feedbackEmail(feedback)

  // A tabela exige e-mail e telefone; aqui os dois são opcionais
  const leadId = await saveLead({
    nome: feedback.nome,
    empresa: feedback.empresa,
    email: email || 'não informado',
    telefone: telefone || 'não informado',
    equipamento: feedback.servico,
    mensagem: text,
    origem: 'feedback',
  })

  let failure = 'RESEND_API_KEY não configurada'
  if (resend) {
    try {
      const { error } = await resend.emails.send({
        from: sender(feedback.nome),
        to: [EMAIL_TO],
        ...(email ? { replyTo: email } : {}),
        subject,
        html,
        text,
      })
      failure = error ? `${error.name}: ${error.message}` : ''
    } catch (error) {
      failure = (error as Error).message
    }
  }

  await recordLeadDelivery(leadId, failure || null)
  if (failure) {
    console.error('Feedback: e-mail não enviado.', failure)
    return fail(SEND_ERROR, 502)
  }
  return NextResponse.json({ ok: true })
}
