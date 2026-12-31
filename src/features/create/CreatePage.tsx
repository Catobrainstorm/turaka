import { Suspense, lazy, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ProductArt } from '../../art/ProductArt';
import { products } from '../../domain/catalog';
import { templates } from '../../domain/templates';
import { money } from '../../lib/money';
import { estimate, stageOf } from '../../lib/pricing';
import { STATUS_TEXT, reviewStatus } from '../../lib/review';
import { usePageTitle } from '../../shell/Shell';
import { Empty, Loading } from '../../shell/States';
import { useApp } from '../../store/app';
import { stageCss } from '../discover/ProductCard';
import { ConceptIntake } from './ConceptIntake';

const Studio = lazy(() => import('./Studio'));

export function CreatePage() {
  const [params] = useSearchParams();
  return ['from', 'template', 'draft'].some((k) => params.has(k)) ? <Suspense fallback={<Loading>Opening the studio…</Loading>}><Studio /></Suspense> : <Start />;
}

function Start() {
  usePageTitle('Create');
  const [q, setQ] = useState('');
  const { drafts, deleteDraft, basket } = useApp();
  const words = q.toLowerCase().trim();
  const hit = (list: string[]) => !words || list.some((k) => k.toLowerCase().split(/\s+/).some((w) => w.startsWith(words)) || k.toLowerCase().startsWith(words));
  const blanks = templates.filter((t) => hit([t.name, ...t.keywords]));
  const ready = products.filter((p) => hit([p.name, ...(templates.find((t) => t.id === p.design.templateId)?.keywords ?? [])]));
  const mine = Object.values(drafts).sort((a, b) => b.updatedAt - a.updatedAt);
  const remove = (id: string, name: string) => { const held = basket.some((l) => l.kind === 'custom' && l.draftId === id); if (window.confirm(`Delete “${name}”?${held ? ' It will also leave your basket.' : ''}`)) deleteDraft(id); };
  return (
    <div className="page create">
      <h1>Create</h1>
      <ConceptIntake />
      {mine.length > 0 && <section className="section"><h2>Your designs</h2><ul className="rail designs">{mine.map((d) => { const s = reviewStatus(d); const [a, b] = stageOf(d); return (
        <li key={d.id} className="card"><Link to={`/create?draft=${d.id}`} className="card-link"><div className="card-stage" style={{ background: `linear-gradient(160deg, ${a}, ${b})` }}><ProductArt design={d.design} /></div><div className="card-row"><h3>{d.name}</h3><span className="price">{money(estimate(d).total)}</span></div>{s !== 'not-needed' && <p className="card-sub">{STATUS_TEXT[s]}</p>}</Link>
          <button type="button" className="link" aria-label={`Delete ${d.name}`} onClick={() => remove(d.id, d.name)}>Delete</button></li>); })}</ul></section>}
      <label className="search"><span className="sr">Search templates and products</span><input type="search" placeholder="Search, such as “gown” or “hoops”" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {blanks.length > 0 && <section className="section"><h2>Start from a blank one</h2><div className="blanks wrap">{blanks.map((t) => <Link key={t.id} to={`/create?template=${t.id}`}><ProductArt design={t.starter} /><span>{t.name}</span><small>{t.preview === '3d' ? '3D model' : '2D drawing'}</small></Link>)}</div></section>}
      {ready.length > 0 && <section className="section"><h2>Or change something that exists</h2><div className="rail" tabIndex={0} role="group" aria-label="Products to change">{ready.map((p) => <article key={p.id} className="card"><Link to={`/create?from=${p.id}`} className="card-link"><div className="card-stage" style={stageCss(p)}><ProductArt design={p.design} /></div><div className="card-row"><h3>{p.name}</h3><span className="price">{money(p.price)}</span></div></Link></article>)}</div></section>}
      {!blanks.length && !ready.length && <Empty title="Nothing by that name" action={<button type="button" className="btn" onClick={() => setQ('')}>Clear search</button>}>Try “dress”, “bag” or “earrings”, or describe it above.</Empty>}
    </div>
  );
}
