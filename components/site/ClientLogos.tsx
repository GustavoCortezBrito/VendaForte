/**
 * Logos dos clientes (INFORMACOES-REAIS.md), em tom único sobre o fundo escuro. Usado nas avaliações da home e
 * na página Sobre.
 *
 * Os arquivos são quadrados de fundo branco: invertidos e sem cor, o fundo vira preto e some no fundo da página
 * (mix-blend-mode: screen) e a marca fica clara. A da Adami é SVG preto sem fundo e segue o mesmo caminho. Cada
 * item tem fundo ink próprio: durante uma entrada animada (Reveal) o grupo fica isolado, e sem esse fundo o
 * quadrado preto apareceria. Antes eram cartões brancos, que pareciam adesivos no site escuro.
 */
export const CLIENTS = [
  { name: 'Adami', url: '/images/clients/adami-new.svg' },
  { name: 'BRF', url: '/images/clients/brf.png' },
  { name: 'Copacol', url: '/images/clients/copacol.png' },
  { name: 'GT Foods', url: '/images/clients/gtfoods.png' },
  { name: 'JBS', url: '/images/clients/jbs.png' },
  { name: 'Muffato', url: '/images/clients/muffato.png' },
  { name: 'Randon', url: '/images/clients/randon.png' },
  { name: 'Seara', url: '/images/clients/seara.png' },
]

export default function ClientLogos({ className = '' }: { className?: string }) {
  return (
    <ul className={`grid grid-cols-4 gap-x-4 gap-y-2 lg:grid-cols-8 ${className}`}>
      {CLIENTS.map((client) => (
        <li key={client.name} className="flex h-20 items-center justify-center bg-ink">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={client.url}
            alt={`Logo ${client.name}`}
            width={120}
            height={80}
            loading="lazy"
            className="max-h-full w-auto object-contain opacity-70 mix-blend-screen grayscale invert transition-opacity duration-300 hover:opacity-100"
          />
        </li>
      ))}
    </ul>
  )
}
