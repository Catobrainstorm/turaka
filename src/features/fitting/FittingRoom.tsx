import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Design, Mannequin as Settings } from '../../domain/schema';
import type { View } from '../../art/ProductArt';
import { LIMITS, SIZES, TONES, bodyOf, closestSize, compareFit, demoMannequin, fitNotes } from '../../lib/fit';
import { diffDesign } from '../../lib/pricing';
import { formatLength } from '../../lib/scale';
import { CloseIcon } from '../../shell/Icons';
import { useApp } from '../../store/app';
import { useGuide } from '../../store/guide';
import { Tour } from '../guide/Tour';
import { Mannequin } from './Mannequin';

const MEASURES = [['bust', 'Bust or chest'], ['waist', 'Waist'], ['hips', 'Hips'], ['inseam', 'Inseam']] as const;

/** Keeps what is typed until it is a usable number, so half-typed values never reach the figure. */
function MeasureInput({ id, label, value, hint, onSave }: { id: (typeof MEASURES)[number][0]; label: string; value: number | null; hint: number; onSave: (v: number | null) => void }) {
  const [text, setText] = useState(value?.toString() ?? '');
  useEffect(() => { if (value === null) setText(''); }, [value]);
  const [min, max] = LIMITS[id];
  const n = Number(text);
  const bad = text !== '' && !(n >= min && n <= max);
  return <label>{label} (cm)<input type="number" inputMode="decimal" min={min} max={max} value={text} placeholder={`${hint} (from size)`} aria-invalid={bad} aria-describedby={bad ? `${id}-e` : undefined}
    onChange={(e) => { const t = e.target.value; setText(t); const v = Number(t); if (t === '') onSave(null); else if (v >= min && v <= max) onSave(v); }} />
    {bad && <small id={`${id}-e`} className="err">Use {min} to {max}.</small>}</label>;
}

interface Props {
  name: string;
  stage: [string, string];
  sizes: string[];
  design: Design;
  /** The starting version, when this one has been customized. */
  original?: Design;
  size: string;
  onSize: (s: string) => void;
  onClose: () => void;
  action: (close: () => void) => ReactNode;
}
type Show = 'yours' | 'original' | 'both';

export function FittingRoom({ name, stage, sizes, design, original, size, onSize, onClose, action }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const { mannequin: m, setMannequin, deleteMannequin } = useApp();
  const [view, setView] = useState<View>('front');
  const [worn, setWorn] = useState(size || m.size);
  const changes = original ? diffDesign(original, design) : [];
  const [show, setShow] = useState<Show>(changes.length ? 'both' : 'yours');
  const [versus, setVersus] = useState<string | null>(null);
  const touring = useGuide((s) => s.tour?.id === 'fitting');
  const { startTour, endTour } = useGuide.getState();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; if (useGuide.getState().tour?.id === 'fitting') endTour(); }; }, [endTour]);
  const body = bodyOf(m);
  const best = closestSize(design, body);
  const pick = (s: string) => { setWorn(s); onSize(s); if (versus === s) setVersus(null); };
  const near = SIZES.filter((s) => s !== worn && Math.abs(SIZES.indexOf(s) - SIZES.indexOf(worn)) === 1);
  const isDemo = JSON.stringify(m) === JSON.stringify(demoMannequin);
  const set = (patch: Partial<Settings>) => setMannequin(patch);
  const base = { key: 'original', design: original ?? design, size: worn, title: 'Original' };
  const mine = { key: 'yours', design, size: worn, title: original && !versus ? 'Yours' : `Size ${worn}` };
  const shown = versus ? [mine, { key: versus, design, size: versus, title: `Size ${versus}` }] : show === 'both' ? [base, mine] : show === 'original' ? [base] : [mine];
  const two = shown.length === 2;
  const compare = (next: Show) => { setShow(next); setVersus(null); };
  const beside = (s: string | null) => { setVersus(s); if (s) setShow('yours'); };
  const close = () => ref.current?.close();

  return (
    <dialog ref={ref} className="fitting" aria-labelledby="fit-h" onClose={onClose}>
      <header><h2 id="fit-h">Fitting room</h2><button type="button" className="link" onClick={() => startTour('fitting')}>How this works</button><button type="button" className="icon-btn" aria-label="Close fitting room" onClick={close}><CloseIcon /></button></header>
      <div className="fitting-body">
        <div className="fit-stage" style={{ background: `linear-gradient(160deg, ${stage[0]}, ${stage[1]})` }}>
          <div className="figures" data-two={two}>{shown.map((x) => <figure key={x.key}><Mannequin design={x.design} size={x.size} settings={m} view={view} label={`${name}, ${x.title}, size ${x.size}, ${view} view. ${fitNotes(x.design, x.size, m).join(' ')}`} />{(two || original) && <figcaption>{x.title}</figcaption>}</figure>)}</div>
          {original && <div className="mini versions" role="group" aria-label="Version">{([['yours', 'Yours'], ['original', 'Original'], ['both', 'Both']] as const).map(([id, l]) => <button key={id} type="button" aria-pressed={!versus && show === id} onClick={() => compare(id)}>{l}</button>)}</div>}
          <div className="mini facing" role="group" aria-label="View">{(['front', 'back'] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{v === 'front' ? 'Front' : 'Back'}</button>)}</div>
        </div>
        <div className="fit-panel">
          <div><h3>{name}</h3><p className="muted">Approximate drawing, not a fitting. Real cloth, cut and bodies vary, and nobody has tested this result.</p></div>
          <fieldset data-tour="fit-size"><legend>Try size</legend><div className="chips">{SIZES.filter((s) => sizes.includes(s)).map((s) => <button key={s} type="button" className="chip" aria-pressed={s === worn} onClick={() => pick(s)}>{s}</button>)}</div></fieldset>
          <div aria-live="polite" className="note-sets">{shown.map((x) => <div key={x.key}>{two && <b>{x.title}</b>}<ul className="notes">{fitNotes(x.design, x.size, m).map((n) => <li key={n}>{n}</li>)}</ul></div>)}</div>
          {best !== worn && <button type="button" className="btn btn-quiet" onClick={() => pick(best)}>Try {best}</button>}
          {original && <section className="differences" aria-labelledby="diff-h"><h3 id="diff-h">Yours and the original</h3>
            {changes.length ? <><p>{compareFit(original, design, m)[0]}</p><ul className="notes">{changes.map((c) => <li key={c.id}>{c.label}{c.detail.startsWith('instead') && <span className="muted">, {c.detail}</span>}</li>)}</ul></> : <p>You haven’t changed anything yet, so both look the same.</p>}</section>}
          <fieldset data-tour="fit-compare"><legend>Compare with another size</legend><div className="chips"><button type="button" className="chip" aria-pressed={!versus} onClick={() => beside(null)}>None</button>{near.map((s) => <button key={s} type="button" className="chip" aria-pressed={versus === s} onClick={() => beside(s)}>{s}</button>)}</div></fieldset>
          {action(close)}
          <hr />
          <div data-tour="fit-body"><h3>The mannequin</h3><p className="muted">{isDemo ? 'These are made-up defaults. Change only what you want to.' : 'Saved on this device only.'} No photo needed.</p></div>
          <fieldset><legend>Skin tone</legend><div className="tones">{TONES.map((t, i) => <button key={t} type="button" style={{ background: t }} aria-label={`Tone ${i + 1} of ${TONES.length}`} aria-pressed={m.tone === t} onClick={() => set({ tone: t })} />)}</div></fieldset>
          <label className="slider"><span>Height <b>{formatLength(m.heightCm, 'cm')}, {formatLength(m.heightCm, 'in')}</b></span><input type="range" min={LIMITS.heightCm[0]} max={LIMITS.heightCm[1]} value={m.heightCm} onChange={(e) => set({ heightCm: Number(e.target.value) })} /></label>
          <label>Usual clothing size<select value={m.size} onChange={(e) => set({ size: e.target.value })}>{SIZES.map((s) => <option key={s}>{s}</option>)}</select></label>
          <details><summary>Add measurements (optional)</summary><div className="two">{MEASURES.map(([id, label]) => <MeasureInput key={id} id={id} label={label} value={m[id]} hint={bodyOf({ ...m, [id]: null })[id]} onSave={(v) => set({ [id]: v })} />)}</div></details>
          {!isDemo && <button type="button" className="link" onClick={deleteMannequin}>Delete my details</button>}
        </div>
      </div>
      {touring && <Tour id="fitting" />}
    </dialog>
  );
}
