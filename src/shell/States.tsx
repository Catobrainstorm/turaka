import { useSyncExternalStore, type ReactNode } from 'react';
import { Link, isRouteErrorResponse, useRouteError } from 'react-router';
import { BasketIcon } from '../art/BasketIcon';
import { usePageTitle } from './title';

export function Empty({ art, title, children, action }: { art?: ReactNode; title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty">{art}<h2>{title}</h2><p>{children}</p>{action}</div>;
}

export const Loading = ({ children = 'Loading…' }: { children?: ReactNode }) => <div className="loading" role="status"><BasketIcon count={4} size={72} /><p>{children}</p></div>;

export function NotFound({ product }: { product?: boolean }) {
  usePageTitle(product ? 'Product not found' : 'Page not found');
  return <div className="page"><Empty title={product ? 'We can’t find that product' : 'There’s nothing at this address'} action={<Link className="btn" to="/discover">Go to Discover</Link>}>{product ? 'It may have left the demo catalog, or the link is mistyped.' : 'The link may be old, or mistyped.'}</Empty></div>;
}

/** Browsers word a failed page download differently. All of them mean: check the connection, then reload. */
const isDownload = (e: unknown) => e instanceof Error && /dynamically imported|importing a module|module script|failed to fetch|preload/i.test(e.message);

export function RouteError() {
  usePageTitle('Something went wrong');
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;
  const download = isDownload(error);
  return (
    <div className="page"><div role="alert"><Empty title={download ? 'This page didn’t download' : 'This page didn’t load'} action={<div className="empty-actions"><button type="button" className="btn" onClick={() => window.location.reload()}>Try again</button><button type="button" className="btn btn-quiet" onClick={() => window.location.assign('/')}>Go to Home</button></div>}>
      {download ? 'Check your connection, then try again. ' : 'Something broke on our side. '}Your basket and preferences are still saved on this device.</Empty></div></div>
  );
}

const subscribe = (fn: () => void) => { window.addEventListener('online', fn); window.addEventListener('offline', fn); return () => { window.removeEventListener('online', fn); window.removeEventListener('offline', fn); }; };
export function OfflineNote() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  return <div role="status">{!online && <p className="offline">You’re offline. Turaka still works, though a 3D model may show as a drawing.</p>}</div>;
}
