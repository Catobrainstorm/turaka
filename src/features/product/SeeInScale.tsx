import { useState } from 'react';
import type { Design, Product } from '../../domain/schema';
import { DesignShape } from '../../art/ProductArt';
import { outlineBox } from '../../art/geometry';
import { formatLength, measuresOf, references, roomFit, scaleMode, type LengthUnit, type Reference } from '../../lib/scale';
import { useApp } from '../../store/app';

function Dim({ x1, y1, x2, y2, text, f }: { x1: number; y1: number; x2: number; y2: number; text: string; f: number }) {
  const upright = x1 === x2;
  const t = f * 0.45;
  return (
    <g stroke="currentColor" strokeWidth={f * 0.09} className="dim">
      <path d={upright ? `M${x1 - t},${y1}h${t * 2}M${x1},${y1}V${y2}M${x1 - t},${y2}h${t * 2}` : `M${x1},${y1 - t}v${t * 2}M${x1},${y1}H${x2}M${x2},${y1 - t}v${t * 2}`} fill="none" pathLength={1} />
      <text stroke="none" fill="currentColor" fontSize={f} fontWeight="650" textAnchor={upright ? 'end' : 'middle'} x={upright ? x1 - f * 0.7 : (x1 + x2) / 2} y={upright ? (y1 + y2) / 2 + f * 0.35 : y1 + f * 1.35}>{text}</text>
    </g>
  );
}

const RefShape = ({ r, x, y, f }: { r: Reference; x: number; y: number; f: number }) => (
  <g><rect x={x} y={y} width={r.w} height={r.h} rx={r.id === 'card' ? 0.32 : 0.1} fill="#fff" stroke="#1b1747" strokeWidth={f * 0.06} />
    {r.id === 'a4' ? [0.16, 0.26, 0.36, 0.46].map((t) => <path key={t} d={`M${x + 3},${y + r.h * t}h${r.w - 6 - t * 6}`} stroke="#1b174755" strokeWidth=".35" />) : <rect x={x + 0.8} y={y + 1.7} width="1.2" height=".9" rx=".2" fill="#ffb92e" />}</g>
);

/** Everything here is in real centimetres: one SVG unit is one centimetre. */
function Front({ p, design, r, unit }: { p: Product; design: Design; r: Reference; unit: LengthUnit }) {
  const { widthCm: w, heightCm: h } = p.outline!;
  const box = outlineBox(design)!;
  const k = w / box.w;
  const above = p.design.templateId === 'bag' ? (box.y - 70) * k : 1;
  const span = w + r.w;
  const f = Math.max(span, h + above) * 0.05;
  const gap = f * 1.6;
  const floor = Math.max(h + above, r.h);
  const left = f * 5.4;
  const [W, H] = [left + w + gap + r.w + f, floor + f * 3.3];
  return (
    <svg viewBox={`0 ${-f * 0.5} ${W} ${H}`} role="img" aria-label={`${p.name}, ${formatLength(w, unit)} wide and ${formatLength(h, unit)} tall, beside an ${r.name} at the same scale`}>
      <path d={`M0,${floor}H${W}`} stroke="currentColor" strokeOpacity=".25" strokeWidth={f * 0.06} />
      <svg x={left} y={floor - h} width={w} height={h} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} preserveAspectRatio="none" overflow="visible"><DesignShape design={design} /></svg>
      <RefShape r={r} x={left + w + gap} y={floor - r.h} f={f} />
      <Dim f={f} x1={left} x2={left + w} y1={floor + f * 0.8} y2={floor + f * 0.8} text={formatLength(w, unit)} />
      <Dim f={f} x1={left - f * 0.9} x2={left - f * 0.9} y1={floor - h} y2={floor} text={formatLength(h, unit)} />
      <text x={left + w + gap + r.w / 2} y={floor + f * 2} textAnchor="middle" fontSize={f * 0.85} fill="currentColor">{r.name}</text>
    </svg>
  );
}

function Volume({ p, unit }: { p: Product; unit: LengthUnit }) {
  const { widthCm: w, heightCm: h, depthCm: d = 0 } = p.outline!;
  const [dx, dy] = [d * 0.7, d * 0.4];
  const f = Math.max(w + dx, h + dy) * 0.055;
  const [x, y] = [f * 5.2, f + dy];
  return (
    <svg viewBox={`0 0 ${x + w + dx + f * 6} ${y + h + f * 2.6}`} role="img" aria-label={`Box showing the space it takes: ${formatLength(w, unit)} wide, ${formatLength(h, unit)} tall, ${formatLength(d, unit)} deep`}>
      <g stroke="#1b1747" strokeWidth={f * 0.08} strokeLinejoin="round">
        <path d={`M${x},${y} l${dx},${-dy} h${w} l${-dx},${dy} Z`} fill={p.stage[0]} /><path d={`M${x + w},${y} l${dx},${-dy} v${h} l${-dx},${dy} Z`} fill={p.stage[1]} /><rect x={x} y={y} width={w} height={h} fill="#fff" fillOpacity=".75" />
      </g>
      <Dim f={f} x1={x} x2={x + w} y1={y + h + f * 0.8} y2={y + h + f * 0.8} text={formatLength(w, unit)} />
      <Dim f={f} x1={x - f * 0.9} x2={x - f * 0.9} y1={y} y2={y + h} text={formatLength(h, unit)} />
      <text x={x + w + dx * 0.6 + f * 0.6} y={y + h - dy * 0.3 + f * 0.6} fontSize={f} fontWeight="650" fill="currentColor">{formatLength(d, unit)}</text>
    </svg>
  );
}

function Room({ p, unit }: { p: Product; unit: LengthUnit }) {
  const [room, setRoom] = useState({ widthCm: 300, lengthCm: 280 });
  const fit = roomFit(p, room)!;
  const { widthCm: w, depthCm: d = 0 } = p.outline!;
  const slider = (key: 'widthCm' | 'lengthCm', label: string) => (
    <label className="slider"><span>{label} <b>{formatLength(room[key], unit)}</b></span><input type="range" min="80" max="600" step="10" value={room[key]} aria-valuetext={formatLength(room[key], unit)} onChange={(e) => setRoom({ ...room, [key]: Number(e.target.value) })} /></label>
  );
  return (
    <>
      <svg viewBox={`-10 -10 ${room.widthCm + 20} ${room.lengthCm + 20}`} role="img" aria-label="Floor plan with the product against one wall">
        <rect width={room.widthCm} height={room.lengthCm} fill="#fff" stroke="#1b1747" strokeWidth="5" />
        <rect x={(room.widthCm - w) / 2} y="3" width={w} height={d} rx="3" fill={fit.fits ? '#d0175b' : '#8a8799'} className="slide" />
      </svg>
      <div className="two">{slider('widthCm', 'Room width')}{slider('lengthCm', 'Room length')}</div>
      <p role="status">{fit.fits ? `It takes ${fit.share < 0.01 ? 'under 1' : Math.round(fit.share * 100)}% of the floor and leaves ${formatLength(fit.ahead, unit)} in front.` : 'It is larger than this room.'}</p>
    </>
  );
}

export function SeeInScale({ product: p, design }: { product: Product; design: Design }) {
  const unit = useApp((s) => s.unit);
  const setUnit = useApp((s) => s.setUnit);
  const mode = scaleMode(p);
  const all = measuresOf(p);
  const [ref, setRef] = useState<Reference>(() => (Math.max(0, ...all.map((m) => m.cm)) < 14 ? references[1] : references[0]));
  const [view, setView] = useState<'front' | 'volume' | 'room'>('front');
  const [line, setLine] = useState(all[0]?.id);
  const views = [['front', 'Front'], ...(p.outline?.depthCm ? [['volume', 'Space it takes']] : []), ...(p.category === 'home' && p.outline?.depthCm ? [['room', 'In a room']] : [])] as ['front' | 'volume' | 'room', string][];
  const m = all.find((x) => x.id === line);

  return (
    <section className="tool" aria-labelledby="scale-h">
      <div className="section-head"><h2 id="scale-h">See in scale</h2>
        {mode !== 'none' && <div className="mini" role="group" aria-label="Units">{(['cm', 'in'] as const).map((u) => <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}>{u === 'cm' ? 'cm' : 'inches'}</button>)}</div>}</div>
      {mode === 'none' && <p>{p.maker.name} hasn’t listed any dimensions for this product, so there is nothing to draw to scale.{p.compatibility && ' Check your exact model below instead.'}</p>}
      {mode === 'outline' && <>
        {views.length > 1 && <div className="chips" role="group" aria-label="View">{views.map(([id, label]) => <button key={id} type="button" className="chip" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}</div>}
        <div className="plot">{view === 'front' ? <Front p={p} design={design} r={ref} unit={unit} /> : view === 'volume' ? <Volume p={p} unit={unit} /> : <Room p={p} unit={unit} />}</div>
        {view === 'volume' && <p className="muted">A plain box at the listed size, not a model of the product.</p>}
        {view === 'front' && p.category === 'bags' && <p className="muted">Measurements are for the body. The handle length isn’t listed.</p>}
      </>}
      {mode === 'lines' && m && <>
        {all.length > 1 && <div className="chips">{all.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={x.id === line} onClick={() => setLine(x.id)}>{x.label}</button>)}</div>}
        <div className="plot">{(() => {
          const W = Math.max(m.cm, ref.w); const f = W * 0.055;
          return <svg viewBox={`${-f} ${-f} ${W + f * 2} ${ref.h + f * 5.5}`} role="img" aria-label={`${m.label}, ${formatLength(m.cm, unit)}, as a line above a ${ref.name} at the same scale`}>
            <path d={`M0,${f * 0.6}H${m.cm}`} stroke="#d0175b" strokeWidth={f * 0.5} /><Dim f={f} x1={0} x2={m.cm} y1={f * 1.5} y2={f * 1.5} text="" /><text x="0" y={f * 3.1} fontSize={f} fontWeight="650" fill="currentColor">{formatLength(m.cm, unit)}</text>
            <RefShape r={ref} x={0} y={f * 4} f={f} /></svg>;
        })()}</div>
        <p className="muted">The maker lists {all.length > 1 ? 'only these lengths' : `only the ${m.label.toLowerCase()}`}, so it’s drawn as a line. A full outline would mean guessing the rest.</p>
      </>}
      {mode !== 'none' && view === 'front' && <div className="chips" role="group" aria-label="Compare with">{references.map((r) => <button key={r.id} type="button" className="chip" aria-pressed={r.id === ref.id} onClick={() => setRef(r)}>{r.name}</button>)}</div>}
      {mode !== 'none' && <dl className="facts">{all.map((x) => <div key={x.id}><dt>{x.label}</dt><dd>{formatLength(x.cm, unit)}</dd></div>)}</dl>}
    </section>
  );
}
