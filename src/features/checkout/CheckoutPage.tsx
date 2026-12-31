import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { BasketIcon } from '../../art/BasketIcon';
import { deliveryOptions, deliveryWindow, parseBuyNow, paymentMethods, resolveLines, simulatePayment, totals, type DeliveryId, type MethodId } from '../../lib/checkout';
import { HOLD_TEXT } from '../../lib/review';
import { money } from '../../lib/money';
import { usePageTitle } from '../../shell/Shell';
import { Empty } from '../../shell/States';
import { useApp } from '../../store/app';
import { MiniLines, Totals } from './Summary';

const FIELDS = [['name', 'Name', 'Ada Demo'], ['street', 'Street', '1 Example Street'], ['city', 'City', 'Sampleton'], ['country', 'Country', 'Demoland']] as const;

export default function CheckoutPage() {
  usePageTitle('Checkout');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { basket, drafts, placeOrder } = useApp();
  const buying = params.has('buy');
  const lines = resolveLines(buying ? parseBuyNow(params) : basket, drafts);
  const [address, setAddress] = useState<Record<string, string>>(Object.fromEntries(FIELDS.map(([k, , v]) => [k, v])));
  const [delivery, setDelivery] = useState<DeliveryId>('standard');
  const [method, setMethod] = useState<MethodId>('approve');
  const [state, setState] = useState<'idle' | 'paying'>('idle');
  const [error, setError] = useState('');
  const [missing, setMissing] = useState<string[]>([]);
  const alert = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { if (error) alert.current?.focus(); }, [error]);

  if (!lines.length) return <div className="page"><Empty art={<BasketIcon size={120} />} title={buying ? 'That item can’t be bought this way' : 'Nothing to check out'} action={<Link className="btn" to="/discover">Find something</Link>}>{buying ? 'The link may be missing a size, or the item sold out.' : 'Your basket is empty.'}</Empty></div>;

  const held = lines.filter((l) => l.hold);
  if (held.length && state === 'idle') return (
    <div className="page"><Empty art={<BasketIcon count={3} size={120} />} title="Not ready to pay yet" action={<Link className="btn" to="/basket">Back to basket</Link>}>
      {held.map((l) => <span key={l.id} className="held"><b>{l.name}.</b> {HOLD_TEXT[l.hold!]}</span>)}</Empty></div>);

  const t = totals(lines, delivery);
  const days = deliveryWindow(lines, delivery);
  const pay = (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'paying') return;
    const gaps = delivery === 'pickup' ? [] : FIELDS.filter(([k]) => !address[k].trim()).map(([k]) => k as string);
    setMissing(gaps);
    if (gaps.length) { document.getElementById(`f-${gaps[0]}`)?.focus(); return; }
    setError(''); setState('paying');
    timer.current = window.setTimeout(() => {
      const r = simulatePayment(method, lines, delivery);
      if (!r.ok) { setState('idle'); setError(r.error); return; }
      placeOrder(r.order, !buying);
      navigate(`/order/${r.order.ref}`, { replace: true });
    }, 1100);
  };
  return (
    <form className="page checkout" onSubmit={pay} noValidate>
      <h1>Checkout</h1>
      <div className="checkout-main">
        <p className="notice"><b>This is a demo.</b> No payment is taken and nothing is delivered. Please keep the made-up details.</p>
        <fieldset className="tool" data-tour="delivery"><legend>Delivery</legend>
          {deliveryOptions.map((d) => <label key={d.id} className="option"><input type="radio" name="delivery" checked={delivery === d.id} onChange={() => setDelivery(d.id)} /><span><b>{d.name}</b><small>{d.note}</small></span><span className="price">{d.fee ? money(d.fee) : 'Free'}</span></label>)}
        </fieldset>
        {delivery !== 'pickup' && <fieldset className="tool"><legend>Demo address</legend><div className="two">{FIELDS.map(([k, label]) => <label key={k}>{label}<input id={`f-${k}`} value={address[k]} autoComplete="off" aria-invalid={missing.includes(k)} onChange={(e) => { setAddress({ ...address, [k]: e.target.value }); setMissing(missing.filter((x) => x !== k)); }} />{missing.includes(k) && <small className="err">Enter anything made-up.</small>}</label>)}</div><p className="muted">Used on this page only. It isn’t saved.</p></fieldset>}
        <fieldset className="tool" data-tour="payment"><legend>Pretend payment</legend>
          {paymentMethods.map((m) => <label key={m.id} className="option"><input type="radio" name="method" checked={method === m.id} onChange={() => { setMethod(m.id); setError(''); }} /><span><b>{m.name}</b><small>{m.note}</small></span></label>)}
        </fieldset>
      </div>
      <aside className="tool checkout-side"><h2>Your order</h2><MiniLines lines={lines} /><Totals t={t} />
        <p>Would arrive in {days[0]} to {days[1]} days.</p>
        {error && <div ref={alert} tabIndex={-1} role="alert" className="verdict incompatible"><span aria-hidden>✕</span><div><h3>Payment didn’t go through</h3><p>{error} {buying ? '' : 'Your basket is untouched.'} Pick another demo method and try again.</p></div></div>}
        <button className="btn wide" aria-disabled={state === 'paying'}>{state === 'paying' ? 'Pretending to pay…' : `Pay ${money(t.total)} (Demo)`}</button>
      </aside>
    </form>
  );
}
