const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usdCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** The only place the demo currency is decided. */
export const money = (n: number) => (Number.isInteger(n) ? usd : usdCents).format(n);
