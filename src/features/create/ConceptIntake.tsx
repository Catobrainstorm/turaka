import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ProductArt } from '../../art/ProductArt';
import type { TemplateId } from '../../domain/schema';
import { templateById, templates } from '../../domain/templates';
import { conceptEndpoint, createConcept, type Concept } from '../../lib/concept';
import { draftFromConcept } from '../../lib/drafts';
import { imageColors } from '../../lib/imageColors';
import { useApp } from '../../store/app';

const EXAMPLES = ['A floor-length emerald dress with a square neckline, loose sleeves and a subtle gold-to-green gradient', 'White sneakers with red laces', 'A small pink satin bag with a brass handle'];

export function ConceptIntake() {
  const navigate = useNavigate();
  const saveDraft = useApp((s) => s.saveDraft);
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState('');
  const [picture, setPicture] = useState<{ url: string; name: string; colors: string[] } | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [concept, setConcept] = useState<(Concept & { fellBack?: boolean }) | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const run = useRef(0);
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url); }, [picture]);
  useEffect(() => { if (concept) result.current?.focus({ preventScroll: false }); }, [concept]);

  const sketch = async (words: string) => {
    if (!words.trim() && !chosen) { setProblem('Describe it first, or pick a template.'); return; }
    const id = ++run.current;
    setProblem(''); setBusy(true);
    const [c] = await Promise.all([createConcept(words, (chosen || undefined) as TemplateId | undefined, picture?.colors), new Promise((r) => setTimeout(r, 500))]);
    if (id !== run.current) return;
    setBusy(false); setConcept(c);
  };
  const answer = (add: string) => { const next = `${text.trim().replace(/[.,]$/, '')}${text.trim() ? ', ' : ''}${add}`; setText(next); void sketch(next); };
  const choosePicture = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 12e6) { setProblem('Choose an image under 12 MB.'); return; }
    try { const colors = await imageColors(file); setPicture({ url: URL.createObjectURL(file), name: file.name, colors }); setProblem(''); } catch { setProblem('That picture couldn’t be read. Try a JPG or PNG.'); }
  };
  const open = () => { if (!concept?.design) return; const d = draftFromConcept(concept.name, concept.design, text.trim()); saveDraft(d); navigate(`/create?draft=${d.id}`); };
  const t = concept?.design ? templateById[concept.design.templateId] : null;

  return (
    <section className="tool intake" aria-labelledby="intake-h">
      <h2 id="intake-h">Describe what you imagine</h2>
      <form onSubmit={(e) => { e.preventDefault(); void sketch(text); }}>
        <label><span className="sr">Your description</span><textarea rows={3} maxLength={600} value={text} placeholder={`${EXAMPLES[0]}.`} onChange={(e) => setText(e.target.value)} /></label>
        {!text && <div className="chips">{EXAMPLES.map((x, i) => <button key={x} type="button" className="chip wrap" onClick={() => setText(x)}>{['Emerald gown', 'Red-laced sneakers', 'Pink satin bag'][i]}</button>)}</div>}
        <div className="two">
          <label>Template (optional)<select value={chosen} onChange={(e) => setChosen(e.target.value)}><option value="">Work it out for me</option>{templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="file">Picture (optional)<input type="file" accept="image/*" onChange={(e) => { void choosePicture(e.target.files?.[0]); e.target.value = ''; }} /><span>{picture ? 'Change picture' : 'Choose a picture'}</span></label>
        </div>
        {picture && <div className="picture"><img src={picture.url} alt="Your reference" /><div><p>We take only its colours, on this device. The picture isn’t uploaded or turned into a model.</p><div className="dots">{picture.colors.map((c) => <i key={c} style={{ background: c }} />)}</div><button type="button" className="link" onClick={() => setPicture(null)}>Remove picture</button></div></div>}
        <button className="btn" aria-disabled={busy}>{busy ? 'Sketching…' : 'Sketch it'}</button>
        {problem && <p role="alert" className="warn">{problem}</p>}
        <p className="muted">{conceptEndpoint ? 'Your description is sent to the connected AI service.' : 'Simulated assistant. It matches words in your description on this device, with no AI model involved.'}</p>
      </form>
      {concept && (
        <div className="concept" ref={result} tabIndex={-1} aria-label="Your concept" aria-busy={busy}>
          {concept.design && <div className="concept-art"><ProductArt design={concept.design} label={`Concept sketch: ${concept.name}`} /><span className="tag">{concept.source === 'live' ? 'AI concept sketch' : 'Simulated concept sketch'}</span></div>}
          <div className="concept-copy">
            {concept.fellBack && <p className="muted">The AI service didn’t answer, so this is the simulated version.</p>}
            {concept.design && <><h3>{concept.name}</h3><dl className="facts">{concept.understood.map((u) => <div key={u.label}><dt>{u.label}</dt><dd>{u.value}</dd></div>)}</dl></>}
            {concept.notUsed.length > 0 && <p>Not in this template yet: {concept.notUsed.join(', ')}. You can mention {concept.notUsed.length === 1 ? 'it' : 'them'} to a maker.</p>}
            {concept.questions.map((q) => <fieldset key={q.id}><legend>{q.text}</legend><div className="chips">{q.choices.map((c) => <button key={c.label} type="button" className="chip" onClick={() => answer(c.add)}>{c.label}</button>)}</div></fieldset>)}
            {t && <><button type="button" className="btn" onClick={open}>{t.preview === '3d' ? 'Open in 3D Studio' : 'Open in studio (2D)'}</button><p className="muted">A starting point for a demo template, not a production-ready design.</p></>}
          </div>
        </div>)}
    </section>
  );
}
