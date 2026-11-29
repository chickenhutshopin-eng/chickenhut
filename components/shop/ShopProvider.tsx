"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { needsPicker, picksKey } from "@/lib/options";
import { priceCart } from "@/lib/pricing";
import type { CartLine, Catalog, Cut, Dish } from "@/lib/types";
import { CutSheet, DishSheet } from "@/components/shop/Sheets";

/*
 * Shop state for the customer site: the menu/rates (refreshed quietly so
 * prices and sold-out items stay current), the cart (kept in this browser),
 * the portion / cut pickers, and small "added" toasts.
 */

const CART_KEY = "hut-cart-v2";
const ORDERS_KEY = "hut-orders-v1";

export type SavedOrder = { id: string; token: string; number: number; at: number; total: number };

type Ctx = {
  catalog: Catalog;
  lines: CartLine[];
  ready: boolean;
  count: number;
  add: (line: CartLine) => void;
  setQty: (index: number, qty: number) => void;
  qtyOf: (id: string) => number;
  removeOne: (id: string) => void;
  clear: () => void;
  bill: (mode: "delivery" | "pickup", coupon?: string | null) => ReturnType<typeof priceCart>;
  openDish: (d: Dish) => void;
  openCut: (c: Cut) => void;
  /** ADD from a list: opens the picker when there's a choice to make. */
  quickAdd: (item: Dish | Cut) => void;
  refresh: () => Promise<void>;
  toast: (msg: string) => void;
  saveOrder: (o: SavedOrder) => void;
  savedOrders: () => SavedOrder[];
};

const ShopCtx = createContext<Ctx | null>(null);
export const useShop = () => {
  const c = useContext(ShopCtx);
  if (!c) throw new Error("useShop outside ShopProvider");
  return c;
};

const isDish = (x: Dish | Cut): x is Dish => "price" in x;
const sameLine = (a: CartLine, b: CartLine) =>
  a.kind === b.kind && a.id === b.id && picksKey(a.picks) === picksKey(b.picks) && (a.kind === "dish" ? a.portion === (b as typeof a).portion : a.weight === (b as typeof a).weight);

export function ShopProvider({ initial, children }: { initial: Catalog; children: ReactNode }) {
  const [catalog, setCatalog] = useState(initial);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [sheet, setSheet] = useState<{ kind: "dish"; dish: Dish } | { kind: "cut"; cut: Cut } | null>(null);
  const [msg, setMsg] = useState("");
  const msgTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Load the saved cart after the first render (no hydration mismatch).
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
      if (Array.isArray(v)) setLines(v);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, ready]);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/catalog", { cache: "no-store" });
      if (r.ok) setCatalog(await r.json());
    } catch {}
  }, []);
  // Keep rates and availability fresh while the tab is open.
  useEffect(() => {
    const onFocus = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onFocus);
    const t = setInterval(refresh, 120_000);
    return () => {
      document.removeEventListener("visibilitychange", onFocus);
      clearInterval(t);
    };
  }, [refresh]);

  const toast = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMsg(""), 1800);
  }, []);

  const add = useCallback(
    (line: CartLine) => {
      setLines((ls) => {
        const i = ls.findIndex((l) => sameLine(l, line));
        if (i < 0) return [...ls, line];
        return ls.map((l, j) => (j === i ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l));
      });
      const item = line.kind === "dish" ? catalog.dishes.find((d) => d.id === line.id) : catalog.cuts.find((c) => c.id === line.id);
      toast(`${item?.name ?? "Item"} added`);
    },
    [catalog, toast],
  );

  const value = useMemo<Ctx>(
    () => ({
      catalog,
      lines,
      ready,
      count: lines.reduce((a, l) => a + l.qty, 0),
      add,
      setQty: (index, qty) => setLines((ls) => (qty <= 0 ? ls.filter((_, j) => j !== index) : ls.map((l, j) => (j === index ? { ...l, qty: Math.min(20, qty) } : l)))),
      qtyOf: (id) => lines.filter((l) => l.id === id).reduce((a, l) => a + l.qty, 0),
      removeOne: (id) =>
        setLines((ls) => {
          const i = ls.map((l) => l.id).lastIndexOf(id);
          if (i < 0) return ls;
          return ls.flatMap((l, j) => (j !== i ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []));
        }),
      clear: () => setLines([]),
      bill: (mode, coupon) => priceCart(lines, catalog, { mode, coupon }),
      openDish: (dish) => setSheet({ kind: "dish", dish }),
      openCut: (cut) => setSheet({ kind: "cut", cut }),
      quickAdd: (item) => {
        if (needsPicker(item)) setSheet(isDish(item) ? { kind: "dish", dish: item } : { kind: "cut", cut: item });
        else if (isDish(item)) add({ kind: "dish", id: item.id, portion: "full", qty: 1 });
        else add({ kind: "cut", id: item.id, weight: item.weights[0], qty: 1 });
      },
      refresh,
      toast,
      saveOrder: (o) => {
        try {
          const list: SavedOrder[] = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]");
          localStorage.setItem(ORDERS_KEY, JSON.stringify([o, ...list.filter((x) => x.id !== o.id)].slice(0, 30)));
        } catch {}
      },
      savedOrders: () => {
        try {
          const v = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]");
          return Array.isArray(v) ? v : [];
        } catch {
          return [];
        }
      },
    }),
    [catalog, lines, ready, add, refresh, toast],
  );

  return (
    <ShopCtx.Provider value={value}>
      {children}
      <AnimatePresence>
        {sheet?.kind === "dish" && (
          <DishSheet
            key="dish"
            dish={sheet.dish}
            onClose={() => setSheet(null)}
            onAdd={(portion, qty, picks) => {
              add({ kind: "dish", id: sheet.dish.id, portion, picks, qty });
              setSheet(null);
            }}
          />
        )}
        {sheet?.kind === "cut" && (
          <CutSheet
            key="cut"
            cut={sheet.cut}
            onClose={() => setSheet(null)}
            onAdd={(l) => {
              add({ kind: "cut", id: sheet.cut.id, ...l, qty: 1 });
              setSheet(null);
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {msg && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className="fixed inset-x-0 top-[calc(var(--hdr,3.9rem)+0.75rem)] z-[70] mx-auto flex w-fit max-w-[90vw] items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-cream shadow-xl"
          >
            <Check size={15} className="text-haldi" /> {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </ShopCtx.Provider>
  );
}
