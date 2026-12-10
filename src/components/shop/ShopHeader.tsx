"use client";
import Link from "next/link";
import { Menu, ShoppingBag, UserRound, X, ArrowUpRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useCartStore, selectItemCount } from "@/stores/cart";
export default function ShopHeader({
  currentLocale = "en",
}: {
  currentLocale?: string;
}) {
  const [menu, setMenu] = useState(false),
    [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = useCartStore(selectItemCount),
    open = useCartStore((s) => s.openCart);
  const base = `/${currentLocale}`;
  return (
    <>
      <div className="v-announcement">
        A better way to move. Discover the electric collection.{" "}
        <Link href={`${base}/golf-carts`}>
          Explore <ArrowUpRight size={12} />
        </Link>
      </div>
      <header className="v-header">
        <Link href={base} className="v-logo" aria-label="Verdant home">
          <span className="v-mark">V</span>VERDANT
          <span className="v-logo-sub">ELECTRIC VEHICLES</span>
        </Link>
        <nav
          aria-label="Main navigation"
          className={menu ? "v-nav open" : "v-nav"}
        >
          <Link onClick={() => setMenu(false)} href={`${base}/golf-carts`}>
            Golf carts
          </Link>
          <Link onClick={() => setMenu(false)} href={`${base}/about`}>
            Our story
          </Link>
          <Link onClick={() => setMenu(false)} href={`${base}/warranty`}>
            Ownership
          </Link>
          <Link onClick={() => setMenu(false)} href={`${base}/contact`}>
            Contact
          </Link>
        </nav>
        <div className="v-header-actions">
          <Link href={`${base}/account`} aria-label="My account">
            <UserRound size={19} />
          </Link>
          <button
            onClick={open}
            aria-label={`Open cart, ${mounted ? count : 0} items`}
          >
            <ShoppingBag size={19} />
            <span>{mounted ? count : 0}</span>
          </button>
          <Link className="v-header-quote" href={`${base}/contact`}>
            Request a quote <ArrowUpRight size={15} />
          </Link>
          <button
            className="v-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
    </>
  );
}
