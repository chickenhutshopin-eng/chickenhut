/*
 * The starting menu, loaded into an empty database on first run. Everything
 * here can be changed from the admin dashboard afterwards. The raw cuts and
 * the "Heat & eat" range follow the shop's flyer; prices are placeholders.
 */

import { choice, group, starterTemplates } from "@/lib/options";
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

const dish = (d: Omit<Dish, "available" | "sort" | "options">, sort: number, options: Dish["options"] = []): Dish => ({ ...d, options, available: true, sort });
const spice = group("Spice level", [choice("Mild"), choice("Regular"), choice("Extra hot")], { def: "regular" });
const sides = (...x: [string, number][]) => group("Add on", x.map(([l, p]) => choice(l, p)), { type: "many", required: false });
export const seedDishes: Dish[] = [
  dish({ id: "tandoori-chicken", name: "Hut Special Tandoori", category: "Tandoor", description: "Overnight dahi-masala, charred in the tandoor. Served with onion and mint chutney.", priceHalf: 240, price: 440, spice: 2, meat: "chicken", image: photos.spread, bestseller: true }, 1, [spice, sides(["Extra mint chutney", 20], ["Butter naan", 50])]),
  dish({ id: "tikka-platter", name: "Malai & Lal Tikka Platter", category: "Tandoor", description: "Two tikkas on one plate: one creamy, one fiery.", priceHalf: 260, price: 480, spice: 1, meat: "chicken", image: photos.tikkaHang, bestseller: false }, 2),
  dish({ id: "seekh-kebab", name: "Chicken Seekh Kebab (Special)", category: "Tandoor", description: "Hand-minced at our own counter, straight off the skewer.", priceHalf: 200, price: 380, spice: 2, meat: "chicken", image: photos.skewers, bestseller: true }, 3),
  dish({ id: "afghani-chicken", name: "Afghani Chicken", category: "Tandoor", description: "Cashew, cream and crushed black pepper.", priceHalf: 250, price: 460, spice: 0, meat: "chicken", image: photos.grillPlate, bestseller: false }, 4),
  dish({ id: "butter-chicken", name: "Butter Chicken", category: "Curries", description: "Tandoor-smoked chicken finished in a buttery makhani gravy.", priceHalf: 260, price: 480, spice: 1, meat: "chicken", image: photos.butterChicken, bestseller: true }, 5, [group("Chicken", [choice("With bone"), choice("Boneless", 40)]), sides(["Butter naan", 50], ["Jeera rice", 90])]),
  dish({ id: "desi-chicken-curry", name: "Desi Chicken Curry", category: "Curries", description: "Thin, homestyle gravy. Best with rice.", priceHalf: 220, price: 400, spice: 2, meat: "chicken", image: photos.chickenCurry, bestseller: false }, 6),
  dish({ id: "mutton-rara", name: "Mutton Rara", category: "Curries", description: "Bone-in mutton cooked with its own keema.", priceHalf: 320, price: 600, spice: 2, meat: "mutton", image: photos.rara, bestseller: false }, 7),
  dish({ id: "dhaba-mutton", name: "Dhaba Mutton Curry", category: "Curries", description: "Slow-cooked for 3 hours in an onion-tomato bhuna.", priceHalf: 300, price: 560, spice: 3, meat: "mutton", image: photos.muttonCurry, bestseller: false }, 8),
  dish({ id: "chicken-biryani", name: "Chicken Dum Biryani", category: "Biryani", description: "Sealed handi. Two leg pieces in every full plate.", priceHalf: 220, price: 380, spice: 1, meat: "chicken", image: photos.biryani, bestseller: true }, 9, [sides(["Raita", 30], ["Extra leg piece", 90], ["Salan", 30])]),
  dish({ id: "mutton-biryani", name: "Mutton Biryani", category: "Biryani", description: "Gosht cooked with the rice, not on it.", priceHalf: 300, price: 540, spice: 1, meat: "mutton", image: photos.legBiryani, bestseller: true }, 10, [sides(["Raita", 30], ["Extra gosht", 140])]),
  dish({ id: "tikka-roll", name: "Chicken Tikka Roll", category: "Rolls & more", description: "Rumali roti, onions, green chutney.", priceHalf: null, price: 160, spice: 1, meat: "chicken", image: photos.tikkaHang, bestseller: false }, 11),
  dish({ id: "hut-thali", name: "Hut Thali", category: "Rolls & more", description: "Chicken curry, dal, rice, 2 rotis and salad. Lunch only.", priceHalf: null, price: 280, spice: 1, meat: "chicken", image: photos.thali, bestseller: false }, 12),
];

type CutIn = Omit<Cut, "available" | "sort" | "prevRate" | "options"> & { sizes: string[]; skinOption: boolean };
const cut = ({ sizes, skinOption, ...c }: CutIn, sort: number): Cut => ({
  ...c,
  options: [
    ...(sizes.length ? [group(sizes.includes("Fine") ? "Mince" : sizes.includes("Cubes") ? "Cut into" : "Piece size", sizes.map((x) => choice(x)), { id: "size", def: sizes.includes("Medium") ? "medium" : undefined })] : []),
    ...(skinOption ? [group("Skin", [choice("Skinless"), choice("With skin")], { id: "skin" })] : []),
  ],
  prevRate: c.rate,
  available: true,
  sort,
});
const W = [0.5, 1, 1.5, 2];
export const seedCuts: Cut[] = [
  cut({ id: "chicken-curry-cut", name: "Chicken Curry Cut", section: "chicken", rate: 260, description: "With bone, 12–14 pieces a kg.", image: photos.rawWhole, weights: W, sizes: ["Small", "Medium", "Large"], skinOption: true, bestFor: "Curries, biryani, handi" }, 1),
  cut({ id: "chicken-thigh-boneless", name: "Chicken Thigh Boneless", section: "chicken", rate: 420, description: "Juicy thigh meat, trimmed.", image: photos.rawBreast, weights: W, sizes: ["Cubes", "Strips", "Whole"], skinOption: false, bestFor: "Tikka, kebabs, grills" }, 2),
  cut({ id: "chicken-breast-boneless", name: "Chicken Breast Boneless", section: "chicken", rate: 380, description: "Lean breast fillets.", image: photos.rawBreast, weights: W, sizes: ["Cubes", "Strips", "Whole"], skinOption: false, bestFor: "Butter chicken, stir-fry, salads" }, 3),
  cut({ id: "chicken-drumstick", name: "Chicken Drumstick (Legs)", section: "chicken", rate: 300, description: "Whole legs, 4–5 a kg.", image: photos.rawWhole, weights: W, sizes: [], skinOption: true, bestFor: "Tandoori, roast, fry" }, 4),
  cut({ id: "chicken-keema", name: "Chicken Keema", section: "chicken", rate: 360, description: "Minced when you order, not before.", image: photos.rawBreast, weights: [0.5, 1], sizes: [], skinOption: false, bestFor: "Keema pav, kebabs, momos" }, 5),
  cut({ id: "mutton-curry-cut", name: "Mutton Curry Cut", section: "mutton", rate: 780, description: "Goat, shoulder and leg mix.", image: photos.rawMutton, weights: W, sizes: ["Small", "Medium", "Large"], skinOption: false, bestFor: "Rara, curry, biryani" }, 6),
  cut({ id: "mutton-chops", name: "Mutton Chops", section: "mutton", rate: 860, description: "Rib chops, frenched on request.", image: photos.rawMutton, weights: [0.5, 1], sizes: [], skinOption: false, bestFor: "Chops masala, grill" }, 7),
  cut({ id: "mutton-keema", name: "Mutton Keema", section: "mutton", rate: 820, description: "Double-minced.", image: photos.counter, weights: [0.5, 1], sizes: ["Fine", "Coarse"], skinOption: false, bestFor: "Seekh, keema matar, kofta" }, 8),
  cut({ id: "marinated-seekh", name: "Chicken Seekh Kebab (Special)", section: "marinated", rate: 640, description: "Ready to cook. Grill, air-fry or pan-fry in 12 minutes.", image: photos.skewers, weights: [0.25, 0.5, 1], sizes: [], skinOption: false, bestFor: "Heat & eat, parties" }, 9),
  cut({ id: "marinated-aachari", name: "Chicken Aachari Kebab", section: "marinated", rate: 620, description: "Pickle-spiced boneless pieces, marinated overnight.", image: photos.grill, weights: [0.25, 0.5, 1], sizes: [], skinOption: false, bestFor: "Air-fryer, tawa" }, 10),
  cut({ id: "marinated-shaami", name: "Mutton Shaami Kebab", section: "marinated", rate: 900, description: "Soft mutton-and-chana patties. Shallow-fry 3 minutes a side.", image: photos.grillPlate, weights: [0.25, 0.5, 1], sizes: [], skinOption: false, bestFor: "Snacks, rolls" }, 11),
  cut({ id: "marinated-tikka", name: "Tandoori Tikka (Marinated)", section: "marinated", rate: 580, description: "Our tandoori marinade on boneless chicken.", image: photos.tikkaHang, weights: [0.5, 1], sizes: [], skinOption: false, bestFor: "Oven, grill, tikka rolls" }, 12),
];

export const seedSettings: Settings = {
  open: true,
  closedMessage: "We're closed right now. Orders open again at 11 am.",
  phone: "+91 98100 00000",
  whatsapp: "+91 98100 00000",
  address: "Shop 12, Main Market, Lajpat Nagar, New Delhi",
  hours: [
    { label: "Meat counter", time: "7:00 am – 9:00 pm" },
    { label: "Kitchen", time: "12:00 pm – 11:00 pm" },
    { label: "Tuesday", time: "Counter closed" },
  ],
  categories: ["Tandoor", "Curries", "Biryani", "Rolls & more"],
  deliveryEnabled: true,
  pickupEnabled: true,
  deliveryFee: 40,
  freeDeliveryAbove: 799,
  minOrder: 199,
  packingFee: 20,
  foodTaxPercent: 5,
  slots: ["As soon as possible", "12:30 – 1:30 pm", "1:30 – 2:30 pm", "7:00 – 8:00 pm", "8:00 – 9:00 pm"],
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
    phone: "",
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
