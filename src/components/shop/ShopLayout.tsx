import ShopHeader from "./ShopHeader";
import ShopFooter from "./ShopFooter";
import CartDrawer from "./CartDrawer";
import { whatsapp } from "@/lib/commerce/config";
import { MessageCircle } from "lucide-react";
export default function ShopLayout({
  children,
  currentLocale = "en",
}: {
  children: React.ReactNode;
  currentLocale?: string;
}) {
  return (
    <div className="verdant">
      <a className="v-skip" href="#main-content">
        Skip to content
      </a>
      <ShopHeader currentLocale={currentLocale} />
      <main id="main-content">{children}</main>
      <ShopFooter currentLocale={currentLocale} />
      <CartDrawer currentLocale={currentLocale} />
      {whatsapp && (
        <a
          className="v-whatsapp"
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello, I would like to know more about VERDANT golf carts.")}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
        >
          <MessageCircle size={23} />
        </a>
      )}
    </div>
  );
}
