import type { Design, Fill, PatternId } from '../../domain/schema';
import { materialById, materials } from '../../domain/materials';
import { patterns } from '../../domain/taste';
import { templateById } from '../../domain/templates';
import { fillCss } from '../../lib/color';
import { naturalColour } from '../../lib/pricing';
import { allowedPatterns, allowsGradient, withMaterial } from '../../lib/rules';
import { FillEditor } from '../../shell/FillEditor';

type Edit = (d: Design, key?: string) => void;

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

export function SurfaceControls({ design: d, part, setPart, edit }: { design: Design; part: string; setPart: (p: string) => void; edit: Edit }) {
  const t = templateById[d.templateId];
  const spec = t.parts.find((p) => p.id === part)!;
  const now = d.parts[part];
  const m = materialById.get(now.materialId)!;
  const paint = (fill: Fill, key?: string) => edit({ ...d, parts: { ...d.parts, [part]: { ...now, fill } } }, key);
  const setPattern = (pattern: PatternId) => { const { pattern: _old, ...rest } = now; edit({ ...d, parts: { ...d.parts, [part]: pattern === 'plain' ? rest : { ...rest, pattern } } }); };
  const allowed = allowedPatterns(m);
  return (
    <div className="controls">
      <fieldset><legend>Part</legend><div className="chips">{t.parts.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={p.id === part} onClick={() => setPart(p.id)}><i style={{ background: fillCss(d.parts[p.id].fill) }} />{p.label}</button>)}</div></fieldset>
      <fieldset><legend>Material</legend><div className="materials">{materials.filter((x) => spec.families.includes(x.family)).map((x) => (
        <button key={x.id} type="button" aria-pressed={x.id === m.id} disabled={x.stock === 'unavailable'} onClick={() => edit(withMaterial(d, part, x.id))}><i style={{ background: x.swatch }} /><b>{x.name}</b><small>{x.stock === 'unavailable' ? 'Out of stock' : `$${x.rate} per ${x.unit}${x.stock === 'limited' ? ', limited' : ''}`}</small></button>))}</div>
        <p className="muted">{m.note}</p></fieldset>
      {naturalColour(m) ? <p className="muted">{m.name} keeps its natural colour.</p> : <fieldset><legend>Colour</legend><FillEditor key={part} fill={now.fill} gradients={allowsGradient(m)} onChange={(f, k) => paint(f, k && `${part}:${k}`)} /></fieldset>}
      {allowed.length > 1 && <fieldset><legend>Pattern</legend><div className="chips">{patterns.filter((p) => allowed.includes(p.id)).map((p) => <button key={p.id} type="button" className="chip" aria-pressed={(now.pattern ?? 'plain') === p.id} onClick={() => setPattern(p.id)}>{p.name}</button>)}</div></fieldset>}
    </div>
  );
}
