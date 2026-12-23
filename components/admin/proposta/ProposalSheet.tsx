'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Inter } from 'next/font/google'
import Image from 'next/image'
import { PRODUCT_STAGE } from '@/components/site/styles'
import { COMPANY, CONDITIONS, addDays, formatDate, formatMoney, totals, type Proposal, type ProposalItem } from '@/lib/proposal'
import type { CatalogModel } from '@/lib/proposal-catalog'

/**
 * A proposta em folhas A4, como sai no PDF. As mesmas folhas aparecem em dois lugares: reduzidas, na prévia da
 * tela, e em tamanho real num quadro fora do painel, o único visível na impressão. O conteúdo é dividido em
 * blocos, medidos antes de entrar em cada folha, para nenhum ser cortado na virada. Só monta no navegador.
 */

// O painel usa a fonte do sistema; a folha precisa sair igual em qualquer computador
const inter = Inter({ subsets: ['latin'] })

const PRINT_ID = 'proposta-impressa'
const PX_PER_MM = 96 / 25.4

/** Medidas da folha, em mm. A folga absorve uma quebra de linha diferente entre a tela e a impressora. */
const PAPER = { width: 210, height: 297, cover: 48, top: 22, gap: 8, foot: 20, slack: 3 }
const ROOM = {
  first: PAPER.height - PAPER.cover - PAPER.gap - PAPER.foot - PAPER.slack,
  next: PAPER.height - PAPER.top - PAPER.gap - PAPER.foot - PAPER.slack,
}

const PRINT_CSS = `
@page { size: A4; margin: 0 }
@media print {
  html, body { margin: 0; background: #fff }
  body > :not(#${PRINT_ID}) { display: none !important }
}`

const LABEL = 'text-[8.5pt] font-semibold text-red-600'

/** Distribui os blocos pelas folhas, na ordem. O que não cabe no resto de uma folha abre a próxima. */
function paginate(blocks: { height: number; tail: number }[]): number[][] {
  const pages: number[][] = [[]]
  let room = ROOM.first
  blocks.forEach(({ height, tail }, index) => {
    // O respiro embaixo do bloco pode sumir no fim da folha
    if (height - tail > room && pages[pages.length - 1].length) {
      pages.push([])
      room = ROOM.next
    }
    pages[pages.length - 1].push(index)
    room -= height
  })
  return pages
}

/** Mede os blocos numa coluna invisível, da largura do texto da folha, e devolve quais vão em cada uma. */
function usePages(blocks: ReactNode[]) {
  const ruler = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<number[][]>([])
  useEffect(() => {
    const column = ruler.current
    if (!column) return
    // Dispara ao começar a observar e de novo quando a fonte termina de carregar
    const observer = new ResizeObserver(() => {
      const next = paginate(
        [...column.children].map((block) => ({
          height: block.getBoundingClientRect().height / PX_PER_MM,
          tail: parseFloat(getComputedStyle(block).paddingBottom) / PX_PER_MM,
        }))
      )
      setPages((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
    })
    observer.observe(column)
    return () => observer.disconnect()
  }, [blocks])
  return [ruler, pages] as const
}

/** Quanto a folha encolhe para caber na largura da prévia. */
function useScale() {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  useEffect(() => {
    if (!box.current) return
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / (PAPER.width * PX_PER_MM)))
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])
  return [box, scale] as const
}

/** Abre a janela de impressão. Em "Salvar como PDF", o navegador sugere o título da página como nome do arquivo. */
export async function printProposal(title: string) {
  const images = [...document.querySelectorAll<HTMLImageElement>(`#${PRINT_ID} img`)]
  // A foto de um modelo recém-adicionado pode ainda estar chegando
  await Promise.race([Promise.all(images.map((image) => image.decode().catch(() => {}))), new Promise((resolve) => setTimeout(resolve, 8000))])
  const previous = document.title
  document.title = title
  window.addEventListener('afterprint', () => void (document.title = previous), { once: true })
  window.print()
}

export default function ProposalSheet({ proposal, models }: { proposal: Proposal; models: Map<string, CatalogModel> }) {
  const blocks = useMemo(() => buildBlocks(proposal, models), [proposal, models])
  const [ruler, pages] = usePages(blocks)
  const [box, scale] = useScale()

  const sheets = pages.map((indexes, page) => (
    <Page key={page} proposal={proposal} number={page + 1} count={pages.length}>
      {indexes.map((index) => blocks[index])}
    </Page>
  ))

  return (
    <>
      <p className="text-sm text-ink-muted">
        Prévia do PDF{pages.length > 1 && `, ${pages.length} folhas`}
      </p>

      {/* A prévia repete o que está no formulário: fora da leitura de tela */}
      <div ref={box} aria-hidden="true" className="mt-3 space-y-4">
        {sheets.map((sheet) => (
          <div key={sheet.key} className="relative aspect-[210/297] w-full overflow-hidden rounded-xl bg-white ring-1 ring-white/15">
            <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
              {sheet}
            </div>
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="pointer-events-none invisible absolute h-0 w-0 overflow-hidden">
        <div ref={ruler} className={`${inter.className} w-[178mm] text-[9.5pt] leading-[1.5] [text-rendering:geometricPrecision]`}>
          {blocks}
        </div>
      </div>

      {createPortal(
        <div id={PRINT_ID} className="hidden print:block">
          <style>{PRINT_CSS}</style>
          {sheets}
        </div>,
        document.body
      )}
    </>
  )
}

function Page({ proposal, number, count, children }: { proposal: Proposal; number: number; count: number; children: ReactNode }) {
  const name = proposal.modalidade === 'locacao' ? 'Proposta de locação' : 'Proposta comercial'
  const numero = proposal.numero.trim()
  const facts = [
    numero && ['Número', numero],
    ['Data', formatDate(proposal.data)],
    proposal.validade && ['Válida até', formatDate(addDays(proposal.data, proposal.validade))],
  ].filter((fact): fact is string[] => Boolean(fact))

  return (
    <article
      // Na impressão, um pouco menor que o papel: na altura exata, o arredondamento gera uma folha em branco
      className={`${inter.className} relative h-[297mm] w-[210mm] break-after-page overflow-hidden bg-white text-[9.5pt] leading-[1.5] text-neutral-900 antialiased [-webkit-print-color-adjust:exact] [print-color-adjust:exact] [text-rendering:geometricPrecision] last:break-after-auto print:h-[296.6mm]`}
    >
      {number === 1 ? (
        <header className="flex flex-col justify-between bg-ink px-[16mm] pb-[9mm] pt-[10mm] text-white" style={{ height: `${PAPER.cover}mm` }}>
          <div className="flex items-center justify-between gap-[8mm]">
            <div className="flex shrink-0 items-center gap-[3.5mm]">
              <span className="relative h-[12mm] w-[12mm] overflow-hidden rounded-[3mm]">
                <Image src="/logo.png" alt="" fill sizes="384px" loading="eager" className="object-cover" />
              </span>
              <span className="leading-none">
                <span className="block text-[12pt] font-semibold tracking-tight">Grupo Venda Forte</span>
                <span className="mt-[1.6mm] block text-[8.5pt] text-neutral-400">Dealer oficial EP Equipment</span>
              </span>
            </div>
            <dl className="flex gap-[7mm] leading-none">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[8pt] text-neutral-400">{label}</dt>
                  <dd className="mt-[1.6mm] text-[10.5pt] font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <h1 className="text-[28pt] font-bold leading-none tracking-[-0.035em]">{name}</h1>
        </header>
      ) : (
        <header className="mx-[16mm] flex items-end justify-between gap-[8mm] border-b border-neutral-200 pb-[4mm] text-[8.5pt] text-neutral-600" style={{ height: `${PAPER.top}mm` }}>
          <span className="shrink-0 font-semibold text-neutral-900">
            {name} {numero}
          </span>
          <span className="truncate">{proposal.cliente.empresa}</span>
        </header>
      )}

      <div className="px-[16mm]" style={{ paddingTop: `${PAPER.gap}mm` }}>
        {children}
      </div>

      <footer
        className="absolute inset-x-[16mm] bottom-0 flex justify-between gap-[8mm] border-t border-neutral-200 bg-white pt-[4mm] text-[7.5pt] leading-[1.55] text-neutral-600"
        style={{ height: `${PAPER.foot}mm` }}
      >
        <div>
          <p>{[COMPANY.razaoSocial || 'Grupo Venda Forte', COMPANY.cnpj && `CNPJ ${COMPANY.cnpj}`, COMPANY.endereco].filter(Boolean).join(' · ')}</p>
          <p>{COMPANY.contatos.join(' · ')}</p>
        </div>
        <p className="shrink-0 tabular-nums">
          {number} de {count}
        </p>
      </footer>
    </article>
  )
}

/**
 * Os blocos da folha, na ordem. Cada um leva o próprio espaço em `padding`, para a soma das alturas bater com a
 * página, e um título vai no mesmo bloco do que vem logo abaixo, para não sobrar sozinho no fim da folha.
 */
function buildBlocks(proposal: Proposal, models: Map<string, CatalogModel>): ReactNode[] {
  const { cliente, consultor, itens, condicoes, desconto, validade } = proposal
  const rental = proposal.modalidade === 'locacao'
  const { subtotal, total } = totals(proposal)
  const documento = cliente.documento.trim()

  const conditions = [
    ...CONDITIONS.filter(({ key, rentalOnly }) => condicoes[key].trim() && (rental || !rentalOnly)).map(({ key, label }) => [label, condicoes[key].trim()]),
    ...(validade ? [['Validade', `${validade} ${validade === 1 ? 'dia' : 'dias'}, até ${formatDate(addDays(proposal.data, validade))}`]] : []),
  ]
  const notes = proposal.observacoes.split(/\n+/).filter((paragraph) => paragraph.trim())

  return [
    <div key="partes" className="grid grid-cols-[1fr_58mm] gap-[12mm] pb-[7mm]">
      <Person
        label="Cliente"
        name={cliente.empresa.trim() || 'Nome do cliente'}
        lines={[
          documento && `${documento.replace(/\D/g, '').length === 11 ? 'CPF' : 'CNPJ'} ${documento}`,
          [cliente.contato.trim() && `A/C ${cliente.contato.trim()}`, cliente.telefone.trim()].filter(Boolean).join(' · '),
          cliente.email,
          cliente.cidade,
        ]}
      />
      {Object.values(consultor).some((value) => value.trim()) && <Person label="Consultor" name={consultor.nome} lines={[consultor.telefone, consultor.email]} />}
    </div>,

    ...itens.map((item, index) => (
      <div key={item.id}>
        {index === 0 && <h2 className={`${LABEL} border-b border-neutral-900 pb-[2.5mm]`}>{itens.length === 1 ? 'Item' : 'Itens'}</h2>}
        <Item item={item} model={models.get(item.slug)} rental={rental} />
      </div>
    )),

    <div key="total" className="pb-[7mm] pt-[5mm]">
      <div className="flex items-center justify-between gap-[8mm] rounded-[4mm] bg-ink px-[7mm] py-[5.5mm] tabular-nums leading-none text-white">
        <div>
          <p className="text-[10.5pt] font-medium text-neutral-300">{rental ? 'Total por mês' : 'Total da proposta'}</p>
          {desconto > 0 && (
            <p className="mt-[1.8mm] text-[8.5pt] text-neutral-400">
              {formatMoney(subtotal)} menos {formatMoney(desconto)} de desconto
            </p>
          )}
        </div>
        <p className="text-[21pt] font-bold tracking-[-0.03em]">{formatMoney(total)}</p>
      </div>
    </div>,

    conditions.length > 0 && (
      <dl key="condicoes" className="grid grid-cols-3 gap-x-[8mm] gap-y-[4mm] pb-[7mm]">
        {conditions.map(([label, value]) => (
          <div key={label}>
            <dt className={LABEL}>{label}</dt>
            <dd className="mt-[0.8mm] [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
    ),

    ...notes.map((paragraph, index) => (
      <div key={`nota-${index}`} className={index === notes.length - 1 ? 'pb-[7mm]' : 'pb-[2mm]'}>
        {index === 0 && <h2 className={`${LABEL} mb-[0.8mm]`}>Observações</h2>}
        <p className="[overflow-wrap:anywhere]">{paragraph}</p>
      </div>
    )),

    <div key="aceite">
      <h2 className={LABEL}>Aceite</h2>
      {/* A segunda frase é a regra dos Termos do site, item 3 */}
      <p className="mt-[0.8mm]">De acordo com esta proposta. O aceite está sujeito à aprovação cadastral do cliente.</p>
      <div className="mt-[14mm] grid grid-cols-[1.3fr_1.3fr_0.8fr] gap-[8mm] text-[8.5pt] text-neutral-600">
        {['Nome e cargo', 'Assinatura', 'Data'].map((field) => (
          <p key={field} className="border-t border-neutral-900 pt-[1.8mm]">
            {field}
          </p>
        ))}
      </div>
    </div>,
  ].filter(Boolean)
}

function Person({ label, name, lines }: { label: string; name: string; lines: string[] }) {
  return (
    <div className="min-w-0 [overflow-wrap:anywhere]">
      <h2 className={LABEL}>{label}</h2>
      {name.trim() && <p className="mt-[1.2mm] text-[13pt] font-bold leading-tight tracking-[-0.02em]">{name}</p>}
      <div className="mt-[1.5mm] text-neutral-600">
        {lines
          .filter((line) => line.trim())
          .map((line, index) => (
            <p key={index}>{line}</p>
          ))}
      </div>
    </div>
  )
}

function Item({ item, model, rental }: { item: ProposalItem; model?: CatalogModel; rental: boolean }) {
  const { nome, detalhes, quantidade, valor } = item
  // Serviço ou peça avulsa não leva "1 unidade"
  const count = quantidade > 1 && valor ? `${quantidade} × ${formatMoney(valor)}` : quantidade > 1 ? `${quantidade} unidades` : model ? '1 unidade' : ''
  const note = [count, rental && valor ? 'por mês' : ''].filter(Boolean).join(quantidade > 1 ? ' ' : ', ')
  return (
    <div className={`grid gap-[7mm] border-b border-neutral-200 py-[4.5mm] ${model ? 'grid-cols-[42mm_1fr_auto]' : 'grid-cols-[1fr_auto]'}`}>
      {model && (
        <span className={`relative block h-[26.25mm] w-[42mm] overflow-hidden rounded-[3mm] ${PRODUCT_STAGE}`}>
          <Image src={model.foto} alt="" fill sizes="640px" loading="eager" className={model.palco ? 'object-cover' : 'object-contain p-[2mm]'} />
        </span>
      )}
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <h3 className="text-[11.5pt] font-semibold leading-snug tracking-[-0.01em]">{nome.trim() || 'Nome do item'}</h3>
        {detalhes.trim() && <p className="mt-[1mm] whitespace-pre-line leading-[1.4] text-neutral-600">{detalhes.trim()}</p>}
      </div>
      <div className="text-right tabular-nums">
        <p className="text-[11.5pt] font-semibold leading-snug">{valor === null ? 'A definir' : valor === 0 ? 'Incluso' : formatMoney(valor * quantidade)}</p>
        {note && <p className="mt-[1mm] text-neutral-600">{note}</p>}
      </div>
    </div>
  )
}
