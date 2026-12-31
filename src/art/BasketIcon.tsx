const ITEMS = [
  { color: '#ffb92e', d: 'M10 25 q0-11 7-11 t7 11z' },
  { color: '#d81e63', d: 'M22 25 q1-15 8-14 t7 14z' },
  { color: '#0b9a6b', d: 'M17 25 q0-17 7-17 t7 17z' },
];

/** Turaka's woven basket. Goods rise above the rim and strands take colour as it fills. */
export function BasketIcon({ count = 0, size = 28 }: { count?: number; size?: number }) {
  const goods = count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : 3;
  const rows = Math.min(4, count);
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="basket-icon">
      <path d="M11 25 C11 3 37 3 37 25" fill="none" stroke="currentColor" strokeWidth="2.6" />
      {ITEMS.map((it, i) => <path key={i} d={it.d} fill={it.color} className="basket-good" data-in={i < goods} />)}
      <clipPath id="basket-body"><path d="M6 25 H42 L37.5 42 Q37 44 35 44 H13 Q11 44 10.5 42 Z" /></clipPath>
      <g clipPath="url(#basket-body)">
        <rect x="4" y="24" width="40" height="22" fill="var(--basket-base, #fff)" />
        {Array.from({ length: 32 }, (_, i) => {
          const [r, c] = [Math.floor(i / 8), i % 8];
          const lit = 3 - r < rows;
          const over = (r + c) % 2 === 0;
          return <rect key={i} x={4.6 + c * 5} y={25.6 + r * 5} width={over ? 5.4 : 3.2} height={over ? 3.2 : 5.4} rx="1.2"
            className="basket-strand" fill={lit ? (over ? '#ffb92e' : '#e8743b') : 'currentColor'} opacity={lit ? 1 : over ? 0.42 : 0.2} />;
        })}
      </g>
      <path d="M6 25 H42 L37.5 42 Q37 44 35 44 H13 Q11 44 10.5 42 Z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M4 25 H44" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
