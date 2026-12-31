import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { BasketIcon } from '../art/BasketIcon';
import { REPLY_MS } from '../lib/review';
import { basketCount, useApp } from '../store/app';
import { CreateIcon, DiscoverIcon, HomeIcon, MotionIcon, ProfileIcon, StillIcon } from './Icons';
import { GuideButton } from '../features/guide/GuideButton';
import { Loading, OfflineNote } from './States';
import { useReducedMotionPref } from './ThemeEngine';

export { usePageTitle } from './title';

export const Wordmark = () => <span className="wordmark">turaka</span>;

export function MotionToggle() {
  const reduced = useReducedMotionPref();
  const setMotion = useApp((s) => s.setMotion);
  return (
    <button type="button" className="icon-btn" aria-pressed={reduced} aria-label="Reduce motion" title={reduced ? 'Motion is reduced' : 'Reduce motion'} onClick={() => setMotion(reduced ? 'full' : 'reduced')}>
      {reduced ? <StillIcon /> : <MotionIcon />}
    </button>
  );
}

function BasketLink() {
  const count = useApp(basketCount);
  return (
    <NavLink to="/basket" className="nav-item" aria-label={`Basket, ${count} ${count === 1 ? 'item' : 'items'}`}>
      <span className="nav-basket"><BasketIcon count={count} />{count > 0 && <span className="badge">{count}</span>}</span>
      <span>Basket</span>
    </NavLink>
  );
}

/** Delivers the demo maker's replies wherever the shopper happens to be. */
function useMakerReplies() {
  const next = useApp((s) => Object.values(s.drafts).reduce((t, d) => (d.review?.status === 'requested' ? Math.min(t, d.review.requestedAt + REPLY_MS) : t), Infinity));
  const settle = useApp((s) => s.settleReviews);
  useEffect(() => {
    if (next === Infinity) return;
    const id = window.setTimeout(() => settle(), Math.max(0, next - Date.now()) + 30);
    return () => window.clearTimeout(id);
  }, [next, settle]);
}

export function Shell() {
  useMakerReplies();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <Link to="/" aria-label="Turaka home"><Wordmark /></Link>
        <MotionToggle />
      </header>
      <nav className="nav" aria-label="Main">
        <NavLink to="/" end className="nav-item"><HomeIcon /><span>Home</span></NavLink>
        <NavLink to="/discover" className="nav-item"><DiscoverIcon /><span>Discover</span></NavLink>
        <NavLink to="/create" className="nav-item nav-create"><span className="create-disc"><CreateIcon size={27} /></span><span>Create</span></NavLink>
        <BasketLink />
        <NavLink to="/profile" className="nav-item"><ProfileIcon /><span>Profile</span></NavLink>
      </nav>
      <OfflineNote />
      <main id="main" tabIndex={-1}><Suspense fallback={<Loading />}><Outlet /></Suspense></main>
      <footer className="foot">Turaka is a prototype. Products, makers, prices and payments are fictional.</footer>
      <GuideButton float />
      {/* Every fresh page load shares the key "default", so those are told apart by address. */}
      <ScrollRestoration getKey={(l) => (l.key === 'default' ? l.pathname + l.search : l.key)} />
    </>
  );
}
