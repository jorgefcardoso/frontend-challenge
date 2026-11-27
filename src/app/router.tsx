import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { HomePage } from "@/features/marketplace/pages/HomePage";
import { RouteLoading } from "./RouteLoading";
import { withAuth } from "./RequireAuth";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from "@tanstack/react-router";

const NftDetailPage = lazy(() => import("@/features/marketplace/pages/NftDetailPage").then((module) => ({ default: module.NftDetailPage })));
const CartPage = lazy(() => import("@/features/marketplace/pages/CartPage").then((module) => ({ default: module.CartPage })));
const PaymentPage = lazy(() => import("@/features/marketplace/pages/PaymentPage").then((module) => ({ default: withAuth(module.PaymentPage) })));
const ProfilePage = lazy(() => import("@/features/auth/pages/ProfilePage").then((module) => ({ default: withAuth(module.ProfilePage) })));
const FavoritesPage = lazy(() => import("@/features/account/pages/FavoritesPage").then((module) => ({ default: withAuth(module.FavoritesPage) })));
const OrdersPage = lazy(() => import("@/features/marketplace/pages/OrdersPage").then((module) => ({ default: withAuth(module.OrdersPage) })));
const OrderReceiptPage = lazy(() => import("@/features/marketplace/pages/OrdersPage").then((module) => ({ default: withAuth(module.OrderReceiptPage) })));


function withSuspense(Component: LazyExoticComponent<ComponentType>) {
  return function SuspendedRoute() {
    return <Suspense fallback={<RouteLoading />}><Component /></Suspense>;
  };
}

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

type HomeSearch = {
  q?: string;
  category?: string;
  networks?: string;
  min?: string;
  max?: string;
  sort?: string;
  view?: string;
  page?: number;
};

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    q: typeof search.q === "string" ? search.q : "",
    category: typeof search.category === "string" ? search.category : "",
    networks: typeof search.networks === "string" ? search.networks : "",
    min: typeof search.min === "string" ? search.min : "",
    max: typeof search.max === "string" ? search.max : "",
    sort: typeof search.sort === "string" ? search.sort : "recent",
    view: typeof search.view === "string" ? search.view : "Todos os NFTs",
    page: Number.isInteger(Number(search.page)) && Number(search.page) > 0 ? Number(search.page) : 1,
  }),
  component: HomePage,
});

const nftDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/nft/$slug",
  component: withSuspense(NftDetailPage),
});

const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/carrinho",
  component: withSuspense(CartPage),
});

const paymentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pagamento",
  component: withSuspense(PaymentPage),
});

const profileRoute = createRoute({ getParentRoute: () => rootRoute, path: "/perfil", component: withSuspense(ProfilePage) });
const favoritesRoute = createRoute({ getParentRoute: () => rootRoute, path: "/favoritos", component: withSuspense(FavoritesPage) });
const ordersRoute = createRoute({ getParentRoute: () => rootRoute, path: "/pedidos", component: withSuspense(OrdersPage) });
const orderReceiptRoute = createRoute({ getParentRoute: () => rootRoute, path: "/pedidos/$orderId", component: withSuspense(OrderReceiptPage) });

const routeTree = rootRoute.addChildren([homeRoute, nftDetailRoute, cartRoute, paymentRoute, profileRoute, favoritesRoute, ordersRoute, orderReceiptRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
