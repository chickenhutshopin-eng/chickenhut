"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Drumstick, Flame, MapPin, ShieldCheck, Snowflake, Star } from "lucide-react";
import { Brush } from "@/components/brand";
import { Photo } from "@/components/shop/Photo";
import { CutRow, DishCard, RateBoard } from "@/components/shop/Items";
import { useShop } from "@/components/shop/ShopProvider";

const promiseIcons = [ShieldCheck, Drumstick, Snowflake, Clock];
const meatTabs = [
  { v: "chicken", label: "Chicken" },
  { v: "mutton", label: "Mutton" },
  { v: "fish", label: "Fish" },
  { v: "marinated", label: "Heat & eat" },
] as const;

export default function Home() {
  const { catalog } = useShop();
  const best = catalog.dishes.filter((d) => d.bestseller && d.available);
  const marinated = catalog.cuts.filter((c) => c.section === "marinated").slice(0, 3);
  const s = catalog.settings;
  const site = s.site;
  const on = site.sections;

  // Round tiles (2 rows × 3): menu categories first, then the meat sections, each pictured by its first item.
  const food = s.categories.flatMap((c) => {
    const d = catalog.dishes.find((x) => x.category === c && x.image) ?? catalog.dishes.find((x) => x.category === c);
    return d ? [{ label: c, href: `/menu#${encodeURIComponent(c)}`, img: d.image }] : [];
  });
  const meat = meatTabs.flatMap((t) => {
    const c = catalog.cuts.find((x) => x.section === t.v && x.image) ?? catalog.cuts.find((x) => x.section === t.v);
    return c ? [{ label: t.label, href: `/fresh-meat?s=${t.v}`, img: c.image }] : [];
  });
  // Only tiles with a photo; 3 menu categories + 3 meat sections when there are enough.
  const pics = <T extends { img: string }>(l: T[]) => l.filter((t) => t.img);
  const f = pics(food);
  const m = pics(meat);
  const quick = [...f.slice(0, Math.max(3, 6 - m.length)), ...m].slice(0, 6);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-maroon text-cream">
        <div className="absolute inset-0">
          <Photo src={site.heroImage} alt="" sizes="100vw" priority />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#8A1C2B_10%,rgba(138,28,43,0.75)_50%,rgba(138,28,43,0.25))] md:bg-[linear-gradient(100deg,#8A1C2B_0%,rgba(138,28,43,0.92)_40%,rgba(138,28,43,0.25)_75%,transparent)]" />
        </div>
        {site.badge && (
          <motion.svg
            viewBox="0 0 120 120"
            className="absolute right-3 top-[4.4rem] h-[3.6rem] w-[3.6rem] sm:right-6 sm:top-24 sm:h-20 sm:w-20 md:right-10 md:top-28 md:h-32 md:w-32"
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            aria-hidden
          >
            <defs>
              <path id="badge" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
            </defs>
            <circle cx="60" cy="60" r="58" fill="#F2C12E" />
            <text fill="#8A1C2B" style={{ fontSize: 11.5, letterSpacing: 2.6, fontFamily: "var(--font-display)", fontWeight: 800 }}>
              <textPath href="#badge">{site.badge} </textPath>
            </text>
          </motion.svg>
        )}
        <div className="relative mx-auto flex max-w-7xl xl:px-10 2xl:max-w-[86rem] flex-col justify-end px-4 pb-6 pt-[4.6rem] sm:px-6 sm:pb-10 sm:pt-28 md:pb-12 md:pt-[7.25rem]">
          {site.heroKicker && <Brush className="w-fit max-w-[calc(100%-4.5rem)] font-serif text-[0.6875rem] font-bold tracking-[0.04em] text-maroon min-[380px]:text-xs sm:max-w-none sm:text-base">{site.heroKicker}</Brush>}
          <h1 className="mt-3 max-w-xl font-display text-[clamp(1.7rem,8.4vw,2.4rem)] font-black uppercase leading-[0.92] sm:mt-4 sm:text-6xl md:max-w-none md:text-[clamp(2.6rem,min(4.4vw,8.5svh),5.5rem)]">
            {site.heroTitle}
            {site.heroHighlight && (
              <>
                <br />
                <span className="text-haldi">{site.heroHighlight}</span>
              </>
            )}
          </h1>
          {site.heroText && <p className="mt-2.5 line-clamp-2 max-w-md text-[0.8125rem] leading-snug text-cream/85 sm:mt-4 sm:line-clamp-none sm:text-base sm:leading-relaxed md:line-clamp-2 md:max-w-xl">{site.heroText}</p>}
          {/* Side by side on phones so the category row stays on the first screen. */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-6 sm:flex sm:flex-wrap sm:gap-3">
            <Link
              href="/menu"
              className="flex items-center justify-center gap-1.5 rounded-full bg-haldi px-3 py-2.5 font-display text-xs font-extrabold uppercase tracking-[0.04em] text-maroon transition-transform hover:scale-105 sm:gap-2 sm:px-6 sm:py-3 sm:text-sm"
            >
              <Flame size={15} /> Order food
            </Link>
            <Link
              href="/fresh-meat"
              className="flex items-center justify-center gap-1.5 rounded-full border border-cream/50 px-3 py-2.5 font-display text-xs font-extrabold uppercase tracking-[0.04em] transition-colors hover:bg-cream/10 sm:gap-2 sm:px-6 sm:py-3 sm:text-sm"
            >
              <Snowflake size={15} /> Fresh meat
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl xl:px-10 2xl:max-w-[86rem] px-4 sm:px-6">
        {/* Quick categories */}
        {on.categories && quick.length > 0 && (
          <section className="mt-4 sm:mt-7">
            <p className="text-center text-[0.6875rem] font-bold uppercase tracking-[0.24em] text-muted">What&apos;s on your mind?</p>
            <div className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 sm:flex sm:justify-center sm:gap-8">
              {quick.map((q) => (
                <Link key={q.label} href={q.href} className="group flex flex-col items-center gap-1.5 sm:gap-2">
                  <span className="relative h-[4.5rem] w-[4.5rem] overflow-hidden rounded-full shadow-md ring-2 ring-white transition-transform group-hover:-translate-y-1 sm:h-24 sm:w-24">
                    <Photo src={q.img} alt="" sizes="100px" />
                  </span>
                  <span className="w-full truncate text-center text-xs font-semibold sm:text-sm">{q.label}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Rates */}
        {on.rates && (
          <section className="mt-7 sm:mt-10">
            <RateBoard />
          </section>
        )}

        {/* Bestsellers */}
        {on.bestsellers && best.length > 0 && (
          <section className="mt-9 sm:mt-12">
            <div className="flex items-end justify-between">
              <h2 className="font-display text-3xl font-black uppercase leading-none sm:text-4xl">Bestsellers</h2>
              <Link href="/menu" className="flex items-center gap-1 text-sm font-bold text-maroon">
                Full menu <ArrowRight size={15} />
              </Link>
            </div>
            <div className="no-scrollbar -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-12 sm:-mx-6 sm:gap-4 sm:px-6">
              {best.map((d) => (
                <DishCard key={d.id} d={d} />
              ))}
            </div>
          </section>
        )}

        {/* Heat & eat */}
        {on.heatEat && marinated.length > 0 && (
          <section className="mt-9 sm:mt-12 grid gap-6 rounded-3xl bg-white p-5 ring-1 ring-ink/5 md:grid-cols-[1fr_1.4fr] md:p-8">
            <div className="flex flex-col">
              <Brush className="w-fit font-serif text-sm font-bold text-mirch">HEAT AND EAT / FRY</Brush>
              <h2 className="mt-3 font-display text-3xl font-black uppercase leading-none">Marinated by us. Ready in 12 minutes.</h2>
              <p className="mt-3 text-sm text-muted">Seekh, aachari and shaami kebabs marinated in-house every morning. Grill, air-fry or pan-fry at home.</p>
              <Link href="/fresh-meat?s=marinated" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-maroon px-5 py-2.5 text-sm font-bold text-cream">
                See all <ArrowRight size={15} />
              </Link>
              {/* Desktop: a photo fills the space beside the list. */}
              {site.heatEatImage && (
                <div className="relative mt-6 hidden min-h-[13rem] flex-1 overflow-hidden rounded-2xl md:block">
                  <Photo src={site.heatEatImage} alt="Kebabs on the grill" sizes="(max-width: 1280px) 40vw, 560px" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                  <span className="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-full bg-haldi px-3.5 py-1.5 font-display text-xs font-extrabold uppercase tracking-[0.05em] text-maroon shadow-lg">
                    <Flame size={13} /> Ready in 12 min
                  </span>
                </div>
              )}
            </div>
            <ul>
              {marinated.map((c) => (
                <CutRow key={c.id} c={c} />
              ))}
            </ul>
          </section>
        )}

        {/* Promise */}
        {on.promise && site.promises.length > 0 && (
          <section className="mt-9 sm:mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
            {site.promises.map((p, i) => {
              const Icon = promiseIcons[i % promiseIcons.length];
              return (
                <div key={p.title} className="rounded-2xl bg-blush p-4">
                  <Icon size={22} className="text-maroon" />
                  <p className="mt-2 font-display text-lg font-black uppercase leading-tight">{p.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{p.text}</p>
                </div>
              );
            })}
          </section>
        )}

        {/* Story photo + reviews */}
        {(on.story || (on.reviews && site.reviews.length > 0)) && (
          <section className={`mt-9 sm:mt-12 grid gap-4 ${on.story && on.reviews && site.reviews.length ? "md:grid-cols-[1.2fr_1fr]" : ""}`}>
            {on.story && (
              <div className="relative min-h-[16rem] overflow-hidden rounded-3xl">
                <Photo src={site.storyImage} alt="" sizes="(max-width: 768px) 100vw, 600px" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <p className="font-display text-3xl font-black uppercase leading-none">
                    {site.storyTitle}
                    {site.storyHighlight && (
                      <>
                        <br />
                        <span className="text-haldi">{site.storyHighlight}</span>
                      </>
                    )}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs opacity-85">
                    <MapPin size={13} /> {s.address}
                  </p>
                </div>
              </div>
            )}
            {on.reviews && site.reviews.length > 0 && (
              <div className="space-y-3">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span className="flex">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star key={i} size={15} className="fill-haldi text-haldi" />
                    ))}
                  </span>
                  Loved by the neighbourhood
                </p>
                {site.reviews.map((r) => (
                  <div key={r.name} className="rounded-2xl bg-white p-4 ring-1 ring-ink/5">
                    <p className="text-sm leading-relaxed">&ldquo;{r.text}&rdquo;</p>
                    <p className="mt-2 text-xs font-bold uppercase tracking-[0.12em] text-muted">{r.name}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
