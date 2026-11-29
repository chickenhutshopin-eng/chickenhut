/*
 * Load data/menu.json (the shop's full menu + raw counter) into MongoDB.
 *
 *   node scripts/load-menu.mjs          → dry run: shows what would change
 *   node scripts/load-menu.mjs --yes    → backs up, then writes
 *
 * Replaces the dishes and raw-meat items, and updates the shop's phone,
 * address, hours, categories and time slots. Orders, coupons, website
 * content and receipt settings are left as they are. A backup of what was
 * there goes to .data/backups/ (git-ignored) first.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const write = process.argv.includes("--yes");

// Read MONGODB_URI / MONGODB_DB from the environment or .env.local.
const env = { ...process.env };
const envFile = path.join(root, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
    if (m && !env[m[1]]) env[m[1]] = m[2];
  }
}
if (!env.MONGODB_URI) {
  console.error("MONGODB_URI is not set (in .env.local or the environment).");
  process.exit(1);
}

const menu = JSON.parse(fs.readFileSync(path.join(root, "data", "menu.json"), "utf8"));
const client = await new MongoClient(env.MONGODB_URI).connect();
const db = client.db(env.MONGODB_DB || "chickenhut");

try {
  const [dishes, cuts, settings, orders] = await Promise.all([
    db.collection("dishes").find().toArray(),
    db.collection("cuts").find().toArray(),
    db.collection("settings").findOne({ _id: "main" }),
    db.collection("orders").countDocuments(),
  ]);
  console.log(`Database "${db.databaseName}" now: ${dishes.length} dishes, ${cuts.length} raw items, ${orders} orders.`);
  console.log(`Will load: ${menu.dishes.length} dishes, ${menu.cuts.length} raw items, and update shop details (orders untouched).`);
  if (!write) {
    console.log("\nDry run only. Run again with --yes to write.");
    process.exit(0);
  }

  // 1. Backup
  const dir = path.join(root, ".data", "backups");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `menu-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify({ dishes, cuts, settings }, null, 1));
  console.log(`Backup saved: ${path.relative(root, file)}`);

  // 2. Replace dishes and raw items
  const now = Date.now();
  await db.collection("dishes").deleteMany({});
  await db.collection("dishes").insertMany(menu.dishes.map((d) => ({ _id: d.id, ...d })));
  await db.collection("cuts").deleteMany({});
  await db.collection("cuts").insertMany(menu.cuts.map((c) => ({ _id: c.id, ...c })));

  // 3. Shop details (everything else in settings stays)
  const s = menu.settings;
  await db.collection("settings").updateOne(
    { _id: "main" },
    {
      $set: {
        phone: s.phone,
        whatsapp: s.whatsapp,
        address: s.address,
        hours: s.hours,
        closedMessage: s.closedMessage,
        categories: s.categories,
        slots: s.slots,
        "receipt.phone": s.receiptPhone,
        ratesUpdatedAt: now,
      },
    },
    { upsert: true },
  );
  console.log(`Done: ${menu.dishes.length} dishes and ${menu.cuts.length} raw items loaded.`);
} finally {
  await client.close();
}
