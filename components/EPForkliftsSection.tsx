import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Reveal } from '@/components/promo/ui'
import TypeTiles from '@/components/site/TypeTiles'
import { BTN_GHOST, CONTAINER, EYEBROW, LEAD, SECTION, TITLE } from '@/components/site/styles'

/** Catálogo na home: só os tipos, com uma máquina de cada e o número de modelos. Os modelos ficam nas páginas de cada tipo. */
export default function EPForkliftsSection({ total }: { total: number }) {
  return (
    <section id="produtos" className={SECTION}>
      <div className={CONTAINER}>
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className={EYEBROW}>Catálogo EP Equipment</p>
            <h2 className={`mt-4 ${TITLE} text-white`}>{total} modelos, por tipo</h2>
            <p className={`mt-5 ${LEAD}`}>Escolha o tipo de máquina e compare capacidade e elevação de cada modelo.</p>
          </div>
          <Link href="/produtos" className={`${BTN_GHOST} self-start lg:self-auto`}>
            Ver o catálogo completo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Reveal>

        <Reveal delay={0.05} className="mt-12">
          <TypeTiles />
        </Reveal>
      </div>
    </section>
  )
}
