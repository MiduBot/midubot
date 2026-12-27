import { Button } from "@midubot/ui/components/button";
import { Toaster } from "@midubot/ui/components/sonner";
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
    <div role="alert" className="panel max-w-md p-8 text-center wrap-anywhere">
      <p className="text-meta text-danger font-semibold">Error inesperado</p>
      <h1 className="text-heading text-foreground mt-2 font-semibold">
        Algo falló en la consola
      </h1>
      <p className="text-meta text-muted-foreground mt-1 break-words">
        {error instanceof Error ? error.message : "Error desconocido."}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            reset();
          }}
        >
          Reintentar
        </Button>
        <Link to="/" className="more-link min-h-9 px-3">
          Ir al resumen
        </Link>
      </div>
    </div>
  </main>
);

const RootDocument = () => (
  <html lang="es">
    <head>
      <HeadContent />
    </head>
    <body>
      <Outlet />
      <Toaster position="bottom-right" />
      <Scripts />
    </body>
  </html>
);

export const Route = createRootRouteWithContext<RouterAppContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#141426" },
      { name: "robots", content: "noindex, nofollow" },
      {
        name: "description",
        content:
          "Consola privada de moderación de Midubot para gestión de casos IA, actividad e imágenes.",
      },
      { title: "Midubot · Consola de moderación" },
    ],
    links: [
      {
        rel: "preload",
        href: "/onest-latin.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "stylesheet", href: appCss },
    ],
  }),

  component: RootDocument,
  errorComponent: RootError,
});
