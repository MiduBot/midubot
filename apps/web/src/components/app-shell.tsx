import { Bars3Icon } from "@heroicons/react/24/outline";
import { Button, Drawer } from "@heroui/react";
import { Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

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
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (previousPathname.current === pathname) {
      return;
    }
    previousPathname.current = pathname;
    setMobileOpen(false);
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <GuildProvider>
      <a
        href="#main-content"
        className="bg-accent text-accent-foreground sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
      >
        Saltar al contenido
      </a>

      <div className="bg-background text-foreground flex min-h-svh">
        <aside className="border-sidebar-border bg-sidebar hidden w-64 shrink-0 border-r lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col">
          <AppSidebar user={user} />
        </aside>

        <Drawer.Backdrop isOpen={mobileOpen} onOpenChange={setMobileOpen}>
          <Drawer.Content placement="left" className="w-72 max-w-[85vw] p-0">
            <Drawer.Dialog
              aria-label="Navegación"
              className="bg-sidebar flex h-full flex-col p-0"
            >
              <Drawer.CloseTrigger />
              <Drawer.Body className="flex h-full flex-1 flex-col p-0">
                <AppSidebar
                  user={user}
                  onNavigate={() => {
                    setMobileOpen(false);
                  }}
                />
              </Drawer.Body>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-border bg-background sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b px-4 lg:px-8">
            <Button
              isIconOnly
              variant="ghost"
              className="text-muted hover:text-foreground lg:hidden"
              aria-label="Abrir navegación"
              onPress={() => {
                setMobileOpen(true);
              }}
            >
              <Bars3Icon aria-hidden="true" className="size-5" />
            </Button>
            <div className="ml-auto min-w-0">
              <GuildSwitcher />
            </div>
          </header>
          <main
            id="main-content"
            ref={mainRef}
            tabIndex={-1}
            className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none lg:px-8 lg:py-8"
          >
            <Outlet />
          </main>
        </div>
      </div>
    </GuildProvider>
  );
};
