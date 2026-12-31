import { useState } from 'react';
import { Link } from 'react-router';
import type { Product } from '../../domain/schema';
import { products } from '../../domain/catalog';
import { deviceName, devices } from '../../domain/devices';
import { checkCompatibility, confirmedAlternatives } from '../../lib/compat';

const WORD = { confirmed: 'Confirmed', incompatible: 'Incompatible', unconfirmed: 'Unconfirmed' };
const MARK = { confirmed: '✓', incompatible: '✕', unconfirmed: '?' };

export function CompatChecker({ product: p, size, onChoose }: { product: Product; size: string; onChoose: (deviceId: string) => void }) {
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('');
  const b = devices.find((x) => x.id === brand);
  const m = b?.models.find((x) => x.id === model);
  const id = brand && model && variant ? `${brand}:${model}:${variant}` : null;
  const result = id ? checkCompatibility(p, id) : null;
  const others = id && result?.status !== 'confirmed' ? confirmedAlternatives(products, p, id) : [];
  return (
    <section className="tool" aria-labelledby="compat-h">
      <h2 id="compat-h">Will it fit my phone?</h2>
      <div className="three">
        <label>Brand<select value={brand} onChange={(e) => { setBrand(e.target.value); setModel(''); setVariant(''); }}><option value="">Choose</option>{devices.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Model<select value={model} disabled={!b} onChange={(e) => { setModel(e.target.value); setVariant(''); }}><option value="">Choose</option>{b?.models.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label>Version<select value={variant} disabled={!m} onChange={(e) => setVariant(e.target.value)}><option value="">Choose</option>{m?.variants.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>
      </div>
      <div role="status">{result && id && (
        <div className={`verdict ${result.status}`}>
          <span aria-hidden>{MARK[result.status]}</span>
          <div><h3>{WORD[result.status]}: {deviceName(id)}</h3><p>{result.reason}</p>
            {result.status === 'confirmed' && (size === id ? <p><b>Selected for your basket.</b></p> : <button type="button" className="btn" onClick={() => onChoose(id)}>Choose this phone</button>)}
            {others.length > 0 && <p>Confirmed for your phone: {others.map((x) => <Link key={x.id} to={`/product/${x.id}`}>{x.name}</Link>)}</p>}
            {result.status !== 'confirmed' && <p>{others.length === 0 && 'No other case here is confirmed for it. '}<Link to={`/create?from=${p.id}&device=${id}`}>Start one for this phone in Create</Link></p>}
          </div>
        </div>)}</div>
      <p className="muted">Demo compatibility data. Only models on the maker’s own list are ever confirmed.</p>
    </section>
  );
}
