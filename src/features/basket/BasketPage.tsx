import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { BasketIcon } from '../../art/BasketIcon';
import { ProductArt } from '../../art/ProductArt';
import { resolveLines } from '../../lib/checkout';
import { money } from '../../lib/money';
import { usePageTitle } from '../../shell/Shell';
import { Empty } from '../../shell/States';
import { basketCount, useApp } from '../../store/app';

/** Customised lines join here with the Create studio in Slice 3. */
export function BasketPage() {
  usePageTitle('Basket');
  const { basket, setQty, removeLine } = useApp();
  const count = useApp(basketCount);
  const lines = resolveLines(basket);
  if (!lines.length) return <div className="page"><Empty art={<BasketIcon size={150} />} title="Your basket is empty" action={<Link className="btn" to="/discover">Find something</Link>}>The weave takes colour as you add things.</Empty></div>;
  return (
    <div className="page basket">
      <div className="basket-head"><BasketIcon count={count} size={96} /><h1>Your basket</h1></div>
      <ul className="lines"><AnimatePresence initial={false}>{lines.map((l) => (
        <motion.li key={l.id} layout exit={{ opacity: 0, x: -40 }}>
          <Link to={`/product/${l.productId}`} className="line-stage" aria-hidden tabIndex={-1} style={{ background: `linear-gradient(160deg, ${l.stage[0]}, ${l.stage[1]})` }}><ProductArt design={l.design} /></Link>
          <div className="line-copy"><Link to={`/product/${l.productId}`}><b>{l.name}</b></Link><span className="muted">{l.detail}</span>
            <div className="qty"><button type="button" aria-label={`One fewer ${l.name}`} disabled={l.qty <= 1} onClick={() => setQty(l.id, l.qty - 1)}>−</button><span aria-label="Quantity">{l.qty}</span><button type="button" aria-label={`One more ${l.name}`} disabled={l.qty >= l.max} onClick={() => setQty(l.id, l.qty + 1)}>+</button>
              <button type="button" className="link" aria-label={`Remove ${l.name}`} onClick={() => removeLine(l.id)}>Remove</button></div></div>
          <span className="price">{money(l.unitPrice * l.qty)}</span>
        </motion.li>))}</AnimatePresence></ul>
      <div className="total"><span>Subtotal<small className="muted">Delivery is chosen at checkout</small></span><span className="price big">{money(lines.reduce((s, l) => s + l.unitPrice * l.qty, 0))}</span></div>
      <Link className="btn wide" to="/checkout">Go to checkout</Link>
    </div>
  );
}
