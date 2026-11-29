/*
 * The starting menu, loaded into an empty database on first run. Everything
 * here can be changed from the admin dashboard afterwards. The raw cuts and
 * the "Heat & eat" range follow the shop's flyer; prices are placeholders.
 */

import { starterTemplates } from "@/lib/options";
import menu from "@/data/menu.json";
import type { Cut, Dish, Settings } from "@/lib/types";

const u = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

export const photos = {
  spread: u("1617692855027-33b14f061079", 1600),
  butterChicken: u("1742599361539-f096753d1100"),
  chickenCurry: u("1708782344490-9026aaa5eec7"),
  biryani: u("1589302168068-964664d93dc0"),
  legBiryani: u("1775039983787-3fe9b416c545"),
  muttonCurry: u("1606843046080-45bf7a23c39f"),
  rara: u("1565557623262-b51c2513a641"),
  tikkaHang: u("1781332146555-5507a0fc9bc9"),
  skewers: u("1705359573325-f2006d5e459f"),
  grill: u("1626323109252-0adb3b46692b"),
  grillPlate: u("1626323109697-df55d20f06a8"),
  thali: u("1705174427925-744646e72117"),
  handis: u("1631515242808-497c3fbd3972"),
  tandoorFire: u("1792582427557-14fa39dbe877", 1400),
  hall: u("1756831567129-a7f9e6ecb436", 1200),
  rawWhole: u("1587593810167-a84920ea0781"),
  rawBreast: u("1682991136736-a2b44623eeba"),
  rawMutton: u("1717980651515-7796a793002f"),
  counter: u("1768962286432-cf190fecb2e2", 1200),
  charcoal: u("1599487488170-d11ec9c172f0", 1200),
};

// The real menu and raw counter live in data/menu.json (also loaded into
// MongoDB by scripts/load-menu.mjs). Raw-meat rates there are estimates.
export const seedDishes = menu.dishes as Dish[];
export const seedCuts = menu.cuts as Cut[];
const shop = menu.settings;

export const seedSettings: Settings = {
  open: true,
  closedMessage: shop.closedMessage,
  phone: shop.phone,
  whatsapp: shop.whatsapp,
  address: shop.address,
  hours: shop.hours,
  categories: shop.categories,
  deliveryEnabled: true,
  pickupEnabled: true,
  deliveryFee: 40,
  freeDeliveryAbove: 799,
  minOrder: 199,
  packingFee: 20,
  foodTaxPercent: 5,
  slots: shop.slots,
  coupons: [{ code: "HUT100", type: "flat", value: 100, minOrder: 599, maxDiscount: 100, active: true }],
  codEnabled: true,
  optionTemplates: starterTemplates,
  site: {
    announcement: "Free delivery on orders above ₹799 · Fresh stock every morning",
    tagline: "The Best Bite In Every Piece",
    heroKicker: "RAW / MARINATION / DELICIOUS",
    heroTitle: "Fresh at the counter.",
    heroHighlight: "Hot off the tandoor.",
    heroText: "Chicken and mutton cut to order, ready-to-cook marinated kebabs, and the tandoori the whole market queues for. Take away or home delivery.",
    heroImage: photos.spread,
    badge: "HALAL • CUT FRESH • NEVER FROZEN •",
    heatEatImage: photos.charcoal,
    storyTitle: "Hot tandoor every day.",
    storyHighlight: "Fresh counter every morning.",
    storyImage: photos.tandoorFire,
    promises: [
      { title: "100% halal", text: "Certified, cleaned three times." },
      { title: "Cut on order", text: "Nothing sits pre-cut." },
      { title: "Never frozen", text: "Fresh stock every morning." },
      { title: "Daily rates", text: "Today's price, shown upfront." },
    ],
    reviews: [
      { name: "Rohit S.", text: "Curry cut is exactly the size I ask for, every single time. And the tandoori is unreal." },
      { name: "Ayesha K.", text: "Ordered 1 kg mutton and biryani for Sunday lunch in one go. Both came together, mutton still chilled." },
      { name: "Gurpreet", text: "Rates are on the website every morning, so no surprises. Best shop in the market." },
    ],
    sections: { categories: true, rates: true, bestsellers: true, heatEat: true, promise: true, story: true, reviews: true },
  },
  receipt: {
    businessName: "Chicken Hut",
    legalName: "",
    address: "",
    phone: shop.receiptPhone,
    gstin: "",
    fssai: "",
    billPrefix: "CH-",
    gstSplit: true,
    sacCode: "996331",
    footer: "Thank you! The Best Bite In Every Piece.",
    paper: "80mm",
    autoPrint: true,
    customerCopy: true,
  },
  ratesUpdatedAt: 0,
};
