import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { BasketIcon } from '../../art/BasketIcon';
import { previewLabel, productById, sizeLabel, variantDesign } from '../../domain/catalog';
import { materialById } from '../../domain/materials';
import { averageStars, reviewsFor } from '../../domain/reviews';
import { fillCss } from '../../lib/color';
import type { Product } from '../../domain/schema';
import { templateById } from '../../domain/templates';
import { MAX_QTY } from '../../lib/checkout';
import { money } from '../../lib/money';
import { formatLength, measuresOf } from '../../lib/scale';
import { ShareIcon } from '../../shell/Icons';
import { usePageTitle } from '../../shell/Shell';
import { NotFound } from '../../shell/States';
import { useApp } from '../../store/app';
import { WishButton } from '../discover/ProductCard';
import { FittingRoom } from '../fitting/FittingRoom';
import { CompatChecker } from './CompatChecker';
import { SeeInScale } from './SeeInScale';
import { StoryStage } from './StoryStage';

const Stars = ({ n }: { n: number }) => <span className="stars" role="img" aria-label={`${n.toFixed(1)} out of 5`}><i style={{ width: `${n * 20}%` }}>★★★★★</i><b>★★★★★</b></span>;
const rise = { off: { opacity: 0, y: 18 }, on: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] as const } } };

export default function ProductPage() {
  const p = productById.get(useParams().id ?? '');
  return p ? <Detail key={p.id} p={p} /> : <NotFound product />;
}

function Detail({ p }: { p: Product }) {
  usePageTitle(p.name);
  const navigate = useNavigate();
  const { addReady, unit } = useApp();
  const [variant, setVariant] = useState('original');
  const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : '');
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [fitting, setFitting] = useState(false);
  const [shared, setShared] = useState('');
  const design = variantDesign(p, variant);
  const tryOn = templateById[p.design.templateId].tryOn;
  // The Guide can open the fitting room by address.
  const [params, setParams] = useSearchParams();
  const invited = tryOn && params.get('fit') === '1';
  useEffect(() => { if (invited) setFitting(true); }, [invited]);
  const leave = () => { setFitting(false); if (invited) setParams({}, { replace: true, preventScrollReset: true }); };
  const reviews = reviewsFor(p.id);
  const stars = averageStars(reviews);
  const max = Math.min(p.stock, MAX_QTY);
  const what = p.compatibility ? 'phone' : 'size';
  const choose = (s: string) => { setSize(s); setNote(null); };
  const ready = () => { if (size) return true; setNote({ ok: false, text: `Choose a ${what} first.` }); return false; };
  const add = () => { if (!ready()) return; addReady(p.id, variant, size, qty); setNote({ ok: true, text: `${p.name} is in your basket.` }); };
  const buy = () => { if (ready()) navigate(`/checkout?${new URLSearchParams({ buy: p.id, variant, size, qty: String(qty) })}`); };
  const share = async () => {
    const data = { title: p.name, text: p.tagline, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); setShared('Link copied'); }
    } catch (e) { if ((e as Error).name !== 'AbortError') setShared('Couldn’t share. Copy the address instead.'); }
  };

  return (
    <div className="page product">
      <div className="product-top">
        <StoryStage product={p} design={design} />
        <motion.div className="detail-copy" initial="off" animate="on" variants={{ on: { transition: { staggerChildren: 0.035 } }, off: {} }}>
          <motion.div variants={rise} className="title-row"><h1>{p.name}</h1><div className="title-actions"><button type="button" className="icon-btn" aria-label={`Share ${p.name}`} onClick={share}><ShareIcon /></button><WishButton product={p} /></div></motion.div>
          <motion.p variants={rise} className="lead">{p.tagline}</motion.p>
          <motion.div variants={rise} className="price-row"><span className="price big">{money(p.price)}</span>
            {stars ? <a href="#reviews"><Stars n={stars} /> {stars.toFixed(1)} from {reviews.length} sample {reviews.length === 1 ? 'review' : 'reviews'}</a> : <span className="muted">No reviews yet</span>}</motion.div>
          <motion.p variants={rise}>Made by <b>{p.maker.name}</b>, {p.maker.place}</motion.p>
          {p.variants.length > 1 && <motion.fieldset variants={rise}><legend>Colour</legend><div className="chips">{p.variants.map((v) => <button key={v.id} type="button" className="chip" aria-pressed={v.id === variant} onClick={() => setVariant(v.id)}><i style={{ background: fillCss(Object.values(variantDesign(p, v.id).parts)[0].fill) }} />{v.name}</button>)}</div></motion.fieldset>}
          {p.sizes.length > 1 && <motion.fieldset variants={rise}><legend>{p.compatibility ? 'Phone' : 'Size'}</legend><div className="chips">{p.sizes.map((s) => <button key={s} type="button" className="chip" aria-pressed={s === size} onClick={() => choose(s)}>{sizeLabel(s)}</button>)}</div></motion.fieldset>}
          <motion.div variants={rise} className="qty-row"><div className="qty" role="group" aria-label="Quantity"><button type="button" aria-label="One fewer" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>−</button><span aria-live="polite">{qty}</span><button type="button" aria-label="One more" disabled={qty >= max} onClick={() => setQty(qty + 1)}>+</button></div>
            <span className="muted">{p.stock <= 5 ? `Only ${p.stock} left` : 'In stock'}. Arrives in {p.deliveryDays[0]} to {p.deliveryDays[1]} days, from $0 to collect.</span></motion.div>
          <motion.div variants={rise} className="buy">
            <button type="button" className="btn" onClick={add}><BasketIcon size={24} count={1} />Add to Basket</button>
            <button type="button" className="btn btn-dark" onClick={buy}>Buy Now</button>
            <Link className="btn btn-light" to={`/create?from=${p.id}&variant=${variant}`}>Make It Yours</Link>
            {tryOn && <button type="button" className="btn btn-quiet" onClick={() => setFitting(true)}>Try it on</button>}
          </motion.div>
          <p role="status" className={note && !note.ok ? 'warn' : ''}>{note?.text} {note?.ok && <Link to="/basket">View basket</Link>}{shared}</p>
        </motion.div>
      </div>
      <div className="tools">
        {!tryOn && <SeeInScale product={p} design={design} />}
        {p.compatibility && <CompatChecker product={p} size={size} onChoose={choose} />}
        <details className="tool specs"><summary><h2>Full specifications</h2></summary>
          <dl className="facts">
            {templateById[p.design.templateId].parts.map((s) => { const mat = materialById.get(p.design.parts[s.id].materialId)!; return <div key={s.id}><dt>{s.label}</dt><dd>{mat.name}. {mat.note}</dd></div>; })}
            {measuresOf(p).map((x) => <div key={x.id}><dt>{x.label}</dt><dd>{formatLength(x.cm, unit)}</dd></div>)}
            {p.features.filter((f) => !['care', 'silhouette'].includes(f.id)).map((f) => <div key={f.id}><dt>{f.label}</dt><dd>{f.detail}</dd></div>)}
            <div><dt>Care</dt><dd>{materialById.get(Object.values(p.design.parts)[0].materialId)!.care}</dd></div>
            <div><dt>Collection</dt><dd>{p.collection}</dd></div><div><dt>Made by</dt><dd>{p.maker.name}, {p.maker.place}</dd></div><div><dt>Preview</dt><dd>{previewLabel(p)}</dd></div>
          </dl></details>
        <section className="tool" id="reviews"><h2>Reviews</h2>{reviews.length ? <><p className="muted">Sample reviews, written for this demo.</p><ul className="reviews">{reviews.map((r) => <li key={r.by}><Stars n={r.stars} /><p>{r.text}</p><span className="muted">{r.by}</span></li>)}</ul></> : <p>Nobody has reviewed this yet.</p>}</section>
      </div>
      {fitting && <FittingRoom name={p.name} stage={p.stage} sizes={p.sizes} design={design} size={size} onSize={choose} onClose={leave} action={() => <Link className="btn wide" to={`/create?from=${p.id}&variant=${variant}`}>Customize This Product</Link>} />}
    </div>
  );
}
