import { luminance } from '../lib/color';

/** Over-under cloth built from a set of colours. The shopper's taste becomes the textile. */
export function Weave({ colors, cols = 9, rows = 9, className }: { colors: string[]; cols?: number; rows?: number; className?: string }) {
  const weft = colors;
  const warp = [...colors].sort((a, b) => luminance(b) - luminance(a));
  const S = 20;
  return (
    <svg viewBox={`0 0 ${cols * S} ${rows * S}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <rect width="100%" height="100%" fill="#1b1747" />
      {Array.from({ length: rows * cols }, (_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const over = (r + c) % 2 === 0;
        const fill = over ? weft[r % weft.length] : warp[c % warp.length];
        const [x, y, w, h] = over ? [c * S - 3, r * S + 1.4, S + 6, S - 2.8] : [c * S + 1.4, r * S - 3, S - 2.8, S + 6];
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} rx="5" fill={fill} className="strand" />
            <rect x={over ? x + 5 : x + 2.5} y={over ? y + 2.5 : y + 5} width={over ? w - 10 : 3} height={over ? 3 : h - 10} rx="1.5" fill="#fff" opacity=".28" />
          </g>
        );
      })}
    </svg>
  );
}
