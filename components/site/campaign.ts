import type { ProductId } from '@/components/promo/promo.config'

/**
 * Foto de palco de cada máquina da campanha, fora da /promo (faixa do catálogo e destaques da home).
 * As três são o mesmo palco escuro em 16:10, com a máquina inteira (public/fotos/campanha): a DS3 saiu do
 * render da /promo, a B3 do recorte sem fundo e a F4 de um quadro do vídeo de revelação. Antes a DS3 era
 * cortada no topo e a F4 era foto de armazém, fora do padrão das outras duas.
 */
export const CAMPAIGN_STAGE: Record<ProductId, { src: string; alt: string }> = {
  ds3: { src: '/fotos/campanha/ds3-palco.webp', alt: 'EP DS3 em três quartos, sobre fundo escuro' },
  efl302b3: { src: '/fotos/campanha/efl302b3-palco.webp', alt: 'EP EFL302 B3 em três quartos, sobre fundo escuro' },
  f4: { src: '/fotos/campanha/f4-palco.webp', alt: 'EP F4 em três quartos, sob um foco de luz' },
}

/** Ordem das máquinas fora da /promo: a mesma da campanha. */
export const CAMPAIGN_ORDER: ProductId[] = ['ds3', 'efl302b3', 'f4']
