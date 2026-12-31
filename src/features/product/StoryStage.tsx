import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Design, Product } from '../../domain/schema';
import { ProductArt } from '../../art/ProductArt';
import { templateById } from '../../domain/templates';
import { Stage3D, hasWebGL } from '../../three/Stage3D';
import type { Command } from '../../three/Viewer';
import { NextIcon, PrevIcon } from '../../shell/Icons';
import { stageCss } from '../discover/ProductCard';

const view = (x: number, y: number, zoom: number) => `scale(${zoom}) translate(${50 - x}%, ${50 - y}%)`;

/** The product as a sequence of close-ups. Swipe, arrows, thumbnails and hotspots all move the same index. */
export function StoryStage({ product: p, design }: { product: Product; design: Design }) {
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(true);
  const [drag, setDrag] = useState(0);
  const [turning, setTurning] = useState(false);
  const [command, setCommand] = useState<Command>({ kind: 'front', n: 0 });
  const [failed, setFailed] = useState(false);
  const canTurn = templateById[p.design.templateId].preview === '3d' && hasWebGL() && !failed;
  const start = useRef<{ x: number; id: number } | null>(null);
  const thumbs = useRef<HTMLDivElement>(null);
  const beats = p.features;
  const beat = beats[at];
  const go = (i: number) => { setAt((i + beats.length) % beats.length); setOpen(true); setTurning(false); };

  useEffect(() => {
    const strip = thumbs.current;
    const el = strip?.children[at] as HTMLElement | undefined;
    if (strip && el) strip.scrollTo({ left: el.offsetLeft - strip.clientWidth / 2 + el.clientWidth / 2 });
  }, [at]);

  const release = (x: number) => {
    if (!start.current) return;
    const dx = x - start.current.x;
    start.current = null; setDrag(0);
    if (Math.abs(dx) > 44) go(at + (dx < 0 ? 1 : -1));
  };
  const whole = beat.zoom < 1.2;

  return (
    <section className="story" aria-roledescription="carousel" aria-label={`${p.name}, feature by feature`}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1); }}>
      <div className="story-stage" style={stageCss(p)}
        onPointerDown={(e) => { if (turning || (e.target as Element).closest('button')) return; start.current = { x: e.clientX, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (start.current?.id === e.pointerId) setDrag(e.clientX - start.current.x); }}
        onPointerUp={(e) => release(e.clientX)} onPointerCancel={() => { start.current = null; setDrag(0); }}>
        <div className="glow" />
        {turning ? <Stage3D design={design} command={command} label={`Simplified 3D model of ${p.name}. Drag, or use the buttons, to turn it.`} fallback={null} onFail={() => { setFailed(true); setTurning(false); }} /> : <>
        <div className="story-drag" style={{ transform: `translateX(${drag * 0.4}px)` }}>
          <div className="story-art" style={{ transform: view(beat.spot.x, beat.spot.y, beat.zoom) }}>
            <div className={whole ? 'float' : undefined}><ProductArt design={design} label={`2D illustration of ${p.name}. ${beat.label}: ${beat.detail}`} /></div>
            {at === 0 && beats.map((b, i) => (b.kind === 'silhouette' || b.kind === 'care' ? null
              : <button key={b.id} type="button" className="spot" style={{ left: `${b.spot.x}%`, top: `${b.spot.y}%`, animationDelay: `${i * 90}ms` }} aria-label={`Show ${b.label}`} onClick={() => go(i)}><i /></button>))}
          </div>
        </div>
        {!whole && <button type="button" className="spot spot-here" aria-expanded={open} aria-label={`${beat.label} details`} onClick={() => setOpen(!open)}><i /></button>}
        <AnimatePresence mode="wait">
          {open && (
            <motion.div key={beat.id} className="story-label" initial="off" animate="on" exit="off" variants={{ on: { transition: { staggerChildren: 0.08 } }, off: {} }}>
              {[<h2 key="t">{beat.label}</h2>, <p key="d">{beat.detail}</p>].map((x) => <motion.div key={x.key} variants={{ off: { opacity: 0, y: 14 }, on: { opacity: 1, y: 0 } }} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}>{x}</motion.div>)}
            </motion.div>
          )}
        </AnimatePresence>
        </>}
        <span className="tag">{turning ? 'Simplified 3D model' : '2D illustration'}</span>
        {canTurn && <button type="button" className="chip turn" aria-pressed={turning} onClick={() => setTurning(!turning)}>{turning ? 'Back to the story' : 'Turn in 3D'}</button>}
        {turning && <div className="mini turn-tools" role="group" aria-label="Move">{([['left', 'Turn left', '↺'], ['right', 'Turn right', '↻'], ['out', 'Zoom out', '−'], ['in', 'Zoom in', '+']] as const).map(([kind, l, s]) => <button key={kind} type="button" aria-label={l} onClick={() => setCommand({ kind, n: command.n + 1 })}>{s}</button>)}</div>}
      </div>
      <div className="story-nav">
        <button type="button" className="icon-btn" aria-label="Previous feature" onClick={() => go(at - 1)}><PrevIcon /></button>
        <div className="thumbs" ref={thumbs}>
          {beats.map((b, i) => <button key={b.id} type="button" className="thumb" aria-current={i === at} aria-label={b.label} style={stageCss(p)} onClick={() => go(i)}>
            <span style={{ transform: view(b.spot.x, b.spot.y, b.zoom) }}><ProductArt design={design} /></span></button>)}
        </div>
        <button type="button" className="icon-btn" aria-label="Next feature" onClick={() => go(at + 1)}><NextIcon /></button>
      </div>
      <p className="sr" aria-live="polite">{at + 1} of {beats.length}: {beat.label}. {beat.detail}</p>
    </section>
  );
}
