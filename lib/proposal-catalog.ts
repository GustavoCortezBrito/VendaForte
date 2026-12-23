/**
 * Modelos do catálogo no tamanho que o gerador de propostas precisa. Só para o servidor: lê a ficha completa,
 * de 722 KB. No navegador, importe apenas o tipo.
 *
 * Os dados técnicos vêm da ficha da EP (`specs`), e não do resumo do cartão: em 23/12/2026 o cartão trazia
 * outra voltagem em 40 modelos, só lítio em 12 que a ficha dá como AGM e 3 m de elevação em 9 sem esse dado na
 * ficha (os rebocadores, por exemplo). O que a ficha não confirma fica de fora, para o consultor preencher.
 */
import { CAMPAIGN_ORDER, CAMPAIGN_STAGE } from '@/components/site/campaign'
import { allProducts, isDiesel, type ForkliftProduct } from '@/lib/catalog'
import { stagePhoto } from '@/lib/product-photo'
import { formatLift, typeLabel } from '@/lib/product-seo'

export interface CatalogModel {
  slug: string
  nome: string
  /** Uma linha para achar o modelo na busca: "1.500 kg · 3,9 m · 24 V lítio". */
  resumo: string
  /** Texto que preenche o item da proposta; o consultor pode mudar. */
  detalhes: string
  foto: string
  /** A foto de palco da campanha ocupa o quadro inteiro; o recorte do catálogo fica solto nele. */
  palco: boolean
}

type Specs = ForkliftProduct['specs']

const STAGE: Record<string, { src: string } | undefined> = CAMPAIGN_STAGE
const BATTERY: Record<string, string> = { 'li-ion': 'lítio', 'lead acid': 'chumbo-ácido', agm: 'AGM' }

/** Todos os números de um campo da ficha: '["4030|4930|5710"] mm', "1338/1732 mm" ou "1454.5 mm" (ponto decimal). */
const numbers = (value = '') => (value.match(/\d+(\.\d+)?/g) ?? []).map(Number).filter(Boolean)

/** "80 V lítio" ou "24 V chumbo-ácido ou lítio". Vazio quando a ficha não diz a voltagem. */
function battery(specs: Specs): string {
  // Os dois formatos da ficha: "309 V" e "309V/173AHV/Ah"
  const volts = (specs['Battery voltage'] ?? specs['Battery voltage/nominal capacity'] ?? '').match(/^(\dx)?\d+/)?.[0]
  const kinds = (specs['Battery type'] ?? '').split('/').map((kind) => BATTERY[kind.trim().toLowerCase()])
  return volts ? `${volts} V ${kinds.filter(Boolean).join(' ou ')}`.trim() : ''
}

function toModel(product: ForkliftProduct): CatalogModel {
  const { specs } = product
  const capacity = specs['Rated capacity'] ? product.capacity : ''
  const maxLift = Math.max(0, ...numbers(specs['Max lift height'] ?? specs.Lift))
  const lift = maxLift ? formatLift(`${maxLift} mm`) : ''
  const energy = isDiesel(product) ? 'Diesel' : battery(specs)
  const turning = [...new Set(numbers(specs['Turning radius']))].map((mm) => mm.toLocaleString('pt-BR')).join(' / ')
  return {
    slug: product.slug,
    nome: `${typeLabel(product.type)} EP ${product.title}`,
    resumo: [capacity, lift, energy].filter(Boolean).join(' · '),
    detalhes: [
      capacity && `Capacidade: ${capacity}`,
      // A ficha traz a maior torre do modelo; a da proposta pode ser menor
      lift && `${maxLift >= 1000 ? 'Elevação máxima' : 'Elevação'}: ${lift}`,
      energy && (isDiesel(product) ? 'Motor a diesel' : `Bateria: ${energy}`),
      turning && `Raio de giro: ${turning} mm`,
    ]
      .filter(Boolean)
      .join('\n'),
    foto: STAGE[product.slug]?.src ?? stagePhoto(product.mainImage),
    palco: product.slug in STAGE,
  }
}

/** Todos os modelos, com os da campanha na frente e o resto em ordem alfabética. */
export function catalogModels(): CatalogModel[] {
  const rank = (slug: string) => (CAMPAIGN_ORDER as string[]).indexOf(slug) + 1 || Infinity
  return [...allProducts]
    .sort((a, b) => {
      const [rankA, rankB] = [rank(a.slug), rank(b.slug)]
      return rankA === rankB ? a.title.localeCompare(b.title, 'pt-BR', { numeric: true }) : rankA - rankB
    })
    .map(toModel)
}
