# Chicken Hut

Website and shop admin for **Chicken Hut**: fresh chicken and mutton, ready-to-cook marinated kebabs, and the restaurant menu. Customers order for home delivery or take away. The shop runs everything from `/admin`.

Built with Next.js 15 (App Router), React 19, Tailwind and MongoDB.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3200
```

- With no `MONGODB_URI`, data is kept in `.data/store.json`, which is fine for trying things out.
- The starting menu (from the shop's flyer) loads automatically the first time.
- Admin: http://localhost:3200/admin. The password is `ADMIN_PASSWORD` in `.env.local`.

## What's inside

**Customer site**
- **Home:** today's meat rates, bestsellers and the "Heat & eat" range.
- **Menu:** search, filters and categories. Dishes come as half or full plates.
- **Fresh meat:** chicken, mutton and marinated items. Customers choose weight, piece size and skin on or off.
- **Cart:**
  - delivery or take away, time slots
  - coupons
  - GST on cooked food, chilled-packing fee, free delivery above a set amount
- **Payment:** online (Razorpay) or cash on delivery.
- **Order page:** live status, plus call and WhatsApp buttons. "My orders" keeps orders placed on that phone (no account needed).

**Admin (`/admin`)**
- **Overview:** open/close the shop with one switch, today's sales, a 7-day chart and top sellers.
- **Orders:**
  - live list that refreshes every 10 s and chimes on new orders
  - one-tap status updates, cancel, "cash received"
  - printable slip (80 mm receipt printers)
- **Meat & rates:** update today's per-kg rates and stock in one go. The site shows ▲/▼ against yesterday. Add or edit cuts and marinated items.
- **Menu:** add or edit dishes, prices, photos, bestsellers and in/out of stock.
- **Options on any item:** skin, piece size, cleaning, spice level, add-ons. Each one can be:
  - "pick one" or "pick any", required or optional
  - priced extra (per kg for meat, per plate for dishes)
  - switched off per choice, hidden as a group, or removed completely
- **Website:** announcement strip, tagline, banner photo and text, spinning badge, shop photo, promises, reviews, and an on/off switch for each home-page section.
- **Settings:**
  - contact details, hours, delivery and pickup, fees, minimum order, GST
  - time slots, categories, cash on delivery, coupons
  - option templates
  - **Test connections:** checks the database, Razorpay and Cloudinary keys

**Safety**
- Prices are always recalculated on the server. Nothing the browser sends can change what an order costs.
- The admin login uses a signed, httpOnly cookie.
- Admin changes are only accepted from this site.
- Logins are rate-limited.
- Customer order links carry a secret token.

## The menu data

The full menu and raw counter are in `data/menu.json` (from the shop's printed menu and flyer). Raw-meat rates there are estimates: update them in **Admin → Meat & rates**.

- A new, empty database gets this menu automatically on first run.
- To reload it into an existing database: `node scripts/load-menu.mjs` (shows what would change), then `node scripts/load-menu.mjs --yes`.
- The loader replaces dishes and raw items, updates phone, address, hours, categories and time slots, and keeps orders, coupons, website content and receipt settings. A backup goes to `.data/backups/` first.

Once the shop is running, edit the menu in Admin instead of this file.

## Deploy on Vercel

1. Push this folder to its own GitHub repo, then import it in Vercel (framework: Next.js).
2. Add these environment variables in **Settings → Environment Variables**:

| Variable | Value |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string. **Required.** Vercel can't store files. |
| `MONGODB_DB` | `chickenhut` |
| `ADMIN_PASSWORD` | The shop's admin password (make it strong) |
| `SESSION_SECRET` | A random string of 32+ characters |
| `NEXT_PUBLIC_SITE_URL` | e.g. `https://chickenhut.in` |
| `CLOUDINARY_URL` | From Cloudinary → API Keys (`cloudinary://KEY:SECRET@CLOUD`). Or use `CLOUDINARY_CLOUD_NAME` + `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` |
| `CLOUDINARY_FOLDER` | Optional. Cloudinary folder for uploads (default `chicken-hut`) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | When you're ready for real payments (see below) |

3. In Atlas → Network Access, allow Vercel to connect (`0.0.0.0/0` is the simple option).
4. Deploy, open `/admin`, and check the menu, rates and settings.

## Turning on real payments (Razorpay)

Until Razorpay keys are set, customers see a **test payment screen** and no money is taken.

1. In the Razorpay dashboard, go to **Settings → API Keys** and generate keys.
2. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in Vercel, then redeploy.
3. Recommended: in **Webhooks**, add `https://<your-domain>/api/pay/webhook` with the event `payment.captured`. Set a secret, then add the same secret as `RAZORPAY_WEBHOOK_SECRET`. This confirms payments even if the customer closes the tab.

With keys set:
- The test payment screen switches itself off.
- Payments are confirmed with Razorpay's signature check.

Admin → Settings shows which mode is active. Refunds for cancelled paid orders are done from the Razorpay dashboard.

## Photos

With Cloudinary keys set, tap **Upload photo** in any editor (works from a phone camera roll).
- Big photos are shrunk in the browser first.
- They upload straight to Cloudinary into the `chicken-hut` folder, so the secret never leaves the server.

Without keys, use **Paste link** with an Unsplash, Pexels or Cloudinary link.
