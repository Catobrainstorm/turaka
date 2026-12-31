import type { Design, Fill, Template, TemplateId } from './schema';

export const solid = (color: string): Fill => ({ kind: 'solid', color });
export const grad = (angle: number, ...stops: string[]): Fill => ({ kind: 'gradient', stops, angle });

const neckline = {
  id: 'neckline', label: 'Neckline', choices: [
    { id: 'round', label: 'Round', cost: 0 },
    { id: 'v', label: 'V-neck', cost: 4 },
    { id: 'square', label: 'Square', cost: 6 },
    { id: 'sweetheart', label: 'Sweetheart', cost: 12 },
  ],
};
const sleeves = {
  id: 'sleeves', label: 'Sleeves', choices: [
    { id: 'none', label: 'Sleeveless', cost: 0 },
    { id: 'short', label: 'Short', cost: 8 },
    { id: 'puff', label: 'Puff', cost: 16 },
    { id: 'long', label: 'Long', cost: 14 },
    { id: 'loose', label: 'Loose bell', cost: 20 },
  ],
};

/** `preview` is '3d' only where src/three/build.ts makes a real model. A test holds the two together. */
const list: Template[] = [
  {
    id: 'dress', name: 'Dress', category: 'clothing', preview: '3d', tryOn: true, engravable: false,
    labour: 48, makeDays: 9,
    parts: [
      { id: 'body', label: 'Body', families: ['fabric', 'knit'], usage: 2.6 },
      { id: 'sleeves', label: 'Sleeves', families: ['fabric', 'knit'], usage: 0.7 },
      { id: 'waist', label: 'Waistband', families: ['fabric', 'leather', 'cord'], usage: 0.2 },
    ],
    options: [
      neckline, sleeves,
      { id: 'silhouette', label: 'Silhouette', choices: [
        { id: 'column', label: 'Column', cost: 0 }, { id: 'aline', label: 'A-line', cost: 8 }, { id: 'full', label: 'Full skirt', cost: 24 },
      ] },
    ],
    dims: [{ id: 'length', label: 'Length from shoulder', unit: 'cm', min: 80, max: 150, step: 1, default: 115 }],
    keywords: ['dress', 'gown', 'frock', 'maxi'],
    starter: {
      templateId: 'dress', options: { neckline: 'round', sleeves: 'short', silhouette: 'aline' }, dims: { length: 115 },
      parts: { body: { materialId: 'cotton-poplin', fill: solid('#f3efe6') }, sleeves: { materialId: 'cotton-poplin', fill: solid('#f3efe6') }, waist: { materialId: 'cotton-poplin', fill: solid('#ddd5c4') } },
    },
  },
  {
    id: 'top', name: 'Top', category: 'clothing', preview: '3d', tryOn: true, engravable: false, labour: 24, makeDays: 6,
    parts: [
      { id: 'body', label: 'Body', families: ['fabric', 'knit'], usage: 1.3 },
      { id: 'sleeves', label: 'Sleeves', families: ['fabric', 'knit'], usage: 0.6 },
    ],
    options: [neckline, sleeves, { id: 'fit', label: 'Fit', choices: [
      { id: 'slim', label: 'Slim', cost: 0 }, { id: 'relaxed', label: 'Relaxed', cost: 0 }, { id: 'boxy', label: 'Boxy', cost: 3 },
    ] }],
    dims: [{ id: 'length', label: 'Length from shoulder', unit: 'cm', min: 42, max: 78, step: 1, default: 62 }],
    keywords: ['top', 'shirt', 'tee', 'blouse', 't-shirt', 'corset'],
    starter: {
      templateId: 'top', options: { neckline: 'round', sleeves: 'short', fit: 'relaxed' }, dims: { length: 62 },
      parts: { body: { materialId: 'cotton-poplin', fill: solid('#f3efe6') }, sleeves: { materialId: 'cotton-poplin', fill: solid('#f3efe6') } },
    },
  },
  {
    id: 'trousers', name: 'Trousers', category: 'clothing', preview: '3d', tryOn: true, engravable: false, labour: 36, makeDays: 8,
    parts: [
      { id: 'legs', label: 'Legs', families: ['fabric', 'knit', 'leather'], usage: 1.9 },
      { id: 'waist', label: 'Waistband', families: ['fabric', 'leather', 'knit'], usage: 0.2 },
    ],
    options: [
      { id: 'rise', label: 'Rise', choices: [{ id: 'low', label: 'Low', cost: 0 }, { id: 'mid', label: 'Mid', cost: 0 }, { id: 'high', label: 'High', cost: 4 }] },
      { id: 'leg', label: 'Leg width', choices: [{ id: 'slim', label: 'Slim', cost: 0 }, { id: 'straight', label: 'Straight', cost: 3 }, { id: 'wide', label: 'Wide', cost: 10 }] },
    ],
    dims: [{ id: 'inseam', label: 'Inseam', unit: 'cm', min: 20, max: 90, step: 1, default: 78 }],
    keywords: ['trousers', 'pants', 'jeans', 'slacks', 'shorts'],
    starter: {
      templateId: 'trousers', options: { rise: 'mid', leg: 'straight' }, dims: { inseam: 78 },
      parts: { legs: { materialId: 'cotton-poplin', fill: solid('#e7e0d2') }, waist: { materialId: 'cotton-poplin', fill: solid('#d6cdbb') } },
    },
  },
  {
    id: 'jacket', name: 'Jacket', category: 'clothing', preview: '2d', tryOn: true, engravable: false, labour: 68, makeDays: 12,
    parts: [
      { id: 'body', label: 'Body', families: ['fabric', 'leather', 'knit'], usage: 1.9 },
      { id: 'sleeves', label: 'Sleeves', families: ['fabric', 'leather', 'knit'], usage: 0.9 },
      { id: 'trim', label: 'Collar and trim', families: ['fabric', 'leather', 'knit'], usage: 0.3 },
    ],
    options: [{ id: 'fit', label: 'Fit', choices: [{ id: 'slim', label: 'Slim', cost: 0 }, { id: 'relaxed', label: 'Relaxed', cost: 4 }, { id: 'boxy', label: 'Boxy', cost: 6 }] }],
    dims: [{ id: 'length', label: 'Length from shoulder', unit: 'cm', min: 48, max: 100, step: 1, default: 66 }],
    keywords: ['jacket', 'coat', 'blazer', 'bomber'],
    starter: {
      templateId: 'jacket', options: { fit: 'relaxed' }, dims: { length: 66 },
      parts: { body: { materialId: 'canvas', fill: solid('#e7e0d2') }, sleeves: { materialId: 'canvas', fill: solid('#e7e0d2') }, trim: { materialId: 'canvas', fill: solid('#cbbfa8') } },
    },
  },
  {
    id: 'sneaker', name: 'Sneakers', category: 'footwear', preview: '2d', tryOn: false, engravable: true, labour: 44, makeDays: 14,
    parts: [
      { id: 'upper', label: 'Upper', families: ['leather', 'fabric', 'knit'], usage: 0.5 },
      { id: 'panel', label: 'Side panel', families: ['leather', 'fabric'], usage: 0.2 },
      { id: 'sole', label: 'Sole', families: ['rubber'], usage: 1 },
      { id: 'laces', label: 'Laces', families: ['cord'], usage: 1 },
    ],
    options: [{ id: 'cut', label: 'Cut', choices: [{ id: 'low', label: 'Low', cost: 0 }, { id: 'high', label: 'High', cost: 12 }] }],
    dims: [{ id: 'sole', label: 'Sole height', unit: 'mm', min: 20, max: 50, step: 1, default: 30 }],
    keywords: ['sneaker', 'sneakers', 'trainer', 'trainers', 'kicks', 'shoe', 'shoes'],
    starter: {
      templateId: 'sneaker', options: { cut: 'low' }, dims: { sole: 30 },
      parts: { upper: { materialId: 'canvas', fill: solid('#f3efe6') }, panel: { materialId: 'canvas', fill: solid('#d6cdbb') }, sole: { materialId: 'natural-rubber', fill: solid('#ffffff') }, laces: { materialId: 'cotton-cord', fill: solid('#ffffff') } },
    },
  },
  {
    id: 'heel', name: 'Heels', category: 'footwear', preview: '2d', tryOn: false, engravable: true, labour: 58, makeDays: 16,
    parts: [
      { id: 'upper', label: 'Upper', families: ['leather', 'fabric'], usage: 0.4 },
      { id: 'heel', label: 'Heel', families: ['rubber', 'metal'], usage: 1 },
      { id: 'strap', label: 'Ankle strap', families: ['leather', 'cord', 'fabric'], usage: 0.1 },
    ],
    options: [
      { id: 'heelShape', label: 'Heel shape', choices: [{ id: 'block', label: 'Block', cost: 0 }, { id: 'stiletto', label: 'Stiletto', cost: 9 }] },
      { id: 'strap', label: 'Strap', choices: [{ id: 'none', label: 'None', cost: 0 }, { id: 'ankle', label: 'Ankle strap', cost: 7 }] },
    ],
    dims: [{ id: 'height', label: 'Heel height', unit: 'mm', min: 30, max: 110, step: 5, default: 75 }],
    keywords: ['heel', 'heels', 'pump', 'pumps', 'stiletto'],
    starter: {
      templateId: 'heel', options: { heelShape: 'block', strap: 'none' }, dims: { height: 75 },
      parts: { upper: { materialId: 'suede', fill: solid('#e7e0d2') }, heel: { materialId: 'stacked-wood', fill: solid('#c9b692') }, strap: { materialId: 'suede', fill: solid('#e7e0d2') } },
    },
  },
  {
    id: 'earrings', name: 'Earrings', category: 'jewelry', preview: '3d', tryOn: false, engravable: false, labour: 22, makeDays: 6,
    parts: [
      { id: 'metal', label: 'Metal', families: ['metal'], usage: 9 },
      { id: 'stone', label: 'Embellishment', families: ['stone'], usage: 2 },
    ],
    options: [{ id: 'shape', label: 'Shape', choices: [{ id: 'hoop', label: 'Hoop', cost: 0 }, { id: 'drop', label: 'Drop', cost: 5 }, { id: 'fan', label: 'Fan', cost: 11 }] }],
    dims: [{ id: 'size', label: 'Drop length', unit: 'mm', min: 15, max: 80, step: 1, default: 45 }],
    keywords: ['earring', 'earrings', 'hoops', 'studs'],
    starter: {
      templateId: 'earrings', options: { shape: 'drop' }, dims: { size: 45 },
      parts: { metal: { materialId: 'sterling', fill: solid('#cfd3da') }, stone: { materialId: 'glass', fill: solid('#e7e0d2') } },
    },
  },
  {
    id: 'necklace', name: 'Necklace', category: 'jewelry', preview: '3d', tryOn: false, engravable: true, labour: 26, makeDays: 7,
    parts: [
      { id: 'metal', label: 'Chain', families: ['metal'], usage: 14 },
      { id: 'stone', label: 'Pendant', families: ['stone'], usage: 1 },
    ],
    options: [{ id: 'style', label: 'Style', choices: [{ id: 'pendant', label: 'Pendant', cost: 0 }, { id: 'beaded', label: 'Beaded', cost: 15 }] }],
    dims: [{ id: 'length', label: 'Chain length', unit: 'cm', min: 36, max: 70, step: 1, default: 45 }],
    keywords: ['necklace', 'pendant', 'chain', 'choker', 'beads'],
    starter: {
      templateId: 'necklace', options: { style: 'pendant' }, dims: { length: 45 },
      parts: { metal: { materialId: 'sterling', fill: solid('#cfd3da') }, stone: { materialId: 'glass', fill: solid('#e7e0d2') } },
    },
  },
  {
    id: 'ring', name: 'Ring', category: 'jewelry', preview: '3d', tryOn: false, engravable: true, labour: 28, makeDays: 7,
    parts: [
      { id: 'metal', label: 'Band', families: ['metal'], usage: 6 },
      { id: 'stone', label: 'Stone', families: ['stone'], usage: 1 },
    ],
    options: [{ id: 'cut', label: 'Stone cut', choices: [{ id: 'cabochon', label: 'Cabochon', cost: 0 }, { id: 'square', label: 'Square', cost: 8 }] }],
    dims: [{ id: 'band', label: 'Band width', unit: 'mm', min: 2, max: 9, step: 0.5, default: 4 }],
    keywords: ['ring', 'band', 'signet'],
    starter: {
      templateId: 'ring', options: { cut: 'cabochon' }, dims: { band: 4 },
      parts: { metal: { materialId: 'sterling', fill: solid('#cfd3da') }, stone: { materialId: 'glass', fill: solid('#e7e0d2') } },
    },
  },
  {
    id: 'bag', name: 'Bag', category: 'bags', preview: '3d', tryOn: false, engravable: true, labour: 40, makeDays: 10,
    parts: [
      { id: 'body', label: 'Body', families: ['leather', 'fabric', 'fibre'], usage: 0.9 },
      { id: 'handle', label: 'Handles', families: ['leather', 'fabric', 'cord', 'metal'], usage: 0.2 },
      { id: 'trim', label: 'Trim', families: ['leather', 'fabric', 'fibre'], usage: 0.2 },
    ],
    options: [{ id: 'shape', label: 'Shape', choices: [{ id: 'tote', label: 'Tote', cost: 0 }, { id: 'bucket', label: 'Bucket', cost: 9 }, { id: 'baguette', label: 'Baguette', cost: 6 }] }],
    dims: [{ id: 'width', label: 'Width', unit: 'cm', min: 18, max: 46, step: 1, default: 34 }],
    keywords: ['bag', 'tote', 'handbag', 'purse', 'bucket', 'clutch'],
    starter: {
      templateId: 'bag', options: { shape: 'tote' }, dims: { width: 34 },
      parts: { body: { materialId: 'canvas', fill: solid('#efe8d8') }, handle: { materialId: 'canvas', fill: solid('#cbbfa8') }, trim: { materialId: 'canvas', fill: solid('#cbbfa8') } },
    },
  },
  {
    id: 'hat', name: 'Bucket hat', category: 'accessories', preview: '3d', tryOn: false, engravable: false, labour: 18, makeDays: 5,
    parts: [
      { id: 'crown', label: 'Crown', families: ['fabric', 'fibre', 'leather', 'knit'], usage: 0.4 },
      { id: 'brim', label: 'Brim', families: ['fabric', 'fibre', 'leather', 'knit'], usage: 0.4 },
    ],
    options: [],
    dims: [{ id: 'brim', label: 'Brim width', unit: 'mm', min: 40, max: 110, step: 5, default: 65 }],
    keywords: ['hat', 'cap'],
    starter: {
      templateId: 'hat', options: {}, dims: { brim: 65 },
      parts: { crown: { materialId: 'canvas', fill: solid('#efe8d8') }, brim: { materialId: 'canvas', fill: solid('#ddd3bf') } },
    },
  },
  {
    id: 'scarf', name: 'Scarf', category: 'accessories', preview: '2d', tryOn: false, engravable: false, labour: 14, makeDays: 4,
    parts: [
      { id: 'body', label: 'Cloth', families: ['fabric', 'knit'], usage: 1 },
      { id: 'edge', label: 'Fringe', families: ['cord', 'fabric'], usage: 0.2 },
    ],
    options: [],
    dims: [{ id: 'length', label: 'Length', unit: 'cm', min: 90, max: 200, step: 5, default: 160 }],
    keywords: ['scarf', 'wrap', 'shawl', 'headwrap'],
    starter: {
      templateId: 'scarf', options: {}, dims: { length: 160 },
      parts: { body: { materialId: 'satin', fill: solid('#efe8d8') }, edge: { materialId: 'cotton-cord', fill: solid('#cbbfa8') } },
    },
  },
  {
    id: 'phonecase', name: 'Phone case', category: 'accessories', preview: '3d', tryOn: false, engravable: true, labour: 9, makeDays: 4,
    parts: [
      { id: 'shell', label: 'Shell', families: ['rubber', 'leather'], usage: 1 },
      { id: 'ring', label: 'Camera surround', families: ['rubber', 'metal', 'leather'], usage: 1 },
    ],
    options: [], dims: [],
    keywords: ['phone', 'case', 'cover'],
    starter: {
      templateId: 'phonecase', options: {}, dims: {},
      parts: { shell: { materialId: 'tpu', fill: solid('#efe8d8') }, ring: { materialId: 'tpu', fill: solid('#cbbfa8') } },
    },
  },
  {
    id: 'stool', name: 'Stool or bench', category: 'home', preview: '3d', tryOn: false, engravable: true, labour: 62, makeDays: 14,
    parts: [
      { id: 'seat', label: 'Seat', families: ['fibre', 'leather', 'fabric'], usage: 1.2 },
      { id: 'frame', label: 'Frame', families: ['wood'], usage: 4 },
    ],
    options: [],
    dims: [
      { id: 'width', label: 'Width', unit: 'cm', min: 32, max: 130, step: 1, default: 42 },
      { id: 'height', label: 'Seat height', unit: 'cm', min: 30, max: 75, step: 1, default: 45 },
    ],
    keywords: ['stool', 'bench', 'seat', 'furniture', 'chair'],
    starter: {
      templateId: 'stool', options: {}, dims: { width: 42, height: 45 },
      parts: { seat: { materialId: 'raffia', fill: solid('#efe8d8'), pattern: 'weave' }, frame: { materialId: 'ash-wood', fill: solid('#d8c29c') } },
    },
  },
];

export const templates = list;
export const templateById = Object.fromEntries(list.map((t) => [t.id, t])) as Record<TemplateId, Template>;

/** Problems that would make a design unreadable to its template. Empty means valid. */
export function designProblems(d: Design, families: Map<string, { family: string }>): string[] {
  const t = templateById[d.templateId];
  const out: string[] = [];
  for (const p of t.parts) {
    const chosen = d.parts[p.id];
    if (!chosen) { out.push(`missing part ${p.id}`); continue; }
    const fam = families.get(chosen.materialId)?.family;
    if (!fam) out.push(`unknown material ${chosen.materialId}`);
    else if (!(p.families as string[]).includes(fam)) out.push(`${chosen.materialId} cannot be used for ${p.id}`);
  }
  for (const o of t.options) if (!o.choices.some((c) => c.id === d.options[o.id])) out.push(`bad option ${o.id}`);
  for (const x of t.dims) { const v = d.dims[x.id]; if (!(v >= x.min && v <= x.max)) out.push(`bad dimension ${x.id}`); }
  return out;
}
