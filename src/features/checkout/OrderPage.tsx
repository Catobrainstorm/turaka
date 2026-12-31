import { Link, useParams } from 'react-router';
import { motion } from 'motion/react';
import { BasketIcon } from '../../art/BasketIcon';
import { usePageTitle } from '../../shell/Shell';
import { Empty } from '../../shell/States';
import { useApp } from '../../store/app';
import { MiniLines, Totals } from './Summary';

export default function OrderPage() {
  const { ref } = useParams();
  const order = useApp((s) => s.orders.find((o) => o.ref === ref));
  usePageTitle(order ? 'Demo order confirmed' : 'Order not found');
  if (!order) return <div className="page"><Empty title="We can’t find that order" action={<Link className="btn" to="/profile">See demo orders</Link>}>Demo orders live only on the device that made them.</Empty></div>;
  return (
    <div className="page order">
      <motion.div className="order-head" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <BasketIcon count={4} size={110} /><h1>It’s yours. In theory.</h1>
        <p>Demo payment approved. No money moved and nothing will ship.</p>
        <p className="ref"><span>Demo order reference</span><b>{order.ref}</b></p>
      </motion.div>
      <section className="tool"><h2>Order summary</h2><MiniLines lines={order.lines} /><Totals t={order} />
        <dl className="facts"><div><dt>Delivery</dt><dd>{order.deliveryLabel}, {order.days[0]} to {order.days[1]} days if this were real</dd></div><div><dt>Paid with</dt><dd>{order.method}</dd></div><div><dt>Placed</dt><dd>{new Date(order.placedAt).toLocaleString()}</dd></div></dl></section>
      <Link className="btn" to="/discover">Keep looking</Link>
    </div>
  );
}
