import { ShieldCheckIcon } from "@heroicons/react/24/outline";
import { Card, Typography } from "@heroui/react";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { BrandLockup } from "@/components/brand-mark";
import { SignInForm } from "@/components/sign-in-form";
import { getUser } from "@/functions/get-user";

const LoginRoute = () => (
  <main className="bg-background grid min-h-svh place-items-center px-4 py-10">
    <Card className="w-full max-w-sm">
      <Card.Header className="items-center text-center">
        <Typography.Heading level={1} className="text-center">
          <BrandLockup size={30} />
          <span className="sr-only">: iniciar sesión</span>
        </Typography.Heading>
        <Card.Description>Consola de moderación</Card.Description>
      </Card.Header>
      <Card.Content>
        <SignInForm />
      </Card.Content>
      <Card.Footer className="justify-center">
        <Typography.Paragraph
          size="sm"
          color="muted"
          className="flex items-center justify-center gap-2 text-center text-balance"
        >
          <ShieldCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          Solo para el equipo de moderación
        </Typography.Paragraph>
      </Card.Footer>
    </Card>
  </main>
);

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Iniciar sesión · Midubot" }] }),
  beforeLoad: async () => {
    const session = await getUser();
    if (session) {
      throw redirect({ to: "/" });
    }
  },
  component: LoginRoute,
});
