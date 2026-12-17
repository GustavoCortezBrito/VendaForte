import PromoHeader from "@/components/promo/PromoHeader";
import PromoFooter from "@/components/promo/PromoFooter";
import PromoWhatsAppFloat from "@/components/promo/PromoWhatsAppFloat";
import { PromoMotion } from "@/components/promo/ui";
import { PRODUCT_PAGE_NAV } from "@/components/promo/promo.config";

/**
 * Páginas de cada máquina da campanha (/promo/ds3, /promo/efl302b3, /promo/f4): o mesmo invólucro da
 * /promo, com o menu que leva às outras máquinas em vez das âncoras da página única.
 */
export default function PromoProductLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-ink font-sans text-white antialiased selection:bg-red-600 selection:text-white">
      <PromoMotion>
        <PromoHeader nav={PRODUCT_PAGE_NAV} />
        <main>{children}</main>
        <PromoFooter nav={PRODUCT_PAGE_NAV} />
        <PromoWhatsAppFloat />
      </PromoMotion>
    </div>
  );
}
