import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { emptyTaste, type PatternId, type Taste } from '../../domain/schema';
import { aesthetics, categories, fits, interests, palettes, patterns, priceBands } from '../../domain/taste';
import { productById } from '../../domain/catalog';
import { solid } from '../../domain/templates';
import { ProductArt } from '../../art/ProductArt';
import { Weave } from '../../art/Weave';
import { MotionToggle, Wordmark, usePageTitle } from '../../shell/Shell';
import { useApp } from '../../store/app';
import { useGuide } from '../../store/guide';
import { GuideButton } from '../guide/GuideButton';
import { stageCss } from '../discover/ProductCard';

function Tile({ on, onClick, children, className = '' }: { on: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return <button type="button" className={`tile ${className}`} aria-pressed={on} onClick={onClick}>{children}</button>;
}

const cloth = (pattern: PatternId) => {
  const s = productById.get('harbour-scarf')!.design;
  return { ...s, parts: { ...s.parts, body: { ...s.parts.body, fill: solid(pattern === 'check' ? '#d98a2b' : '#26388a'), pattern } } };
};
const FIT_ART: Record<string, string> = { fitted: 'slip-of-moss', relaxed: 'yard-jeans', oversized: 'signal-bomber', flowing: 'bell-blouse', cropped: 'static-tee', longline: 'sundown-gown' };

export function TasteQuiz({ mode }: { mode: 'welcome' | 'edit' }) {
  usePageTitle(mode === 'edit' ? 'Edit your taste' : 'Welcome');
  const navigate = useNavigate();
  const { taste: saved, saveTaste, startDemo } = useApp();
  const [step, setStep] = useState(mode === 'edit' ? 0 : -1);
  const [t, setT] = useState<Taste>(saved);
  const askGuide = useGuide((s) => s.setOpen);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [step]);

  const flip = <K extends keyof Taste>(key: K, id: Taste[K][number]) => setT((x) => {
    const list = x[key] as string[];
    return { ...x, [key]: list.includes(id) ? list.filter((y) => y !== id) : [...list, id] };
  });
  const pick = <K extends keyof Taste>(key: K, id: Taste[K][number]) => ({ on: (t[key] as string[]).includes(id), onClick: () => flip(key, id) });

  const steps: { title: string; keys: (keyof Taste)[]; body: ReactNode }[] = [
    { title: 'Which colours feel like you?', keys: ['palettes', 'patterns'], body: <>
      <div className="tiles four">{palettes.map((p) => <Tile key={p.id} {...pick('palettes', p.id)}><Weave colors={p.colors} cols={7} rows={5} /><b>{p.name}</b></Tile>)}</div>
      <h2>And patterns?</h2>
      <div className="tiles six">{patterns.map((p) => <Tile key={p.id} {...pick('patterns', p.id)}><ProductArt design={cloth(p.id)} /><b>{p.name}</b></Tile>)}</div></> },
    { title: 'Which of these would you wear?', keys: ['aesthetics'], body:
      <div className="tiles four">{aesthetics.map((a) => { const p = productById.get(a.showcase)!; return <Tile key={a.id} {...pick('aesthetics', a.id)}><span className="tile-stage" style={stageCss(p)}><ProductArt design={p.design} /></span><b>{a.name}</b><small>{a.hint}</small></Tile>; })}</div> },
    { title: 'What are you usually looking for?', keys: ['categories'], body:
      <div className="tiles five">{categories.map((c) => { const p = productById.get(c.showcase)!; return <Tile key={c.id} {...pick('categories', c.id)}><span className="tile-stage" style={stageCss(p)}><ProductArt design={p.design} /></span><b>{c.name}</b></Tile>; })}</div> },
    { title: 'Where will you wear it?', keys: ['interests'], body:
      <div className="tiles words">{interests.map((i) => <Tile key={i.id} className="word" {...pick('interests', i.id)}><b>{i.name}</b></Tile>)}</div> },
    { title: 'What do you like to spend?', keys: ['prices'], body:
      <div className="tiles words">{priceBands.map((b) => <Tile key={b.id} className="word" {...pick('prices', b.id)}><b>{b.name}</b></Tile>)}</div> },
    { title: 'How should clothes fit?', keys: ['fits'], body:
      <div className="tiles three">{fits.map((x) => { const p = productById.get(FIT_ART[x.id])!; return <Tile key={x.id} {...pick('fits', x.id)}><span className="tile-stage" style={stageCss(p)}><ProductArt design={p.design} /></span><b>{x.name}</b><small>{x.hint}</small></Tile>; })}</div> },
  ];

  const finish = (taste: Taste) => { saveTaste(taste); navigate(mode === 'edit' ? '/profile' : '/', { replace: true }); };
  const demo = () => { startDemo(); navigate('/', { replace: true }); };
  const last = step === steps.length - 1;
  const skipQuestion = () => {
    const next = { ...t };
    for (const k of steps[step].keys) Object.assign(next, { [k]: mode === 'edit' ? saved[k] : [] });
    setT(next);
    if (last) finish(next); else setStep(step + 1);
  };
  const mine = palettes.filter((p) => t.palettes.includes(p.id)).flatMap((p) => p.colors);

  if (step < 0) return (
    <main className="intro">
      <Weave colors={palettes.slice(0, 5).flatMap((p) => p.colors)} cols={26} rows={26} className="intro-weave" />
      <div className="intro-card">
        <Wordmark />
        <h1 ref={heading} tabIndex={-1}>Buy it ready. Make it yours. Or invent it.</h1>
        <p>Six quick picture questions shape your feed. Skip any of them.</p>
        <button className="btn" onClick={() => setStep(0)}>Show me the pictures</button>
        <button className="btn btn-quiet" onClick={demo}>Continue with a demo account</button>
        <button className="link" onClick={() => finish(emptyTaste)}>Skip and browse</button>
        <button className="link" onClick={() => askGuide(true)}>Ask Turaka Guide</button>
      </div>
    </main>
  );

  const q = steps[step];
  return (
    <div className="quiz">
      <header className="quiz-top"><Wordmark />
        <div className="quiz-progress" role="progressbar" aria-label="Quiz progress" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}>{steps.map((_, i) => <i key={i} data-on={i <= step} />)}</div>
        <MotionToggle />
        <button className="link" onClick={() => (mode === 'edit' ? navigate('/profile') : finish(t))}>{mode === 'edit' ? 'Cancel' : 'Skip the rest'}</button>
      </header>
      <main className="quiz-main">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.22 }}>
            <h1 ref={heading} tabIndex={-1}>{q.title}</h1><p className="muted">Pick as many as you like.</p>{q.body}
          </motion.div>
        </AnimatePresence>
      </main>
      <GuideButton float />
      <footer className="quiz-foot">
        <div className="quiz-weave">{mine.length > 0 && <Weave colors={mine} cols={12} rows={4} />}</div>
        {step > 0 && <button className="btn btn-quiet" onClick={() => setStep(step - 1)}>Back</button>}
        <button className="link" onClick={skipQuestion}>Skip question</button>
        <button className="btn" onClick={() => (last ? finish(t) : setStep(step + 1))}>{last ? (mode === 'edit' ? 'Save my taste' : 'Show my feed') : 'Next'}</button>
      </footer>
    </div>
  );
}
