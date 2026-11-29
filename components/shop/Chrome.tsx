"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Drumstick, House, MapPin, Phone, Receipt, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/brand";
import { useShop } from "@/components/shop/ShopProvider";
import { inr } from "@/lib/pricing";

const links = [
  { href: "/", label: "Home", icon: House },
  { href: "/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/fresh-meat", label: "Fresh meat", icon: Drumstick },
  { href: "/orders", label: "Orders", icon: Receipt },
];
const isOn = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

/**
 * Hides while you scroll down (more room for food), comes back the moment
 * you scroll up. On the home page it sits see-through on the hero photo and
 * turns solid once you scroll. Publishes its height as --hdr so sticky bars
 * (menu categories, meat tabs) tuck in right under it.
 */
function useScrollHeader() {
  const path = usePathname();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 24);
        if (y < 90) {
          setHidden(false);
          last = y;
        } else if (Math.abs(y - last) > 8) {
          setHidden(y > last);
          last = y;
        }
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  useEffect(() => setHidden(false), [path]);
  return { hidden, scrolled, setHidden };
}

/** Live "Open now / Closed" badge. */
function OpenChip({ open, overlay }: { open: boolean; overlay: boolean }) {
  return (
    <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[0.625rem] font-extrabold uppercase tracking-[0.08em] transition-colors sm:text-[0.6875rem] ${overlay ? "bg-black/25 backdrop-blur" : "bg-maroon-deep/80 ring-1 ring-cream/10"}`}>
      <span className="relative flex h-2 w-2">
        {open && <span className="absolute inset-0 animate-ping rounded-full bg-[#4ADE80] opacity-70" />}
        <span className={`relative h-2 w-2 rounded-full ${open ? "bg-[#4ADE80]" : "bg-mirch"}`} />
      </span>
      {open ? (
        <span>
          Open<span className="max-[379px]:hidden"> now</span>
        </span>
      ) : (
        "Closed"
      )}
    </span>
  );
}

/** Hand-painted yellow stroke under the current page. */
function BrushLine() {
  return (
    <motion.svg layoutId="nav-brush" viewBox="0 0 100 12" preserveAspectRatio="none" className="absolute -bottom-0.5 left-2 right-2 h-[7px] text-haldi" aria-hidden transition={{ type: "spring", stiffness: 380, damping: 30 }}>
      <path d="M2 7.5C18 3.5 44 2 98 4.5l-1.5 4.2C62 6.8 33 7.6 3.5 11Z" fill="currentColor" />
    </motion.svg>
  );
}

export function Header() {
  const path = usePathname();
  const { count, ready, catalog } = useShop();
  const s = catalog.settings;
  const { hidden, scrolled, setHidden } = useScrollHeader();
  const ref = useRef<HTMLElement>(null);
  const overlay = path === "/" && !scrolled;
  const tel = `tel:${s.phone.replace(/\s/g, "")}`;

  // Sticky bars sit right under the header.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--hdr", hidden ? "0px" : `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hidden]);

  return (
    <>
      {!s.open && <div className="bg-ink px-4 py-2 text-center text-xs font-semibold text-cream">{s.closedMessage}</div>}
      {s.open && s.site.announcement && <div className="truncate bg-haldi px-4 py-1.5 text-center text-[0.6875rem] font-bold text-maroon sm:text-xs">{s.site.announcement}</div>}
      <header
        ref={ref}
        onFocusCapture={() => setHidden(false)}
        className={`sticky top-0 z-40 text-cream transition-transform duration-300 ease-out ${hidden ? "-translate-y-full" : "translate-y-0"} ${path === "/" ? "-mb-[3.9rem] sm:-mb-[4.6rem]" : ""}`}
      >
        {/* Solid maroon once scrolled; see-through over the home photo. */}
        <div aria-hidden className={`absolute inset-0 bg-maroon shadow-[0_10px_30px_-18px_rgba(0,0,0,0.7)] transition-opacity duration-300 ${overlay ? "opacity-0" : "opacity-100"}`} />
        <div aria-hidden className={`absolute inset-0 bg-gradient-to-b from-black/50 to-transparent transition-opacity duration-300 ${overlay ? "opacity-100" : "opacity-0"}`} />

        <div className="relative mx-auto flex h-[3.9rem] max-w-7xl xl:px-10 2xl:max-w-[86rem] items-center justify-between gap-3 px-4 sm:h-[4.6rem] sm:px-6">
          <Link href="/" aria-label="Chicken Hut home" className="group flex flex-col rounded-md outline-none focus-visible:ring-2 focus-visible:ring-haldi">
            <span className="transition-transform duration-300 group-hover:-rotate-2">
              <Wordmark size="sm" />
            </span>
            <span className="mt-0.5 hidden pl-1 font-serif text-[0.625rem] text-haldi sm:block">{s.site.tagline}</span>
          </Link>

          <nav className="hidden items-center md:flex" aria-label="Main">
            {links.map((l) => {
              const on = isOn(path, l.href);
              return (
                <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined} className={`relative px-3.5 py-2 font-display text-[0.9375rem] font-bold uppercase tracking-[0.05em] transition-colors lg:px-4 ${on ? "text-haldi" : "text-cream/75 hover:text-cream"}`}>
                  {l.label}
                  {on && <BrushLine />}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <OpenChip open={s.open} overlay={overlay} />
            <a href={tel} className={`hidden items-center gap-2 rounded-full px-3.5 py-2 text-sm font-bold transition-colors lg:flex ${overlay ? "bg-black/25 backdrop-blur hover:bg-black/40" : "hover:bg-cream/10"}`}>
              <Phone size={15} className="text-haldi" /> {s.phone}
            </a>
            <a href={tel} aria-label="Call Chicken Hut" className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors lg:hidden ${overlay ? "bg-black/25 backdrop-blur" : "bg-cream/10 hover:bg-cream/20"}`}>
              <Phone size={16} />
            </a>
            <Link href="/cart" className="relative hidden items-center gap-2 rounded-full bg-haldi py-2 pl-3.5 pr-4 text-sm font-extrabold text-maroon shadow-[0_6px_18px_-8px_rgba(242,193,46,0.9)] transition-transform hover:-translate-y-0.5 md:flex">
              <ShoppingBag size={16} /> Cart
              {ready && count > 0 && (
                <motion.span key={count} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-mirch px-1 text-[0.625rem] font-extrabold text-white ring-2 ring-maroon">
                  {count}
                </motion.span>
              )}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

/** Bottom tabs on phones. */
export function MobileNav() {
  const path = usePathname();
  const { count, ready } = useShop();
  if (path.startsWith("/order/")) return null;
  const tabs = [...links.slice(0, 3), { href: "/cart", label: "Cart", icon: ShoppingBag }];
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-ink/10 bg-white md:hidden" aria-label="Main">
      {tabs.map((t) => {
        const on = isOn(path, t.href);
        const Icon = t.icon;
        return (
          <Link key={t.href} href={t.href} className={`relative flex flex-col items-center gap-0.5 pb-2 pt-2.5 text-[0.625rem] font-bold ${on ? "text-maroon" : "text-ink/50"}`}>
            {on && <motion.span layoutId="tab-line" className="absolute top-0 h-[3px] w-10 rounded-b-full bg-maroon" />}
            <span className="relative">
              <Icon size={21} />
              {t.href === "/cart" && ready && count > 0 && (
                <motion.span key={count} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-mirch px-1 text-[0.5625rem] text-white">
                  {count}
                </motion.span>
              )}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** "n items · View cart" bar (phones: above the tabs; desktop: floating pill). */
export function CartBar() {
  const path = usePathname();
  const shop = useShop();
  const show = shop.ready && shop.count > 0 && !path.startsWith("/cart") && !path.startsWith("/order/");
  const bill = shop.bill("delivery");
  const s = shop.catalog.settings;
  const toFree = s.freeDeliveryAbove - bill.subtotal;
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="fixed inset-x-3 bottom-[4.6rem] z-30 md:bottom-6 md:left-auto md:right-6 md:w-96">
          <Link href="/cart" className="flex items-center justify-between rounded-2xl bg-maroon px-4 py-3 text-white shadow-[0_18px_40px_-16px_rgba(90,16,28,0.9)]">
            <span>
              <span className="block text-sm font-bold">
                {shop.count} item{shop.count > 1 ? "s" : ""} · {inr(bill.subtotal)}
              </span>
              <span className="block text-[0.6875rem] font-semibold text-haldi">{toFree > 0 ? `Add ${inr(toFree)} for free delivery` : "Free delivery unlocked 🎉"}</span>
            </span>
            <span className="flex items-center gap-1 text-sm font-bold">
              View cart <ChevronRight size={17} />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Footer() {
  const { catalog } = useShop();
  const s = catalog.settings;
  return (
    <footer className="mt-16 bg-maroon pb-28 text-cream/80 md:pb-10">
      <div className="mx-auto grid max-w-7xl xl:px-10 2xl:max-w-[86rem] gap-8 px-4 pt-10 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <span className="text-cream">
            <Wordmark size="md" />
          </span>
          <p className="mt-2 font-serif text-sm text-haldi">{s.site.tagline}</p>
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.14em]">Raw · Marinated · Delicious</p>
          <p className="mt-1 text-xs">Take away · Home delivery</p>
        </div>
        <div className="text-sm">
          <p className="font-display text-lg font-bold uppercase text-cream">Visit</p>
          <p className="mt-2 flex items-start gap-2">
            <MapPin size={15} className="mt-0.5 shrink-0" /> {s.address}
          </p>
          <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="mt-2 flex items-center gap-2 hover:text-cream">
            <Phone size={15} /> {s.phone}
          </a>
        </div>
        <div className="text-sm">
          <p className="font-display text-lg font-bold uppercase text-cream">Hours</p>
          <ul className="mt-2 space-y-1">
            {s.hours.map((h) => (
              <li key={h.label}>
                <b className="text-cream">{h.label}:</b> {h.time}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-8 flex max-w-7xl xl:px-10 2xl:max-w-[86rem] items-center justify-between gap-3 border-t border-cream/10 px-4 pt-5 text-[0.6875rem] sm:px-6">
        <span>© {new Date().getFullYear()} Chicken Hut. All rights reserved.</span>
        <LogoMark className="h-6 w-6 text-cream/40" />
      </div>
    </footer>
  );
}
