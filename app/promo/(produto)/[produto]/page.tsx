import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PromoProductStage from "@/components/promo/PromoProductStage";
import PromoCloseUp from "@/components/promo/PromoCloseUp";
import PromoHighlights from "@/components/promo/PromoHighlights";
import PromoProductMotion from "@/components/promo/PromoProductMotion";
import PromoProductDetails from "@/components/promo/PromoProductDetails";
import PromoParts from "@/components/promo/PromoParts";
import PromoDS3Highlight from "@/components/promo/PromoDS3Highlight";
import PromoQuoteForm from "@/components/promo/PromoQuoteForm";
import PromoFAQ, { type Topic } from "@/components/promo/PromoFAQ";
import PromoMainSite from "@/components/promo/PromoMainSite";
import { HERO_ID, PRODUCTS, type ProductId } from "@/components/promo/promo.config";
import { fitTitle } from "@/lib/seo-title";

/**
 * Página de cada máquina da campanha, montada com as mesmas seções da /promo: só a máquina da página,
 * a cotação já marcada nela e o FAQ aberto no assunto dela. A /promo continua com as três juntas.
 *
 * Máquinas com página (11/12/2026): DS3 e EFL302 B3 em estoque; F4 chega no fim de dezembro.
 */

interface Props {
  params: Promise<{ produto: string }>;
}

/** `image` = prévia ao compartilhar (WhatsApp, redes): foto real de cada máquina, com fundo. */
const PAGES: Record<ProductId, { topic: Topic; image: string }> = {
  ds3: { topic: "DS3", image: "/promo/ds3/ds3-34-frente-hd.webp" },
  efl302b3: { topic: "EFL302 B3", image: "/fotos/produtos/efl302b3/01.webp" },
  f4: { topic: "F4", image: "/promo/F4/1.webp" },
};

const isProductId = (slug: string): slug is ProductId => slug in PAGES;

export function generateStaticParams() {
  return Object.keys(PAGES).map((produto) => ({ produto }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { produto } = await params;
  if (!isProductId(produto)) return { title: "Página não encontrada", robots: { index: false } };

  const product = PRODUCTS[produto];
  const name = `EP ${product.shortName}`;
  const title = fitTitle(
    ...(product.price ? [`${product.category} ${name} por ${product.price} | Venda Forte`, `${name} ${product.capacity} por ${product.price} | Venda Forte`] : []),
    `${product.category} ${name} ${product.capacity} | Venda Forte`,
    `${name} ${product.capacity} | Venda Forte`
  );
  const lift = product.specs.find((spec) => /eleva/i.test(spec.label))?.value;
  const battery = product.specs.find((spec) => spec.label === "Bateria")?.value;
  const facts = [product.capacity, lift && `elevação de ${lift}`, battery && `bateria ${battery}`].filter(Boolean).join(", ");
  const offer = product.price
    ? product.listPrice
      ? ` De ${product.listPrice} por ${product.price} na campanha.`
      : ` A partir de ${product.price} na campanha.`
    : " Peça a proposta pelo WhatsApp.";
  const description = `${product.category} ${name}: ${facts}.${offer}`;
  const url = `/promo/${produto}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url,
      siteName: "Grupo Venda Forte",
      title,
      description,
      images: [{ url: PAGES[produto].image, alt: `${product.name}` }],
    },
  };
}

export default async function PromoProductPage({ params }: Props) {
  const { produto } = await params;
  if (!isProductId(produto)) notFound();

  const product = PRODUCTS[produto];
  const { topic } = PAGES[produto];

  return (
    <>
      {produto === "ds3" ? (
        <>
          <PromoProductStage />
          <PromoCloseUp />
          <PromoHighlights />
          <PromoDS3Highlight />
        </>
      ) : (
        <>
          {/* A animação mostra o nome letra a letra; o título da página fica para leitores de tela e buscadores */}
          <h1 className="sr-only">
            {product.name}: {product.tagline.toLowerCase()}
          </h1>
          <div id={HERO_ID} data-hero="stage">
            {/* Chegada da B3 e revelação da F4 refeitas a partir das renderizações oficiais da EP */}
            <PromoProductMotion productId={produto} motionId={produto === "f4" ? "f4-revelacao-v2" : "efl302b3-chegada-v2"} />
          </div>
          <PromoParts productId={produto} />
          <PromoProductDetails productId={produto} />
        </>
      )}
      <PromoQuoteForm initialModel={produto} />
      <PromoFAQ initialTopic={topic} />
      <PromoMainSite />
    </>
  );
}
