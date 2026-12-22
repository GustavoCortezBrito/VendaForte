import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { CONTATO, WHATSAPP_DISPLAY, whatsappUrl } from '@/components/promo/promo.config'
import { Reveal } from '@/components/promo/ui'
import ClientLogos from '@/components/site/ClientLogos'
import { BTN_GHOST, BTN_PRIMARY, BTN_WHATSAPP, CARD, CONTAINER, EYEBROW, LEAD, SECTION, TAG, TITLE } from '@/components/site/styles'

/**
 * Página Sobre. Reorganizada em 22/12/2026, com o texto aprovado pelo Paulo no mesmo dia: abertura com a frase
 * da empresa e a fachada da matriz de ponta a ponta, uma faixa de fatos, a trajetória com a frase do CEO, o que
 * a empresa faz, as duas bases e os clientes. Saíram os quatro cartões genéricos (qualidade, inovação...) e as
 * frases que a empresa não confirmou ("showroom completo", "oficina técnica certificada", "amplo estoque").
 *
 * O endereço da matriz e o link do mapa são os do Perfil da Empresa no Google (app/metadata.ts). O endereço da
 * filial de Joinville não está no material da empresa: por isso só o telefone.
 */

const FACTS = [
  { value: '2014', label: 'Início das atividades' },
  { value: 'EP', label: 'Dealer oficial em SC' },
  { value: '2', label: 'Bases: Chapecó e Joinville' },
  { value: '4', label: 'Estados: SC, PR, RS e SP' },
]

const WHAT_WE_DO = [
  { title: 'Venda', text: 'A linha EP Equipment, de paleteiras a contrabalançadas, com ficha técnica de cada modelo.', href: '/produtos', cta: 'Ver o catálogo' },
  { title: 'Locação', text: 'Por dia, por mês ou em contrato anual, com a manutenção incluída.', href: '/#contact', cta: 'Pedir proposta' },
  { title: 'Peças', text: 'Peças originais EP, baterias, carregadores e acessórios.', href: '/#contact', cta: 'Cotar peças' },
  { title: 'Assistência técnica', text: 'Manutenção preventiva e corretiva, com atendimento multimarcas.', href: '/#contact', cta: 'Pedir atendimento' },
]

const UNITS = [
  {
    name: 'Chapecó',
    kind: 'Matriz',
    phone: CONTATO.chapeco,
    address: ['Rua Xanxerê, 267e, Líder', 'Chapecó - SC, 89805-270'],
    map: 'https://maps.app.goo.gl/qahXxhmh5KUb2HUPA',
    services: ['Venda', 'Aluguel', 'Assistência técnica', 'Peças', 'Showroom'],
  },
  {
    name: 'Joinville',
    kind: 'Filial',
    phone: CONTATO.joinville,
    address: ['Joinville - SC'],
    map: undefined,
    services: ['Venda', 'Aluguel', 'Assistência técnica', 'Peças'],
  },
]

const telHref = (phone: string) => `tel:+55${phone.replace(/\D/g, '')}`

export default function AboutPageClient() {
  return (
    <main className="bg-ink">
      {/* Abertura: a frase da empresa e, embaixo, a fachada da matriz de ponta a ponta */}
      <section className="relative overflow-hidden bg-ink pb-16 pt-36 lg:pb-20 lg:pt-44">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 top-10 h-[36rem] w-[36rem] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(220,38,38,0.16), transparent 65%)' }}
        />
        <div className={`relative ${CONTAINER}`}>
          {/* Sem Reveal na abertura: o título fica visível no primeiro quadro e o resto entra só com CSS (.rise), como no blog */}
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className={EYEBROW}>Sobre a Venda Forte</p>
              <h1 className="mt-4 text-balance text-5xl font-bold leading-[0.98] tracking-[-0.045em] text-white sm:text-6xl lg:text-7xl">
                Dealer oficial EP Equipment em Santa Catarina
              </h1>
            </div>
            <div className="rise lg:col-span-4" style={{ '--delay': '0.15s' } as CSSProperties}>
              <p className={LEAD}>
                Desde 2014 no mercado de equipamentos para movimentação de cargas, com bases em Chapecó e Joinville e
                atendimento em todo o Sul do Brasil e em São Paulo.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/#contact" className={BTN_PRIMARY}>
                  Fale conosco
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/produtos" className={BTN_GHOST}>
                  Ver catálogo
                </Link>
              </div>
            </div>
          </div>

          {/* A fachada é a maior imagem da página (LCP): entra sem esperar animação, só com a aproximação lenta */}
          <div className="mt-14 lg:mt-16">
            <figure className="relative aspect-[4/3] overflow-hidden rounded-[28px] border border-white/10 sm:aspect-[16/9] lg:aspect-[21/9]">
              <div className="hero-kenburns absolute inset-0">
                <Image
                  src="/fotos/home/fachada.webp"
                  alt="Fachada da matriz do Grupo Venda Forte em Chapecó, com a marca EP Equipment"
                  fill
                  priority
                  sizes="(max-width: 1280px) 100vw, 1216px"
                  className="object-cover object-[60%_center]"
                />
              </div>
              <figcaption className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-ink/90 to-transparent p-6 pt-16 text-sm font-medium text-white lg:p-8">
                <MapPin className="h-4 w-4 text-red-500" aria-hidden="true" />
                Matriz em Chapecó, Santa Catarina
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Fatos */}
      <section aria-label="A Venda Forte em números" className="border-y border-white/[0.06] bg-ink">
        <div className={CONTAINER}>
          <dl className="grid grid-cols-2 lg:grid-cols-4">
            {FACTS.map((fact, index) => (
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

      {/* Trajetória */}
      <section className={SECTION}>
        <div className={`${CONTAINER} grid gap-12 lg:grid-cols-12 lg:gap-16`}>
          <Reveal className="lg:col-span-5">
            <p className={EYEBROW}>Nossa trajetória</p>
            <h2 className={`mt-4 ${TITLE} text-white`}>Mais de 10 anos de experiência</h2>
            <div className="mt-8 space-y-5 text-[15px] leading-relaxed text-neutral-400 lg:text-base">
              <p>
                O <strong className="font-semibold text-white">Grupo Venda Forte</strong> iniciou suas atividades em{' '}
                <strong className="font-semibold text-white">2014</strong> no ramo de Representação Comercial Corporativa.
              </p>
              <p>
                Hoje somos <strong className="font-semibold text-white">dealer oficial EP Equipment para Santa Catarina</strong>,
                com uma equipe de especialistas em movimentação de cargas e bases em Chapecó-SC e Joinville-SC, de onde
                atendemos SC, PR, RS e São Paulo.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-7 lg:self-center">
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
                Possuímos uma metodologia de vendas inteligente, com foco na estratégia, qualidade no atendimento e na
                capacitação da equipe. O resultado disso é uma parceria sólida e duradoura com nossos clientes.
              </blockquote>
              <figcaption className="relative mt-8 border-t border-white/10 pt-6">
                <span className="block font-semibold text-white">Rodrigo Schilke</span>
                <span className="mt-0.5 block text-sm text-ink-muted">CEO do Grupo Venda Forte</span>
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* O que fazemos: lista com linhas, sem cartões */}
      <section className={SECTION}>
        <div className={CONTAINER}>
          <Reveal className="max-w-3xl">
            <p className={EYEBROW}>O que fazemos</p>
            <h2 className={`mt-4 ${TITLE} text-white`}>Da máquina nova à manutenção da frota</h2>
          </Reveal>
          <ul className="mt-12 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
            {WHAT_WE_DO.map((item, index) => (
              <li key={item.title} className="border-t border-white/10">
                <Reveal delay={index * 0.05} className="flex h-full flex-col py-7">
                  <h3 className="text-xl font-semibold tracking-tight text-white">{item.title}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-neutral-400">{item.text}</p>
                  <Link
                    href={item.href}
                    className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-white transition-colors hover:text-red-400"
                  >
                    {item.cta}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Unidades */}
      <section className={SECTION}>
        <div className={CONTAINER}>
          <Reveal className="max-w-3xl">
            <p className={EYEBROW}>Nossas unidades</p>
            <h2 className={`mt-4 ${TITLE} text-white`}>Duas bases em Santa Catarina</h2>
            <p className={`mt-5 max-w-2xl ${LEAD}`}>De Chapecó e Joinville, atendemos SC, PR, RS e São Paulo.</p>
          </Reveal>

          <ul className="mt-12 grid gap-4 md:grid-cols-2">
            {UNITS.map((unit, index) => (
              <li key={unit.name}>
                <Reveal delay={index * 0.06} className={`flex h-full flex-col ${CARD} p-8 lg:p-10`}>
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-4xl font-bold tracking-[-0.035em] text-white">{unit.name}</h3>
                    <span className={TAG}>{unit.kind}</span>
                  </div>
                  <address className="mt-5 not-italic text-[15px] leading-relaxed text-neutral-400">
                    {unit.address.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {unit.services.map((service) => (
                      <li key={service} className={TAG}>
                        {service}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex flex-wrap gap-x-6 gap-y-3 pt-8">
                    <a href={telHref(unit.phone)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white transition-colors hover:text-red-400">
                      <Phone className="h-4 w-4 text-red-500" aria-hidden="true" />
                      {unit.phone}
                    </a>
                    {unit.map && (
                      <a
                        href={unit.map}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white transition-colors hover:text-red-400"
                      >
                        <MapPin className="h-4 w-4 text-red-500" aria-hidden="true" />
                        Como chegar
                      </a>
                    )}
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Clientes */}
      <section className={SECTION}>
        <div className={CONTAINER}>
          <Reveal>
            <p className={EYEBROW}>Clientes</p>
            <h2 className={`mt-4 ${TITLE} text-white`}>Empresas que confiam em nós</h2>
          </Reveal>
          <Reveal delay={0.05}>
            <ClientLogos className="mt-10" />
          </Reveal>
        </div>
      </section>

      {/* Contato */}
      <section className={SECTION}>
        <div className={CONTAINER}>
          <Reveal className={`relative overflow-hidden ${CARD} p-8 sm:p-10 lg:p-14`}>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(220,38,38,0.16), transparent 68%)' }}
            />
            <div className="relative max-w-2xl">
              <h2 className={`${TITLE} text-white`}>Fale com a nossa equipe</h2>
              <p className={`mt-4 ${LEAD}`}>Atendimento em Chapecó e Joinville, de segunda a sexta, das 8h às 18h, e aos sábados, das 8h às 12h.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <a
                  href={whatsappUrl('Olá! Vim pela página Sobre do Grupo Venda Forte e quero falar com um especialista.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={BTN_WHATSAPP}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {WHATSAPP_DISPLAY}
                </a>
                <a href={`mailto:${CONTATO.email}`} className={BTN_GHOST}>
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  {CONTATO.email}
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  )
}
