import type { Material } from './schema';

const m = (
  id: string, name: string, family: Material['family'], rate: number, unit: Material['unit'],
  leadDays: number, sheen: number, swatch: string, note: string, care: string,
  stock: Material['stock'] = 'available',
): Material => ({ id, name, family, rate, unit, leadDays, stock, sheen, swatch, note, care });

/** Mock material catalog. Rates, lead times and stock are demo values, not supplier data. */
export const materials: Material[] = [
  m('cotton-poplin', 'Cotton poplin', 'fabric', 9, 'm', 2, 0.1, '#e9e4da', 'Crisp and breathable. Holds pleats and sharp necklines.', 'Machine wash cool, iron damp.'),
  m('linen', 'Washed linen', 'fabric', 14, 'm', 3, 0.05, '#d8cbb2', 'Airy, with a natural slub. Creases are part of the look.', 'Machine wash cool, line dry.'),
  m('adire-cotton', 'Hand-dyed adire cotton', 'fabric', 22, 'm', 7, 0.1, '#2c3f8f', 'Resist-dyed by hand, so every length differs slightly.', 'Wash separately in cold water.', 'limited'),
  m('satin', 'Recycled satin', 'fabric', 18, 'm', 4, 0.7, '#c98fa6', 'Fluid with a bright sheen. Carries gradients well.', 'Hand wash, cool iron inside out.'),
  m('silk-crepe', 'Silk crepe', 'fabric', 42, 'm', 9, 0.4, '#b9c7b0', 'Heavy drape and a soft glow. Needs an experienced hand.', 'Dry clean.', 'limited'),
  m('velvet', 'Cotton velvet', 'fabric', 26, 'm', 5, 0.35, '#5b1f3d', 'Deep pile that darkens at the folds.', 'Dry clean, steam only.'),
  m('denim', 'Rigid denim', 'fabric', 16, 'm', 3, 0.05, '#3b5a86', '13 oz. Starts stiff and shapes to you.', 'Wash rarely, inside out.'),
  m('wool-suiting', 'Wool suiting', 'fabric', 34, 'm', 6, 0.15, '#4a4a55', 'Tailoring weight that springs back from creases.', 'Dry clean.'),
  m('rib-knit', 'Rib knit', 'knit', 15, 'm', 3, 0.05, '#c2b4a3', 'Stretches with the body. Not suited to structured shapes.', 'Machine wash cool, dry flat.'),
  m('fleece', 'Brushed fleece', 'knit', 13, 'm', 3, 0, '#a7a7b5', 'Soft inside, smooth outside.', 'Machine wash cool.'),
  m('full-grain', 'Full-grain leather', 'leather', 38, 'm', 7, 0.35, '#7a4526', 'Thick and long-wearing. Develops a patina.', 'Wipe clean, condition twice a year.'),
  m('cactus-leather', 'Cactus-based leather', 'leather', 30, 'm', 6, 0.3, '#3f5d45', 'Plant-based alternative with a supple finish.', 'Wipe with a damp cloth.'),
  m('suede', 'Suede', 'leather', 33, 'm', 6, 0, '#a5764f', 'Velvety nap. Avoid heavy rain.', 'Brush when dry.'),
  m('canvas', 'Cotton canvas', 'fabric', 12, 'm', 2, 0.05, '#dcd3bf', 'Sturdy plain weave that takes print well.', 'Spot clean.'),
  m('natural-rubber', 'Natural rubber', 'rubber', 11, 'pair', 4, 0.15, '#f1ebdd', 'Grippy and flexible.', 'Wipe clean.'),
  m('eva-foam', 'Moulded EVA foam', 'rubber', 8, 'pair', 3, 0.1, '#ffffff', 'Very light. Compresses sooner than rubber.', 'Wipe clean.'),
  m('stacked-wood', 'Stacked wood heel', 'rubber', 19, 'pair', 6, 0.25, '#9b6a3f', 'Rigid heel core for block heels.', 'Wipe dry.'),
  m('cotton-cord', 'Cotton cord', 'cord', 3, 'pair', 1, 0.05, '#ffffff', 'Flat woven laces and ties.', 'Machine wash in a bag.'),
  m('satin-ribbon', 'Satin ribbon', 'cord', 5, 'pair', 2, 0.6, '#ffc3d6', 'Dressier tie with a soft bow.', 'Hand wash.'),
  m('brass', 'Recycled brass', 'metal', 0.6, 'g', 4, 0.8, '#d6a545', 'Warm gold tone. Darkens unless polished.', 'Polish with a dry cloth.'),
  m('sterling', 'Sterling silver', 'metal', 1.9, 'g', 5, 0.9, '#cfd3da', 'Bright white metal, hallmarked 925.', 'Store sealed to slow tarnish.'),
  m('gold-vermeil', 'Gold vermeil', 'metal', 3.4, 'g', 8, 0.95, '#f0c04c', 'Gold over sterling silver.', 'Keep away from perfume and water.', 'limited'),
  m('titanium', 'Anodised titanium', 'metal', 2.6, 'g', 10, 0.6, '#7f8dd6', 'Feather-light, colour-shifting. Cannot be resized.', 'Rinse and pat dry.', 'unavailable'),
  m('glass', 'Recycled glass', 'stone', 6, 'piece', 3, 0.9, '#3fb39a', 'Cast beads with small natural bubbles.', 'Wipe clean.'),
  m('carnelian', 'Carnelian', 'stone', 14, 'piece', 5, 0.7, '#d2512a', 'Translucent orange-red stone.', 'Avoid knocks.'),
  m('pearl', 'Freshwater pearl', 'stone', 18, 'piece', 5, 0.75, '#f3ece4', 'Each pearl is slightly irregular.', 'Last on, first off.'),
  m('tpu', 'Flexible TPU', 'rubber', 4, 'piece', 2, 0.25, '#2b2a7c', 'Bendy, grippy shell that absorbs small knocks.', 'Wipe with a damp cloth.'),
  m('ash-wood', 'Oiled ash', 'wood', 24, 'piece', 6, 0.2, '#c99a63', 'Pale hardwood with a visible grain.', 'Dust, and re-oil once a year.'),
  m('raffia', 'Raffia', 'fibre', 13, 'm', 5, 0.1, '#dbb56e', 'Hand-woven palm fibre. Light and strong.', 'Keep dry, reshape by hand.'),
];

export const materialById = new Map(materials.map((x) => [x.id, x]));
