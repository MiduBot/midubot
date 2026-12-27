import { ThemeProvider } from "@midubot/ui/components/theme-provider";
import { Button, buttonStyles } from "@midubot/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@midubot/ui/components/ui/card";
import { Heading } from "@midubot/ui/components/ui/heading";
import { Text } from "@midubot/ui/components/ui/text";
import { Toast } from "@midubot/ui/components/ui/toast";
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
      <CardHeader>
        <CardTitle>
          <Heading level={1}>Algo falló en la consola</Heading>
        </CardTitle>
        <CardDescription>
          <Text>Error inesperado</Text>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Text className="break-words">
          {error instanceof Error ? error.message : "Error desconocido."}
        </Text>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            intent="outline"
            size="sm"
            onPress={() => {
              reset();
            }}
          >
            Reintentar
          </Button>
          <Link
            to="/"
            className={buttonStyles({ intent: "outline", size: "sm" })}
          >
            Ir al resumen
          </Link>
        </div>
      </CardContent>
    </Card>
  </main>
);

const RootDocument = () => (
  <html lang="es" className="dark">
    <head>
      <HeadContent />
    </head>
    <body>
      <ThemeProvider defaultTheme="dark">
        <Outlet />
        <Toast position="bottom-right" />
      </ThemeProvider>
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
