import { useRouterState, Outlet } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { GuildProvider } from "./guild-context";
import { MobileNav } from "./mobile-nav";
import { AppTopbar } from "./topbar";

export const AppShell = ({
  user,
}: {
  user: { name: string; email: string };
}) => {
  const [navOpen, setNavOpen] = useState(false);
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const mainRef = useRef<HTMLElement>(null);
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) {
      return;
    }
    previousPathname.current = pathname;
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <GuildProvider>
      <div className="min-h-svh">
        <a
          href="#main-content"
          className="focus:bg-primary focus:text-primary-foreground focus:rounded-control sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-3 focus:py-2"
        >
          Saltar al contenido
        </a>

        <AppTopbar user={user} onOpenNav={() => setNavOpen(true)} />
        <MobileNav open={navOpen} onOpenChange={setNavOpen} />
        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="frame pt-6 pb-12 sm:pt-9"
        >
          <Outlet />
        </main>
      </div>
    </GuildProvider>
  );
};
