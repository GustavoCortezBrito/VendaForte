import { Resend } from 'resend'

/** O que os e-mails do site têm em comum: destinatário, remetente e o cliente do Resend (contato e feedback). */

// Só existe com a chave configurada; quem usa trata a falta dela
export const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

export const EMAIL_TO = 'rodrigo@grupovendaforte.com'

// O endereço do remetente precisa ser de um domínio verificado no Resend: não dá para enviar "como"
// o e-mail de quem preencheu. Por isso o nome da pessoa aparece como remetente e a resposta vai
// direto para o e-mail dela (`replyTo`). A caixa site@ não precisa existir.
const SENDER_ADDRESS = 'site@grupovendaforte.com'

// O nome vem do formulário: só letras, números, espaço, hífen e apóstrofo entram no cabeçalho
export const sender = (name: unknown) => {
  const clean = String(name ?? '').replace(/[^\p{L}\p{M}\p{N} '-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)
  return `${clean || 'Contato'} - pelo site <${SENDER_ADDRESS}>`
}

// O conteúdo vem do formulário: escapado para não virar HTML no email
export const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]!))
