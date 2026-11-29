/*
 * DATA STORE — SERVER ONLY.
 * MongoDB when MONGODB_URI is set (required on Vercel). Without it, local
 * development keeps everything in .data/store.json so the site runs with no
 * setup. The first read of an empty store loads the starting menu (lib/seed).
 */

import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { MongoClient, type Db } from "mongodb";
import { upgradeCut, upgradeDish } from "@/lib/options";
import { seedCuts, seedDishes, seedSettings } from "@/lib/seed";
import type { Catalog, Cut, Dish, Order, OrderStatus, Payment, Settings } from "@/lib/types";

export type HistoryEntry = Order["history"][number];
export type OrderUpdate = {
  set?: Partial<Omit<Order, "id" | "token" | "number" | "createdAt" | "history">>;
  push?: HistoryEntry;
  /** Only update while the order is in one of these states. */
  ifStatus?: OrderStatus[];
  ifPayment?: Payment["status"][];
};

interface Store {
  getCatalog(): Promise<Catalog>;
  saveDish(d: Dish): Promise<void>;
  deleteDish(id: string): Promise<void>;
  saveCut(c: Cut): Promise<void>;
  deleteCut(id: string): Promise<void>;
  saveSettings(s: Settings): Promise<void>;
  nextOrderNumber(): Promise<number>;
  insertOrder(o: Order): Promise<void>;
  getOrder(id: string): Promise<Order | null>;
  listOrders(q: { since?: number; limit?: number }): Promise<Order[]>;
  updateOrder(id: string, u: OrderUpdate): Promise<Order | null>;
}

/** Older settings documents get any fields added since. */
const withDefaults = (s: Partial<Settings> | null | undefined): Settings => ({
  ...seedSettings,
  ...(s ?? {}),
  site: { ...seedSettings.site, ...(s?.site ?? {}), sections: { ...seedSettings.site.sections, ...(s?.site?.sections ?? {}) } },
  receipt: { ...seedSettings.receipt, ...(s?.receipt ?? {}) },
});
const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;

/* ───────── MongoDB ───────── */

type MongoCache = { client?: MongoClient; db?: Promise<Db>; seeded?: Promise<void> };
const g = globalThis as unknown as { __hutMongo?: MongoCache };
const mc = (g.__hutMongo ??= {});

async function mdb(): Promise<Db> {
  if (!mc.db) {
    mc.client = new MongoClient(process.env.MONGODB_URI!, { maxPoolSize: 5 });
    mc.db = mc.client.connect().then(async (c) => {
      const db = c.db(process.env.MONGODB_DB || "chickenhut");
      await Promise.all([
        db.collection("orders").createIndex({ createdAt: -1 }),
        db.collection("orders").createIndex({ number: 1 }, { unique: true }),
      ]);
      return db;
    });
    mc.db.catch(() => (mc.db = undefined));
  }
  return mc.db;
}

const strip = <T>(d: (T & { _id?: unknown }) | null): T | null => {
  if (!d) return null;
  const { _id, ...rest } = d as T & { _id?: unknown };
  void _id;
  return rest as T;
};

const mongoStore: Store = {
  async getCatalog() {
    const db = await mdb();
    // First run: load the starting menu (once).
    mc.seeded ??= (async () => {
      const s = await db.collection("settings").findOne({ _id: "main" as never });
      if (s) return;
      await Promise.all([
        db.collection("dishes").insertMany(seedDishes.map((d) => ({ _id: d.id, ...d })) as never[]),
        db.collection("cuts").insertMany(seedCuts.map((c) => ({ _id: c.id, ...c })) as never[]),
        db.collection("settings").insertOne({ _id: "main", ...seedSettings, ratesUpdatedAt: Date.now() } as never),
      ]);
    })().catch((e) => {
      mc.seeded = undefined;
      throw e;
    });
    await mc.seeded;
    const [dishes, cuts, settings] = await Promise.all([
      db.collection("dishes").find().toArray(),
      db.collection("cuts").find().toArray(),
      db.collection("settings").findOne({ _id: "main" as never }),
    ]);
    return {
      dishes: dishes.map((d) => upgradeDish(strip<Dish>(d as never)!)).sort(bySort),
      cuts: cuts.map((c) => upgradeCut(strip<Cut>(c as never)!)).sort(bySort),
      settings: withDefaults(strip<Settings>(settings as never)),
    };
  },
  async saveDish(d) {
    await (await mdb()).collection("dishes").replaceOne({ _id: d.id as never }, d, { upsert: true });
  },
  async deleteDish(id) {
    await (await mdb()).collection("dishes").deleteOne({ _id: id as never });
  },
  async saveCut(c) {
    await (await mdb()).collection("cuts").replaceOne({ _id: c.id as never }, c, { upsert: true });
  },
  async deleteCut(id) {
    await (await mdb()).collection("cuts").deleteOne({ _id: id as never });
  },
  async saveSettings(s) {
    await (await mdb()).collection("settings").replaceOne({ _id: "main" as never }, s, { upsert: true });
  },
  async nextOrderNumber() {
    const r = await (await mdb()).collection("counters").findOneAndUpdate({ _id: "order" as never }, { $inc: { n: 1 } }, { upsert: true, returnDocument: "after" });
    return 1000 + ((r?.n as number) ?? 1);
  },
  async insertOrder(o) {
    await (await mdb()).collection("orders").insertOne({ _id: o.id, ...o } as never);
  },
  async getOrder(id) {
    return strip<Order>((await (await mdb()).collection("orders").findOne({ _id: id as never })) as never);
  },
  async listOrders({ since, limit = 200 }) {
    const rows = await (await mdb())
      .collection("orders")
      .find(since ? { createdAt: { $gte: since } } : {})
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
    return rows.map((r) => strip<Order>(r as never)!);
  },
  async updateOrder(id, u) {
    const filter: Record<string, unknown> = { _id: id };
    if (u.ifStatus) filter.status = { $in: u.ifStatus };
    if (u.ifPayment) filter["payment.status"] = { $in: u.ifPayment };
    const set: Record<string, unknown> = { updatedAt: Date.now() };
    for (const [k, v] of Object.entries(u.set ?? {})) {
      // Payment is merged field by field so partial updates don't wipe it.
      if (k === "payment" && v && typeof v === "object") for (const [pk, pv] of Object.entries(v)) set[`payment.${pk}`] = pv;
      else set[k] = v;
    }
    const r = await (await mdb())
      .collection("orders")
      .findOneAndUpdate(filter as never, { $set: set, ...(u.push ? { $push: { history: u.push } } : {}) } as never, { returnDocument: "after" });
    return strip<Order>(r as never);
  },
};

/* ───────── Local JSON file (development only) ───────── */

type FileData = { dishes: Dish[]; cuts: Cut[]; settings: Settings; orders: Order[]; counter: number };
const FILE = path.join(process.cwd(), ".data", "store.json");
let chain: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<FileData> {
  try {
    const d = JSON.parse(await fs.readFile(FILE, "utf8")) as FileData;
    return { ...d, dishes: d.dishes.map(upgradeDish), cuts: d.cuts.map(upgradeCut), settings: withDefaults(d.settings) };
  } catch {
    return { dishes: seedDishes, cuts: seedCuts, settings: { ...seedSettings, ratesUpdatedAt: Date.now() }, orders: [], counter: 0 };
  }
}
/** Run one change at a time and write the file atomically. */
function withFile<T>(fn: (d: FileData) => T | Promise<T>, write = false): Promise<T> {
  const run = chain.then(async () => {
    const d = await readFile();
    const out = await fn(d);
    if (write) {
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(`${FILE}.tmp`, JSON.stringify(d, null, 1));
      await fs.rename(`${FILE}.tmp`, FILE);
    }
    return out;
  });
  chain = run.catch(() => undefined);
  return run;
}
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const fileStore: Store = {
  getCatalog: () => withFile((d) => clone({ dishes: [...d.dishes].sort(bySort), cuts: [...d.cuts].sort(bySort), settings: d.settings })),
  saveDish: (x) => withFile((d) => void (d.dishes = [...d.dishes.filter((y) => y.id !== x.id), x]), true),
  deleteDish: (id) => withFile((d) => void (d.dishes = d.dishes.filter((y) => y.id !== id)), true),
  saveCut: (x) => withFile((d) => void (d.cuts = [...d.cuts.filter((y) => y.id !== x.id), x]), true),
  deleteCut: (id) => withFile((d) => void (d.cuts = d.cuts.filter((y) => y.id !== id)), true),
  saveSettings: (s) => withFile((d) => void (d.settings = s), true),
  nextOrderNumber: () => withFile((d) => 1000 + ++d.counter, true),
  insertOrder: (o) => withFile((d) => void d.orders.push(o), true),
  getOrder: (id) => withFile((d) => clone(d.orders.find((o) => o.id === id) ?? null)),
  listOrders: ({ since, limit = 200 }) =>
    withFile((d) =>
      clone(
        d.orders
          .filter((o) => !since || o.createdAt >= since)
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, limit),
      ),
    ),
  updateOrder: (id, u) =>
    withFile((d) => {
      const o = d.orders.find((x) => x.id === id);
      if (!o) return null;
      if (u.ifStatus && !u.ifStatus.includes(o.status)) return null;
      if (u.ifPayment && !u.ifPayment.includes(o.payment.status)) return null;
      const { payment, ...rest } = u.set ?? {};
      Object.assign(o, rest, { updatedAt: Date.now() });
      if (payment) o.payment = { ...o.payment, ...payment };
      if (u.push) o.history.push(u.push);
      return clone(o);
    }, true),
};

export function store(): Store {
  if (process.env.MONGODB_URI) return mongoStore;
  if (process.env.VERCEL) throw new Error("MONGODB_URI is not set. Add it in Vercel → Settings → Environment Variables.");
  return fileStore;
}
