import { departmentTaxCategory, storeDepartmentTitles, type StoreDepartment } from '@/src/domain/wingsnack';

/**
 * The Wingsnack store: a draft catalog for the stakeholder to edit (December 8, 2026).
 * Brand names are text only; product photos must show no logos. Prices are typical airport prices.
 * `pickMinutes` is the time to pull the item at a hub; the delivery rule adds the trip to the gate.
 */
export const WINGSNACK_STORE = {
  id: 'wingsnack',
  name: 'Wingsnack',
  initials: 'WS',
  color: '#FFC940',
  cuisine: 'Food boxes, snacks, drinks, reads & travel gear',
  location: 'Hubs in Concourses A, C and E',
  /** Hub 1 (Concourse A) for the courier map until each order records its own hub. */
  latitude: 33.64052,
  longitude: -84.43918,
} as const;

export type WingsnackSeedItem = {
  id: string;
  department: StoreDepartment;
  name: string;
  description: string;
  priceCents: number;
  pickMinutes: number;
  imageColor: string;
  /** Shown in the Wingsnack Originals band on Home. */
  featured?: boolean;
  popular?: boolean;
  kind?: 'item' | 'special';
  badge?: string;
  compareAtCents?: number;
  tags?: string[];
};

const ORANGE = '#F2B36B';
const PINK = '#F4A8C8';
const SAND = '#E8E2D5';
const SKY = '#A9CDEB';
const MINT = '#B8E0C2';
const BUTTER = '#F6DE8D';
const RED = '#F19A8E';
const SLATE = '#C9CED6';

const BOX = 2;
const SHELF = 1;

export const WINGSNACK_ITEMS: WingsnackSeedItem[] = [
  // Food boxes: Wingsnack's own, packed to carry on and eat on the plane.
  { id: 'ws-flight-box', department: 'food_boxes', name: 'Flight Box', description: 'Turkey & Swiss sandwich, a bag of chips, a cookie and a 20 oz drink, boxed for your tray table.', priceCents: 1350, pickMinutes: BOX, imageColor: ORANGE, featured: true, popular: true },
  { id: 'ws-breakfast-box', department: 'food_boxes', name: 'Breakfast Box', description: 'Egg & cheese croissant, Greek yogurt, a banana and a cold brew.', priceCents: 1250, pickMinutes: BOX, imageColor: BUTTER, featured: true },
  { id: 'ws-veggie-wrap-box', department: 'food_boxes', name: 'Veggie Wrap Box', description: 'Hummus & roasted veggie wrap, apple slices, trail mix and sparkling water.', priceCents: 1250, pickMinutes: BOX, imageColor: MINT, tags: ['Vegetarian'] },
  { id: 'ws-chicken-caesar-box', department: 'food_boxes', name: 'Chicken Caesar Box', description: 'Chicken Caesar wrap, kettle chips, a brownie and bottled water.', priceCents: 1350, pickMinutes: BOX, imageColor: SAND },
  { id: 'ws-snack-box', department: 'food_boxes', name: 'Snack Box', description: 'Cheese, crackers, salami, grapes and almonds. No fork needed.', priceCents: 1100, pickMinutes: BOX, imageColor: RED },
  { id: 'ws-kids-box', department: 'food_boxes', name: 'Kids Box', description: 'PB&J, apple sauce pouch, goldfish crackers and a juice box.', priceCents: 900, pickMinutes: BOX, imageColor: SKY },

  // Drinks
  { id: 'ws-coca-cola', department: 'drinks', name: 'Coca-Cola 20 oz', description: 'Ice cold, 20 oz bottle.', priceCents: 375, pickMinutes: SHELF, imageColor: RED, popular: true },
  { id: 'ws-diet-coke', department: 'drinks', name: 'Diet Coke 20 oz', description: 'Ice cold, 20 oz bottle.', priceCents: 375, pickMinutes: SHELF, imageColor: SLATE },
  { id: 'ws-sprite', department: 'drinks', name: 'Sprite 20 oz', description: 'Ice cold, 20 oz bottle.', priceCents: 375, pickMinutes: SHELF, imageColor: MINT },
  { id: 'ws-dasani', department: 'drinks', name: 'Dasani water 1 L', description: 'Big bottle for a long flight.', priceCents: 450, pickMinutes: SHELF, imageColor: SKY },
  { id: 'ws-frappuccino', department: 'drinks', name: 'Starbucks Frappuccino', description: 'Bottled mocha coffee drink, 13.7 oz.', priceCents: 525, pickMinutes: SHELF, imageColor: SAND },
  { id: 'ws-red-bull', department: 'drinks', name: 'Red Bull 12 oz', description: 'Energy drink, 12 oz can.', priceCents: 525, pickMinutes: SHELF, imageColor: SKY },

  // Snacks
  { id: 'ws-doritos', department: 'snacks', name: 'Doritos Nacho Cheese', description: 'Tortilla chips, 2.75 oz bag.', priceCents: 325, pickMinutes: SHELF, imageColor: ORANGE },
  { id: 'ws-lays', department: 'snacks', name: "Lay's Classic", description: 'Potato chips, 2.6 oz bag.', priceCents: 325, pickMinutes: SHELF, imageColor: BUTTER },
  { id: 'ws-pringles', department: 'snacks', name: 'Pringles Original', description: 'Stackable chips, 2.5 oz can. Survives the overhead bin.', priceCents: 350, pickMinutes: SHELF, imageColor: RED },
  { id: 'ws-trail-mix', department: 'snacks', name: 'Planters trail mix', description: 'Nuts, raisins and chocolate pieces, 6 oz.', priceCents: 650, pickMinutes: SHELF, imageColor: SAND, tags: ['Vegetarian'] },
  { id: 'ws-clif-bar', department: 'snacks', name: 'Clif Bar', description: 'Chocolate chip energy bar.', priceCents: 300, pickMinutes: SHELF, imageColor: BUTTER, tags: ['Vegetarian'] },
  { id: 'ws-jerky', department: 'snacks', name: 'Beef jerky', description: 'Original flavor, 2.85 oz.', priceCents: 950, pickMinutes: SHELF, imageColor: RED },

  // Candy
  { id: 'ws-sour-gummy-mix', department: 'candy', name: 'Sour gummy mix', description: "Wingsnack's own sour worms, rings and bears, 5 oz.", priceCents: 450, pickMinutes: SHELF, imageColor: PINK, featured: true, popular: true },
  { id: 'ws-snickers', department: 'candy', name: 'Snickers', description: 'Full-size bar.', priceCents: 275, pickMinutes: SHELF, imageColor: SAND },
  { id: 'ws-mms', department: 'candy', name: "M&M's Peanut", description: 'Share-size bag.', priceCents: 425, pickMinutes: SHELF, imageColor: BUTTER },
  { id: 'ws-reeses', department: 'candy', name: "Reese's Peanut Butter Cups", description: 'Two-cup pack.', priceCents: 275, pickMinutes: SHELF, imageColor: ORANGE },
  { id: 'ws-skittles', department: 'candy', name: 'Skittles Original', description: 'Share-size bag.', priceCents: 425, pickMinutes: SHELF, imageColor: RED },
  { id: 'ws-altoids', department: 'candy', name: 'Altoids Peppermint', description: 'Tin of mints for after the onion bagel.', priceCents: 400, pickMinutes: SHELF, imageColor: SLATE },

  // Newsstand
  { id: 'ws-magazine-trio', department: 'newsstand', name: 'Magazine trio', description: "Any three of today's magazines. The runner brings the picks you note at checkout.", priceCents: 1400, pickMinutes: SHELF, imageColor: SAND, featured: true },
  { id: 'ws-people', department: 'newsstand', name: 'People magazine', description: 'This week’s issue.', priceCents: 699, pickMinutes: SHELF, imageColor: PINK },
  { id: 'ws-time', department: 'newsstand', name: 'TIME magazine', description: 'This week’s issue.', priceCents: 799, pickMinutes: SHELF, imageColor: RED },
  { id: 'ws-sports-illustrated', department: 'newsstand', name: 'Sports Illustrated', description: 'This month’s issue.', priceCents: 799, pickMinutes: SHELF, imageColor: SKY },
  { id: 'ws-bestseller', department: 'newsstand', name: 'Bestseller paperback', description: 'This week’s top fiction pick.', priceCents: 1899, pickMinutes: SHELF, imageColor: BUTTER },
  { id: 'ws-crossword-book', department: 'newsstand', name: 'Crossword puzzle book', description: '100 puzzles and a pencil.', priceCents: 899, pickMinutes: SHELF, imageColor: SLATE },

  // Travel gear
  { id: 'ws-neck-pillow', department: 'travel_gear', name: 'Memory-foam neck pillow', description: 'Washable cover, clips to your bag.', priceCents: 2999, pickMinutes: SHELF, imageColor: SLATE, featured: true, popular: true },
  { id: 'ws-eye-mask', department: 'travel_gear', name: 'Sleep eye mask', description: 'Contoured, blocks the cabin lights.', priceCents: 1299, pickMinutes: SHELF, imageColor: SAND },
  { id: 'ws-earplugs', department: 'travel_gear', name: 'Foam earplugs', description: 'Four pairs with a case.', priceCents: 599, pickMinutes: SHELF, imageColor: BUTTER },
  { id: 'ws-compression-socks', department: 'travel_gear', name: 'Compression socks', description: 'One size, for long flights.', priceCents: 1999, pickMinutes: SHELF, imageColor: SKY },
  { id: 'ws-travel-blanket', department: 'travel_gear', name: 'Travel blanket', description: 'Fleece, rolls into its own pouch.', priceCents: 2499, pickMinutes: SHELF, imageColor: MINT },
  { id: 'ws-toiletries-kit', department: 'travel_gear', name: 'Travel toiletries kit', description: 'Toothbrush, toothpaste, mouthwash, wipes and lip balm. TSA size.', priceCents: 1499, pickMinutes: SHELF, imageColor: SKY },

  // Shoes (one size for now)
  { id: 'ws-airplane-slippers', department: 'shoes', name: 'Airplane slippers', description: 'Soft, foldable slippers with a grip sole. One size.', priceCents: 1499, pickMinutes: SHELF, imageColor: PINK },
  { id: 'ws-flip-flops', department: 'shoes', name: 'Travel flip-flops', description: 'For the hotel pool or the shower. One size.', priceCents: 1299, pickMinutes: SHELF, imageColor: MINT },

  // Tech
  { id: 'ws-usb-c-cable', department: 'tech', name: 'USB-C cable, 6 ft', description: 'Long enough to reach the seat-back port.', priceCents: 1999, pickMinutes: SHELF, imageColor: SLATE },
  { id: 'ws-lightning-cable', department: 'tech', name: 'Lightning cable, 6 ft', description: 'For older iPhones.', priceCents: 1999, pickMinutes: SHELF, imageColor: SAND },
  { id: 'ws-power-bank', department: 'tech', name: 'Power bank, 10,000 mAh', description: 'USB-C and USB-A. Carry-on allowed.', priceCents: 3999, pickMinutes: SHELF, imageColor: SLATE, featured: true },
  { id: 'ws-wired-earbuds', department: 'tech', name: 'Wired earbuds', description: 'Headphone jack, works with seat-back screens.', priceCents: 1499, pickMinutes: SHELF, imageColor: SAND },
  { id: 'ws-wall-charger', department: 'tech', name: 'USB-C wall charger', description: '20 W fast charger.', priceCents: 2499, pickMinutes: SHELF, imageColor: SKY },

  // Specials & bundles
  { id: 'ws-red-eye-kit', department: 'travel_gear', kind: 'special', badge: 'SAVE $10', name: 'Red-eye kit', description: 'Neck pillow, eye mask and earplugs.', priceCents: 3897, compareAtCents: 4897, pickMinutes: SHELF, imageColor: SLATE },
  { id: 'ws-movie-night', department: 'food_boxes', kind: 'special', badge: 'SAVE $2', name: 'In-flight movie night', description: 'Sour gummy mix, Pringles and a Coca-Cola.', priceCents: 975, compareAtCents: 1175, pickMinutes: SHELF, imageColor: PINK },
];

/**
 * Search words for each product's stock photo: the product itself, never its brand or packaging, so no logo shows.
 * `npm run fetch:food-photos` turns these into Pexels and Unsplash search links in assets/images/food/picks.json.
 */
export const WINGSNACK_PHOTO_QUERIES: Record<string, string> = {
  'ws-flight-box': 'boxed sandwich lunch chips',
  'ws-breakfast-box': 'croissant yogurt breakfast',
  'ws-veggie-wrap-box': 'hummus veggie wrap',
  'ws-chicken-caesar-box': 'chicken caesar wrap',
  'ws-snack-box': 'cheese crackers snack box',
  'ws-kids-box': 'peanut butter jelly sandwich lunchbox',
  'ws-coca-cola': 'cola glass ice',
  'ws-diet-coke': 'soda glass ice',
  'ws-sprite': 'lemon lime soda glass',
  'ws-dasani': 'water bottle',
  'ws-frappuccino': 'bottled iced coffee',
  'ws-red-bull': 'energy drink glass',
  'ws-doritos': 'nacho tortilla chips',
  'ws-lays': 'potato chips bowl',
  'ws-pringles': 'stacked potato crisps',
  'ws-trail-mix': 'trail mix nuts raisins',
  'ws-clif-bar': 'granola energy bar',
  'ws-jerky': 'beef jerky',
  'ws-sour-gummy-mix': 'sour gummy candy',
  'ws-snickers': 'chocolate bar caramel peanuts',
  'ws-mms': 'candy coated chocolates',
  'ws-reeses': 'peanut butter cups',
  'ws-skittles': 'colorful fruit candy',
  'ws-altoids': 'peppermint mints',
  'ws-magazine-trio': 'open magazine pages',
  'ws-people': 'reading magazine',
  'ws-time': 'magazine coffee table',
  'ws-sports-illustrated': 'sports magazine reading',
  'ws-bestseller': 'paperback book reading',
  'ws-crossword-book': 'crossword puzzle pencil',
  'ws-neck-pillow': 'travel neck pillow',
  'ws-eye-mask': 'sleep eye mask',
  'ws-earplugs': 'foam earplugs',
  'ws-compression-socks': 'compression socks',
  'ws-travel-blanket': 'fleece blanket folded',
  'ws-toiletries-kit': 'travel toiletries kit',
  'ws-airplane-slippers': 'soft slippers',
  'ws-flip-flops': 'flip flops',
  'ws-usb-c-cable': 'usb c cable',
  'ws-lightning-cable': 'phone charging cable',
  'ws-power-bank': 'power bank charging phone',
  'ws-wired-earbuds': 'wired earphones',
  'ws-wall-charger': 'usb wall charger',
  'ws-red-eye-kit': 'travel pillow eye mask',
  'ws-movie-night': 'candy chips soda snacks',
};

/** Rows for `menu_items`, in catalog order. */
export function wingsnackMenuRows() {
  return WINGSNACK_ITEMS.map((item, index) => ({
    id: item.id,
    restaurantId: WINGSNACK_STORE.id,
    name: item.name,
    description: item.description,
    priceCents: item.priceCents,
    prepMinutes: item.pickMinutes,
    category: storeDepartmentTitles[item.department],
    imageColor: item.imageColor,
    featured: item.featured ?? false,
    popular: item.popular ?? false,
    kind: item.kind ?? 'item',
    badge: item.badge ?? null,
    compareAtCents: item.compareAtCents ?? null,
    tags: item.tags ?? [],
    position: index + 1,
    department: item.department,
    taxCategory: departmentTaxCategory(item.department),
    // Shows the bundled photo once one is picked; until then the colored box.
    imageKey: item.id,
  }));
}
