import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { usePageTitle } from './Shell';

export function Empty({ art, title, children, action }: { art?: ReactNode; title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty">{art}<h2>{title}</h2><p>{children}</p>{action}</div>;
}

export function NotFound() {
  usePageTitle('Page not found');
  return <div className="page"><Empty title="There’s nothing at this address" action={<Link className="btn" to="/discover">Go to Discover</Link>}>The link may be old, or mistyped.</Empty></div>;
}

export function RouteError() {
  return <div className="page"><Empty title="This page didn’t load" action={<button className="btn" onClick={() => window.location.assign('/')}>Reload from Home</button>}>Your basket and preferences are still saved on this device.</Empty></div>;
}
