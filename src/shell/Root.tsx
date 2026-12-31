import { Outlet } from 'react-router';
import { Guide } from '../features/guide/GuidePanel';

/** Wraps every route, including the welcome quiz, so the Guide is never out of reach. */
export const Root = () => <><Outlet /><Guide /></>;
