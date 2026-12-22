'use client'

import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'framer-motion'
import { EASE_OUT } from '@/components/promo/ui'
import { CONTAINER } from '@/components/site/styles'
import { GOOGLE_RATING, GOOGLE_REVIEWS } from '@/components/Testimonials'

/**
 * Faixa logo abaixo da abertura: só fatos que dá para conferir. Até 22/12/2026 ela mostrava
 * "1.000+ equipamentos, 500+ clientes, 5.000+ manutenções e 98%", números que vieram do modelo
 * do site e nunca foram confirmados pela empresa (docs/site/README.md, seção 10).
 *
 * - 2014: início das atividades (texto aprovado pelo Paulo em 22/12/2026)
 * - modelos: contados do catálogo (lib/data/electric-forklifts.json)
 * - nota e avaliações: perfil da empresa no Google (as mesmas da seção de avaliações)
 * - estados: SC, PR, RS e SP, como na página Sobre
 */

const format = (n: number) => Math.round(n).toLocaleString('pt-BR')

/** Conta de zero até o número quando entra na tela. O HTML já traz o número final. */
function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -80px 0px' })
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced || !ref.current) return
    ref.current.textContent = format(0)
  }, [reduced])

  useEffect(() => {
    if (!inView || reduced) return
    const node = ref.current
    const controls = animate(0, value, {
      duration: 1.4,
      ease: EASE_OUT,
      onUpdate: (latest) => {
        if (node) node.textContent = format(latest)
      },
    })
    return () => controls.stop()
  }, [inView, reduced, value])

  return (
    <span ref={ref} className="tabular-nums">
      {format(value)}
    </span>
  )
}

export default function Stats({ models }: { models: number }) {
  const facts = [
    { value: '2014', label: 'No mercado desde' },
    { value: <Counter value={models} />, label: 'Modelos EP no catálogo' },
    { value: GOOGLE_RATING, label: `Nota no Google, ${GOOGLE_REVIEWS} avaliações` },
    { value: '4', label: 'Estados: SC, PR, RS e SP' },
  ]

  return (
    <section aria-label="A Venda Forte em números" className="border-y border-white/[0.06] bg-ink">
      <div className={CONTAINER}>
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {facts.map((fact, index) => (
            <div
              key={fact.label}
              className={`flex flex-col py-8 lg:py-10 ${index % 2 === 1 ? 'border-l border-white/10 pl-6 lg:pl-8' : ''} ${
                index >= 2 ? 'border-t border-white/10 lg:border-t-0' : ''
              } ${index === 2 ? 'lg:border-l lg:pl-8' : ''}`}
            >
              <dt className="order-2 mt-1 text-sm text-neutral-400">{fact.label}</dt>
              <dd className="text-4xl font-bold tracking-[-0.045em] text-white lg:text-5xl">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
