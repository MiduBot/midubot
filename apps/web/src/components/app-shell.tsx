import { Container } from "@midubot/ui/components/ui/container";
import {
  SidebarInset,
  SidebarNav,
  SidebarProvider,
  SidebarTrigger,
} from "@midubot/ui/components/ui/sidebar";
import { Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { AppSidebar } from "./app-sidebar";
import { GuildProvider } from "./guild-context";
import { GuildSwitcher } from "./guild-switcher";

export const AppShell = ({
  user,
}: {
  user: { name: string; email: string };
}) => {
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
      <SidebarProvider>
        <a
          href="#main-content"
          className="bg-primary text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
        >
          Saltar al contenido
        </a>

        <AppSidebar user={user} />
        <SidebarInset
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="outline-hidden"
        >
          <SidebarNav
            isSticky
            className="border-border/60 bg-background/80 justify-between border-b backdrop-blur-sm sm:justify-between"
          >
            <SidebarTrigger aria-label="Alternar navegación" />
            <div className="ml-auto min-w-0">
              <GuildSwitcher />
            </div>
          </SidebarNav>
          <Container className="py-6 lg:py-8">
            <Outlet />
          </Container>
        </SidebarInset>
      </SidebarProvider>
    </GuildProvider>
  );
};
