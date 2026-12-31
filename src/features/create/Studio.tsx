import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { deviceName } from '../../domain/devices';
import { templateById } from '../../domain/templates';
import { sizeLabel } from '../../domain/catalog';
import { draftFromProduct, draftFromTemplate, sizesFor } from '../../lib/drafts';
import { money } from '../../lib/money';
import { estimate, sameDesign, stageOf } from '../../lib/pricing';
import { HOLD_TEXT, holdOn } from '../../lib/review';
import { draftIssues } from '../../lib/rules';
import { PrevIcon } from '../../shell/Icons';
import { usePageTitle } from '../../shell/Shell';
import { Empty, Loading } from '../../shell/States';
import { useApp } from '../../store/app';
import { useOpenDraft, useStudio } from '../../store/studio';
import { FittingRoom } from '../fitting/FittingRoom';
import { ShapeControls, SurfaceControls } from './Controls';
import { DesignStage } from './DesignStage';
import { MakerAssistant } from './MakerAssistant';

type Tab = 'shape' | 'surface' | 'maker';

export default function Studio() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { load, edit, patch, undo, redo, missing } = useStudio();
  const canUndo = useStudio((s) => s.past.length > 0);
  const canRedo = useStudio((s) => s.future.length > 0);
  const draft = useOpenDraft();
  const saved = useApp((s) => !!draft && !!s.drafts[draft.id]);
  const addCustom = useApp((s) => s.addCustom);
  const [tab, setTab] = useState<Tab>(params.get('panel') === 'maker' ? 'maker' : 'shape');
  const [part, setPart] = useState('');
  const [trying, setTrying] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  usePageTitle(draft ? draft.name : 'Create');

  useEffect(() => {
    const id = params.get('draft');
    if (id) { if (useStudio.getState().draft?.id !== id) load(useApp.getState().drafts[id] ?? null); return; }
    const size = params.get('device') ?? '';
    load(params.has('from') ? draftFromProduct(params.get('from')!, params.get('variant') ?? undefined, size) : draftFromTemplate(params.get('template') ?? '', size));
  }, [params, load]);

  // Once there is something saved, the address points at it so a reload or shared tab comes back here.
  useEffect(() => { if (saved && draft && params.get('draft') !== draft.id) navigate(`/create?draft=${draft.id}`, { replace: true, preventScrollReset: true }); }, [saved, draft, params, navigate]);

  if (missing) return <div className="page"><Empty title={params.has('draft') ? 'We can’t find that design' : 'We can’t open that starting point'} action={<Link className="btn" to="/create">Start another</Link>}>{params.has('draft') ? 'Designs are saved only on the device that made them.' : 'That product or template isn’t in the demo catalog.'}</Empty></div>;
  if (!draft) return <Loading>Opening the studio…</Loading>;

  const { design } = draft;
  const t = templateById[design.templateId];
  const current = t.parts.some((p) => p.id === part) ? part : t.parts[0].id;
  const e = estimate(draft);
  const sizes = sizesFor(draft);
  const hold = holdOn(draft);
  const open = draftIssues(draft).filter((i) => i.level !== 'note').length;
  const changed = !sameDesign(draft.original, design);
  const pick = (p: string) => { setPart(p); setTab('surface'); };
  const add = () => {
    if (!draft.size) return setNote({ ok: false, text: `Choose a ${t.id === 'phonecase' ? 'phone' : 'size'} first.` });
    if (hold === 'blocked') { setTab('maker'); return setNote({ ok: false, text: 'This can’t be made yet. The assistant shows what to fix.' }); }
    patch({}); addCustom(draft.id, draft.size);
    setNote({ ok: true, text: hold ? `In your basket. ${HOLD_TEXT[hold]}` : 'In your basket.' });
  };

  return (
    <div className="page studio">
      <div className="studio-bar">
        <Link to="/create" className="icon-btn" aria-label="Back to Create"><PrevIcon /></Link>
        <label className="name"><span className="sr">Design name</span><input value={draft.name} maxLength={40} onChange={(x) => patch({ name: x.target.value })} onBlur={() => { if (!draft.name.trim()) patch({ name: `My ${t.name.toLowerCase()}` }); }} /><small>{saved ? 'Saved on this device' : 'Saves when you change something'}</small></label>
        <div className="history"><button type="button" className="chip" disabled={!canUndo} onClick={undo}>Undo</button><button type="button" className="chip" disabled={!canRedo} onClick={redo}>Redo</button><button type="button" className="chip" disabled={!changed} onClick={() => edit(draft.original)}>Reset</button></div>
      </div>
      <DesignStage key={draft.id} draft={draft} part={current} onPick={pick} />
      <div className="studio-panel">
        <div className="mini tabs" role="group" aria-label="Tools">{([['shape', 'Shape'], ['surface', 'Colour'], ['maker', 'Maker & cost']] as [Tab, string][]).map(([id, l]) => <button key={id} type="button" data-tour={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{l}{id === 'maker' && open > 0 && <span className="badge" aria-label={`, ${open} to check`}>{open}</span>}</button>)}</div>
        {tab === 'shape' && <><ShapeControls design={design} edit={edit} />{t.tryOn && <button type="button" className="btn btn-quiet" onClick={() => setTrying(true)}>Try it on</button>}</>}
        {tab === 'surface' && <SurfaceControls design={design} part={current} setPart={setPart} edit={edit} />}
        {tab === 'maker' && <MakerAssistant draft={draft} edit={edit} />}
      </div>
      <div className="studio-buy">
        <div><span className="price big">{money(e.total)}</span><small>{e.customization ? `${money(e.original)} ${e.customization > 0 ? '+' : '−'} ${money(Math.abs(e.customization))} changes` : draft.baseProductId ? 'As sold' : 'Blank'}</small></div>
        {sizes.length > 1 && <label><span className="sr">{t.id === 'phonecase' ? 'Phone' : 'Size'}</span><select value={draft.size} onChange={(x) => { patch({ size: x.target.value }); setNote(null); }}><option value="">{t.id === 'phonecase' ? 'Phone' : 'Size'}</option>{sizes.map((s) => <option key={s} value={s}>{deviceName(s) ?? sizeLabel(s)}</option>)}</select></label>}
        <button type="button" className="btn" onClick={add}>Add to Basket</button>
        <p role="status" className={note && !note.ok ? 'warn' : ''}>{note?.text} {note?.ok && <Link to="/basket">View basket</Link>}</p>
      </div>
      {trying && <FittingRoom name={draft.name} stage={stageOf(draft)} sizes={sizes} design={design} original={draft.original} size={draft.size} onSize={(s) => patch({ size: s })} onClose={() => setTrying(false)} action={(close) => <button type="button" className="btn wide" onClick={close}>Adjust in Create</button>} />}
    </div>
  );
}
