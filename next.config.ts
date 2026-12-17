import type { NextConfig } from "next";

/** Arquivos das animações da campanha, versionados na URL por ASSET_VERSION (promo.config.ts). */
const PROMO_VIDEOS = ["ds3-giro-15s", "efl302b3-movimento", "efl302b3-movimento-v2", "f4-revelacao", "f4-revelacao-v2"];

const nextConfig: NextConfig = {
  // Avisa agentes de código quando houver atualização de segurança do Next.js
  experimental: {
    agentUpgrade: "security",
  },
  // Quadros e vídeos da campanha levam a versão na URL (?v=), então o navegador
  // pode guardá-los por um ano sem revalidar. Ao trocar esses arquivos, suba
  // ASSET_VERSION em components/promo/promo.config.ts.
  async headers() {
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    // Proteção básica em todas as respostas. O CSP só impede o site de ser aberto dentro
    // de outro site e limita <base>/<object>; não restringe scripts (GA, Supabase, catálogo
    // da EP), que precisariam de lista própria testada antes de entrar.
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Content-Security-Policy",
        value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests",
      },
    ];
    return [
      { source: "/(.*)", headers: security },
      { source: "/promo/:dir(giro|movimento-efl302b3|movimento-efl302b3-v2|revelacao-f4|revelacao-f4-v2)/:path*", headers: immutable },
      ...PROMO_VIDEOS.flatMap((name) => [
        { source: `/promo/${name}.mp4`, headers: immutable },
        { source: `/promo/${name}-av1.mp4`, headers: immutable },
      ]),
    ];
  },
  images: {
    // Imagens do próprio site são pré-geradas por scripts/gen-images.mjs e servidas como arquivo
    // (image-loader.ts), sem gastar a cota de otimização da Vercel. Só as de fora (catálogo da EP,
    // Supabase) ainda passam pelo otimizador do Next, com estas larguras e formatos.
    loader: "custom",
    loaderFile: "./image-loader.ts",
    // Iguais a WIDTHS em image-loader.ts e scripts/gen-images.mjs
    deviceSizes: [640, 1080, 1920],
    imageSizes: [384],
    formats: ["image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.ep-portal.net",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  async redirects() {
    return [
      // Posts antigos removidos do blog: 301 para o conteúdo mais próximo, em vez de 404
      { source: "/blog/primeiro-post", destination: "/blog", permanent: true },
      { source: "/blog/manutencao-preventiva-empilhadeiras", destination: "/blog", permanent: true },
      { source: "/blog/seguranca-operacao-empilhadeiras", destination: "/blog/nr-11-empilhadeira-o-que-a-norma-exige", permanent: true },
      // Os dois posts de lítio viraram um só
      { source: "/blog/por-que-empilhadeiras-lithium-ion", destination: "/blog/bateria-litio-vs-chumbo-acido-empilhadeiras", permanent: true },
      // "Custos e financiamento" virou "Custos"
      { source: "/blog/categoria/custos-e-financiamento", destination: "/blog/categoria/custos", permanent: true },
      { source: "/blog/categoria/custos-e-financiamento/page/:page", destination: "/blog/categoria/custos/page/:page", permanent: true },
      // Só vendemos máquinas importadas, que não entram no BNDES Finame: o post saiu do blog
      { source: "/blog/financiamento-empilhadeira-bndes-finame-como-funciona", destination: "/blog/locar-ou-comprar-empilhadeira-guia-decisao", permanent: true },
      // Redireciona grupovendaforte.com.br → grupovendaforte.com (301 permanente)
      {
        source: "/:path*",
        has: [{ type: "host", value: "grupovendaforte.com.br" }],
        destination: "https://www.grupovendaforte.com/:path*",
        permanent: true,
      },
      // Redireciona www.grupovendaforte.com.br → grupovendaforte.com
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.grupovendaforte.com.br" }],
        destination: "https://www.grupovendaforte.com/:path*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return {
      // Subdomínio promo.grupovendaforte.com carrega a página promocional na raiz.
      // Precisa ser `beforeFiles`: na lista simples (afterFiles) a home de
      // app/(public)/page.tsx atende "/" primeiro e o subdomínio mostrava a home.
      beforeFiles: [
        {
          source: "/",
          has: [{ type: "host", value: "promo.grupovendaforte.com" }],
          destination: "/promo",
        },
      ],
      // Fica em afterFiles para não desviar /_next e os arquivos de public/
      afterFiles: [
        {
          source: "/:path*",
          has: [{ type: "host", value: "promo.grupovendaforte.com" }],
          destination: "/promo/:path*",
        },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
