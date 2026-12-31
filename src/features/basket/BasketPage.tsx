import { useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { BasketIcon } from '../../art/BasketIcon';
import { ProductArt } from '../../art/ProductArt';
import { resolveLines, type ReadyLine } from '../../lib/checkout';
import { money } from '../../lib/money';
import { HOLD_TEXT, STATUS_TEXT, reviewStatus } from '../../lib/review';
import { usePageTitle } from '../../shell/Shell';
import { Empty } from '../../shell/States';
import { basketCount, useApp } from '../../store/app';
import { templateById } from '../../domain/templates';
import { sizesFor } from '../../lib/drafts';
import { FittingRoom } from '../fitting/FittingRoom';

function CustomDetails({ line: l }: { line: ReadyLine }) {
  const requestReview = useApp((s) => s.requestReview);
  const d = l.draft!;
  const [trying, setTrying] = useState(false);
  const custom = l.customPart ?? 0;
  const status = reviewStatus(d);
  return (
    <div className="custom">
      <div className="before-after"><figure><ProductArt design={d.original} label="Original" /><figcaption>Original {money(l.unitPrice - custom)}</figcaption></figure><span aria-hidden>→</span><figure><ProductArt design={d.design} label="Yours" /><figcaption>Yours {money(l.unitPrice)}</figcaption></figure></div>
      <div className="custom-copy">
        {l.changes!.length > 0 && <details><summary>{custom ? `Customization ${custom > 0 ? '+' : '−'}${money(Math.abs(custom))} each` : 'Your changes'}</summary><ul>{l.changes!.map((c) => <li key={c}>{c}</li>)}</ul></details>}
        <p><span className={`pill ${l.hold === 'blocked' ? 'blocked' : status}`}>{l.hold === 'blocked' ? 'Can’t be made yet' : STATUS_TEXT[status]}</span></p>
        {l.hold && <p>{HOLD_TEXT[l.hold]}</p>}
        <div className="custom-actions"><Link className="btn btn-quiet" to={`/create?draft=${d.id}`}>Edit design</Link>
          {templateById[d.design.templateId].tryOn && <button type="button" className="btn btn-quiet" onClick={() => setTrying(true)}>Compare on mannequin</button>}
          {l.hold === 'needed' && <button type="button" className="btn" onClick={() => requestReview(d.id, '')}>Send for review (Demo)</button>}
          {(l.hold === 'changes-suggested' || l.hold === 'blocked') && <Link className="btn" to={`/create?draft=${d.id}&panel=maker`}>See what to change</Link>}</div>
      </div>
      {trying && <FittingRoom name={d.name} stage={l.stage} sizes={sizesFor(d)} design={d.design} original={d.original} size={d.size} onSize={() => { /* Trying another size here leaves the basket alone. */ }} onClose={() => setTrying(false)} action={() => <Link className="btn wide" to={`/create?draft=${d.id}`}>Edit design</Link>} />}
    </div>
  );
}

export function BasketPage() {
  usePageTitle('Basket');
  const { basket, drafts, setQty, removeLine } = useApp();
  const count = useApp(basketCount);
  const lines = resolveLines(basket, drafts);
  if (!lines.length) return <div className="page"><Empty art={<BasketIcon size={150} />} title="Your basket is empty" action={<Link className="btn" to="/discover">Find something</Link>}>The weave takes colour as you add things.</Empty></div>;
  const held = lines.filter((l) => l.hold).length;
  return (
    <div className="page basket">
      <div className="basket-head"><BasketIcon count={count} size={96} /><h1>Your basket</h1></div>
      <ul className="lines"><AnimatePresence initial={false}>{lines.map((l) => {
        const to = l.draft ? `/create?draft=${l.draft.id}` : `/product/${l.productId}`;
        return (
          <motion.li key={l.id} layout exit={{ opacity: 0, x: -40 }}>
            <Link to={to} className="line-stage" aria-hidden tabIndex={-1} style={{ background: `linear-gradient(160deg, ${l.stage[0]}, ${l.stage[1]})` }}><ProductArt design={l.design} /></Link>
            <div className="line-copy"><Link to={to}><b>{l.name}</b></Link><span className="muted">{l.detail}</span>
              <div className="qty"><button type="button" aria-label={`One fewer ${l.name}`} disabled={l.qty <= 1} onClick={() => setQty(l.id, l.qty - 1)}>−</button><span aria-label="Quantity">{l.qty}</span><button type="button" aria-label={`One more ${l.name}`} disabled={l.qty >= l.max} onClick={() => setQty(l.id, l.qty + 1)}>+</button>
                <button type="button" className="link" aria-label={`Remove ${l.name}`} onClick={() => removeLine(l.id)}>Remove</button></div></div>
            <span className="price">{money(l.unitPrice * l.qty)}</span>
            {l.draft && <CustomDetails line={l} />}
          </motion.li>);
      })}</AnimatePresence></ul>
      <div className="total"><span>Subtotal<small className="muted">Customization included. Delivery is chosen at checkout</small></span><span className="price big">{money(lines.reduce((s, l) => s + l.unitPrice * l.qty, 0))}</span></div>
      {held > 0 ? <p className="notice" role="status">{held === 1 ? 'One item needs' : `${held} items need`} attention above before you can check out.</p> : <Link className="btn wide" to="/checkout">Go to checkout</Link>}
    </div>
  );
}
