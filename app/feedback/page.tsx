import type { Metadata } from 'next'
import FeedbackForm from '@/components/FeedbackForm'
import { PromoMotion } from '@/components/promo/ui'
import { SITE_URL } from '@/lib/site'

const title = 'Pesquisa de satisfação'
const description = 'Conte como foi comprar, alugar ou fazer manutenção com a Venda Forte. São cinco perguntas rápidas.'

// Página enviada por link aos clientes: fora do Google (noindex) e do sitemap, sem link no menu. Fica fora do
// grupo (public) de propósito, sem menu, rodapé nem botão de WhatsApp: nada compete com a pergunta.
export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  alternates: { canonical: `${SITE_URL}/feedback` },
  // O link circula pelo WhatsApp: é isto que aparece na prévia da conversa
  openGraph: {
    title: `${title} | Grupo Venda Forte`,
    description,
    url: `${SITE_URL}/feedback`,
    siteName: 'Venda Forte',
    type: 'website',
    images: [{ url: `${SITE_URL}/sede.png`, width: 1200, height: 630, alt: 'Grupo Venda Forte, matriz em Chapecó' }],
  },
}

export default function FeedbackPage() {
  return (
    <div className="theme-ink min-h-dvh overflow-x-clip bg-ink font-sans text-white antialiased selection:bg-red-600 selection:text-white">
      <PromoMotion>
        <FeedbackForm />
      </PromoMotion>
    </div>
  )
}
