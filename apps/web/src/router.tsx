import {
  Link,
  createRouter as createTanStackRouter,
} from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { PageLoader } from "./components/page-loader";
import { routeTree } from "./routeTree.gen";
import { createQueryClient, orpc } from "./utils/orpc";

const NotFound = () => (
  <main className="bg-background grid min-h-svh place-items-center px-4">
    <div className="panel max-w-sm overflow-hidden text-center">
      <img
        src="/guardia.png"
        width={600}
        height={360}
        alt=""
        className="w-full [image-rendering:pixelated]"
      />
      <h1 className="text-heading mt-6 font-semibold">
        404 · Página no encontrada
      </h1>
      <Link to="/" className="more-link mt-2 mb-6 min-h-10">
        Volver al resumen
      </Link>
    </div>
  </main>
);

export const getRouter = () => {
  const queryClient = createQueryClient();

  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    context: { orpc, queryClient },
    defaultPendingComponent: () => <PageLoader />,
    defaultNotFoundComponent: NotFound,
  });

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
  });

  return router;
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
