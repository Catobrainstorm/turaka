import { deviceName } from './devices';
import type { Design, Feature, Fill, PatternId, Product, TemplateId } from './schema';
import { grad, solid, templateById } from './templates';
import { materialById } from './materials';
import { stoolBox } from '../art/geometry';

type P = [materialId: string, fill: Fill | string, pattern?: PatternId];

function design(templateId: TemplateId, parts: Record<string, P>, options: Record<string, string> = {}, dims: Record<string, number> = {}): Design {
  const s = templateById[templateId].starter;
  return {
    templateId,
    options: { ...s.options, ...options },
    dims: { ...s.dims, ...dims },
    parts: Object.fromEntries(Object.entries(parts).map(([k, [materialId, fill, pattern]]) => [
      k, { materialId, fill: typeof fill === 'string' ? solid(fill) : fill, ...(pattern ? { pattern } : {}) },
    ])),
  };
}

/**
 * Where each story beat sits on the artwork, in percent. Copy is per product; positions are
 * per template, and anything that moves with a dimension is worked out in `spotFor`.
 */
const SPOTS: Record<TemplateId, Record<string, [x: number, y: number, zoom: number]>> = {
  dress: { neck: [50, 24, 2], sleeve: [28, 32, 2], waist: [50, 43, 2], hem: [60, 86, 1.8], cloth: [44, 65, 2.2] },
  top: { neck: [50, 30, 2], sleeve: [22, 38, 2], cloth: [50, 52, 2.2], hem: [58, 73, 2] },
  trousers: { waist: [50, 18, 2], leg: [36, 55, 1.8], cloth: [63, 45, 2.2], hem: [36, 90, 2] },
  jacket: { collar: [50, 24, 2], sleeve: [22, 48, 1.9], cloth: [62, 48, 2.2], front: [50, 56, 2] },
  sneaker: { upper: [62, 53, 2], panel: [40, 56, 2.2], sole: [50, 67, 2], laces: [51, 47, 2.4] },
  heel: { upper: [36, 48, 2], heel: [30, 64, 2], toe: [78, 68, 2.2], strap: [28, 38, 2.2] },
  earrings: { shape: [33, 60, 1.8], metal: [67, 48, 2.2], stone: [67, 66, 2.4], clasp: [33, 28, 2.4] },
  necklace: { stone: [50, 72, 2.4], chain: [19.5, 45, 2], clasp: [50, 18, 2.4] },
  ring: { stone: [50, 35, 2.2], band: [30, 65, 2], finish: [68, 70, 2.2] },
  bag: { body: [50, 62, 1.8], handle: [50, 28, 1.8], trim: [50, 46, 2.2], base: [40, 80, 2] },
  hat: { crown: [50, 42, 2], brim: [30, 60, 2], cloth: [62, 50, 2.2] },
  phonecase: { shell: [56, 62, 2], camera: [38, 28, 2.4], edge: [74, 50, 2.4] },
  stool: { seat: [50, 40, 2], frame: [30, 60, 2], weave: [62, 42, 2.4] },
  scarf: { cloth: [42, 45, 2], edge: [38, 86, 2.2], drape: [58, 28, 2] },
};

const KIND: Record<string, Feature['kind']> = {
  cloth: 'material', upper: 'material', metal: 'material', stone: 'material', body: 'material', chain: 'material',
  shell: 'material', seat: 'material', hem: 'size', sole: 'construction', heel: 'size', base: 'construction', clasp: 'construction', finish: 'care', band: 'size', edge: 'construction',
};

function spotFor(d: Design, id: string): [number, number, number] | undefined {
  const base = SPOTS[d.templateId][id];
  if (!base) return undefined;
  const [x, , zoom] = base;
  const { dims, options } = d;
  if (id === 'hem') {
    if (d.templateId === 'dress') return [x, (290 + (dims.length - 80) * 2.45) / 5, zoom];
    if (d.templateId === 'top') return [x, (250 + 1.36 * (34 + (dims.length - 42) * 3)) / 5, zoom];
    if (d.templateId === 'trousers') return [x, (194 + dims.inseam * 3.1) / 5, zoom];
  }
  if (d.templateId === 'heel') {
    const seat = 360 - dims.height * 1.3;
    const at = (px: number, py: number): [number, number, number] => [(200 + 1.2 * (px - 222)) / 4, (250 + 1.2 * (py - 276)) / 5, zoom];
    if (id === 'upper') return at(122, seat - 18);
    if (id === 'heel') return at(options.heelShape === 'block' ? 130 : 119, (seat + 340) / 2);
    if (id === 'toe') return at(312, 345);
    if (id === 'strap') return at(140, seat - 74);
  }
  if (d.templateId === 'earrings') {
    // Mirrors the hanging point and scale used by the artwork.
    const k = (0.85 + ((dims.size - 15) / 65) * 0.75) * (options.shape === 'fan' ? 0.76 : 1);
    const y = (v: number) => (150 + v * k) / 5;
    const fan = options.shape === 'fan';
    if (id === 'clasp') return [34.5, 24, zoom];
    if (id === 'metal') return [69.5, y(fan ? 70 : 20), zoom];
    if (id === 'stone') return [69.5, y(fan ? 122 : 112), zoom];
    return [30.5, y(fan ? 70 : 90), zoom];
  }
  if (d.templateId === 'bag') {
    const spots: Record<string, Record<string, [number, number]>> = {
      tote: { handle: [50, 24.8], trim: [50, 50.6] }, bucket: { handle: [50, 17.6], trim: [40, 51.5] }, baguette: { handle: [50, 25.2], trim: [50, 60.4], body: [32, 62] },
    };
    const at = spots[options.shape]?.[id];
    if (at) return [at[0], at[1], zoom];
  }
  if (d.templateId === 'stool') {
    const { u, top } = stoolBox(d);
    if (id === 'frame') return [(200 - (dims.width * u) / 2 + 14) / 4, (top + dims.height * u * 0.6) / 5, zoom];
    return [x, (top + 2.5 * u) / 5, zoom];
  }
  return base;
}

function story(d: Design, silhouette: string, beats: Record<string, [label: string, detail: string]>): Feature[] {
  const main = Object.values(d.parts)[0];
  const care = materialById.get(main.materialId);
  return [
    { id: 'silhouette', label: 'The whole shape', detail: silhouette, kind: 'silhouette', spot: { x: 50, y: 50 }, zoom: 1 },
    ...Object.entries(beats).map(([id, [label, detail]]): Feature => {
      const spot = spotFor(d, id);
      if (!spot) throw new Error(`No artwork spot "${id}" on ${d.templateId}`);
      return { id, label, detail, kind: KIND[id] ?? 'detail', spot: { x: spot[0], y: spot[1] }, zoom: spot[2] };
    }),
    ...(care ? [{ id: 'care', label: 'Looking after it', detail: `${care.name}. ${care.care}`, kind: 'care' as const, spot: { x: 50, y: 50 }, zoom: 1.15 }] : []),
  ];
}

export const APPAREL = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
export const SHOES = ['36', '37', '38', '39', '40', '41', '42', '43', '44'];
const ONE = ['One size'];

type Raw = Omit<Product, 'category' | 'features' | 'variants' | 'sizes' | 'stock' | 'deliveryDays'> &
  Partial<Pick<Product, 'variants' | 'sizes' | 'stock' | 'deliveryDays'>> & {
    look: string;
    beats: Record<string, [string, string]>;
  };

function product({ look, beats, ...r }: Raw): Product {
  const category = templateById[r.design.templateId].category;
  return {
    stock: 12, deliveryDays: [3, 6], ...r, category,
    variants: [{ id: 'original', name: 'Original', fills: {} }, ...(r.variants ?? [])],
    sizes: r.sizes ?? (category === 'clothing' ? APPAREL : category === 'footwear' ? SHOES : ONE),
    features: story(r.design, look, beats),
  };
}

const recolour = (id: string, name: string, parts: string[], fill: Fill | string) => ({
  id, name, fills: Object.fromEntries(parts.map((p) => [p, typeof fill === 'string' ? solid(fill) : fill])),
});

/** Demonstration catalog. Makers, prices and stock are fictional. */
export const products: Product[] = [
  product({
    id: 'sundown-gown', name: 'Sundown Gown', tagline: 'Hibiscus at the shoulder, marigold by the floor.',
    maker: { name: 'Atelier Zuri', place: 'Lagos' }, price: 186, stage: ['#ffd9a0', '#ff8fa3'],
    design: design('dress', { body: ['satin', grad(180, '#d81e63', '#ff6a3d', '#ffb92e')], sleeves: ['satin', '#d81e63'], waist: ['satin', '#a90f49'] }, { neckline: 'sweetheart', sleeves: 'none', silhouette: 'full' }, { length: 146 }),
    variants: [recolour('lagoon', 'Lagoon', ['body', 'sleeves'], grad(180, '#0c5c8c', '#17a398', '#bfe8a8'))],
    palettes: ['hibiscus', 'marigold'], aesthetics: ['maximal', 'soft'], interests: ['parties', 'ceremony'], fits: ['flowing', 'longline'], collection: 'After dark', addedOn: '2026-12-10', stock: 4,
    look: 'A full, floor-length skirt that falls from a close bodice. The colour is dyed in one pass, so there is no seam where the shades meet.',
    beats: { neck: ['Sweetheart neckline', 'Two soft curves, held by light boning on the inside.'], waist: ['Set-in waistband', 'A 4 cm band in a deeper shade anchors the skirt.'], cloth: ['Recycled satin', 'Moves like water and carries the gradient without banding.'], hem: ['Floor-length hem', '146 cm from shoulder, with a narrow rolled edge.'] },
  }),
  product({
    id: 'market-day-dress', name: 'Market Day Dress', tagline: 'Hand-dyed indigo with puff sleeves.',
    maker: { name: 'Blue Vat Studio', place: 'Abeokuta' }, price: 128, stage: ['#c9d7ff', '#8fa8f0'],
    design: design('dress', { body: ['adire-cotton', '#26388a', 'adire'], sleeves: ['adire-cotton', '#26388a', 'adire'], waist: ['adire-cotton', '#16225c'] }, { neckline: 'square', sleeves: 'puff', silhouette: 'aline' }, { length: 112 }),
    palettes: ['indigo'], aesthetics: ['heritage', 'cottage'], interests: ['everyday', 'art', 'travel'], fits: ['relaxed'], collection: 'Made by hand', addedOn: '2026-11-28',
    look: 'An easy A-line with a square neck and generous sleeves.',
    beats: { neck: ['Square neckline', 'Cut wide and faced, so it lies flat.'], sleeve: ['Puff sleeves', 'Gathered at both ends with soft elastic at the cuff.'], cloth: ['Hand-dyed adire', 'The pattern is resist-dyed, so no two dresses match exactly.'], hem: ['Midi hem', '112 cm from shoulder.'] },
  }),
  product({
    id: 'slip-of-moss', name: 'Slip of Moss', tagline: 'A quiet column in silk crepe.',
    maker: { name: 'Oren & Pike', place: 'Lisbon' }, price: 214, stage: ['#dfe8cf', '#a9c29a'],
    design: design('dress', { body: ['silk-crepe', '#5d7a4e'], sleeves: ['silk-crepe', '#5d7a4e'], waist: ['silk-crepe', '#55714a'] }, { neckline: 'v', sleeves: 'none', silhouette: 'column' }, { length: 128 }),
    variants: [recolour('ink', 'Ink', ['body', 'waist'], '#23233a'), recolour('clay', 'Clay', ['body', 'waist'], '#b0623f')],
    palettes: ['palm', 'earth'], aesthetics: ['minimal', 'soft'], interests: ['ceremony', 'parties'], fits: ['fitted', 'longline'], collection: 'Quiet pieces', addedOn: '2026-10-14',
    look: 'A narrow column that skims rather than clings.',
    beats: { neck: ['V-neck', 'Finished with a hand-rolled edge.'], cloth: ['Silk crepe', 'Heavy enough to hang straight, with a soft glow.'], hem: ['Below-calf hem', '128 cm from shoulder.'] },
  }),
  product({
    id: 'static-tee', name: 'Static Tee', tagline: 'Boxy, brushed and loud on purpose.',
    maker: { name: 'Northline Print Co.', place: 'Manchester' }, price: 38, stage: ['#e8ff9a', '#7fe0c0'],
    design: design('top', { body: ['fleece', grad(120, '#7b3ff2', '#ff5fa8', '#ffd24a')], sleeves: ['fleece', '#7b3ff2'] }, { fit: 'boxy', sleeves: 'short' }, { length: 60 }),
    variants: [recolour('black', 'Blackout', ['body', 'sleeves'], '#1c1b22')],
    palettes: ['candy', 'hibiscus'], aesthetics: ['street', 'maximal'], interests: ['music', 'campus'], fits: ['oversized', 'cropped'], collection: 'Campus loud', addedOn: '2026-12-18',
    look: 'A square, slightly cropped tee with dropped shoulders.',
    beats: { neck: ['Ribbed crew neck', 'Double-stitched so it keeps its shape.'], cloth: ['Brushed fleece', 'Smooth outside, soft inside.'], hem: ['High hip hem', '60 cm from shoulder.'] },
  }),
  product({
    id: 'bell-blouse', name: 'Bell Blouse', tagline: 'Washed linen with sleeves that swing.',
    maker: { name: 'Salt House', place: 'Essaouira' }, price: 72, stage: ['#ffe3cf', '#f6b48f'],
    design: design('top', { body: ['linen', '#fff6e6'], sleeves: ['linen', '#fff6e6'] }, { neckline: 'v', sleeves: 'loose', fit: 'relaxed' }, { length: 64 }),
    variants: [recolour('terracotta', 'Terracotta', ['body', 'sleeves'], '#c3603a')],
    palettes: ['chalk', 'earth'], aesthetics: ['cottage', 'soft'], interests: ['travel', 'everyday'], fits: ['relaxed', 'flowing'], collection: 'Slow mornings', addedOn: '2026-09-30',
    look: 'A soft pullover blouse, narrow at the shoulder and wide at the wrist.',
    beats: { neck: ['Open V-neck', 'No buttons. It goes on over the head.'], sleeve: ['Bell sleeves', 'They widen from the elbow to 38 cm at the wrist.'], cloth: ['Washed linen', 'Pre-washed, so it will not shrink on you.'] },
  }),
  product({
    id: 'court-stripe-shirt', name: 'Court Stripe Shirt', tagline: 'Crisp poplin, borrowed from the clubhouse.',
    maker: { name: 'Baseline Supply', place: 'Copenhagen' }, price: 58, stage: ['#d6f2e3', '#86cfae'],
    design: design('top', { body: ['cotton-poplin', '#f7fbf6', 'stripe'], sleeves: ['cotton-poplin', '#1d7a55'] }, { neckline: 'round', sleeves: 'short', fit: 'relaxed' }, { length: 68 }),
    palettes: ['palm', 'chalk'], aesthetics: ['tailored', 'street'], interests: ['sport', 'campus', 'everyday'], fits: ['relaxed'], collection: 'Campus loud', addedOn: '2026-11-04',
    look: 'A straight cut with contrast sleeves.',
    beats: { sleeve: ['Contrast sleeves', 'Solid green against the stripe.'], cloth: ['Cotton poplin', 'Light, crisp and easy to iron.'], hem: ['Hip-length hem', '68 cm, long enough to tuck.'] },
  }),
  product({
    id: 'tide-trousers', name: 'Tide Trousers', tagline: 'High rise, wide leg, no apologies.',
    maker: { name: 'Oren & Pike', place: 'Lisbon' }, price: 118, stage: ['#ffd7e6', '#f79ac0'],
    design: design('trousers', { legs: ['wool-suiting', '#7a1f4a'], waist: ['wool-suiting', '#641539'] }, { rise: 'high', leg: 'wide' }, { inseam: 82 }),
    variants: [recolour('oat', 'Oat', ['legs', 'waist'], '#d9c7a4'), recolour('ink', 'Ink', ['legs', 'waist'], '#26263a')],
    palettes: ['hibiscus', 'midnight'], aesthetics: ['tailored', 'minimal'], interests: ['everyday', 'art'], fits: ['flowing', 'longline'], collection: 'Quiet pieces', addedOn: '2026-12-01',
    look: 'Pleated at the waist, then straight to the floor.',
    beats: { waist: ['High rise', 'Sits at the natural waist with two front pleats.'], leg: ['Wide leg', 'Even width from hip to hem.'], cloth: ['Wool suiting', 'Springs back after a day of sitting.'], hem: ['Full length', '82 cm inseam, with 4 cm left to let down.'] },
  }),
  product({
    id: 'yard-jeans', name: 'Yard Jeans', tagline: 'Rigid denim that learns your shape.',
    maker: { name: 'Fold & Rivet', place: 'Durban' }, price: 94, stage: ['#d2e4f7', '#93b8de'],
    design: design('trousers', { legs: ['denim', grad(180, '#2f4f80', '#5d82b3')], waist: ['denim', '#28446f'] }, { rise: 'mid', leg: 'straight' }, { inseam: 78 }),
    palettes: ['indigo'], aesthetics: ['street', 'heritage'], interests: ['everyday', 'campus', 'music'], fits: ['relaxed'], collection: 'Everyday uniform', addedOn: '2026-08-21', stock: 30,
    look: 'A straight leg from a mid rise.',
    beats: { waist: ['Mid rise', 'Sits just below the navel.'], leg: ['Straight leg', 'The same width at knee and hem.'], cloth: ['Rigid denim', '13 oz cotton with no stretch.'], hem: ['Chain-stitched hem', '78 cm inseam.'] },
  }),
  product({
    id: 'signal-bomber', name: 'Signal Bomber', tagline: 'Two-tone, padded, visible from space.',
    maker: { name: 'Northline Print Co.', place: 'Manchester' }, price: 164, stage: ['#c7f5ff', '#8c9bff'],
    design: design('jacket', { body: ['satin', grad(160, '#2b2fd9', '#8a4dff')], sleeves: ['satin', '#ff5a36'], trim: ['rib-knit', '#15143a'] }, { fit: 'boxy' }, { length: 60 }),
    palettes: ['midnight', 'candy'], aesthetics: ['street', 'futurist'], interests: ['music', 'parties', 'campus'], fits: ['oversized', 'cropped'], collection: 'After dark', addedOn: '2026-12-20', stock: 6,
    look: 'Boxy and short, with sleeves in a colour that refuses to match.',
    beats: { collar: ['Ribbed collar', 'Stands up on its own.'], sleeve: ['Contrast sleeves', 'Lightly padded, with a raglan seam.'], cloth: ['Recycled satin', 'A bright face over a matte lining.'], front: ['Two-way zip', 'Opens from either end.'] },
  }),
  product({
    id: 'workshop-jacket', name: 'Workshop Jacket', tagline: 'Checked canvas with room for layers.',
    maker: { name: 'Fold & Rivet', place: 'Durban' }, price: 142, stage: ['#fbe6b8', '#e8b765'],
    design: design('jacket', { body: ['canvas', '#c98a2e', 'check'], sleeves: ['canvas', '#c98a2e', 'check'], trim: ['suede', '#5a3518'] }, { fit: 'relaxed' }, { length: 74 }),
    palettes: ['earth', 'marigold'], aesthetics: ['heritage', 'cottage'], interests: ['travel', 'art', 'everyday'], fits: ['relaxed', 'oversized'], collection: 'Everyday uniform', addedOn: '2026-10-02',
    look: 'A chore jacket cut wide enough for a jumper.',
    beats: { collar: ['Suede collar', 'Softens where it touches your neck.'], cloth: ['Cotton canvas', 'Yarn-dyed check, so the pattern will not crack or peel.'], front: ['Full front opening', 'Metal zip under a clean placket.'] },
  }),
  product({
    id: 'loop-runner', name: 'Loop Runner', tagline: 'Four colours, one loop, all day.',
    maker: { name: 'Baseline Supply', place: 'Copenhagen' }, price: 112, stage: ['#fff1a8', '#ffb35c'],
    design: design('sneaker', { upper: ['canvas', '#ff6a3d'], panel: ['suede', '#ffd1dc'], sole: ['eva-foam', '#fffaf0'], laces: ['cotton-cord', '#2b2a7c'] }, { cut: 'low' }, { sole: 34 }),
    variants: [recolour('mint', 'Mint', ['upper'], '#63cfae'), recolour('night', 'Night', ['upper'], '#25243f')],
    palettes: ['marigold', 'candy'], aesthetics: ['street', 'futurist'], interests: ['sport', 'campus', 'everyday'], fits: ['relaxed'], collection: 'Campus loud', addedOn: '2026-12-15', stock: 18,
    look: 'A low runner with a rounded, springy sole.',
    beats: { upper: ['Canvas upper', 'Breathes well and dries fast.'], panel: ['Suede side panel', 'Supports the midfoot.'], laces: ['Flat cotton laces', 'Stay tied. Swap them in Create.'], sole: ['EVA foam sole', '34 mm at the heel, and very light.'] },
  }),
  product({
    id: 'stoop-high', name: 'Stoop High', tagline: 'A tall cut in soft white leather.',
    maker: { name: 'Second Block', place: 'Accra' }, price: 148, stage: ['#e6e0ff', '#b6a4f5'],
    design: design('sneaker', { upper: ['full-grain', '#fbf7ee'], panel: ['full-grain', '#5b3df0'], sole: ['natural-rubber', '#f1e6cf'], laces: ['cotton-cord', '#fbf7ee'] }, { cut: 'high' }, { sole: 28 }),
    palettes: ['chalk', 'midnight'], aesthetics: ['street', 'heritage'], interests: ['music', 'sport'], fits: ['fitted'], collection: 'Everyday uniform', addedOn: '2026-11-19',
    look: 'Padded over the ankle, flat underfoot.',
    beats: { upper: ['Full-grain leather', 'Creases slowly and wipes clean.'], panel: ['Violet side panel', 'Stitched on, never printed.'], sole: ['Natural rubber sole', '28 mm cupsole, stitched so it can be replaced.'] },
  }),
  product({
    id: 'velvet-hour-heel', name: 'Velvet Hour Heel', tagline: 'Slim heel, ankle strap, last to leave.',
    maker: { name: 'Casa Marfim', place: 'Porto' }, price: 172, stage: ['#ffc9d9', '#e0567f'],
    design: design('heel', { upper: ['velvet', '#6b1236'], heel: ['brass', '#d6a545'], strap: ['velvet', '#6b1236'] }, { heelShape: 'stiletto', strap: 'ankle' }, { height: 95 }),
    palettes: ['hibiscus', 'midnight'], aesthetics: ['maximal', 'tailored'], interests: ['parties', 'ceremony'], fits: ['fitted'], collection: 'After dark', addedOn: '2026-12-05', stock: 5,
    look: 'A pointed pump on a slim brass heel.',
    beats: { upper: ['Cotton velvet', 'A deep pile that changes with the light.'], strap: ['Ankle strap', 'Five holes, with a small brass buckle.'], heel: ['95 mm brass heel', 'Steel core with a replaceable tip.'], toe: ['Pointed toe', 'Leaves a little extra room at the front.'] },
  }),
  product({
    id: 'low-block-heel', name: 'Terrace Block Heel', tagline: 'The heel you can walk home in.',
    maker: { name: 'Casa Marfim', place: 'Porto' }, price: 134, stage: ['#f3e3c4', '#d3a368'],
    design: design('heel', { upper: ['suede', '#c4713c'], heel: ['stacked-wood', '#8a5a32'], strap: ['suede', '#c4713c'] }, { heelShape: 'block', strap: 'none' }, { height: 55 }),
    variants: [recolour('olive', 'Olive', ['upper', 'strap'], '#6f7440')],
    palettes: ['earth'], aesthetics: ['minimal', 'heritage'], interests: ['everyday', 'ceremony'], fits: ['relaxed'], collection: 'Quiet pieces', addedOn: '2026-09-12',
    look: 'A soft suede pump on a steady wooden block.',
    beats: { upper: ['Suede upper', 'Shapes to your foot within a few wears.'], heel: ['55 mm block heel', 'Stacked wood with a rubber cap.'], toe: ['Almond toe', 'Between round and pointed.'] },
  }),
  product({
    id: 'sunfan-earrings', name: 'Sunfan Earrings', tagline: 'Brass fans tipped with carnelian.',
    maker: { name: 'Kofi Metalworks', place: 'Kumasi' }, price: 64, stage: ['#ffe9b0', '#ff9d6b'],
    design: design('earrings', { metal: ['brass', '#d6a545'], stone: ['carnelian', '#d2512a'] }, { shape: 'fan' }, { size: 58 }),
    palettes: ['marigold', 'earth'], aesthetics: ['heritage', 'maximal'], interests: ['parties', 'ceremony', 'art'], fits: [], collection: 'Made by hand', addedOn: '2026-12-08',
    look: 'Half-moon fans, 58 mm from hook to tip.',
    beats: { shape: ['Pleated fan', 'Hammered over a wooden form.'], metal: ['Recycled brass', 'Darkens with wear. Polish it, or let it age.'], stone: ['Carnelian', 'Each stone sits in a closed bezel.'], clasp: ['Open hook', 'Nickel-free, with a rubber stopper.'] },
  }),
  product({
    id: 'glass-drops', name: 'Rain Glass Drops', tagline: 'Recycled glass, caught mid-fall.',
    maker: { name: 'Krobo Bead House', place: 'Odumase' }, price: 42, stage: ['#c8f5ea', '#6fcfc0'],
    design: design('earrings', { metal: ['sterling', '#cfd3da'], stone: ['glass', grad(180, '#2fb4a0', '#1c6fa8')] }, { shape: 'drop' }, { size: 44 }),
    palettes: ['palm', 'indigo'], aesthetics: ['soft', 'minimal'], interests: ['everyday', 'art'], fits: [], collection: 'Made by hand', addedOn: '2026-10-26', stock: 22,
    look: 'A single teardrop on a silver hook.',
    beats: { stone: ['Recycled glass', 'Cast in clay moulds, with small natural bubbles.'], metal: ['Sterling silver', 'Hallmarked 925.'], shape: ['44 mm drop', 'Clears the jaw on most people.'] },
  }),
  product({
    id: 'tideline-necklace', name: 'Tideline Necklace', tagline: 'Pearls that refuse to be perfect.',
    maker: { name: 'Krobo Bead House', place: 'Odumase' }, price: 98, stage: ['#f1e6ff', '#c6a8e6'],
    design: design('necklace', { metal: ['gold-vermeil', '#f0c04c'], stone: ['pearl', '#f6efe6'] }, { style: 'beaded' }, { length: 42 }),
    palettes: ['chalk', 'candy'], aesthetics: ['soft', 'cottage'], interests: ['ceremony', 'parties'], fits: [], collection: 'Slow mornings', addedOn: '2026-11-11', stock: 9,
    look: 'A collarbone-length strand of irregular pearls.',
    beats: { chain: ['Knotted strand', 'A knot between each pearl, so one break loses only one bead.'], stone: ['Freshwater pearl', 'Each pearl keeps the shape it grew in.'], clasp: ['Vermeil clasp', 'Gold over sterling silver.'] },
  }),
  product({
    id: 'compass-ring', name: 'Compass Ring', tagline: 'A wide band with one bright stone.',
    maker: { name: 'Kofi Metalworks', place: 'Kumasi' }, price: 76, stage: ['#d9e9ff', '#8fb2e8'], sizes: ['5', '6', '7', '8', '9', '10', '11'],
    design: design('ring', { metal: ['sterling', '#cfd3da'], stone: ['glass', '#2c5fd0'] }, { cut: 'cabochon' }, { band: 6 }),
    variants: [recolour('ember', 'Ember', ['stone'], '#d2512a')],
    palettes: ['indigo', 'chalk'], aesthetics: ['minimal', 'futurist'], interests: ['everyday', 'music'], fits: [], collection: 'Quiet pieces', addedOn: '2026-10-19',
    look: 'A 6 mm band around a smooth domed stone.',
    beats: { stone: ['Domed glass', 'Smooth, so it will not catch on knitwear.'], band: ['6 mm band', 'Flat inside, with room for engraving.'], finish: ['Bright polish', 'Fine scratches blend into a satin finish over time.'] },
  }),
  product({
    id: 'raffia-carryall', name: 'Raffia Carryall', tagline: 'Woven by hand, sized for the market.',
    maker: { name: 'Palmline Weavers', place: 'Bolgatanga' }, price: 88, stage: ['#fdeec2', '#f2c14e'],
    design: design('bag', { body: ['raffia', '#dba94f', 'weave'], handle: ['full-grain', '#7a3b1d'], trim: ['raffia', '#c2185b', 'weave'] }, { shape: 'tote' }, { width: 40 }),
    outline: { widthCm: 40, heightCm: 32, depthCm: 16 },
    palettes: ['marigold', 'earth'], aesthetics: ['heritage', 'cottage'], interests: ['travel', 'everyday', 'art'], fits: [], collection: 'Made by hand', addedOn: '2026-12-12',
    look: 'A wide tote that stands up on its own.',
    beats: { body: ['Hand-woven raffia', 'About two days of weaving per bag.'], handle: ['Leather handles', 'Long enough for the shoulder.'], trim: ['Hibiscus band', 'Dyed raffia, woven in rather than sewn on.'], base: ['Double-woven base', 'Holds its shape under weight.'] },
  }),
  product({
    id: 'orbit-bucket', name: 'Orbit Bucket Bag', tagline: 'Plant-based leather with a drawstring.',
    maker: { name: 'Second Block', place: 'Accra' }, price: 126, stage: ['#d8f7c4', '#7ccf8a'],
    design: design('bag', { body: ['cactus-leather', '#17654b'], handle: ['cactus-leather', '#0e4131'], trim: ['cactus-leather', '#ffb92e'] }, { shape: 'bucket' }, { width: 26 }),
    variants: [recolour('plum', 'Plum', ['body', 'handle'], '#5a2149')],
    palettes: ['palm'], aesthetics: ['minimal', 'futurist'], interests: ['everyday', 'campus'], fits: [], collection: 'Everyday uniform', addedOn: '2026-11-23',
    look: 'A round base under a gathered top.',
    beats: { body: ['Cactus-based leather', 'Supple, and wipes clean.'], trim: ['Marigold drawstring band', 'Pulls closed with one hand.'], handle: ['Single strap', 'Adjusts from shoulder to crossbody.'] },
  }),
  product({
    id: 'afterglow-baguette', name: 'Afterglow Baguette', tagline: 'Small bag, big gradient.',
    maker: { name: 'Atelier Zuri', place: 'Lagos' }, price: 104, stage: ['#ffd0f0', '#b08bff'],
    design: design('bag', { body: ['satin', grad(100, '#ff4f9a', '#a04dff', '#3f6bff')], handle: ['brass', '#d6a545'], trim: ['satin', '#7a2fe0'] }, { shape: 'baguette' }, { width: 27 }),
    outline: { widthCm: 27, heightCm: 13, depthCm: 6 },
    palettes: ['candy', 'hibiscus', 'midnight'], aesthetics: ['futurist', 'maximal'], interests: ['parties', 'music'], fits: [], collection: 'After dark', addedOn: '2026-12-22', stock: 7,
    look: 'A short shoulder bag that sits under the arm.',
    beats: { body: ['Padded satin', 'Holds a phone, keys and a lipstick.'], handle: ['Brass handle', 'Cool to the touch and slightly weighted.'], trim: ['Magnetic flap', 'Closes with a quiet click.'] },
  }),
  product({
    id: 'field-bucket-hat', name: 'Field Hat', tagline: 'Dots on top, shade underneath.',
    maker: { name: 'Palmline Weavers', place: 'Bolgatanga' }, price: 34, stage: ['#ffd6cf', '#ff9b8a'], sizes: ['S/M', 'L/XL'],
    design: design('hat', { crown: ['canvas', '#e23a5f', 'dot'], brim: ['canvas', '#e23a5f', 'dot'] }, {}, { brim: 70 }),
    palettes: ['hibiscus', 'candy'], aesthetics: ['cottage', 'street'], interests: ['travel', 'campus', 'sport'], fits: ['relaxed'], collection: 'Slow mornings', addedOn: '2026-11-15', stock: 25,
    look: 'A soft crown with a brim that keeps its curve.',
    beats: { crown: ['Six-panel crown', 'Flat-felled seams, no scratchy edges.'], brim: ['70 mm brim', 'Stitched in rings for structure.'], cloth: ['Cotton canvas', 'Packs flat and springs back.'] },
  }),
  product({
    id: 'harbour-scarf', name: 'Harbour Scarf', tagline: 'Wear it on your head, neck or bag.',
    maker: { name: 'Blue Vat Studio', place: 'Abeokuta' }, price: 46, stage: ['#d3ecff', '#7db7ec'],
    design: design('scarf', { body: ['satin', grad(180, '#1b2a7a', '#2a86c8', '#c9f0e2')], edge: ['cotton-cord', '#ffb92e'] }, {}, { length: 170 }),
    palettes: ['indigo', 'chalk'], aesthetics: ['soft', 'heritage'], interests: ['travel', 'art', 'ceremony'], fits: ['flowing'], collection: 'Slow mornings', addedOn: '2026-12-02',
    look: 'A long, light rectangle with a knotted fringe.',
    beats: { cloth: ['Recycled satin', 'Slides and drapes, but holds a knot.'], drape: ['170 cm long', 'Enough for a full headwrap.'], edge: ['Marigold fringe', 'Knotted by hand along both ends.'] },
  }),
  product({
    id: 'weft-phone-case', name: 'Weft Phone Case', tagline: 'Basket weave for the thing you hold most.',
    maker: { name: 'Second Block', place: 'Accra' }, price: 29, stage: ['#ffe1b8', '#ff9f80'],
    design: design('phonecase', { shell: ['tpu', '#d0175b', 'weave'], ring: ['tpu', '#ffb92e'] }),
    variants: [recolour('indigo', 'Indigo', ['shell'], '#26388a'), recolour('palm', 'Palm', ['shell'], '#0b7a55')],
    sizes: ['apple:iphone-15:base', 'apple:iphone-15:pro', 'apple:iphone-16:base'],
    compatibility: {
      confirmed: ['apple:iphone-15:base', 'apple:iphone-15:pro', 'apple:iphone-16:base'],
      incompatible: [
        { deviceId: 'apple:iphone-15:plus', reason: 'The maker lists the Plus as too large for this mould.' },
        { deviceId: 'apple:iphone-15:pro-max', reason: 'The maker lists the Pro Max as too large for this mould.' },
        { deviceId: 'samsung:galaxy-s24:ultra', reason: 'The maker lists the camera opening as a mismatch.' },
      ],
    },
    palettes: ['hibiscus', 'marigold'], aesthetics: ['heritage', 'maximal', 'street'], interests: ['everyday', 'campus'], fits: [], collection: 'Campus loud', addedOn: '2026-12-23', stock: 40,
    look: 'A flexible shell with a raised over-under weave.',
    beats: { shell: ['Woven texture', 'Moulded into the shell, so it grips and will not peel.'], camera: ['Marigold surround', 'Stands slightly proud to keep the lens off the table.'], edge: ['Soft edge', 'Bends to snap on without tools.'] },
  }),
  product({
    id: 'dial-phone-case', name: 'Dial Phone Case', tagline: 'Smooth leather, brass around the lens.',
    maker: { name: 'Fold & Rivet', place: 'Durban' }, price: 44, stage: ['#dff0d8', '#9cc5a1'],
    design: design('phonecase', { shell: ['cactus-leather', '#17654b'], ring: ['brass', '#d6a545'] }),
    sizes: ['samsung:galaxy-s24:base', 'samsung:galaxy-s24:ultra', 'google:pixel-9:base', 'apple:iphone-15:plus'],
    compatibility: {
      confirmed: ['samsung:galaxy-s24:base', 'samsung:galaxy-s24:ultra', 'google:pixel-9:base', 'apple:iphone-15:plus'],
      incompatible: [
        { deviceId: 'google:pixel-9:pro-xl', reason: 'The maker lists the Pro XL as too tall for this shell.' },
        { deviceId: 'apple:iphone-15:base', reason: 'The maker does not cut this shell for the standard iPhone 15.' },
      ],
    },
    palettes: ['palm', 'earth'], aesthetics: ['minimal', 'tailored'], interests: ['everyday', 'travel'], fits: [], collection: 'Everyday uniform', addedOn: '2026-12-16', stock: 14,
    look: 'A slim leather-wrapped shell with one bright detail.',
    beats: { shell: ['Cactus-based leather', 'Wrapped over a rigid core.'], camera: ['Brass surround', 'Warm metal that darkens with handling.'], edge: ['Open buttons', 'Cut-outs leave every button free.'] },
  }),
  product({
    id: 'weavers-stool', name: 'Weaver’s Stool', tagline: 'A raffia seat you will want to show people.',
    maker: { name: 'Palmline Weavers', place: 'Bolgatanga' }, price: 156, stage: ['#ffe9c4', '#efb06a'],
    design: design('stool', { seat: ['raffia', '#d0175b', 'weave'], frame: ['ash-wood', '#c99a63'] }, {}, { width: 42, height: 45 }),
    variants: [recolour('indigo', 'Indigo', ['seat'], '#26388a'), recolour('natural', 'Natural', ['seat'], '#dbb56e')],
    outline: { widthCm: 42, heightCm: 45, depthCm: 36 },
    palettes: ['hibiscus', 'earth', 'marigold'], aesthetics: ['heritage', 'cottage'], interests: ['art', 'everyday'], fits: [], collection: 'Made by hand', addedOn: '2026-12-19', stock: 8, deliveryDays: [6, 10],
    look: 'Four straight legs under a tightly woven seat.',
    beats: { seat: ['Raffia seat', 'Woven around the frame, with no glue or staples.'], frame: ['Oiled ash frame', 'Pegged joints that can be tightened.'] },
  }),
  product({
    id: 'long-weekend-bench', name: 'Long Weekend Bench', tagline: 'Room for two, or one and a stack of books.',
    maker: { name: 'Palmline Weavers', place: 'Bolgatanga' }, price: 288, stage: ['#d9ecf7', '#8fbfdc'],
    design: design('stool', { seat: ['raffia', '#dbb56e', 'weave'], frame: ['ash-wood', '#7a4a28'] }, {}, { width: 110, height: 45 }),
    outline: { widthCm: 110, heightCm: 45, depthCm: 38 },
    palettes: ['earth', 'marigold'], aesthetics: ['heritage', 'minimal'], interests: ['everyday', 'art'], fits: [], collection: 'Quiet pieces', addedOn: '2026-11-07', stock: 3, deliveryDays: [8, 14],
    look: 'The stool’s long sibling, for a hallway or the foot of a bed.',
    beats: { seat: ['Raffia seat', 'One continuous weave along the full length.'], frame: ['Dark oiled ash', 'A centre rail keeps the span from sagging.'] },
  }),
];

export const productById = new Map(products.map((p) => [p.id, p]));

export function variantDesign(p: Product, variantId?: string): Design {
  const v = p.variants.find((x) => x.id === variantId);
  if (!v || !Object.keys(v.fills).length) return p.design;
  return {
    ...p.design,
    parts: Object.fromEntries(Object.entries(p.design.parts).map(([k, part]) => [k, v.fills[k] ? { ...part, fill: v.fills[k] } : part])),
  };
}

/** Phone cases are sold by device, so their "sizes" are device ids. */
export const sizeLabel = (size: string) => deviceName(size) ?? size;

/** Never says 3D unless the template has a real model. */
export const previewLabel = (p: Product) => (templateById[p.design.templateId].preview === '3d' ? '2D illustration and interactive 3D model' : '2D illustration');
