import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ProductArt } from '../../art/ProductArt';
import { HANDOFF, answer, contextOf, suggestions, type GuideAction, type GuideReply, type TourId } from '../../lib/guide';
import { money } from '../../lib/money';
import { templateById } from '../../domain/templates';
import { CloseIcon, GuideIcon } from '../../shell/Icons';
import { useApp } from '../../store/app';
import { useGuide } from '../../store/guide';
import { stageCss } from '../discover/ProductCard';
import { Tour } from './Tour';

const TOPICS = ['Finding a product', 'Designing something', 'Fitting room', 'Checkout', 'Something else'];
const phone = () => window.matchMedia('(max-width: 859px)').matches;

function SupportForm() {
  const { sendTicket, setForm } = useGuide();
  const [topic, setTopic] = useState(TOPICS[0]);
  const [note, setNote] = useState('');
  return (
    <form className="support" onSubmit={(e) => { e.preventDefault(); sendTicket(topic, note.trim()); }}>
      <h3>Demo support</h3><p>Nobody is on the other end and nothing leaves this device. Please don’t enter anything private.</p>
      <label>What’s it about?<select value={topic} onChange={(e) => setTopic(e.target.value)}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Anything to add? (optional)<textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div className="tour-actions"><button type="button" className="link" onClick={() => setForm(false)}>Cancel</button><button className="btn">Send (Demo)</button></div>
    </form>
  );
}

function Panel() {
  const { messages, say, setOpen, startTour, form, setForm, ticket, clear } = useGuide();
  const app = useApp();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const ctx = contextOf(pathname, search, app);

  useEffect(() => {
    const d = ref.current!;
    // On phones it covers the page, so it traps focus. On wider screens the page stays usable beside it.
    if (!d.open) { if (phone()) d.showModal(); else d.show(); }
    d.querySelector<HTMLElement>(phone() ? 'h2' : '#guide-q')?.focus();
  }, []);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages, form]);

  const close = () => ref.current?.close();
  const ask = (q: string) => { if (!q.trim()) return; say({ from: 'you', text: q.trim() }, { from: 'guide', reply: answer(q, ctx) }); setText(''); setForm(false); };
  const go = (to: string) => { if (phone()) close(); navigate(to); };
  const tour = (id: TourId) => {
    if (id === 'create' && !ctx.studio) navigate(`/create?${ctx.product ? `from=${ctx.product.id}` : 'template=dress'}`);
    if (id === 'checkout' && pathname !== '/checkout') navigate('/checkout');
    if (id === 'fitting') { const p = ctx.product && templateById[ctx.product.design.templateId].tryOn ? ctx.product.id : 'market-day-dress'; navigate(`/product/${p}?fit=1`); }
    close(); startTour(id);
  };
  const act = (a: GuideAction) => { if ('to' in a) go(a.to); else if ('tour' in a) tour(a.tour); else if ('ask' in a) ask(a.ask); else setForm(true); };
  const Reply = ({ r }: { r: GuideReply }) => (
    <><p>{r.text}</p>
      {r.steps && <ol>{r.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
      {r.products && <ul className="guide-picks">{r.products.map(({ product: p, reason }) => <li key={p.id}><Link to={`/product/${p.id}`} onClick={() => { if (phone()) close(); }}><span style={stageCss(p)}><ProductArt design={p.design} /></span><span><b>{p.name}</b><small>{money(p.price)}{reason && `. ${reason}`}</small></span></Link></li>)}</ul>}
      {!!r.actions?.length && <div className="chips">{r.actions.map((a) => <button key={a.label} type="button" className="chip wrap" onClick={() => act(a)}>{a.label}</button>)}</div>}</>
  );

  return (
    <dialog ref={ref} className="guide" aria-labelledby="guide-h" onClose={() => setOpen(false)} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } }} onClick={(e) => { if (e.target === ref.current) close(); }}>
      <div className="guide-body">
        <header><span className="guide-mark" aria-hidden><GuideIcon size={24} /></span><div><h2 id="guide-h" tabIndex={-1}>Turaka Guide</h2><small>Demo helper. Set answers, no AI model.</small></div>
          <button type="button" className="icon-btn" aria-label="Close Turaka Guide" onClick={close}><CloseIcon /></button></header>
        <div className="guide-log" ref={log} role="log" aria-label="Conversation" tabIndex={0}>
          <div className="msg guide-says"><p>{ctx.product ? `You’re looking at ${ctx.product.name}. ` : ctx.studio ? 'You’re in the studio. ' : ''}What can I help with?</p></div>
          {messages.map((m) => <div key={m.id} className={`msg ${m.from === 'you' ? 'you-say' : 'guide-says'}`}>{m.from === 'you' ? <p><span className="sr">You: </span>{m.text}</p> : m.from === 'support' ? <><b className="pill needed">Demo support, simulated</b><p>{m.text}</p></> : <Reply r={m.reply} />}</div>)}
          {ticket?.status === 'waiting' && <p className="msg guide-says"><b className="pill needed">Demo support, simulated</b><br />Request {ticket.ref} is in a pretend queue…</p>}
          {form && <SupportForm />}
          {!form && <div className={`chips asks ${messages.length ? 'row' : ''}`} role="group" aria-label="Suggested questions">{suggestions(ctx).map((q) => <button key={q} type="button" className="chip wrap" onClick={() => (q === 'Talk to a person' ? say({ from: 'you', text: q }, { from: 'guide', reply: HANDOFF }) : ask(q))}>{q}</button>)}</div>}
        </div>
        <form className="guide-ask" onSubmit={(e) => { e.preventDefault(); ask(text); }}><label><span className="sr">Ask Turaka Guide</span><input id="guide-q" value={text} maxLength={200} autoComplete="off" enterKeyHint="send" placeholder="Ask a question" onChange={(e) => setText(e.target.value)} /></label><button className="btn">Ask</button></form>
        {messages.length > 0 && <button type="button" className="link guide-clear" onClick={clear}>Clear chat</button>}
      </div>
    </dialog>
  );
}

export function Guide() {
  const open = useGuide((s) => s.open);
  const tour = useGuide((s) => s.tour);
  const endTour = useGuide((s) => s.endTour);
  const { pathname } = useLocation();
  // A tour belongs to one page. Leaving that page ends it.
  const home = tour && { create: '/create', checkout: '/checkout', fitting: '/product' }[tour.id];
  const arrived = useRef(false);
  useEffect(() => {
    if (!home) { arrived.current = false; return; }
    const here = pathname.startsWith(home);
    if (here) arrived.current = true; else if (arrived.current) endTour();
  }, [home, pathname, endTour]);
  return <>{open && <Panel />}{tour && tour.id !== 'fitting' && <Tour id={tour.id} />}</>;
}
