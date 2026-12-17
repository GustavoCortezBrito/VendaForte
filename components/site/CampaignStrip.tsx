import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PRODUCT_PHOTOS, PRODUCTS, DS3_SHOTS, type ProductId } from '@/components/promo/promo.config'

/**
 * Faixa do catálogo com as máquinas da campanha, cada uma levando à sua página (/promo/<máquina>).
 * Sem preço: o valor aparece só na própria campanha.
 */
const CARDS: { id: ProductId; photo: { src: string; alt: string }; contain: boolean }[] = [
  { id: 'ds3', photo: DS3_SHOTS.tresQuartos, contain: false },
  { id: 'efl302b3', photo: PRODUCT_PHOTOS.efl302b3.photos[0], contain: true },
  { id: 'f4', photo: PRODUCT_PHOTOS.f4.photos[0], contain: false },
]

export default function CampaignStrip() {
  return (
    <section aria-labelledby="em-campanha" className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 lg:px-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="em-campanha" className="text-sm font-semibold text-red-500">
          Em campanha
        </h2>
        <Link href="/promo" className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-400 transition-colors hover:text-white">
          Ver a campanha
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <ul className="mt-4 flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:overflow-visible [&::-webkit-scrollbar]:hidden">
        {CARDS.map(({ id, photo, contain }) => {
          const product = PRODUCTS[id]
          return (
            <li key={id} className="w-72 shrink-0 snap-start sm:w-auto">
              <Link
                href={`/promo/${id}`}
                className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-white/10 bg-ink-raised transition-colors hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
              >
                <span className="relative block aspect-[16/10] overflow-hidden bg-ink">
                  <Image
                    src={photo.src}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 288px, 33vw"
                    className={`${contain ? 'object-contain p-4' : 'object-cover'} transition-transform duration-700 ease-out group-hover:scale-[1.04]`}
                  />
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="text-xs font-semibold text-red-500">{product.category}</span>
                  <span className="mt-1 text-lg font-bold tracking-tight text-white">EP {product.shortName}</span>
                  <span className="mt-0.5 text-sm text-neutral-400">
                    {product.capacity} · {product.tagline}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
