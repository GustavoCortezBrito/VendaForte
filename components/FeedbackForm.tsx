'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleAlert, Clock, Loader2, ShieldCheck, Star } from 'lucide-react'
import { EASE_OUT } from '@/components/promo/ui'
import { BTN_GHOST, BTN_PRIMARY, CHIP_OFF, CHIP_ON, EYEBROW, INPUT, LABEL, LEAD, TITLE } from '@/components/site/styles'
import {
  ASPECTS,
  CONTACT_ERROR,
  EMPTY_FEEDBACK,
  GOOGLE_REVIEW_URL,
  LIMITS,
  SERVICES,
  STAR_WORDS,
  readContact,
  type AspectKey,
  type Feedback,
} from '@/lib/feedback'

/**
 * Pesquisa de satisfação em etapas, uma pergunta por tela. Começa pela que mais importa (0 a 10) e deixa os
 * dados de quem responde para o fim. O link não leva o nome do cliente: o GA4 e o Pixel recebem o endereço da
 * página, e quem respondeu não pode ir junto.
 */

const STEPS = [
  { id: 'nota', label: 'Recomendação', title: 'De 0 a 10, quanto você recomendaria a Venda Forte a um colega?', lead: '' },
  { id: 'aspectos', label: 'Avaliação', title: 'Como foi cada parte?', lead: 'De 1 a 5 estrelas. Pule o que não se aplica.' },
  { id: 'melhorar', label: 'Melhorias', title: 'O que podemos melhorar?', lead: 'Opcional, mas é o que mais nos ajuda. Pode ser direto.' },
  { id: 'comentario', label: 'Comentário', title: 'Quer deixar um comentário sobre o nosso trabalho?', lead: 'Opcional. Só publicamos se você autorizar.' },
  { id: 'dados', label: 'Seus dados', title: 'Para terminar, quem está respondendo?', lead: '' },
] as const

const LAST = STEPS.length - 1
const FOCUS = 'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white'

const PROMISES = [
  { icon: Clock, text: 'Cerca de 2 minutos' },
  { icon: ShieldCheck, text: 'Nada é publicado sem a sua autorização' },
]

/** Título de cada tela. Recebe o foco quando a pergunta troca, para o leitor de tela anunciar a nova. */
function Question({ label, title, lead, focus, children }: { label: string; title: string; lead?: string; focus: boolean; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) heading.current?.focus({ preventScroll: true })
  }, [focus])

  return (
    <>
      <p className={EYEBROW}>{label}</p>
      <h1 ref={heading} tabIndex={-1} className={`mt-4 ${TITLE} text-white outline-none focus-visible:outline-none`}>
        {title}
      </h1>
      {lead && <p className={`mt-4 ${LEAD}`}>{lead}</p>}
      <div className="mt-9">{children}</div>
    </>
  )
}

export default function FeedbackForm() {
  const [data, setData] = useState<Feedback>(EMPTY_FEEDBACK)
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [moved, setMoved] = useState(false)
  const [status, setStatus] = useState<'answering' | 'sending' | 'sent'>('answering')
  const [problem, setProblem] = useState('')
  const [tried, setTried] = useState(false)
  const trap = useRef<HTMLInputElement>(null)
  const form = useRef<HTMLFormElement>(null)

  const set = <K extends keyof Feedback>(key: K, value: Feedback[K]) => {
    setProblem('')
    setData((current) => ({ ...current, [key]: value }))
  }

  const errors = {
    nome: data.nome.trim() ? '' : 'Informe o seu nome.',
    empresa: data.empresa.trim() ? '' : 'Informe a empresa.',
    contato: readContact(data.contato) ? '' : CONTACT_ERROR,
  }

  const go = (to: number) => {
    setDirection(to > step ? 1 : -1)
    setStep(to)
    setMoved(true)
    setTried(false)
    setProblem('')
    window.scrollTo({ top: 0 })
  }

  async function send() {
    setStatus('sending')
    setProblem('')
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, referencia: trap.current?.value ?? '' }),
      })
      if (res.ok) {
        setMoved(true)
        setStatus('sent')
        window.scrollTo({ top: 0 })
        return
      }
      const body = await res.json().catch(() => ({}))
      setProblem(body.error || 'Não foi possível enviar agora. Tente de novo.')
    } catch {
      setProblem('Sem conexão. Confira a internet e tente de novo.')
    }
    setStatus('answering')
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (status === 'sending') return
    if (step === 0 && data.nota === null) {
      setProblem('Escolha uma nota de 0 a 10 para continuar.')
      return
    }
    if (step < LAST) {
      go(step + 1)
      return
    }
    const wrong = (Object.keys(errors) as (keyof typeof errors)[]).find((key) => errors[key])
    if (wrong) {
      setTried(true)
      form.current?.querySelector<HTMLInputElement>(`#${wrong}`)?.focus()
      return
    }
    void send()
  }

  const current = STEPS[step]
  const sent = status === 'sent'
  const optionalEmpty = (current.id === 'melhorar' && !data.melhorar.trim()) || (current.id === 'comentario' && !data.comentario.trim())
  const firstName = data.nome.trim().split(/\s+/)[0]

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="relative mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-[28px] border border-white/10 bg-ink/75 px-2">
          <Link href="/" aria-label="Site do Grupo Venda Forte" className="flex items-center gap-3 rounded-2xl py-1 pl-1 pr-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40">
            <span className="relative h-10 w-10 overflow-hidden rounded-xl">
              <Image src="/logo.png" alt="" fill sizes="40px" loading="eager" className="object-cover" />
            </span>
            <span className="leading-none">
              <span className="block text-[15px] font-semibold tracking-tight text-white">Venda Forte</span>
              <span className="mt-1 block text-[11px] font-medium text-white/70">Pesquisa de satisfação</span>
            </span>
          </Link>
          <p className="pr-4 text-sm font-medium tabular-nums text-neutral-400">{sent ? 'Concluída' : `${step + 1} de ${STEPS.length}`}</p>
          <span
            aria-hidden="true"
            style={{ transform: `scaleX(${sent ? 1 : (step + 1) / STEPS.length})` }}
            className="absolute inset-x-7 -bottom-px h-px origin-left bg-red-500 transition-transform duration-500"
          />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-16 px-6 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 lg:self-center">
          {sent ? (
            <Question label="Resposta enviada" title={`Obrigado, ${firstName}!`} lead="Sua avaliação foi para a equipe da Venda Forte." focus={moved}>
              <div className="border-t border-white/10 pt-8">
                <h2 className="text-xl font-semibold text-white">Pode avaliar também no Google?</h2>
                <p className="mt-2 max-w-xl text-pretty leading-relaxed text-neutral-400">
                  A sua opinião sincera ajuda outras empresas a conhecer o nosso trabalho. Leva um minuto e pede uma conta do Google.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className={BTN_PRIMARY}>
                    Avaliar no Google
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <Link href="/" className={BTN_GHOST}>
                    Ir para o site
                  </Link>
                </div>
              </div>
            </Question>
          ) : (
            <form ref={form} onSubmit={onSubmit} noValidate>
              <input ref={trap} type="text" name="referencia" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, x: 28 * direction }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 * direction, transition: { duration: 0.15 } }}
                  transition={{ duration: 0.45, ease: EASE_OUT }}
                >
                  <Question label={current.label} title={current.title} lead={current.lead} focus={moved}>
                    {current.id === 'nota' && (
                      <fieldset>
                        <legend className="sr-only">Nota de 0 a 10</legend>
                        <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
                          {Array.from({ length: 11 }, (_, nota) => (
                            <label key={nota} className="cursor-pointer">
                              <input type="radio" name="nota" value={nota} checked={data.nota === nota} onChange={() => set('nota', nota)} className="peer sr-only" />
                              <span
                                className={`flex h-14 items-center justify-center rounded-2xl border text-lg font-semibold tabular-nums transition-colors ${FOCUS} ${
                                  data.nota === nota ? 'border-white bg-white text-ink' : 'border-white/10 text-neutral-300 hover:border-white/30 hover:text-white'
                                }`}
                              >
                                {nota}
                              </span>
                            </label>
                          ))}
                        </div>
                        <div aria-hidden="true" className="mt-3 flex justify-between gap-4 text-sm text-ink-muted">
                          <span>Não recomendaria</span>
                          <span className="text-right">Recomendaria com certeza</span>
                        </div>
                      </fieldset>
                    )}

                    {current.id === 'aspectos' && (
                      <div className="border-t border-white/10">
                        {ASPECTS.map((aspect) => (
                          <Stars key={aspect.key} name={aspect.key} label={aspect.label} value={data.aspectos[aspect.key]} onChange={(value) => set('aspectos', { ...data.aspectos, [aspect.key]: value })} />
                        ))}
                      </div>
                    )}

                    {current.id === 'melhorar' && (
                      <textarea
                        aria-label={current.title}
                        name="melhorar"
                        rows={6}
                        maxLength={LIMITS.texto}
                        value={data.melhorar}
                        onChange={(event) => set('melhorar', event.target.value)}
                        className={`${INPUT} resize-none text-base`}
                      />
                    )}

                    {current.id === 'comentario' && (
                      <>
                        <textarea
                          aria-label={current.title}
                          name="comentario"
                          rows={5}
                          maxLength={LIMITS.texto}
                          value={data.comentario}
                          onChange={(event) => set('comentario', event.target.value)}
                          className={`${INPUT} resize-none text-base`}
                        />
                        <label className="mt-4 flex cursor-pointer items-start gap-4 rounded-2xl border border-white/10 p-5 transition-colors hover:border-white/25">
                          <input type="checkbox" name="autoriza" checked={data.autoriza} onChange={(event) => set('autoriza', event.target.checked)} className="peer sr-only" />
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border transition-colors ${FOCUS} ${data.autoriza ? 'border-white bg-white text-ink' : 'border-white/30'}`}
                          >
                            {data.autoriza && <Check size={16} strokeWidth={3} />}
                          </span>
                          <span className="text-[15px] leading-relaxed text-neutral-400">
                            <span className="block font-semibold text-white">Pode publicar o meu comentário</span>
                            No site e nas redes sociais da Venda Forte, com meu nome, cargo e empresa. Posso pedir para retirar quando quiser.
                          </span>
                        </label>
                        {data.autoriza && (
                          <div className="mt-5 sm:max-w-sm">
                            <Field id="cargo" label="Seu cargo" autoComplete="organization-title" value={data.cargo} onChange={(value) => set('cargo', value)} />
                          </div>
                        )}
                      </>
                    )}

                    {current.id === 'dados' && (
                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field id="nome" label="Seu nome" autoComplete="name" value={data.nome} error={tried ? errors.nome : ''} onChange={(value) => set('nome', value)} />
                        <Field id="empresa" label="Empresa" autoComplete="organization" value={data.empresa} error={tried ? errors.empresa : ''} onChange={(value) => set('empresa', value)} />
                        <fieldset className="sm:col-span-2">
                          <legend className={LABEL}>O que você fez com a gente? (opcional)</legend>
                          <div className="flex flex-wrap gap-2">
                            {SERVICES.map((service) => (
                              <label key={service} className="cursor-pointer">
                                <input type="radio" name="servico" value={service} checked={data.servico === service} onChange={() => set('servico', service)} className="peer sr-only" />
                                <span className={`flex h-11 items-center ${FOCUS} ${data.servico === service ? CHIP_ON : CHIP_OFF}`}>{service}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                        <div className="sm:col-span-2">
                          <Field
                            id="contato"
                            label="WhatsApp ou e-mail, se quiser uma resposta (opcional)"
                            value={data.contato}
                            error={tried ? errors.contato : ''}
                            onChange={(value) => set('contato', value)}
                          />
                        </div>
                        <p className="text-sm leading-relaxed text-ink-muted sm:col-span-2">
                          Usamos as respostas para melhorar o atendimento. Veja a{' '}
                          <Link href="/privacidade" target="_blank" className="font-medium text-neutral-300 underline underline-offset-4 hover:text-white">
                            Política de Privacidade
                          </Link>
                          .
                        </p>
                      </div>
                    )}
                  </Question>
                </motion.div>
              </AnimatePresence>

              <div role="alert">
                {problem && (
                  <p className="mt-6 flex items-start gap-2 text-sm font-medium text-red-400">
                    <CircleAlert size={18} aria-hidden="true" className="mt-px shrink-0" />
                    {problem}
                  </p>
                )}
              </div>

              <div className="mt-10 flex items-center justify-between gap-4 sm:justify-start">
                {step > 0 && (
                  <button type="button" onClick={() => go(step - 1)} className={`${BTN_GHOST} cursor-pointer`}>
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Voltar
                  </button>
                )}
                <button type="submit" disabled={status === 'sending'} className={`${BTN_PRIMARY} cursor-pointer disabled:cursor-wait disabled:opacity-60 ${step === 0 ? 'w-full sm:w-auto' : ''}`}>
                  {status === 'sending' ? 'Enviando…' : step === LAST ? 'Enviar avaliação' : optionalEmpty ? 'Pular' : 'Continuar'}
                  {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>

              {step === 0 && (
                <ul className="mt-8 space-y-2 text-sm text-ink-muted lg:hidden">
                  {PROMISES.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-2.5">
                      <Icon size={16} aria-hidden="true" className="shrink-0" />
                      {text}
                    </li>
                  ))}
                </ul>
              )}
            </form>
          )}
        </div>

        <aside className="relative hidden min-h-[34rem] overflow-hidden rounded-[28px] border border-white/10 lg:block">
          {/* Foto deitada num quadro em pé: quem manda no tamanho é a altura, que acompanha a da tela. Com a largura do quadro (352px) ela saía borrada. */}
          <Image src="/fotos/home/fachada.webp" alt="Fachada da matriz da Venda Forte em Chapecó" fill sizes="120vh" className="object-cover object-[36%_50%]" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 via-20% to-transparent to-45%" />
          <ul className="absolute inset-x-0 bottom-0 space-y-3 p-7 text-sm font-medium text-neutral-200">
            {PROMISES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <Icon size={18} aria-hidden="true" className="shrink-0 text-red-500" />
                {text}
              </li>
            ))}
          </ul>
        </aside>
      </main>
    </div>
  )
}

function Stars({ name, label, value, onChange }: { name: AspectKey; label: string; value: number | null; onChange: (value: number) => void }) {
  return (
    <fieldset className="border-b border-white/10 py-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
      {/* `float` tira o legend da borda do fieldset, para ele alinhar com as estrelas */}
      <legend className="float-left mb-1 w-full text-base text-white sm:mb-0 sm:w-auto">{label}</legend>
      <div className="flex items-center gap-3 max-sm:clear-both">
        <div className="-ml-2 flex sm:ml-0">
          {[1, 2, 3, 4, 5].map((star) => {
            const on = (value ?? 0) >= star
            return (
              <label key={star} className="cursor-pointer">
                <input type="radio" name={name} value={star} checked={value === star} onChange={() => onChange(star)} className="peer sr-only" />
                <span className={`grid h-11 w-11 place-items-center rounded-xl transition-colors ${FOCUS} ${on ? 'text-amber-400' : 'text-white/25 hover:text-white/60'}`}>
                  <Star size={26} strokeWidth={1.5} fill={on ? 'currentColor' : 'none'} aria-hidden="true" />
                  <span className="sr-only">
                    {star} de 5, {STAR_WORDS[star]}
                  </span>
                </span>
              </label>
            )
          })}
        </div>
        <span aria-hidden="true" className="w-20 text-sm text-neutral-400">
          {STAR_WORDS[value ?? 0]}
        </span>
      </div>
    </fieldset>
  )
}

function Field({ id, label, value, error, autoComplete, onChange }: { id: string; label: string; value: string; error?: string; autoComplete?: string; onChange: (value: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        value={value}
        maxLength={LIMITS.linha}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-erro` : undefined}
        onChange={(event) => onChange(event.target.value)}
        // 16 px: abaixo disso o iPhone aproxima a tela ao tocar no campo
        className={`${INPUT} text-base ${error ? '!border-red-500/70' : ''}`}
      />
      {error && (
        <p id={`${id}-erro`} className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
