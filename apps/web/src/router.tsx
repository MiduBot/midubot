import { buttonVariants, Card, Typography } from "@heroui/react";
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
    <Card className="w-full max-w-sm text-center">
      <Card.Header className="items-center">
        <Typography.Heading level={1}>
          404 · Página no encontrada
        </Typography.Heading>
      </Card.Header>
      <Card.Content className="flex flex-col items-center gap-3">
        <BrandMark size={32} />
        <Typography.Paragraph size="sm">
          La página que buscas no existe o cambió de lugar.
        </Typography.Paragraph>
        <Link
          to="/"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Volver al resumen
        </Link>
      </Card.Content>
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
