import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'

/**
 * GET /api/foto?u=<foto do catálogo EP>&w=<384|640|1080>
 *
 * Parte das fotos do catálogo da EP são recortes sobre fundo branco. Aqui o fundo claro ligado à borda some
 * e a sombra do chão vira um preto suave, e o produto fica sobre o palco escuro do site, como na /promo.
 *
 * Desde 22/12/2026 (pedido do Paulo: "recortes brancos" no catálogo):
 *  - a foto é classificada pela borda: recorte em fundo branco, render em fundo escuro (às vezes com uma
 *    faixa branca na beira) ou foto de ambiente. A foto de ambiente passa sem mudança (antes o céu e o
 *    piso claros sumiam) e o render só perde a faixa branca.
 *  - no recorte em fundo branco, o fundo que fica preso dentro da máquina (vão do timão, abertura da cabine)
 *    também some: mancha de branco puro e chapado, grande demais para ser letra ou adesivo.
 *  - o clarão cinza do chão preso entre o garfo e a roda vira sombra, como o resto do chão. Só vale para
 *    faixa achatada encostada na linha mais baixa da máquina, para não apagar logotipo nem aro de roda.
 * Testado nas 388 fotos do catálogo em 22/12/2026 (73 com buraco de fundo, 2 com clarão do chão).
 * A resposta é cacheada por um ano na CDN: cada foto é processada uma vez. Ao mudar o recorte, troque a
 * versão em lib/product-photo.ts para o navegador e a CDN buscarem a foto nova.
 */
const ALLOWED_HOST = 'cdn.ep-portal.net'
const WIDTHS = [384, 640, 1080]
const MAX_BYTES = 8 * 1024 * 1024

export const runtime = 'nodejs'

async function cutout(input: Buffer, width: number) {
  const { data, info } = await sharp(input).resize({ width, withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  const N = W * H

  const lum = (i: number) => 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]
  const sat = (i: number) => Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) - Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
  const bgLike = (i: number) => lum(i) > 188 && sat(i) < 26
  const encode = () => sharp(data, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 82, alphaQuality: 90 }).toBuffer()

  const border: number[] = []
  for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x)
  for (let y = 0; y < H; y++) border.push(y * W, y * W + W - 1)

  // Que tipo de foto é, pela borda: branca (recorte), escura (render) ou outra coisa (foto de ambiente)
  let white = 0
  let dark = 0
  for (const i of border) {
    const L = lum(i)
    if (L >= 240 && sat(i) < 15) white++
    else if (L <= 40) dark++
  }
  const w = white / border.length
  const k = dark / border.length
  const isCutout = w >= 0.6 && 1 - w - k < 0.1
  const isRender = !isCutout && w + k >= 0.75
  if (!isCutout && !isRender) return encode()

  // Manchas claras: 1 = fundo ligado à borda; 2 em diante = presas dentro da máquina
  const lab = new Int32Array(N)
  const stack = new Int32Array(N)
  const fill = (seeds: number[], id: number) => {
    let sp = 0
    for (const s of seeds) {
      if (!lab[s] && bgLike(s)) {
        lab[s] = id
        stack[sp++] = s
      }
    }
    let area = 0, pure = 0, sumL = 0, minX = W, maxX = 0, minY = H, maxY = 0
    while (sp) {
      const i = stack[--sp]
      const x = i % W
      const y = (i / W) | 0
      const L = lum(i)
      area++
      sumL += L
      if (L >= 247 && sat(i) <= 8) pure++
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < N - W ? i + W : -1]) {
        if (j >= 0 && !lab[j] && bgLike(j)) {
          lab[j] = id
          stack[sp++] = j
        }
      }
    }
    return { area, pure: pure / Math.max(1, area), meanL: sumL / Math.max(1, area), width: maxX - minX + 1, height: maxY - minY + 1, maxY }
  }
  fill(border, 1)

  const clear: boolean[] = [false, true]
  if (isCutout) {
    // Linha mais baixa da máquina, já com a sombra escura logo abaixo dela
    let bottom = 0
    for (let i = N - 1; i >= 0; i--) {
      if (lab[i] !== 1 && !bgLike(i)) {
        bottom = (i / W) | 0
        break
      }
    }
    let next = 2
    for (let i = 0; i < N; i++) {
      if (lab[i] || !bgLike(i)) continue
      const c = fill([i], next)
      // Vão do timão ou abertura da cabine: branco puro e chapado, grande demais para ser letra ou adesivo
      const hole = c.pure >= 0.85 && c.meanL >= 249 && c.area >= N * 0.0005
      // Clarão do chão entre o garfo e a roda: cinza claro, achatado e encostado na linha do chão
      const floor =
        !hole && c.pure < 0.3 && c.meanL >= 200 && c.meanL <= 236 && c.width >= 3 * c.height && c.maxY >= bottom - H * 0.04 && c.area >= N * 0.0003
      clear[next++] = hole || floor
    }
  }

  for (let i = 0; i < N; i++) {
    if (!lab[i] || !clear[lab[i]]) continue
    // Quase branco some; cinza claro (sombra no chão) vira preto semitransparente
    const alpha = Math.max(0, Math.min(1, (250 - lum(i)) / 62))
    data[i * 4] = 0
    data[i * 4 + 1] = 0
    data[i * 4 + 2] = 0
    data[i * 4 + 3] = Math.round(alpha * 150)
  }

  return encode()
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const source = searchParams.get('u') || ''
  const requested = Number(searchParams.get('w')) || 640
  const width = WIDTHS.find((candidate) => candidate >= requested) ?? WIDTHS[WIDTHS.length - 1]

  let url: URL
  try {
    url = new URL(source)
  } catch {
    return NextResponse.json({ error: 'Endereço inválido.' }, { status: 400 })
  }
  if (url.protocol !== 'https:' || url.hostname !== ALLOWED_HOST) {
    return NextResponse.json({ error: 'Só as fotos do catálogo da EP.' }, { status: 400 })
  }

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) return NextResponse.json({ error: 'Foto não encontrada.' }, { status: 502 })
    const original = Buffer.from(await response.arrayBuffer())
    if (original.length > MAX_BYTES) return NextResponse.json({ error: 'Foto grande demais.' }, { status: 413 })

    const body = await cutout(original, width)
    return new NextResponse(new Uint8Array(body), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('Erro ao recortar a foto:', error)
    return NextResponse.json({ error: 'Não foi possível processar a foto.' }, { status: 502 })
  }
}
