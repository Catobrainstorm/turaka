/** Phones a shopper can choose from. Names only: no dimensions, because fit is never inferred. */
export const devices = [
  { id: 'apple', name: 'Apple', models: [
    { id: 'iphone-15', name: 'iPhone 15', variants: [['base', 'Standard'], ['plus', 'Plus'], ['pro', 'Pro'], ['pro-max', 'Pro Max']] },
    { id: 'iphone-16', name: 'iPhone 16', variants: [['base', 'Standard'], ['plus', 'Plus'], ['pro', 'Pro'], ['pro-max', 'Pro Max']] },
  ] },
  { id: 'samsung', name: 'Samsung', models: [
    { id: 'galaxy-s24', name: 'Galaxy S24', variants: [['base', 'Standard'], ['plus', 'Plus'], ['ultra', 'Ultra']] },
    { id: 'galaxy-s25', name: 'Galaxy S25', variants: [['base', 'Standard'], ['plus', 'Plus'], ['ultra', 'Ultra']] },
  ] },
  { id: 'google', name: 'Google', models: [
    { id: 'pixel-8', name: 'Pixel 8', variants: [['base', 'Standard'], ['pro', 'Pro']] },
    { id: 'pixel-9', name: 'Pixel 9', variants: [['base', 'Standard'], ['pro', 'Pro'], ['pro-xl', 'Pro XL']] },
  ] },
];

const names = new Map<string, string>();
for (const b of devices) for (const m of b.models) for (const [v, label] of m.variants) {
  names.set(`${b.id}:${m.id}:${v}`, v === 'base' ? m.name : `${m.name} ${label}`);
}

export const deviceName = (id: string) => names.get(id);
