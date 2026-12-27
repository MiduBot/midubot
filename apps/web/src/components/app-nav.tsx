import {
  ChartBarIcon,
  CircleStackIcon,
  Cog6ToothIcon,
  HomeIcon,
  PhotoIcon,
  ShieldExclamationIcon,
} from "@heroicons/react/24/outline";
import { SidebarLabel, useSidebar } from "@midubot/ui/components/ui/sidebar";
import { cn } from "@midubot/ui/lib/utils";
import { Link, useRouterState } from "@tanstack/react-router";

const links = [
  { to: "/", label: "Resumen", icon: HomeIcon },
  { to: "/cases", label: "Casos IA", icon: ShieldExclamationIcon },
  { to: "/activity", label: "Actividad", icon: ChartBarIcon },
  { to: "/images", label: "Imágenes", icon: PhotoIcon },
  { to: "/data", label: "Base de datos", icon: CircleStackIcon },
  { to: "/settings", label: "Configuración", icon: Cog6ToothIcon },
] as const;

export const AppNav = () => {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const { state, isMobile, setIsOpenOnMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  return (
    <nav aria-label="Navegación principal">
      <ul className="flex flex-col gap-0.5">
        {links.map(({ to, label, icon: Icon }) => {
          const current = pathname === to;
          return (
            <li key={to}>
              <Link
                to={to}
                onClick={() => {
                  if (isMobile) {
                    setIsOpenOnMobile(false);
                  }
                }}
                aria-current={current ? "page" : undefined}
                title={collapsed ? label : undefined}
                className={cn(
                  "group/sidebar-item text-sidebar-foreground focus-visible:inset-ring-sidebar-ring relative col-span-full grid w-full min-w-0 items-center gap-2 overflow-hidden rounded-lg p-2 text-start text-sm/5 font-medium outline-hidden transition-colors focus-visible:inset-ring",
                  "[&_svg:not([class*='text-'])]:text-muted-foreground [&_svg]:size-4 [&_svg]:shrink-0",
                  collapsed
                    ? "grid-cols-1 justify-items-center"
                    : "grid-cols-[auto_1fr]",
                  current
                    ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground [&_svg:not([class*='text-'])]:text-sidebar-primary-foreground"
                    : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:[&_svg:not([class*='text-'])]:text-sidebar-accent-foreground"
                )}
              >
                <Icon
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="col-start-1"
                />
                <SidebarLabel>{label}</SidebarLabel>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
