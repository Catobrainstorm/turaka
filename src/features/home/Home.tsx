import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import type { Design } from '../../domain/schema';
import { ProductArt } from '../../art/ProductArt';
import { Weave } from '../../art/Weave';
import { productById, products } from '../../domain/catalog';
import { palettes } from '../../domain/taste';
import { grad, solid, templates } from '../../domain/templates';
import { hasTaste, rankCollections, recommend, type Pick } from '../../lib/recommend';
import { usePageTitle } from '../../shell/Shell';
import { useApp } from '../../store/app';
import { ProductCard } from '../discover/ProductCard';

const ready = productById.get('market-day-dress')!;
const personal: Design = {
  ...ready.design, options: { ...ready.design.options, sleeves: 'loose' }, dims: { length: 138 },
  parts: { ...ready.design.parts, body: { ...ready.design.parts.body, fill: solid('#b3174f') }, sleeves: { ...ready.design.parts.sleeves, fill: solid('#b3174f') }, waist: { ...ready.design.parts.waist, fill: solid('#ffb92e') } },
};
const invented: Design = {
  templateId: 'dress', options: { neckline: 'square', sleeves: 'loose', silhouette: 'full' }, dims: { length: 148 },
  parts: { body: { materialId: 'satin', fill: grad(180, '#e9bf4a', '#1f8f63', '#08573f') }, sleeves: { materialId: 'satin', fill: grad(180, '#e9bf4a', '#1f8f63') }, waist: { materialId: 'satin', fill: solid('#08573f') } },
};

const WAYS = [
  { id: 'ready', tab: 'Ready-made', design: ready.design, stage: ['#c9d7ff', '#7f9bf0'], title: 'Take it as it is', text: 'The Market Day Dress, exactly as Blue Vat Studio makes it.', cta: 'See the dress', to: '/product/market-day-dress' },
  { id: 'yours', tab: 'Made yours', design: personal, stage: ['#ffd9a0', '#ff8f7a'], title: 'Change what isn’t you', text: 'Same dress. Hibiscus dye, bell sleeves, and 26 cm more length.', cta: 'Pick a base to change', to: '/create?from=market-day-dress' },
  { id: 'new', tab: 'Invented', design: invented, stage: ['#fff0b8', '#8fd6a6'], title: 'Describe it from nothing', text: '“Floor-length emerald, square neckline, loose sleeves, a hint of gold.”', cta: 'Start creating', to: '/create' },
];

function Hero({ name }: { name?: string }) {
  const [at, setAt] = useState(0);
  const way = WAYS[at];
  return (
    <section className="hero">
      <div className="hero-copy">
        {name && <p className="hello">Welcome back, {name}</p>}
        <h1>Wear what you meant.</h1>
        <div className="seg" role="group" aria-label="Three ways to get a dress">
          {WAYS.map((w, i) => <button key={w.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            {i === at && <motion.span layoutId="seg" className="seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<span>{w.tab}</span></button>)}
        </div>
        <div className="hero-text" aria-live="polite"><h2>{way.title}</h2><p>{way.text}</p></div>
        <Link className="btn" to={way.to}>{way.cta}</Link>
      </div>
      <div className="hero-stage" style={{ background: `linear-gradient(165deg, ${way.stage[0]}, ${way.stage[1]})` }}>
        <AnimatePresence initial={false}>
          <motion.div key={way.id} className="hero-art" initial={{ opacity: 0, rotate: 5, scale: 0.94 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: -5, scale: 0.94 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
            <ProductArt design={way.design} label={`Illustration of a dress: ${way.text}`} />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

export function Rail({ title, picks, link }: { title: string; picks: Pick[]; link?: { to: string; label: string } }) {
  return (
    <section className="section">
      <div className="section-head"><h2>{title}</h2>{link && <Link to={link.to}>{link.label}</Link>}</div>
      <div className="rail" tabIndex={0} role="group" aria-label={title}>{picks.map((x) => <ProductCard key={x.product.id} product={x.product} reason={x.reason} />)}</div>
    </section>
  );
}

export function Home() {
  usePageTitle('Turaka');
  const { session, taste, wishlist } = useApp();
  if (session.kind === 'new') return <Navigate to="/welcome" replace />;

  const known = hasTaste(taste);
  const picks = recommend(products, taste);
  const collections = rankCollections(products, taste);
  const mine = palettes.filter((p) => taste.palettes.includes(p.id)).flatMap((p) => p.colors);
  const saved = picks.filter((x) => wishlist.includes(x.product.id));

  return (
    <div className="page">
      <Hero name={session.kind === 'demo' ? session.name : undefined} />
      <Rail title={known ? 'Picked for you' : 'Just in'} picks={picks.slice(0, 8)} link={{ to: '/discover', label: 'See everything' }} />
      <section className="taste-band">
        <Weave colors={mine.length ? mine : palettes.slice(0, 4).map((p) => p.colors[0])} cols={22} rows={9} />
        <div>
          <h2>{known ? 'This is your weave' : 'Your weave is waiting'}</h2>
          <p>{known ? 'Your colours, and the reason your feed looks like this. Change them whenever you change.' : 'Answer a few visual questions and this feed rearranges around you.'}</p>
          <Link className="btn btn-light" to="/taste">{known ? 'Edit my taste' : 'Take the taste quiz'}</Link>
        </div>
      </section>
      {collections.slice(0, 3).map((c) => <Rail key={c.name} title={c.name} picks={c.picks} />)}
      <section className="section">
        <div className="section-head"><h2>Start from a blank one</h2><Link to="/create">All templates</Link></div>
        <div className="blanks">{templates.slice(0, 7).map((t) => <Link key={t.id} to={`/create?template=${t.id}`}><ProductArt design={t.starter} /><span>{t.name}</span></Link>)}</div>
      </section>
      {saved.length > 0 && <Rail title="Saved" picks={saved} link={{ to: '/discover?saved=1', label: 'View saved' }} />}
    </div>
  );
}
