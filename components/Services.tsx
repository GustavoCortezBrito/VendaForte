'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Play, X } from 'lucide-react'
import { EASE_OUT, Reveal } from '@/components/promo/ui'
import { BTN_GHOST, BTN_PRIMARY, CONTAINER, EYEBROW, LEAD, SECTION, TITLE } from '@/components/site/styles'

function YoutubeIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

interface Service {
  /** Equipamento ou serviço: diz o que é o cartão, no lugar dos selos de antes. */
  kind: 'Equipamento' | 'Serviço'
  title: string
  image: string
  imageAlt: string
  description: string
  ctaText: string
  ctaHref?: string
  hasVideoModal?: boolean
}

/**
 * Textos curtos, com o que está em INFORMACOES-REAIS.md (o material da empresa). Saíram os selos
 * ("Mais vendido EP", "Frota própria"), "oficinas móveis" e "frota nova e renovada", que a empresa não confirmou.
 */
const SERVICES: Service[] = [
  {
    kind: 'Equipamento',
    title: 'Empilhadeiras elétricas',
    image: '/fotos/home/servico-eletrica.webp',
    imageAlt: 'Empilhadeira elétrica EP de lítio em um armazém, com luz de segurança vermelha no chão',
    description: 'A linha EP de lítio: paleteiras, patoladas, retráteis e contrabalançadas.',
    ctaText: 'Ver o catálogo',
    ctaHref: '/produtos',
  },
  {
    kind: 'Serviço',
    title: 'Locação',
    image: '/fotos/home/servico-locacao.webp',
    imageAlt: 'Paleteira elétrica EP com operador movimentando pallets no armazém',
    description: 'Por dia, por mês ou em contrato anual, com a manutenção incluída.',
    ctaText: 'Pedir proposta de locação',
    ctaHref: '/#contact',
  },
  {
    kind: 'Serviço',
    title: 'Assistência técnica',
    image: '/fotos/home/servico-assistencia.webp',
    imageAlt: 'Manutenção no compartimento de uma empilhadeira retrátil EP',
    description: 'Manutenção preventiva e corretiva, com atendimento multimarcas.',
    ctaText: 'Falar com a assistência',
    ctaHref: '/#contact',
  },
  {
    kind: 'Serviço',
    title: 'Peças originais',
    image: '/fotos/home/servico-pecas.webp',
    imageAlt: 'Módulo de bateria de lítio EP no compartimento de uma paleteira',
    description: 'Peças EP, baterias, carregadores e acessórios para a sua frota.',
    ctaText: 'Cotar peças',
    ctaHref: '/#contact',
  },
  {
    kind: 'Equipamento',
    title: 'Diesel e GLP',
    image: '/fotos/home/servico-diesel.webp',
    imageAlt: 'Empilhadeira EP a combustão, para diesel e GLP',
    description: 'Empilhadeiras a combustão para pátio, piso irregular e serviço pesado.',
    ctaText: 'Cotar diesel ou GLP',
    ctaHref: '/#contact',
  },
  {
    kind: 'Equipamento',
    title: 'Automação (AGV e AMR)',
    image: '/fotos/home/servico-autonomos.webp',
    imageAlt: 'Robô móvel autônomo EP transportando caixas dentro de uma fábrica',
    description: 'Robôs e empilhadeiras autônomas da EP para a movimentação interna.',
    ctaText: 'Ver os vídeos no YouTube',
    hasVideoModal: true,
  },
]

/** Cartão de foto inteira: a imagem ocupa tudo e o texto assenta sobre o véu escuro da base. */
const CARD_CLASS =
  'group relative block aspect-[4/5] w-full overflow-hidden rounded-[28px] border border-white/10 bg-ink-raised text-left transition-colors duration-500 hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 lg:aspect-square'

function CardBody({ service, icon, href }: { service: Service; icon: ReactNode; href?: string }) {
  // Dentro do botão (cartão do YouTube) o título não pode ser h3: botão só aceita conteúdo de frase
  const Title = href ? 'h3' : 'span'
  return (
    <>
      <Image
        src={service.image}
        alt={service.imageAlt}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink from-10% via-ink/75 via-45% to-transparent" />
      <span className="absolute inset-x-0 bottom-0 flex flex-col p-6 lg:p-7">
        <span className="text-xs font-semibold text-red-400">{service.kind}</span>
        <Title className="mt-1.5 block text-2xl font-bold tracking-[-0.03em] text-white">{service.title}</Title>
        <span className="mt-2 text-sm leading-relaxed text-neutral-300">{service.description}</span>
        <span className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-white">
          {icon}
          {service.ctaText}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-ink/60 text-white backdrop-blur-md transition duration-300 group-hover:bg-white group-hover:text-ink"
      >
        <ArrowUpRight className="h-4 w-4" />
      </span>
      {href && (
        // Link por cima do cartão inteiro: a área clicável é toda; o nome do link é o título
        <Link href={href} className="absolute inset-0 z-10 rounded-[28px] focus-visible:outline-none">
          <span className="sr-only">{service.title}</span>
        </Link>
      )}
    </>
  )
}

export default function Services() {
  const [showVideoModal, setShowVideoModal] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  // Janela de vídeo: o foco entra nela, Tab não escapa para a página e, ao fechar, volta para o cartão
  useEffect(() => {
    if (!showVideoModal) return
    const opener = openerRef.current
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return setShowVideoModal(false)
      if (event.key !== 'Tab') return
      const items = dialogRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
      if (!items?.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      opener?.focus()
    }
  }, [showVideoModal])

  return (
    <section id="services" className={SECTION}>
      <div className={CONTAINER}>
        <Reveal className="max-w-3xl">
          <p className={EYEBROW}>Soluções</p>
          <h2 className={`mt-4 ${TITLE} text-white`}>Venda, locação, peças e assistência</h2>
          <p className={`mt-5 max-w-2xl ${LEAD}`}>Da máquina nova à manutenção da frota, num só fornecedor.</p>
        </Reveal>

        {/* No celular, fileira que rola para o lado (seis cartões empilhados ocupavam quase duas mil linhas de tela); do tablet em diante, grade */}
        <ul className="-mx-6 mt-12 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
          {SERVICES.map((service, index) => (
            <li key={service.title} className="w-[82%] shrink-0 snap-start sm:w-auto">
              <Reveal delay={(index % 3) * 0.06} className="h-full">
                {service.hasVideoModal ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      openerRef.current = event.currentTarget
                      setShowVideoModal(true)
                    }}
                    className={CARD_CLASS}
                  >
                    <CardBody service={service} icon={<Play className="h-4 w-4 fill-current" aria-hidden="true" />} />
                  </button>
                ) : (
                  <div className={`${CARD_CLASS} focus-within:ring-2 focus-within:ring-red-500/60`}>
                    <CardBody service={service} icon={null} href={service.ctaHref ?? '/'} />
                  </div>
                )}
              </Reveal>
            </li>
          ))}
        </ul>
      </div>

      <AnimatePresence>
        {showVideoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowVideoModal(false)}
            className="fixed inset-0 z-[60] flex items-center justify-center overscroll-contain bg-black/80 p-4 backdrop-blur-sm sm:p-6"
          >
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="youtube-titulo"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.5, ease: EASE_OUT }}
              onClick={(event) => event.stopPropagation()}
              className="relative w-full max-w-lg rounded-[28px] border border-white/10 bg-ink-raised p-8"
            >
              <button
                ref={closeRef}
                type="button"
                onClick={() => setShowVideoModal(false)}
                aria-label="Fechar"
                className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/[0.06] text-neutral-300 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10 text-red-500">
                <YoutubeIcon className="h-5 w-5" />
              </span>
              <p id="youtube-titulo" className="mt-6 text-2xl font-semibold tracking-tight text-white">
                Canais no YouTube
              </p>
              <p className="mt-2 text-sm leading-relaxed text-neutral-400">
                Conheça o canal da Venda Forte e veja demonstrações da linha completa EP Equipment.
              </p>
              <div className="mt-8 flex flex-col gap-3">
                <a href="https://www.youtube.com/@grupovendaforte7665" target="_blank" rel="noopener noreferrer" className={BTN_PRIMARY}>
                  <YoutubeIcon className="h-4 w-4" />
                  Canal Grupo Venda Forte
                </a>
                <a href="https://www.youtube.com/@EPEquipment" target="_blank" rel="noopener noreferrer" className={BTN_GHOST}>
                  <YoutubeIcon className="h-4 w-4" />
                  Canal EP Equipment (fabricante)
                </a>
                <Link href="/#contact" onClick={() => setShowVideoModal(false)} className={BTN_GHOST}>
                  Solicitar cotação
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
