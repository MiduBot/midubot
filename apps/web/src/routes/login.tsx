import { createFileRoute, redirect } from "@tanstack/react-router";
import { ShieldCheckIcon } from "lucide-react";

import { BrandLockup } from "@/components/brand-mark";
import { SignInForm } from "@/components/sign-in-form";
import { getUser } from "@/functions/get-user";

const LoginRoute = () => (
  <main className="night grid min-h-svh place-items-center px-4">
    <section className="login-frame w-full max-w-[26.5rem]">
      <div className="pass login-pass">
        <header className="flex h-[var(--seam)] flex-col items-center justify-center gap-2">
          <h1 className="flex">
            <BrandLockup size={34} />
            <span className="sr-only">: iniciar sesión</span>
          </h1>
          <p className="text-ink-muted text-[0.9375rem]">
            Consola de moderación
          </p>
        </header>
        <div className="pass-seam" />
        <div className="px-6 pt-7 pb-8 sm:px-9">
          <SignInForm />
          <p className="text-muted-foreground text-meta mt-6 flex items-center justify-center gap-2 text-center text-balance">
            <ShieldCheckIcon size={16} aria-hidden="true" />
            Solo para el equipo de moderación
          </p>
        </div>
      </div>
    </section>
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
