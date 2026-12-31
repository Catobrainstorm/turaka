import { useRef, useState } from 'react';
import type { Design, Draft } from '../../domain/schema';
import { DesignShape, type View } from '../../art/ProductArt';
import { templateById } from '../../domain/templates';
import { stageOf } from '../../lib/pricing';
import { hasWebGL, Stage3D } from '../../three/Stage3D';
import { GuideButton } from '../guide/GuideButton';
import type { Angle, Command } from '../../three/Viewer';

/** The honest fallback: a drawing that zooms and pans, and never claims to turn. */
function FlatView({ design, zoom, view, label }: { design: Design; zoom: number; view: View; label: string }) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const from = useRef<{ x: number; y: number } | null>(null);
  const free = zoom > 1;
  return (
    <div className="flat" style={{ touchAction: free ? 'none' : 'pan-y' }}
      onPointerDown={(e) => { if (free) { from.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }; e.currentTarget.setPointerCapture(e.pointerId); } }}
      onPointerMove={(e) => { if (from.current) setPan({ x: e.clientX - from.current.x, y: e.clientY - from.current.y }); }}
      onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}>
      <svg viewBox="0 0 400 500" role="img" aria-label={label} style={{ transform: `translate(${free ? pan.x : 0}px, ${free ? pan.y : 0}px) scale(${zoom})` }}><DesignShape design={design} view={view} /></svg>
    </div>
  );
}

const HOLLOW = ['dress', 'top', 'trousers', 'bag', 'hat'];

export function DesignStage({ draft, part, onPick }: { draft: Draft; part: string; onPick: (p: string) => void }) {
  const { design, original } = draft;
  const t = templateById[design.templateId];
  const [failed, setFailed] = useState(false);
  const solidModel = t.preview === '3d' && hasWebGL() && !failed;
  const [show, setShow] = useState<'yours' | 'original' | 'both'>('yours');
  const [command, setCommand] = useState<Command>({ kind: 'front', n: 0 });
  const [zoom, setZoom] = useState(1);
  const [face, setFace] = useState<View>('front');
  const [only, setOnly] = useState(false);
  const send = (kind: Command['kind']) => setCommand((c) => ({ kind, n: c.n + 1 }));
  const name = t.parts.find((p) => p.id === part)?.label.toLowerCase();
  const drawn = part !== 'sleeves' || design.options.sleeves !== 'none';
  const inside = HOLLOW.includes(t.id) && design.options.shape !== 'baguette';
  const angles: [Angle, string][] = [['front', 'Front'], ['back', 'Back'], ['side', 'Side'], ...(inside ? [['inside', 'Inside'] as [Angle, string]] : [])];
  const [a, b] = stageOf(draft);

  const pane = (d: Design, title: string) => {
    const flat = <FlatView design={d} zoom={zoom} view={face} label={`Drawing of ${title}`} />;
    return (
      <figure key={title}>
        {solidModel ? <Stage3D design={d} command={command} only={only && drawn && show === 'yours' ? part : null} onPick={show === 'yours' ? onPick : undefined} label={`3D model of ${title}. Use the view buttons to turn it.`} fallback={flat} onFail={() => setFailed(true)} /> : flat}
        {show !== 'yours' && <figcaption>{title}</figcaption>}
      </figure>
    );
  };

  return (
    <section className="studio-stage" aria-label="Preview" style={{ background: `linear-gradient(160deg, ${a}, ${b})` }}>
      <div className="figures" data-two={show === 'both'}>{show !== 'yours' && pane(original, 'Original')}{show !== 'original' && pane(design, 'Yours')}</div>
      <span className="tag">{solidModel ? 'Simplified 3D model' : t.preview === '3d' ? '2D drawing. 3D isn’t available right now' : '2D drawing. No 3D model yet'}</span>
      <div className="mini compare" role="group" aria-label="Compare">{([['yours', 'Yours'], ['original', 'Original'], ['both', 'Both']] as const).map(([id, l]) => <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)}>{l}</button>)}</div>
      <div className="stage-tools">
        <div className="mini angles" role="group" aria-label="View">
          {solidModel ? angles.map(([id, l]) => <button key={id} type="button" onClick={() => send(id)}>{l}</button>)
            : ['jacket'].includes(t.id) && (['front', 'back'] as const).map((v) => <button key={v} type="button" aria-pressed={face === v} onClick={() => setFace(v)}>{v === 'front' ? 'Front' : 'Back'}</button>)}
        </div>
        <div className="mini move" role="group" aria-label="Turn and zoom">
          {solidModel && <><button type="button" aria-label="Turn left" onClick={() => send('left')}>↺</button><button type="button" aria-label="Turn right" onClick={() => send('right')}>↻</button></>}
          <button type="button" aria-label="Zoom out" onClick={() => (solidModel ? send('out') : setZoom(Math.max(1, zoom - 0.5)))}>−</button><button type="button" aria-label="Zoom in" onClick={() => (solidModel ? send('in') : setZoom(Math.min(4, zoom + 0.5)))}>+</button>
        </div>
        {solidModel && drawn && show === 'yours' && <button type="button" className="chip only" aria-label={`One part: only the ${name}`} aria-pressed={only} onClick={() => setOnly(!only)}><span className="wide-only">Only the {name}</span><span className="phone-only">One part</span></button>}
      </div>
      <GuideButton />
    </section>
  );
}
