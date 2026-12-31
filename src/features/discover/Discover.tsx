import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { products } from '../../domain/catalog';
import { aesthetics, categories, palettes, priceBands } from '../../domain/taste';
import { hasTaste } from '../../lib/recommend';
import { filtersFromParams, paramsFromFilters, searchProducts, type Filters } from '../../lib/search';
import { DiscoverIcon, FilterIcon } from '../../shell/Icons';
import { usePageTitle } from '../../shell/Shell';
import { Empty } from '../../shell/States';
import { useApp } from '../../store/app';
import { ProductCard } from './ProductCard';

const flip = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export function Discover() {
  usePageTitle('Discover');
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const { taste, wishlist } = useApp();
  // The URL updates asynchronously, so the text box keeps its own copy. Binding it
  // straight to the URL drops characters when someone types quickly.
  const [q, setQ] = useState(params.get('q') ?? '');
  const location = useLocation();
  useEffect(() => {
    if (!location.state?.fromPage) setQ(new URLSearchParams(location.search).get('q') ?? '');
  }, [location]);
  const f = { ...filtersFromParams(params), q };
  const set = (patch: Partial<Filters>) => setParams(paramsFromFilters({ ...f, ...patch }), { replace: true, preventScrollReset: true, state: { fromPage: true } });
  const picks = searchProducts(products, f, taste, wishlist);
  const active = f.palettes.length + f.aesthetics.length + f.prices.length + Number(f.tryOn) + Number(f.saved);
  const clear = () => setParams({}, { replace: true });

  return (
    <div className="page discover">
      <h1>Discover</h1>
      <div className="searchbar">
        <label className="search"><DiscoverIcon /><span className="sr">Search products</span>
          <input type="search" value={q} placeholder="Try “raffia”, “indigo dress” or “parties”" onChange={(e) => { setQ(e.target.value); set({ q: e.target.value }); }} /></label>
        <button type="button" className="btn btn-quiet" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}><FilterIcon size={20} />Filters{active > 0 && ` (${active})`}</button>
      </div>
      <div className="chips scroll" role="group" aria-label="Category">
        <button type="button" className="chip" aria-pressed={!f.category} onClick={() => set({ category: null })}>Everything</button>
        {categories.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={f.category === c.id} onClick={() => set({ category: f.category === c.id ? null : c.id })}>{c.name}</button>)}
      </div>
      {open && (
        <div id="filters" className="filters">
          <fieldset><legend>Colour</legend><div className="chips">{palettes.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={f.palettes.includes(p.id)} onClick={() => set({ palettes: flip(f.palettes, p.id) })}><i style={{ background: `linear-gradient(120deg, ${p.colors.join(',')})` }} />{p.name}</button>)}</div></fieldset>
          <fieldset><legend>Style</legend><div className="chips">{aesthetics.map((a) => <button key={a.id} type="button" className="chip" aria-pressed={f.aesthetics.includes(a.id)} onClick={() => set({ aesthetics: flip(f.aesthetics, a.id) })}>{a.name}</button>)}</div></fieldset>
          <fieldset><legend>Price</legend><div className="chips">{priceBands.map((b) => <button key={b.id} type="button" className="chip" aria-pressed={f.prices.includes(b.id)} onClick={() => set({ prices: flip(f.prices, b.id) })}>{b.name}</button>)}</div></fieldset>
          <fieldset><legend>Only show</legend><div className="chips">
            <button type="button" className="chip" aria-pressed={f.tryOn} onClick={() => set({ tryOn: !f.tryOn })}>Can be tried on</button>
            <button type="button" className="chip" aria-pressed={f.saved} onClick={() => set({ saved: !f.saved })}>Saved</button></div></fieldset>
        </div>
      )}
      <div className="results-head">
        <p role="status">{picks.length} {picks.length === 1 ? 'product' : 'products'}</p>
        {(active > 0 || f.q || f.category) && <button type="button" className="link" onClick={clear}>Clear all</button>}
        <label>Sort by <select value={f.sort} onChange={(e) => set({ sort: e.target.value as Filters['sort'] })}>
          <option value="foryou">{hasTaste(taste) ? 'Best for you' : 'Featured'}</option><option value="new">Newest</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select></label>
      </div>
      {picks.length ? <div className="grid">{picks.map((x) => <ProductCard key={x.product.id} product={x.product} reason={x.reason} />)}</div>
        : f.saved && !wishlist.length
          ? <Empty title="Nothing saved yet" action={<button className="btn" onClick={clear}>Browse everything</button>}>Tap the heart on a product to keep it here.</Empty>
          : <Empty title="No match for that mix" action={<button className="btn" onClick={clear}>Clear search and filters</button>}>Try fewer filters, or a broader word such as “dress”.</Empty>}
    </div>
  );
}
