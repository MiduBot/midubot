import {
  Button,
  buttonVariants,
  Card,
  I18nProvider,
  Toast,
  Typography,
} from "@heroui/react";
import type { QueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
} from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";

import type { orpc } from "@/utils/orpc";

import appCss from "../index.css?url";

export interface RouterAppContext {
  orpc: typeof orpc;
  queryClient: QueryClient;
}

const RootError = ({ error, reset }: ErrorComponentProps) => (
  <main className="bg-background grid min-h-svh place-items-center px-4">
    <Card role="alert" className="w-full max-w-md">
      <Card.Header>
        <Typography.Heading level={1}>
          Algo falló en la consola
        </Typography.Heading>
        <Card.Description>Error inesperado</Card.Description>
      </Card.Header>
      <Card.Content className="space-y-4">
        <Typography className="break-words">
          {error instanceof Error ? error.message : "Error desconocido."}
        </Typography>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onPress={() => {
              reset();
            }}
          >
            Reintentar
          </Button>
          <Link
            to="/"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Ir al resumen
          </Link>
        </div>
      </Card.Content>
    </Card>
  </main>
);

const RootDocument = () => (
  <html lang="es" className="dark" data-theme="dark">
    <head>
      <HeadContent />
    </head>
    <body className="bg-background text-foreground">
      <I18nProvider locale="es">
        <Outlet />
        <Toast.Provider placement="bottom end" />
      </I18nProvider>
      <Scripts />
    </body>
  </html>
);

export const Route = createRootRouteWithContext<RouterAppContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Consola privada de moderación de Midubot para gestión de casos IA, actividad e imágenes.",
      },
      { title: "Midubot · Consola de moderación" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),

  component: RootDocument,
  errorComponent: RootError,
});
