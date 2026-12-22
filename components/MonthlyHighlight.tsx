'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { PRODUCTS, whatsappUrl, type ProductId } from '@/components/promo/promo.config'
import { EASE_OUT, Reveal, WhatsAppLink } from '@/components/promo/ui'
import { CAMPAIGN_ORDER, CAMPAIGN_STAGE } from '@/components/site/campaign'
import { BTN_PRIMARY, CHIP_OFF, CHIP_ON, CONTAINER, EYEBROW, LEAD, SECTION, TITLE } from '@/components/site/styles'

/**
 * Destaques da home: as três máquinas da campanha, no palco escuro da /promo. Nome, categoria, frase e ficha
 * vêm de `PRODUCTS` (components/promo/promo.config.ts), os mesmos da campanha, para os números baterem com a
 * /promo. Antes os textos e a ficha eram copiados aqui e tinham divergências (a F4 aparecia com 200 mm de
 * elevação; a ficha da EP diz 105 mm).
 */

/** Endereço da ficha técnica de cada máquina no catálogo. */
const SPEC_SHEET: Record<ProductId, string> = { ds3: '/produtos/ds3', efl302b3: '/produtos/efl302b3', f4: '/produtos/f4' }

export default function MonthlyHighlight() {
  const [selectedId, setSelectedId] = useState<ProductId>('ds3')
  const product = PRODUCTS[selectedId]
  const stage = CAMPAIGN_STAGE[selectedId]
  const quoteUrl = whatsappUrl(`Olá! Vi a ${product.name} no site da Venda Forte e quero receber uma proposta.`)

  return (
    <section id="destaques" className={SECTION}>
      <div className={CONTAINER}>
        <Reveal className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className={EYEBROW}>Em campanha</p>
            <h2 className={`mt-4 ${TITLE} text-white`}>Equipamentos em destaque</h2>
            <p className={`mt-5 max-w-2xl ${LEAD}`}>As três máquinas da campanha, todas com bateria de íon-lítio.</p>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Equipamentos em destaque">
            {CAMPAIGN_ORDER.map((id) => {
              const active = id === selectedId
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`destaque-aba-${id}`}
                  aria-selected={active}
                  aria-controls="destaque-painel"
                  onClick={() => setSelectedId(id)}
                  className={active ? CHIP_ON : CHIP_OFF}
                >
                  {PRODUCTS[id].shortName} · {PRODUCTS[id].capacity}
                </button>
              )
            })}
          </div>
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div
            key={selectedId}
            id="destaque-painel"
            role="tabpanel"
            aria-labelledby={`destaque-aba-${selectedId}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
            className="mt-12 grid items-center gap-10 lg:grid-cols-12 lg:gap-14"
          >
            <figure className="relative aspect-[16/10] overflow-hidden rounded-[28px] border border-white/10 bg-[#050407] lg:col-span-7">
              <Image src={stage.src} alt={stage.alt} fill sizes="(max-width: 1024px) 100vw, 58vw" className="object-cover" />
            </figure>

            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-red-500">{product.category}</p>
              <h3 className="mt-2 text-4xl font-bold tracking-[-0.035em] text-white lg:text-5xl">EP {product.shortName}</h3>
              <p className="mt-3 text-lg text-neutral-400">{product.tagline}</p>

              <table className="mt-8 w-full border-y border-white/10 text-left">
                <caption className="sr-only">Ficha resumida da {product.name}</caption>
                <tbody className="divide-y divide-white/10">
                  {product.specs.slice(0, 3).map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="py-3.5 pr-6 font-normal text-neutral-400">
                        {row.label}
                      </th>
                      <td className="py-3.5 text-right text-lg font-semibold tracking-tight text-white">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link href={`/promo/${selectedId}`} className={BTN_PRIMARY}>
                  Ver na campanha
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <WhatsAppLink href={quoteUrl}>Cotar no WhatsApp</WhatsAppLink>
              </div>
              <Link
                href={SPEC_SHEET[selectedId]}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-white transition-colors hover:text-red-400"
              >
                Ficha técnica completa
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}
