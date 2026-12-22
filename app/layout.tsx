import { Inter } from "next/font/google";
import "./globals.css";
import AnalyticsEvents from "@/components/AnalyticsEvents";
import { metadata as siteMetadata, jsonLdOrganization, jsonLdLocalBusiness, jsonLdWebSite } from "./metadata";
import Script from "next/script";

const inter = Inter({ subsets: ["latin"] });

// Cor da barra do navegador no celular: a mesma do fundo do site
export const viewport = { themeColor: "#0d0d0d" };

export const metadata = siteMetadata;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="scroll-smooth">
      <head>
        {/* Google Analytics (gtag.js) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-7JE64BV56H"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-7JE64BV56H');
          `}
        </Script>

        {/* Meta Pixel (GRUPO VENDA FORTE — ID 5065093200208620) */}
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '5065093200208620');
            if (!window.location.pathname.startsWith('/admin')) {
              fbq('track', 'PageView');
            }
          `}
        </Script>

        {/* JSON-LD Schema para SEO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdOrganization) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdLocalBusiness) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebSite) }}
        />
        
        {/* Favicons */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        
        {/* A cor da barra do navegador vem do `viewport.themeColor` acima (#0d0d0d) */}
        <meta name="msapplication-TileColor" content="#0d0d0d" />
      </head>
      <body className={inter.className}>
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=5065093200208620&ev=PageView&noscript=1"
            // Escondida (display none); o texto só existe para a auditoria e o Seobility não contarem imagem sem alt
            alt="Pixel do Meta"
          />
        </noscript>
        <AnalyticsEvents />
        {children}
      </body>
    </html>
  );
}
