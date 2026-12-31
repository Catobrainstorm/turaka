import { ProductArt } from '../../art/ProductArt';
import type { OrderLine } from '../../domain/schema';
import { money } from '../../lib/money';

export const MiniLines = ({ lines }: { lines: OrderLine[] }) => (
  <ul className="mini-lines">{lines.map((l, i) => <li key={i}><div className="line-stage" style={{ background: `linear-gradient(160deg, ${l.stage[0]}, ${l.stage[1]})` }}><ProductArt design={l.design} /></div><div><b>{l.name}</b><span className="muted">{l.detail}, quantity {l.qty}</span>{!!l.changes?.length && <details><summary>{l.changes.length} {l.changes.length === 1 ? 'line' : 'lines'} of customization</summary><ul>{l.changes.map((c) => <li key={c}>{c}</li>)}</ul></details>}</div><span className="price">{money(l.unitPrice * l.qty)}</span></li>)}</ul>
);

export const Totals = ({ t }: { t: { subtotal: number; customization: number; delivery: number; total: number } }) => (
  <dl className="totals"><div><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></div><div><dt>Customization</dt><dd>{t.customization ? money(t.customization) : 'None'}</dd></div><div><dt>Delivery</dt><dd>{t.delivery ? money(t.delivery) : 'Free'}</dd></div><div className="grand"><dt>Total</dt><dd>{money(t.total)}</dd></div></dl>
);
