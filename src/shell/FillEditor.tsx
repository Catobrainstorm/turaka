import { useEffect, useState } from 'react';
import type { Fill } from '../domain/schema';
import { solid } from '../domain/templates';
import { fillStops } from '../lib/color';

export const SWATCHES: [string, string][] = [['Hibiscus', '#d0175b'], ['Coral', '#ff7a5c'], ['Marigold', '#ffb92e'], ['Lime', '#b5e04a'], ['Emerald', '#0b7a55'], ['Teal', '#12777f'], ['Sky', '#8cc7f0'], ['Indigo', '#2f3a96'], ['Violet', '#6b3fd4'], ['Lilac', '#c3a9ea'], ['Plum', '#5a2149'], ['Clay', '#c3603a'], ['Cream', '#f7eeda'], ['Ink', '#1c1b2c']];
const DIRECTIONS: [number, string][] = [[0, 'Up'], [45, 'Up and right'], [90, 'Right'], [135, 'Down and right'], [180, 'Down'], [225, 'Down and left'], [270, 'Left'], [315, 'Up and left']];

function ColorField({ value, label, onChange }: { value: string; label: string; onChange: (hex: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const ok = /^#?[0-9a-f]{6}$/i.test(text.trim());
  return (
    <div className="color-field">
      <input type="color" value={value} aria-label={`${label}, picker`} onChange={(e) => onChange(e.target.value)} />
      <input value={text} aria-label={`${label}, hex code`} aria-invalid={!ok} spellCheck={false} onChange={(e) => { const v = e.target.value; setText(v); const m = /^#?([0-9a-f]{6})$/i.exec(v.trim()); if (m) onChange(`#${m[1].toLowerCase()}`); }} onBlur={() => { if (!ok) setText(value); }} />
    </div>
  );
}

/** Solid or gradient, used for product parts and for the shopper's own theme. `key` groups edits made by dragging. */
export function FillEditor({ fill, onChange, gradients = true, arrows }: { fill: Fill; onChange: (f: Fill, key?: string) => void; gradients?: boolean; arrows?: boolean }) {
  const [stop, setStop] = useState(0);
  const stops = fillStops(fill);
  const at = Math.min(stop, stops.length - 1);
  const setColor = (hex: string, key?: string) => onChange(fill.kind === 'solid' ? solid(hex) : { ...fill, stops: stops.map((s, i) => (i === at ? hex : s)) }, key);
  return (
    <>
      {gradients && <div className="mini" role="group" aria-label="Fill"><button type="button" aria-pressed={fill.kind === 'solid'} onClick={() => onChange(solid(stops[at]))}>Solid</button><button type="button" aria-pressed={fill.kind === 'gradient'} onClick={() => fill.kind === 'solid' && onChange({ kind: 'gradient', stops: [stops[0], stops[0] === '#ffb92e' ? '#d0175b' : '#ffb92e'], angle: 180 })}>Gradient</button></div>}
      {fill.kind === 'gradient' && <>
        <div className="gradient-bar" style={{ background: `linear-gradient(90deg, ${stops.join(', ')})` }} />
        <div className="chips" role="group" aria-label="Gradient colours">{stops.map((s, i) => <button key={i} type="button" className="chip" aria-label={`Colour ${i + 1}`} aria-pressed={i === at} onClick={() => setStop(i)}><i style={{ background: s }} />{i + 1}</button>)}
          {stops.length < 4 && <button type="button" className="chip" onClick={() => { onChange({ ...fill, stops: [...stops, '#f7eeda'] }); setStop(stops.length); }}>Add colour</button>}
          {stops.length > 2 && <button type="button" className="chip" onClick={() => onChange({ ...fill, stops: stops.filter((_, i) => i !== at) })}>Remove {at + 1}</button>}</div>
        <label className="slider"><span>Direction <b>{fill.angle}°</b></span><input type="range" min="0" max="360" step="15" value={fill.angle} aria-valuetext={`${fill.angle} degrees`} onChange={(e) => onChange({ ...fill, angle: Number(e.target.value) }, 'angle')} /></label>
        {arrows && <div className="arrows" role="group" aria-label="Direction shortcuts">{DIRECTIONS.map(([a, name]) => <button key={a} type="button" aria-label={name} aria-pressed={fill.angle % 360 === a} onClick={() => onChange({ ...fill, angle: a })}><span style={{ rotate: `${a}deg` }}>↑</span></button>)}</div>}
      </>}
      <div className="swatches">{SWATCHES.map(([n, c]) => <button key={c} type="button" style={{ background: c }} aria-label={n} title={n} aria-pressed={stops[at].toLowerCase() === c} onClick={() => setColor(c)} />)}</div>
      <ColorField value={stops[at]} label={fill.kind === 'gradient' ? `Colour ${at + 1}` : 'Colour'} onChange={(c) => setColor(c, `color:${at}`)} />
    </>
  );
}
