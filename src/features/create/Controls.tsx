import { useEffect, useState } from 'react';
import type { Design, Fill, PatternId } from '../../domain/schema';
import { materialById, materials } from '../../domain/materials';
import { patterns } from '../../domain/taste';
import { solid, templateById } from '../../domain/templates';
import { fillCss, fillStops } from '../../lib/color';
import { naturalColour } from '../../lib/pricing';
import { allowedPatterns, allowsGradient, withMaterial } from '../../lib/rules';

type Edit = (d: Design, key?: string) => void;
const SWATCHES: [string, string][] = [['Hibiscus', '#d0175b'], ['Coral', '#ff7a5c'], ['Marigold', '#ffb92e'], ['Lime', '#b5e04a'], ['Emerald', '#0b7a55'], ['Teal', '#12777f'], ['Sky', '#8cc7f0'], ['Indigo', '#2f3a96'], ['Violet', '#6b3fd4'], ['Lilac', '#c3a9ea'], ['Plum', '#5a2149'], ['Clay', '#c3603a'], ['Cream', '#f7eeda'], ['Ink', '#1c1b2c']];

export function ShapeControls({ design: d, edit }: { design: Design; edit: Edit }) {
  const t = templateById[d.templateId];
  return (
    <div className="controls">
      {t.options.map((o) => (
        <fieldset key={o.id}><legend>{o.label}</legend><div className="chips">{o.choices.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={d.options[o.id] === c.id} onClick={() => edit({ ...d, options: { ...d.options, [o.id]: c.id } })}>{c.label}</button>)}</div></fieldset>
      ))}
      {t.dims.map((x) => (
        <label key={x.id} className="slider"><span>{x.label} <b>{d.dims[x.id]} {x.unit}</b></span>
          <input type="range" min={x.min} max={x.max} step={x.step} value={d.dims[x.id]} aria-valuetext={`${d.dims[x.id]} ${x.unit}`} onChange={(e) => edit({ ...d, dims: { ...d.dims, [x.id]: Number(e.target.value) } }, `dim:${x.id}`)} /></label>
      ))}
      {t.engravable && <label>Engraving<input value={d.engraving ?? ''} maxLength={24} placeholder="Up to 24 characters" onChange={(e) => { const { engraving: _old, ...rest } = d; edit(e.target.value ? { ...rest, engraving: e.target.value } : rest, 'engraving'); }} /><small className="muted">Listed with your design. It isn’t drawn on the preview.</small></label>}
      {!t.options.length && !t.dims.length && <p className="muted">This template has one shape. Change its colour and materials instead.</p>}
    </div>
  );
}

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

export function SurfaceControls({ design: d, part, setPart, edit }: { design: Design; part: string; setPart: (p: string) => void; edit: Edit }) {
  const t = templateById[d.templateId];
  const spec = t.parts.find((p) => p.id === part)!;
  const now = d.parts[part];
  const m = materialById.get(now.materialId)!;
  const [stop, setStop] = useState(0);
  const stops = fillStops(now.fill);
  const at = Math.min(stop, stops.length - 1);
  const paint = (fill: Fill, key?: string) => edit({ ...d, parts: { ...d.parts, [part]: { ...now, fill } } }, key);
  const setColor = (hex: string, key?: string) => paint(now.fill.kind === 'solid' ? solid(hex) : { ...now.fill, stops: stops.map((s, i) => (i === at ? hex : s)) }, key);
  const setPattern = (pattern: PatternId) => { const { pattern: _old, ...rest } = now; edit({ ...d, parts: { ...d.parts, [part]: pattern === 'plain' ? rest : { ...rest, pattern } } }); };
  const allowed = allowedPatterns(m);
  return (
    <div className="controls">
      <fieldset><legend>Part</legend><div className="chips">{t.parts.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={p.id === part} onClick={() => { setPart(p.id); setStop(0); }}><i style={{ background: fillCss(d.parts[p.id].fill) }} />{p.label}</button>)}</div></fieldset>
      <fieldset><legend>Material</legend><div className="materials">{materials.filter((x) => spec.families.includes(x.family)).map((x) => (
        <button key={x.id} type="button" aria-pressed={x.id === m.id} disabled={x.stock === 'unavailable'} onClick={() => edit(withMaterial(d, part, x.id))}><i style={{ background: x.swatch }} /><b>{x.name}</b><small>{x.stock === 'unavailable' ? 'Out of stock' : `$${x.rate} per ${x.unit}${x.stock === 'limited' ? ', limited' : ''}`}</small></button>))}</div>
        <p className="muted">{m.note}</p></fieldset>
      {naturalColour(m) ? <p className="muted">{m.name} keeps its natural colour.</p> : <fieldset><legend>Colour</legend>
        {allowsGradient(m) && <div className="mini" role="group" aria-label="Fill"><button type="button" aria-pressed={now.fill.kind === 'solid'} onClick={() => paint(solid(stops[0]))}>Solid</button><button type="button" aria-pressed={now.fill.kind === 'gradient'} onClick={() => now.fill.kind === 'solid' && paint({ kind: 'gradient', stops: [stops[0], stops[0] === '#ffb92e' ? '#d0175b' : '#ffb92e'], angle: 180 })}>Gradient</button></div>}
        {now.fill.kind === 'gradient' && <>
          <div className="gradient-bar" style={{ background: `linear-gradient(90deg, ${stops.join(', ')})` }} />
          <div className="chips" role="group" aria-label="Gradient colours">{stops.map((s, i) => <button key={i} type="button" className="chip" aria-pressed={i === at} onClick={() => setStop(i)}><i style={{ background: s }} />{i + 1}</button>)}
            {stops.length < 4 && <button type="button" className="chip" onClick={() => { paint({ ...(now.fill as Extract<Fill, { kind: 'gradient' }>), stops: [...stops, '#f7eeda'] }); setStop(stops.length); }}>Add colour</button>}
            {stops.length > 2 && <button type="button" className="chip" onClick={() => paint({ ...(now.fill as Extract<Fill, { kind: 'gradient' }>), stops: stops.filter((_, i) => i !== at) })}>Remove {at + 1}</button>}</div>
          <label className="slider"><span>Direction <b>{now.fill.angle}°</b></span><input type="range" min="0" max="360" step="15" value={now.fill.angle} onChange={(e) => paint({ kind: 'gradient', stops, angle: Number(e.target.value) }, 'angle')} /></label>
        </>}
        <div className="swatches">{SWATCHES.map(([n, c]) => <button key={c} type="button" style={{ background: c }} aria-label={n} title={n} aria-pressed={stops[at].toLowerCase() === c} onClick={() => setColor(c)} />)}</div>
        <ColorField value={stops[at]} label={now.fill.kind === 'gradient' ? `Colour ${at + 1}` : 'Colour'} onChange={(c) => setColor(c, `color:${part}:${at}`)} /></fieldset>}
      {allowed.length > 1 && <fieldset><legend>Pattern</legend><div className="chips">{patterns.filter((p) => allowed.includes(p.id)).map((p) => <button key={p.id} type="button" className="chip" aria-pressed={(now.pattern ?? 'plain') === p.id} onClick={() => setPattern(p.id)}>{p.name}</button>)}</div></fieldset>}
    </div>
  );
}
