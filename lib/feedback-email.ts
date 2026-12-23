import { escapeHtml } from '@/lib/email'
import { ASPECTS, STAR_WORDS, type Feedback } from '@/lib/feedback'

/**
 * E-mail com a resposta da pesquisa de satisfação. Só tabelas e estilos em linha, para abrir igual no Gmail e
 * no Outlook. O texto puro também é o que fica guardado na tabela `leads`.
 */

const verdict = (nota: number) =>
  nota >= 9 ? { label: 'Recomenda', color: '#15803d' } : nota >= 7 ? { label: 'Neutro', color: '#a16207' } : { label: 'Não recomenda', color: '#b91c1c' }

const permission = (f: Feedback) =>
  !f.comentario ? '' : f.autoriza ? 'Autorizou a publicação, com nome, cargo e empresa.' : 'Não autorizou a publicação: o comentário é só para a equipe.'

export function feedbackEmail(f: Feedback & { nota: number }) {
  const { label, color } = verdict(f.nota)
  const facts: [string, string][] = [
    ['Nome', f.nome],
    ...(f.cargo ? ([['Cargo', f.cargo]] as [string, string][]) : []),
    ['Empresa', f.empresa],
    ['Contato', f.contato || 'não informado'],
    ['Serviço', f.servico || 'não informado'],
  ]

  const text = [
    `Nota: ${f.nota} de 10 (${label.toLowerCase()})`,
    ...ASPECTS.map(({ key, label }) => `${label}: ${f.aspectos[key] ? `${f.aspectos[key]} de 5 (${STAR_WORDS[f.aspectos[key]!].toLowerCase()})` : 'sem nota'}`),
    '',
    `O que melhorar: ${f.melhorar || 'não respondeu'}`,
    '',
    `Comentário: ${f.comentario || 'não respondeu'}`,
    ...(permission(f) ? [permission(f)] : []),
    '',
    ...facts.map(([name, value]) => `${name}: ${value}`),
  ].join('\n')

  const block = (title: string, body: string) =>
    `<tr><td style="padding:24px 28px 0"><p style="margin:0 0 8px;font-size:13px;font-weight:bold;color:#666666">${title}</p>${body}</td></tr>`
  const quote = (value: string) =>
    `<p style="margin:0;padding:14px 16px;background:#f5f5f5;border-radius:10px;font-size:15px;line-height:1.55;color:#171717;white-space:pre-wrap">${escapeHtml(value) || 'Não respondeu.'}</p>`
  const stars = (value: number | null) =>
    value === null
      ? '<span style="font-size:13px;color:#8a8a8a">sem nota</span>'
      : `<span style="font-size:17px;letter-spacing:2px;color:#d97706">${'★'.repeat(value)}</span><span style="font-size:17px;letter-spacing:2px;color:#d4d4d4">${'★'.repeat(5 - value)}</span>`

  const html = `
<div style="background:#f5f5f5;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-collapse:collapse">
    <tr><td style="background:#dc2626;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold">Feedback de cliente</td></tr>
    <tr><td style="padding:26px 28px 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="width:104px;vertical-align:middle;color:#171717"><span style="font-size:46px;line-height:1;font-weight:bold">${f.nota}</span><span style="font-size:16px;color:#666666"> / 10</span></td>
        <td style="vertical-align:middle">
          <p style="margin:0;font-size:18px;font-weight:bold;color:#171717">${escapeHtml(f.empresa)}</p>
          <p style="margin:6px 0 0"><span style="display:inline-block;padding:4px 10px;border-radius:20px;background:${color};color:#ffffff;font-size:12px;font-weight:bold">${label}</span></p>
        </td>
      </tr></table>
    </td></tr>
    ${block(
      'Avaliação',
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${ASPECTS.map(
        ({ key, label }) =>
          `<tr><td style="padding:9px 0;border-bottom:1px solid #eeeeee;font-size:14px;color:#171717">${label}</td><td style="padding:9px 0;border-bottom:1px solid #eeeeee;text-align:right;white-space:nowrap">${stars(f.aspectos[key])}</td></tr>`
      ).join('')}</table>`
    )}
    ${block('O que podemos melhorar', quote(f.melhorar))}
    ${block(
      'Comentário',
      `${quote(f.comentario)}${permission(f) ? `<p style="margin:8px 0 0;font-size:13px;font-weight:bold;color:${f.autoriza ? '#15803d' : '#b91c1c'}">${permission(f)}</p>` : ''}`
    )}
    ${block(
      'Quem respondeu',
      `<table role="presentation" cellpadding="0" cellspacing="0">${facts
        .map(
          ([name, value]) =>
            `<tr><td style="padding:4px 18px 4px 0;font-size:13px;color:#666666">${name}</td><td style="padding:4px 0;font-size:14px;color:#171717">${escapeHtml(value)}</td></tr>`
        )
        .join('')}</table>`
    )}
    <tr><td style="padding:26px 28px"><p style="margin:0;padding-top:16px;border-top:1px solid #eeeeee;font-size:12px;color:#737373">Enviado pela pesquisa de satisfação: www.grupovendaforte.com/feedback</p></td></tr>
  </table>
</div>`

  return { subject: `Feedback de cliente: nota ${f.nota} - ${f.empresa}`, html, text }
}
