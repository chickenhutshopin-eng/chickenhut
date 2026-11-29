/* Shared data shapes — used by the browser, the server and the admin. */

export type Meat = "chicken" | "mutton" | "fish" | "veg";
/** Fresh-meat counter sections. "marinated" = the flyer's "Heat & eat / Fry" range. */
export type CutSection = "chicken" | "mutton" | "fish" | "marinated";

/**
 * A customer choice on an item, e.g. "Skin: Skinless / With skin" or
 * "Extras: Raita +₹30". Groups are set per item in the admin and can be
 * added, hidden or removed at any time.
 */
export type OptionChoice = {
  id: string;
  label: string;
  /** Extra ₹ — per kg on meat, per plate on dishes. 0 = free. */
  price: number;
  available: boolean;
};
export type OptionGroup = {
  id: string;
  name: string;
  /** "one" = pick one (radio), "many" = pick any (checkboxes). */
  type: "one" | "many";
  /** Must the customer choose? (A "pick one" group always ends up with one.) */
  required: boolean;
  /** Choice picked to begin with ("pick one" groups). */
  def?: string;
  /** Hidden groups stay saved but aren't shown or charged. */
  enabled: boolean;
  choices: OptionChoice[];
};
/** Selected choice ids per group id. */
export type Picks = Record<string, string[]>;
/** A choice as saved on an order (labels and price at the time). */
export type PickedOption = { group: string; choice: string; price: number };

/** A cooked dish from the restaurant. */
export type Dish = {
  id: string;
  name: string;
  category: string;
  description: string;
  /** Quarter-plate price (QTR on the menu), or null. */
  priceQtr: number | null;
  /** Half-plate price, or null when the dish only comes one way. */
  priceHalf: number | null;
  /** Full-plate (or only) price. */
  price: number;
  spice: 0 | 1 | 2 | 3;
  meat: Meat;
  image: string;
  options: OptionGroup[];
  bestseller: boolean;
  available: boolean;
  sort: number;
};

/** Raw or marinated meat, sold by weight. */
export type Cut = {
  id: string;
  name: string;
  section: CutSection;
  /** ₹ per kg today. */
  rate: number;
  /** Yesterday's rate — shows ▲/▼ on the rate board. */
  prevRate: number;
  description: string;
  image: string;
  /** Weights offered, in kg. */
  weights: number[];
  /** Skin, piece size, cleaning… (price is per kg). */
  options: OptionGroup[];
  bestFor: string;
  available: boolean;
  sort: number;
};

export type Coupon = { code: string; type: "flat" | "percent"; value: number; minOrder: number; maxDiscount: number; active: boolean };

/** Words, photos and sections on the customer website (Admin → Website). */
export type SiteContent = {
  /** Thin strip above the header. Empty = hidden. */
  announcement: string;
  tagline: string;
  heroKicker: string;
  heroTitle: string;
  heroHighlight: string;
  heroText: string;
  heroImage: string;
  /** Text on the spinning badge. Empty = hidden. */
  badge: string;
  /** Photo beside the marinated range on desktop. */
  heatEatImage: string;
  storyTitle: string;
  storyHighlight: string;
  storyImage: string;
  promises: { title: string; text: string }[];
  reviews: { name: string; text: string }[];
  sections: { categories: boolean; rates: boolean; bestsellers: boolean; heatEat: boolean; promise: boolean; story: boolean; reviews: boolean };
};

/** What's printed on the order slip and the customer's e-receipt (Admin → Settings). */
export type ReceiptSettings = {
  /** Big name at the top. */
  businessName: string;
  /** Registered / legal name, if different (shown small). */
  legalName: string;
  /** Empty = use the shop address / phone from Settings. */
  address: string;
  phone: string;
  gstin: string;
  fssai: string;
  /** Bill number = prefix + order number, e.g. "CH-1042". */
  billPrefix: string;
  /** Show GST as CGST + SGST (half each) instead of one line. */
  gstSplit: boolean;
  /** SAC code for restaurant service (996331), printed when set. */
  sacCode: string;
  /** Line(s) at the bottom, e.g. "Thank you! Visit again." */
  footer: string;
  paper: "80mm" | "58mm" | "A4";
  /** Open the print dialog as soon as the slip opens. */
  autoPrint: boolean;
  /** Let customers open / download their receipt from the order page. */
  customerCopy: boolean;
};

export type Settings = {
  open: boolean;
  /** Shown when the shop is closed. */
  closedMessage: string;
  phone: string;
  whatsapp: string;
  address: string;
  hours: { label: string; time: string }[];
  /** Restaurant categories, in menu order. */
  categories: string[];
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  deliveryFee: number;
  freeDeliveryAbove: number;
  minOrder: number;
  /** Chilled box for raw/marinated meat orders. */
  packingFee: number;
  /** GST on cooked food, percent. */
  foodTaxPercent: number;
  slots: string[];
  coupons: Coupon[];
  codEnabled: boolean;
  /** Ready-made option groups to add to items in one tap. */
  optionTemplates: OptionGroup[];
  site: SiteContent;
  receipt: ReceiptSettings;
  /** When the meat rates were last changed. */
  ratesUpdatedAt: number;
};

export type Catalog = { dishes: Dish[]; cuts: Cut[]; settings: Settings };

/* ───────── Cart & orders ───────── */

export type Portion = "qtr" | "half" | "full";

export type CartLine =
  | { kind: "dish"; id: string; portion: Portion; picks?: Picks; qty: number }
  | { kind: "cut"; id: string; weight: number; picks?: Picks; qty: number };

export type OrderItem =
  | { kind: "dish"; id: string; name: string; portion: Portion; options: PickedOption[]; qty: number; unitPrice: number; total: number; veg?: boolean }
  | { kind: "cut"; id: string; name: string; weight: number; options: PickedOption[]; qty: number; unitPrice: number; total: number };

export type OrderStatus = "awaiting_payment" | "placed" | "accepted" | "preparing" | "ready" | "out_for_delivery" | "delivered" | "cancelled";

export type Payment = {
  method: "online" | "cod";
  status: "pending" | "paid" | "failed" | "cod" | "refunded";
  provider: "dummy" | "razorpay" | "cash";
  /** Razorpay order id (order_…) once created. */
  providerOrderId?: string;
  /** Razorpay payment id (pay_…) or dummy reference. */
  reference?: string;
  paidAt?: number;
};

export type Order = {
  id: string;
  /** Secret for the customer's tracking link. Never shown in the admin list. */
  token: string;
  number: number;
  createdAt: number;
  updatedAt: number;
  customer: { name: string; phone: string; address: string; landmark: string };
  mode: "delivery" | "pickup";
  slot: string;
  notes: string;
  items: OrderItem[];
  foodTotal: number;
  meatTotal: number;
  subtotal: number;
  deliveryFee: number;
  packingFee: number;
  tax: number;
  discount: number;
  coupon: string | null;
  total: number;
  payment: Payment;
  status: OrderStatus;
  history: { status: OrderStatus; at: number; note?: string }[];
};

/** What the customer's browser may see of an order. */
export type PublicOrder = Omit<Order, "token">;
