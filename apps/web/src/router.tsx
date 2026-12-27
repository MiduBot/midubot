import { buttonStyles } from "@midubot/ui/components/ui/button";
import { Card, CardContent, CardHeader } from "@midubot/ui/components/ui/card";
import { Heading } from "@midubot/ui/components/ui/heading";
import { Text } from "@midubot/ui/components/ui/text";
import {
  Link,
  createRouter as createTanStackRouter,
} from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { BrandMark } from "./components/brand-mark";
import { PageLoader } from "./components/page-loader";
import { routeTree } from "./routeTree.gen";
import { createQueryClient, orpc } from "./utils/orpc";

const NotFound = () => (
  <main className="bg-background grid min-h-svh place-items-center px-4">
    <Card className="max-w-sm text-center">
      <CardHeader className="items-center">
        <Heading level={1}>404 · Página no encontrada</Heading>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3">
        <BrandMark size={32} />
        <Text>La página que buscas no existe o cambió de lugar.</Text>
        <Link
          to="/"
          className={buttonStyles({ intent: "outline", size: "sm" })}
        >
          Volver al resumen
        </Link>
      </CardContent>
    </Card>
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
