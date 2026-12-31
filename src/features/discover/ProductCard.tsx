import { Link } from 'react-router';
import type { Product } from '../../domain/schema';
import { ProductArt } from '../../art/ProductArt';
import { money } from '../../lib/money';
import { HeartIcon } from '../../shell/Icons';
import { useApp } from '../../store/app';

export const stageCss = (p: Product) => ({ background: `linear-gradient(160deg, ${p.stage[0]}, ${p.stage[1]})` });

export function WishButton({ product }: { product: Product }) {
  const saved = useApp((s) => s.wishlist.includes(product.id));
  const toggle = useApp((s) => s.toggleWish);
  return <button type="button" className="wish" aria-pressed={saved} aria-label={`Save ${product.name}`} onClick={() => toggle(product.id)}><HeartIcon filled={saved} /></button>;
}

export function ProductCard({ product: p, reason }: { product: Product; reason?: string | null }) {
  return (
    <article className="card">
      <Link to={`/product/${p.id}`} className="card-link">
        <div className="card-stage" style={stageCss(p)}><ProductArt design={p.design} /></div>
        <div className="card-row"><h3>{p.name}</h3><span className="price">{money(p.price)}</span></div>
        <p className="card-sub">{reason ?? p.maker.name}</p>
      </Link>
      <WishButton product={p} />
    </article>
  );
}
