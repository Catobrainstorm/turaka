/**
 * Core vocabulary. `Design` is the hinge of the app: catalog products, drafts,
 * AI concepts, basket previews and 3D models all read the same object.
 */

export type CategoryId = 'clothing' | 'footwear' | 'jewelry' | 'bags' | 'accessories' | 'home';

export type TemplateId =
  | 'dress' | 'top' | 'trousers' | 'jacket'
  | 'sneaker' | 'heel'
  | 'earrings' | 'necklace' | 'ring'
  | 'bag' | 'hat' | 'scarf'
  | 'phonecase' | 'stool';

/** At least two stops for a gradient; `angle` follows the CSS convention (180 = top to bottom). */
export type Fill =
  | { kind: 'solid'; color: string }
  | { kind: 'gradient'; stops: string[]; angle: number };

export type PatternId = 'plain' | 'stripe' | 'check' | 'dot' | 'adire' | 'weave';

export interface PartDesign {
  materialId: string;
  fill: Fill;
  pattern?: PatternId;
}

export interface Design {
  templateId: TemplateId;
  parts: Record<string, PartDesign>;
  /** Discrete choices, e.g. neckline: 'square'. Keys come from the template. */
  options: Record<string, string>;
  /** Continuous choices, in the unit the template declares. */
  dims: Record<string, number>;
  engraving?: string;
}

// ---- Materials -------------------------------------------------------------

export type MaterialFamily = 'fabric' | 'knit' | 'leather' | 'rubber' | 'cord' | 'metal' | 'stone' | 'fibre' | 'wood';

/** Every number here is invented for the demo. No supplier is being quoted. */
export interface Material {
  id: string;
  name: string;
  family: MaterialFamily;
  /** Demo cost in USD per `unit`. */
  rate: number;
  unit: 'm' | 'pair' | 'piece' | 'g';
  leadDays: number;
  stock: 'available' | 'limited' | 'unavailable';
  /** 0 = matte, 1 = mirror. Used by both the 2D art and the 3D materials. */
  sheen: number;
  swatch: string;
  note: string;
  care: string;
}

// ---- Templates -------------------------------------------------------------

export interface PartSpec {
  id: string;
  label: string;
  families: MaterialFamily[];
  /** Units of material consumed, for pricing. */
  usage: number;
}

export interface OptionSpec {
  id: string;
  label: string;
  choices: { id: string; label: string; cost: number }[];
}

export interface DimSpec {
  id: string;
  label: string;
  unit: 'cm' | 'mm';
  min: number;
  max: number;
  step: number;
  default: number;
}

export interface Template {
  id: TemplateId;
  name: string;
  category: CategoryId;
  /** What preview actually exists. Only becomes '3d' once a model is built. */
  preview: '2d' | '3d';
  tryOn: boolean;
  engravable: boolean;
  labour: number;
  makeDays: number;
  parts: PartSpec[];
  options: OptionSpec[];
  dims: DimSpec[];
  keywords: string[];
  starter: Design;
}

// ---- Catalog ---------------------------------------------------------------

export type PaletteId = 'hibiscus' | 'marigold' | 'palm' | 'indigo' | 'earth' | 'chalk' | 'midnight' | 'candy';
export type AestheticId = 'soft' | 'street' | 'tailored' | 'heritage' | 'futurist' | 'cottage' | 'maximal' | 'minimal';
export type InterestId = 'parties' | 'campus' | 'sport' | 'art' | 'music' | 'travel' | 'ceremony' | 'everyday';
export type FitId = 'fitted' | 'relaxed' | 'oversized' | 'flowing' | 'cropped' | 'longline';
export type PriceBandId = 'under50' | '50to100' | '100to200' | 'over200';

/** Listed by the maker. A device in neither list is unconfirmed, whatever its measurements. */
export interface Compatibility {
  confirmed: string[];
  incompatible: { deviceId: string; reason: string }[];
}

/** One beat of the product story: a view, a spot on the artwork, and what it explains. */
export interface Feature {
  id: string;
  label: string;
  detail: string;
  kind: 'silhouette' | 'detail' | 'material' | 'construction' | 'care' | 'size';
  /** Position on the 400×500 artwork, in percent. */
  spot: { x: number; y: number };
  zoom: number;
}

export interface Variant {
  id: string;
  name: string;
  /** Fills that replace the base design's, by part. */
  fills: Record<string, Fill>;
}

export interface Product {
  id: string;
  name: string;
  tagline: string;
  maker: { name: string; place: string };
  category: CategoryId;
  price: number;
  design: Design;
  variants: Variant[];
  sizes: string[];
  /** Overall size as listed by the maker. Left out when the maker has not supplied it; never estimated. */
  outline?: { widthCm: number; heightCm: number; depthCm?: number };
  /** Only on products that must fit another device. */
  compatibility?: Compatibility;
  stock: number;
  deliveryDays: [number, number];
  /** Two colours for the stage behind the artwork. */
  stage: [string, string];
  palettes: PaletteId[];
  aesthetics: AestheticId[];
  interests: InterestId[];
  fits: FitId[];
  collection: string;
  addedOn: string;
  features: Feature[];
}

// ---- Shopper ---------------------------------------------------------------

export interface Taste {
  palettes: PaletteId[];
  patterns: PatternId[];
  aesthetics: AestheticId[];
  categories: CategoryId[];
  interests: InterestId[];
  prices: PriceBandId[];
  fits: FitId[];
}

export const emptyTaste: Taste = {
  palettes: [], patterns: [], aesthetics: [], categories: [], interests: [], prices: [], fits: [],
};

export type Theme = { background: Fill };

export type ReviewStatus = 'not-needed' | 'needed' | 'requested' | 'approved' | 'changes-suggested';

/** What a maker sent back. In this demo the reply is generated from the same rules the studio uses. */
export interface MakerReply { text: string; suggestion?: Design }

export interface Draft {
  id: string;
  name: string;
  design: Design;
  /** The starting point: the product as sold, or the blank template. Used to compare and to price changes. */
  original: Design;
  baseProductId?: string;
  size: string;
  /** The shopper's own words, when the design began as a description. */
  brief?: string;
  updatedAt: number;
  review?: {
    status: 'requested' | 'approved' | 'changes-suggested';
    /** The exact design and size that was sent. Any later edit makes the review out of date. */
    of: string;
    requestedAt: number;
    note: string;
    reply?: MakerReply;
  };
}

/** Everything is optional. A null measurement falls back to the typical size's chart value. */
export interface Mannequin {
  tone: string;
  heightCm: number;
  size: string;
  bust: number | null;
  waist: number | null;
  hips: number | null;
  inseam: number | null;
}

export interface OrderLine {
  name: string;
  detail: string;
  qty: number;
  /** Full price each, customization included. */
  unitPrice: number;
  /** The part of `unitPrice` that pays for changes. */
  customPart?: number;
  changes?: string[];
  design: Design;
  stage: [string, string];
}

/** A snapshot, so later catalog changes never rewrite a past order. Holds no delivery address. */
export interface Order {
  ref: string;
  placedAt: number;
  lines: OrderLine[];
  subtotal: number;
  customization: number;
  delivery: number;
  total: number;
  deliveryLabel: string;
  days: [number, number];
  method: string;
}

export type BasketLine =
  | { id: string; kind: 'ready'; productId: string; variantId: string; size: string; qty: number }
  | { id: string; kind: 'custom'; draftId: string; size: string; qty: number };
