import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Weave } from '../../art/Weave';
import { aesthetics, categories, fits, interests, palettes, patterns, priceBands } from '../../domain/taste';
import { hasTaste } from '../../lib/recommend';
import { usePageTitle } from '../../shell/Shell';
import { promptInstall, useCanInstall } from '../../lib/install';
import { money } from '../../lib/money';
import { useApp, type MotionPref } from '../../store/app';
import { Appearance } from './Appearance';

const names = (list: { id: string; name: string }[], ids: string[]) => list.filter((x) => ids.includes(x.id)).map((x) => x.name).join(', ') || 'No preference';

export function ProfilePage() {
  usePageTitle('Profile');
  const navigate = useNavigate();
  const { session, taste, motion, setMotion, wishlist, resetAll, startDemo, orders, drafts } = useApp();
  const canInstall = useCanInstall();
  const { hash, key } = useLocation();
  useEffect(() => { const el = hash && document.getElementById(hash.slice(1)); if (el) { el.scrollIntoView({ block: 'start' }); el.focus({ preventScroll: true }); } }, [hash, key]);
  const mine = palettes.filter((p) => taste.palettes.includes(p.id)).flatMap((p) => p.colors);
  const rows: [string, string][] = [
    ['Colours', names(palettes, taste.palettes)], ['Patterns', names(patterns, taste.patterns)], ['Style', names(aesthetics, taste.aesthetics)], ['Shopping for', names(categories, taste.categories)],
    ['Occasions', names(interests, taste.interests)], ['Budget', names(priceBands, taste.prices)], ['Fit', names(fits, taste.fits)],
  ];
  const motions: [MotionPref, string][] = [['system', 'Match my device'], ['reduced', 'Reduced'], ['full', 'Full']];
  return (
    <div className="page profile">
      <h1>{session.kind === 'demo' ? session.name : 'Your profile'}</h1>
      {session.kind !== 'demo' && <p className="muted">Browsing as a guest. <button className="link" onClick={startDemo}>Switch to the demo account</button> to see a filled-in taste. It replaces your current taste and saved items.</p>}
      <section className="panel taste-panel">
        {mine.length > 0 && <Weave colors={mine} cols={18} rows={5} />}
        <div className="section-head"><h2>Your taste</h2><Link to="/taste">{hasTaste(taste) ? 'Edit' : 'Take the quiz'}</Link></div>
        <dl className="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
      <section className="panel"><div className="section-head"><h2>Saved</h2><Link to="/discover?saved=1">{wishlist.length ? `View ${wishlist.length} saved` : 'Nothing yet'}</Link></div></section>
      <section className="panel"><div className="section-head"><h2>Your designs</h2><Link to="/create">{Object.keys(drafts).length ? `Open ${Object.keys(drafts).length} saved` : 'Start one'}</Link></div></section>
      <section className="panel"><h2>Demo orders</h2>{orders.length ? <ul className="plain">{orders.map((o) => <li key={o.ref}><Link to={`/order/${o.ref}`}>{o.ref}</Link><span>{money(o.total)}</span></li>)}</ul> : <p>None yet. Finish a demo checkout and it appears here.</p>}</section>
      {canInstall && <section className="panel"><h2>Install Turaka</h2><p>Opens like an app and keeps working offline.</p><button className="btn" onClick={promptInstall}>Install</button></section>}
      <Appearance />
      <section className="panel" id="motion" tabIndex={-1}><h2>Motion</h2><div className="chips" role="group" aria-label="Motion">{motions.map(([id, label]) => <button key={id} type="button" className="chip" aria-pressed={motion === id} onClick={() => setMotion(id)}>{label}</button>)}</div></section>
      <section className="panel" id="reset" tabIndex={-1}><h2>Start over</h2><p>Clears your taste, saved items, designs, basket, orders, mannequin and settings from this device.</p>
        <button className="btn btn-quiet" onClick={() => { if (window.confirm('Clear all Turaka demo data on this device?')) { resetAll(); navigate('/welcome'); } }}>Reset demo data</button></section>
    </div>
  );
}
