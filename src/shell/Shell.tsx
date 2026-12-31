import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { BasketIcon } from '../art/BasketIcon';
import { basketCount, useApp } from '../store/app';
import { CreateIcon, DiscoverIcon, HomeIcon, MotionIcon, ProfileIcon, StillIcon } from './Icons';
import { useReducedMotionPref } from './ThemeEngine';

export function usePageTitle(title: string) {
  useEffect(() => { document.title = title === 'Turaka' ? title : `${title} · Turaka`; }, [title]);
}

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

export function Shell() {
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
      <main id="main" tabIndex={-1}><Suspense fallback={<div className="loading" role="status"><BasketIcon count={4} size={72} /><p>Loading…</p></div>}><Outlet /></Suspense></main>
      <footer className="foot">Turaka is a prototype. Products, makers, prices and payments are fictional.</footer>
      <ScrollRestoration />
    </>
  );
}
