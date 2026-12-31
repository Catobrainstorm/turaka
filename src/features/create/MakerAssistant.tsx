import { useState } from 'react';
import type { Design, Draft } from '../../domain/schema';
import { alternatives, materialNotes, type Goal } from '../../lib/assistant';
import { money } from '../../lib/money';
import { estimate, type Row } from '../../lib/pricing';
import { STATUS_TEXT, acceptSuggestion, reviewStatus } from '../../lib/review';
import { draftIssues, type Issue } from '../../lib/rules';
import { useApp } from '../../store/app';
import { useStudio } from '../../store/studio';

const signed = (n: number) => (n === 0 ? 'No change' : `${n > 0 ? '+' : '−'}${money(Math.abs(n))}`);
const dayText = (n: number) => (n === 0 ? 'same delivery' : `${Math.abs(n)} ${Math.abs(n) === 1 ? 'day' : 'days'} ${n < 0 ? 'sooner' : 'later'}`);
const LEVEL: Record<Issue['level'], [string, string]> = { block: ['Can’t be made', 'incompatible'], review: ['Needs a maker’s eye', 'unconfirmed'], note: ['Good to know', 'info'] };

const Rows = ({ rows, plus }: { rows: Row[]; plus?: boolean }) => <>{rows.map((r) => <div key={r.id}><dt>{r.label}{r.detail && <small>{r.detail}</small>}</dt><dd>{plus ? (r.amount ? signed(r.amount) : 'Free') : money(r.amount)}</dd></div>)}</>;

export function MakerAssistant({ draft: d, edit }: { draft: Draft; edit: (d: Design) => void }) {
  const [ask, setAsk] = useState<Goal | 'materials' | null>(null);
  const [note, setNote] = useState('');
  const [done, setDone] = useState('');
  const { requestReview, saveDraft } = useApp();
  const patch = useStudio((s) => s.patch);
  const e = estimate(d);
  const issues = draftIssues(d);
  const status = reviewStatus(d);
  const blocked = issues.some((i) => i.level === 'block');
  const ideas = ask === 'cheaper' || ask === 'faster' ? alternatives(d, ask) : [];
  const take = (design: Design, label: string) => { edit(design); setDone(`Updated: ${label}.`); };
  const accept = () => { const next = acceptSuggestion(d); edit(next.design); patch({ review: next.review }); setDone('Updated with the maker’s suggestion.'); };
  const send = () => { saveDraft(d); requestReview(d.id, note.trim()); setNote(''); setDone(''); };

  return (
    <div className="controls assistant">
      <div className="who"><span aria-hidden>M</span><div><h2>Maker & Cost Assistant</h2><p className="muted">Simulated. Works from Turaka’s demo materials and prices, not live suppliers.</p></div></div>
      <p role="status" className="done">{done}</p>
      {issues.map((i) => (
        <div key={i.id} className={`verdict ${LEVEL[i.level][1]}`}><span aria-hidden>{i.level === 'block' ? '✕' : i.level === 'review' ? '?' : 'i'}</span><div><h3>{LEVEL[i.level][0]}</h3><p>{i.text}</p>{i.fix && <button type="button" className="btn" onClick={() => take(i.fix!.design, i.fix!.label)}>{i.fix.label}</button>}</div></div>
      ))}
      <section><h3>What it costs</h3>
        <dl className="totals cost"><Rows rows={e.base} />{e.base.length > 1 && <div className="sub"><dt>Starting point</dt><dd>{money(e.original)}</dd></div>}<Rows rows={e.changes} plus />{!e.changes.length && <div><dt className="muted">No changes yet</dt><dd /></div>}<div className="grand"><dt>Estimate</dt><dd>{money(e.total)}</dd></div></dl>
        <p className="muted">Ready in about {e.days[0]} to {e.days[1]} days, plus delivery.</p></section>
      <section><h3>Ask</h3>
        <div className="chips">{([['cheaper', 'Make it cheaper'], ['faster', 'Make it sooner'], ['materials', 'About these materials']] as const).map(([id, l]) => <button key={id} type="button" className="chip" aria-pressed={ask === id} onClick={() => { setAsk(ask === id ? null : id); setDone(''); }}>{l}</button>)}</div>
        {(ask === 'cheaper' || ask === 'faster') && (ideas.length
          ? <ul className="ideas">{ideas.map((a) => <li key={a.id}><div><b>{a.label}</b><p>{a.why}</p><p className="delta">{signed(a.price)}, {dayText(a.days)}</p></div><button type="button" className="btn btn-quiet" onClick={() => take(a.design, a.label)}>Use this</button></li>)}</ul>
          : <p>Nothing in the demo catalog makes this {ask === 'cheaper' ? 'cheaper' : 'quicker'} without causing a new problem.</p>)}
        {ask === 'materials' && <dl className="facts">{materialNotes(d).map((x) => <div key={x.part}><dt>{x.part}</dt><dd><b>{x.name}.</b> {x.note} {x.care} Takes {x.leadDays} {x.leadDays === 1 ? 'day' : 'days'} to source.</dd></div>)}</dl>}</section>
      <section><h3>Maker review</h3>
        <p><span className={`pill ${status}`}>{STATUS_TEXT[status]}</span></p>
        {(status === 'approved' || status === 'changes-suggested') && d.review?.reply && <blockquote>{d.review.reply.text}<cite>Demo maker, generated reply</cite></blockquote>}
        {status === 'changes-suggested' && <button type="button" className="btn" onClick={accept}>Accept the change</button>}
        {status === 'requested' && <p>In real life this would go to a tailor, artisan or workshop. The demo answers in a few seconds, and you can leave this page.</p>}
        {(status === 'needed' || status === 'not-needed') && (blocked ? <p>Fix what can’t be made first, then you can send it.</p> : <>
          <p>{status === 'needed' ? 'This has to be checked before checkout.' : 'You don’t need one, but you can ask.'}</p>
          <label>Note to the maker (optional)<textarea rows={2} maxLength={300} value={note} onChange={(x) => setNote(x.target.value)} /></label>
          <button type="button" className={status === 'needed' ? 'btn' : 'btn btn-quiet'} onClick={send}>Send for review (Demo)</button></>)}
      </section>
    </div>
  );
}
