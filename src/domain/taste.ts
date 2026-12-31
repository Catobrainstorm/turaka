import type { AestheticId, CategoryId, FitId, InterestId, PaletteId, PatternId, PriceBandId, Taste } from './schema';

export const palettes: { id: PaletteId; name: string; colors: string[] }[] = [
  { id: 'hibiscus', name: 'Hibiscus', colors: ['#d81e63', '#ff6f91', '#7a1f4a'] },
  { id: 'marigold', name: 'Marigold', colors: ['#ffb92e', '#ff6a3d', '#ffe29a'] },
  { id: 'palm', name: 'Palm', colors: ['#0b7a55', '#63cfae', '#b9d98a'] },
  { id: 'indigo', name: 'Indigo', colors: ['#26388a', '#5d82d8', '#c9d7ff'] },
  { id: 'earth', name: 'Earth', colors: ['#c4713c', '#7a4526', '#e6c79a'] },
  { id: 'chalk', name: 'Chalk', colors: ['#fbf7ee', '#d9d3c6', '#b8b4c4'] },
  { id: 'midnight', name: 'Midnight', colors: ['#1c1b3a', '#5b3df0', '#4a4a66'] },
  { id: 'candy', name: 'Candy', colors: ['#ff5fa8', '#a98bff', '#8ff0d4'] },
];
export const patterns: { id: PatternId; name: string }[] = [
  { id: 'plain', name: 'Plain' }, { id: 'stripe', name: 'Stripes' }, { id: 'check', name: 'Checks' },
  { id: 'dot', name: 'Dots' }, { id: 'adire', name: 'Resist dye' }, { id: 'weave', name: 'Weaves' },
];
/** `showcase` is the product whose artwork stands in for the look. */
export const aesthetics: { id: AestheticId; name: string; hint: string; showcase: string }[] = [
  { id: 'soft', name: 'Soft', hint: 'Fluid, light, romantic', showcase: 'harbour-scarf' },
  { id: 'street', name: 'Street', hint: 'Boxy, loud, layered', showcase: 'loop-runner' },
  { id: 'tailored', name: 'Tailored', hint: 'Sharp, pressed, precise', showcase: 'tide-trousers' },
  { id: 'heritage', name: 'Heritage', hint: 'Dyed, woven, by hand', showcase: 'market-day-dress' },
  { id: 'futurist', name: 'Futurist', hint: 'Shiny, odd, electric', showcase: 'signal-bomber' },
  { id: 'cottage', name: 'Cottage', hint: 'Washed, easy, sunlit', showcase: 'bell-blouse' },
  { id: 'maximal', name: 'Maximal', hint: 'More is the point', showcase: 'sundown-gown' },
  { id: 'minimal', name: 'Minimal', hint: 'Quiet, clean, exact', showcase: 'slip-of-moss' },
];
export const categories: { id: CategoryId; name: string; showcase: string }[] = [
  { id: 'clothing', name: 'Clothing', showcase: 'signal-bomber' },
  { id: 'footwear', name: 'Footwear', showcase: 'stoop-high' },
  { id: 'jewelry', name: 'Jewelry', showcase: 'sunfan-earrings' },
  { id: 'bags', name: 'Bags', showcase: 'raffia-carryall' },
  { id: 'accessories', name: 'Accessories', showcase: 'field-bucket-hat' },
  { id: 'home', name: 'Home', showcase: 'weavers-stool' },
];
export const interests: { id: InterestId; name: string }[] = [
  { id: 'everyday', name: 'Everyday life' }, { id: 'parties', name: 'Going out' }, { id: 'campus', name: 'Campus' },
  { id: 'sport', name: 'Sport' }, { id: 'art', name: 'Making art' }, { id: 'music', name: 'Live music' },
  { id: 'travel', name: 'Travel' }, { id: 'ceremony', name: 'Weddings and ceremonies' },
];
export const priceBands: { id: PriceBandId; name: string; min: number; max: number }[] = [
  { id: 'under50', name: 'Under $50', min: 0, max: 50 },
  { id: '50to100', name: '$50 to $100', min: 50, max: 100 },
  { id: '100to200', name: '$100 to $200', min: 100, max: 200 },
  { id: 'over200', name: '$200 and up', min: 200, max: Infinity },
];
export const fits: { id: FitId; name: string; hint: string }[] = [
  { id: 'fitted', name: 'Fitted', hint: 'Close to the body' }, { id: 'relaxed', name: 'Relaxed', hint: 'Room to move' },
  { id: 'oversized', name: 'Oversized', hint: 'Deliberately big' }, { id: 'flowing', name: 'Flowing', hint: 'Swings when you walk' },
  { id: 'cropped', name: 'Cropped', hint: 'Ends early' }, { id: 'longline', name: 'Longline', hint: 'Ends late' },
];

export const inBand = (price: number, id: PriceBandId) => {
  const b = priceBands.find((x) => x.id === id)!;
  return price >= b.min && price < b.max;
};

/** Fictional shopper used by "Continue with a demo account". */
export const demoAccount: { name: string; taste: Taste; wishlist: string[] } = {
  name: 'Ada (demo)',
  taste: {
    palettes: ['marigold', 'hibiscus'], patterns: ['adire', 'weave'], aesthetics: ['heritage', 'maximal'],
    categories: ['clothing', 'jewelry', 'bags'], interests: ['parties', 'art'], prices: ['50to100', '100to200'], fits: ['flowing', 'relaxed'],
  },
  wishlist: ['sunfan-earrings', 'market-day-dress'],
};
