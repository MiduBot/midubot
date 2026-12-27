import { ShieldCheckIcon } from "@heroicons/react/24/outline";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@midubot/ui/components/ui/card";
import { Heading } from "@midubot/ui/components/ui/heading";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { BrandLockup } from "@/components/brand-mark";
import { SignInForm } from "@/components/sign-in-form";
import { getUser } from "@/functions/get-user";

const LoginRoute = () => (
  <main className="bg-background grid min-h-svh place-items-center px-4 py-10">
    <Card className="w-full max-w-sm">
      <CardHeader className="items-center text-center">
        <Heading level={1} className="text-center">
          <BrandLockup size={30} />
          <span className="sr-only">: iniciar sesión</span>
        </Heading>
        <CardDescription>Consola de moderación</CardDescription>
      </CardHeader>
      <CardContent>
        <SignInForm />
      </CardContent>
      <CardFooter className="justify-center">
        <p className="text-muted-foreground flex items-center justify-center gap-2 text-center text-sm text-balance">
          <ShieldCheckIcon aria-hidden="true" className="size-4 shrink-0" />
          Solo para el equipo de moderación
        </p>
      </CardFooter>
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
