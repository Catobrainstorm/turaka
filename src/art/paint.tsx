import { createContext, useContext, useId, type ReactNode } from 'react';
import type { Design, Fill, PatternId } from '../domain/schema';
import { materialById } from '../domain/materials';
import { fillStops, luminance } from '../lib/color';

export const DesignContext = createContext<Design | null>(null);

function usePart(id: string) {
  const design = useContext(DesignContext)!;
  const part = design.parts[id];
  const material = materialById.get(part.materialId);
  return { ...part, sheen: material?.sheen ?? 0.1, metal: material?.family === 'metal' };
}

const safe = (id: string) => id.replace(/[^a-zA-Z0-9]/g, '');

/** CSS-style angle to an SVG gradient vector. */
function FillGradient({ id, fill }: { id: string; fill: Fill }) {
  const stops = fillStops(fill);
  const a = ((fill.kind === 'gradient' ? fill.angle : 180) - 90) * (Math.PI / 180);
  const [dx, dy] = [Math.cos(a) / 2, Math.sin(a) / 2];
  return (
    <linearGradient id={id} x1={0.5 - dx} y1={0.5 - dy} x2={0.5 + dx} y2={0.5 + dy}>
      {stops.map((c, i) => <stop key={i} offset={stops.length > 1 ? i / (stops.length - 1) : 0} stopColor={c} />)}
    </linearGradient>
  );
}

function Pattern({ id, kind, fill }: { id: string; kind: PatternId; fill: Fill }) {
  const stops = fillStops(fill);
  const light = stops.reduce((s, c) => s + luminance(c), 0) / stops.length > 0.45;
  const c = light ? '#1d7a55' : '#ffffff';
  const o = light ? 0.75 : 0.5;
  switch (kind) {
    case 'stripe':
      return <pattern id={id} width="15" height="15" patternUnits="userSpaceOnUse"><rect width="4" height="15" fill={c} opacity={o} /></pattern>;
    case 'check':
      return <pattern id={id} width="34" height="34" patternUnits="userSpaceOnUse">
        <rect width="13" height="34" fill="#3b1d08" opacity=".32" /><rect width="34" height="13" fill="#3b1d08" opacity=".32" />
        <rect x="22" width="2" height="34" fill="#fff" opacity=".55" /><rect y="22" width="34" height="2" fill="#fff" opacity=".55" />
      </pattern>;
    case 'dot':
      return <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="3.6" fill={c} opacity=".85" /><circle cx="17" cy="17" r="3.6" fill={c} opacity=".85" /></pattern>;
    case 'adire':
      return <pattern id={id} width="46" height="46" patternUnits="userSpaceOnUse" fill="none" stroke="#dfe8ff" opacity=".8">
        <circle cx="23" cy="23" r="4" fill="#dfe8ff" stroke="none" />
        <circle cx="23" cy="23" r="10" strokeWidth="2.4" strokeDasharray="3 2" />
        <circle cx="23" cy="23" r="17" strokeWidth="1.8" strokeDasharray="2 3.4" />
        <path d="M0 0l6 6M46 0l-6 6M0 46l6-6M46 46l-6-6" strokeWidth="2.4" />
      </pattern>;
    case 'weave':
      return <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
        <rect x=".5" y="1" width="10" height="8" rx="2.5" fill="#fff" opacity=".28" /><rect x="10.5" y="11" width="10" height="8" rx="2.5" fill="#fff" opacity=".28" />
        <rect x="11" y=".5" width="8" height="10" rx="2.5" fill="#3b1d08" opacity=".2" /><rect x="1" y="10.5" width="8" height="10" rx="2.5" fill="#3b1d08" opacity=".2" />
      </pattern>;
    default: return null;
  }
}

function Light({ id, sheen, metal }: { id: string; sheen: number; metal: boolean }) {
  return metal ? (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2=".6">
      <stop offset="0" stopColor="#000" stopOpacity=".28" /><stop offset=".22" stopColor="#fff" stopOpacity=".75" />
      <stop offset=".42" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#000" stopOpacity=".3" />
      <stop offset=".8" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#000" stopOpacity=".2" />
    </linearGradient>
  ) : (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2=".25">
      <stop offset="0" stopColor="#000" stopOpacity=".12" /><stop offset=".28" stopColor="#fff" stopOpacity={0.1 + sheen * 0.35} />
      <stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".24" />
    </linearGradient>
  );
}

/** A closed panel of one part: fill, pattern, clipped folds, then light. */
export function Piece({ d, part, children, evenOdd }: { d: string; part: string; children?: ReactNode; evenOdd?: boolean }) {
  const id = safe(useId());
  const { fill, pattern = 'plain', sheen, metal } = usePart(part);
  const rule = evenOdd ? 'evenodd' : undefined;
  return (
    <g>
      <defs>
        <FillGradient id={`f${id}`} fill={fill} />
        <Light id={`l${id}`} sheen={sheen} metal={metal} />
        <Pattern id={`p${id}`} kind={pattern} fill={fill} />
        <clipPath id={`c${id}`}><path d={d} clipRule={rule} /></clipPath>
      </defs>
      <path d={d} fill={`url(#f${id})`} fillRule={rule} />
      {pattern !== 'plain' && <path d={d} fill={`url(#p${id})`} fillRule={rule} />}
      {children && <g clipPath={`url(#c${id})`}>{children}</g>}
      <path d={d} fill={`url(#l${id})`} fillRule={rule} stroke="#1b1747" strokeOpacity=".16" strokeWidth="1.2" />
    </g>
  );
}

/** A stroked part: straps, laces, chains, hoops. */
export function Cord({ d, part, width, dash }: { d: string; part: string; width: number; dash?: string }) {
  const { fill, sheen, metal } = usePart(part);
  const color = fillStops(fill)[0];
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash}>
      <path d={d} stroke="#1b1747" strokeOpacity=".3" strokeWidth={width + 2} />
      <path d={d} stroke={color} strokeWidth={width} />
      <path d={d} stroke="#fff" strokeOpacity={metal ? 0.65 : 0.15 + sheen * 0.4} strokeWidth={width * 0.28} transform={`translate(${-width * 0.18} ${-width * 0.18})`} />
    </g>
  );
}

/** Soft fold lines. Must sit inside a Piece so they are clipped to it. */
export function Folds({ lines, width = 9 }: { lines: string[]; width?: number }) {
  const id = safe(useId());
  return (
    <g fill="none" strokeLinecap="round">
      <filter id={id} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={width / 2.6} /></filter>
      <g filter={`url(#${id})`}>
        {lines.map((d, i) => <path key={i} d={d} stroke={i % 2 ? '#fff' : '#120a30'} strokeOpacity={i % 2 ? 0.24 : 0.27} strokeWidth={width} />)}
      </g>
    </g>
  );
}

export const Mirror = ({ children }: { children: ReactNode }) => <g transform="translate(400 0) scale(-1 1)">{children}</g>;
