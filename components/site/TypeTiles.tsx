import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { TYPE_PAGES, allProducts, productsOfType } from '@/lib/catalog'
import { stagePhoto } from '@/lib/product-photo'
import { PRODUCT_STAGE } from '@/components/site/styles'

/**
 * Tipos do catálogo em cartões com foto: uma máquina de cada tipo no palco escuro, o nome e o número de
 * modelos. Componente de servidor: o catálogo (lib/catalog) fica no servidor e o navegador recebe só o HTML.
 * Usado na home e no fim de /produtos, no lugar dos cartões que só tinham o número ou o nome.
 */

/**
 * Máquina que representa cada tipo. As fotos da CDN da EP passam pelo recorte de /api/foto. A contrabalançada
 * usa o recorte da EFL302 B3 da campanha: a foto da EP para esse modelo é a versão verde, e a da Venda Forte é vermelha.
 */
const FACE: Record<string, { slug: string; src?: string }> = {
  'paleteiras-eletricas': { slug: 'f4' },
  'empilhadeiras-patoladas': { slug: 'esl122' },
  'empilhadeiras-contrabalancadas': { slug: 'efl302b3', src: '/promo/EFL302B3/recorte/2.webp' },
  'empilhadeiras-retrateis': { slug: 'cqd20lb' },
  'selecionadoras-e-rebocadores': { slug: 'jx1' },
}

const TILES = TYPE_PAGES.map((type) => {
  const pick = FACE[type.slug]
  const face = pick && allProducts.find((product) => product.slug === pick.slug)
  return {
    href: `/produtos/tipo/${type.slug}`,
    label: type.label,
    count: productsOfType(type).length,
    image: pick?.src ?? (face ? stagePhoto(face.mainImage, 640) : undefined),
    imageAlt: face ? `EP ${face.title}` : '',
  }
})

export default function TypeTiles({ headingLevel = 'h3' }: { headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
      {TILES.map((tile) => (
        // No celular o último cartão ocupa as duas colunas: a foto fica mais larga que alta, para não virar um quadrado enorme
        <li
          key={tile.href}
          className="[&:last-child:nth-child(odd)]:col-span-2 sm:[&:last-child:nth-child(odd)]:col-span-1 [&:last-child:nth-child(odd)_.tile-media]:aspect-[2/1] sm:[&:last-child:nth-child(odd)_.tile-media]:aspect-square"
        >
          <Link
            href={tile.href}
            aria-label={`${tile.label}: ${tile.count} modelos`}
            className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-white/10 bg-ink-raised transition-colors duration-500 hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
          >
            <span className={`tile-media relative m-1.5 block aspect-square overflow-hidden rounded-[18px] ${PRODUCT_STAGE}`}>
              {tile.image && (
                <Image
                  src={tile.image}
                  alt={tile.imageAlt}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
                  className="object-contain p-3 transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
              )}
            </span>
            <span className="flex flex-1 flex-col px-4 pb-4 pt-2.5">
              <Heading className="text-[15px] font-semibold leading-snug tracking-tight text-white">{tile.label}</Heading>
              <span className="mt-1 text-sm text-ink-muted">{tile.count} modelos</span>
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="absolute right-4 top-4 h-4 w-4 text-white/50 transition duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}
