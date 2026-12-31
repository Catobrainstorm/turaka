import { lazy } from 'react';
import { createBrowserRouter } from 'react-router';
import { Root } from './shell/Root';
import { Shell } from './shell/Shell';
import { NotFound, RouteError } from './shell/States';
import { Home } from './features/home/Home';
import { Discover } from './features/discover/Discover';
import { TasteQuiz } from './features/onboarding/TasteQuiz';
import { CreatePage } from './features/create/CreatePage';
import { BasketPage } from './features/basket/BasketPage';
import { ProfilePage } from './features/profile/ProfilePage';

const ProductPage = lazy(() => import('./features/product/ProductPage'));
const CheckoutPage = lazy(() => import('./features/checkout/CheckoutPage'));
const OrderPage = lazy(() => import('./features/checkout/OrderPage'));

// An error keeps the navigation on screen: the inner route catches it, and the outer ones are a last resort.
export const router = createBrowserRouter([{ element: <Root />, errorElement: <RouteError />, children: [
  { path: '/welcome', element: <TasteQuiz mode="welcome" />, errorElement: <RouteError /> },
  { path: '/taste', element: <TasteQuiz mode="edit" />, errorElement: <RouteError /> },
  {
    element: <Shell />,
    errorElement: <RouteError />,
    children: [{ errorElement: <RouteError />, children: [
      { index: true, element: <Home /> },
      { path: 'discover', element: <Discover /> },
      { path: 'product/:id', element: <ProductPage /> },
      { path: 'create', element: <CreatePage /> },
      { path: 'basket', element: <BasketPage /> },
      { path: 'checkout', element: <CheckoutPage /> },
      { path: 'order/:ref', element: <OrderPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: '*', element: <NotFound /> },
    ] }],
  },
] }]);
