'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Reveal } from '@/components/promo/ui'
import { CARD, CONTAINER, EYEBROW, LEAD, SECTION, TITLE } from '@/components/site/styles'

/**
 * Sobre, em resumo: a história completa fica na página /sobre.
 *
 * Até 22/12/2026 a seção tinha a foto de uma linha de montagem (a fábrica da EP, não a Venda Forte) e quatro
 * ícones genéricos (qualidade, inovação, segurança, agilidade). Agora mostra o que é da empresa: a trajetória
 * aprovada pelo Paulo e a frase do Rodrigo Schilke (INFORMACOES-REAIS.md).
 */
const TIMELINE = [
  { when: '2014', text: 'Início das atividades, no ramo de representação comercial corporativa.' },
  { when: 'Hoje', text: 'Dealer oficial EP Equipment para Santa Catarina, com uma equipe de especialistas, matriz em Chapecó e filial em Joinville.' },
]

export default function About() {
  return (
    <section id="about" className={SECTION}>
      <div className={`${CONTAINER} grid gap-12 lg:grid-cols-12 lg:gap-16`}>
        <Reveal className="lg:col-span-6">
          <p className={EYEBROW}>Sobre a Venda Forte</p>
          <h2 className={`mt-4 ${TITLE} text-white`}>Desde 2014 no mercado de empilhadeiras</h2>
          <p className={`mt-5 ${LEAD}`}>Venda, locação, peças e assistência técnica para SC, PR, RS e São Paulo.</p>

          <ol className="mt-10 border-l border-white/10">
            {TIMELINE.map((step) => (
              <li key={step.when} className="relative pb-8 pl-8 last:pb-0">
                <span aria-hidden="true" className="absolute -left-[5px] top-2 h-2.5 w-2.5 rounded-full bg-red-500" />
                <p className="text-2xl font-bold tracking-[-0.03em] text-white">{step.when}</p>
                <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-neutral-400">{step.text}</p>
              </li>
            ))}
          </ol>

          <Link
            href="/sobre"
            className="mt-10 inline-flex items-center gap-1.5 text-sm font-semibold text-white transition-colors hover:text-red-400"
          >
            Conheça a nossa história
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-6 lg:self-center">
          <figure className={`${CARD} relative overflow-hidden p-8 sm:p-10 lg:p-12`}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(220,38,38,0.18), transparent 68%)' }}
            />
            <span aria-hidden="true" className="block text-7xl font-bold leading-none text-red-500">
              “
            </span>
            <blockquote className="relative mt-2 text-balance text-2xl font-semibold leading-snug tracking-[-0.02em] text-white lg:text-3xl">
              Em nosso DNA está a constante busca para solucionar toda e qualquer operação de movimentação de cargas.
            </blockquote>
            <figcaption className="relative mt-8 border-t border-white/10 pt-6">
              <span className="block font-semibold text-white">Rodrigo Schilke</span>
              <span className="mt-0.5 block text-sm text-ink-muted">CEO do Grupo Venda Forte</span>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  )
}
