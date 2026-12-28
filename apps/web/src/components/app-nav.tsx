import {
  ChartBarIcon,
  CircleStackIcon,
  Cog6ToothIcon,
  HomeIcon,
  PhotoIcon,
  ShieldExclamationIcon,
} from "@heroicons/react/24/outline";
import { buttonVariants, cn } from "@heroui/react";
import { Link, useRouterState } from "@tanstack/react-router";

const links = [
  { to: "/", label: "Resumen", icon: HomeIcon },
  { to: "/cases", label: "Casos IA", icon: ShieldExclamationIcon },
  { to: "/activity", label: "Actividad", icon: ChartBarIcon },
  { to: "/images", label: "Imágenes", icon: PhotoIcon },
  { to: "/data", label: "Base de datos", icon: CircleStackIcon },
  { to: "/settings", label: "Configuración", icon: Cog6ToothIcon },
] as const;

export const AppNav = ({ onNavigate }: { onNavigate?: () => void }) => {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  return (
    <nav aria-label="Navegación principal">
      <ul className="flex flex-col gap-1">
        {links.map(({ to, label, icon: Icon }) => {
          const current = pathname === to;
          return (
            <li key={to}>
              <Link
                to={to}
                onClick={onNavigate}
                aria-current={current ? "page" : undefined}
                className={cn(
                  buttonVariants({
                    variant: current ? "secondary" : "ghost",
                    size: "sm",
                    fullWidth: true,
                  }),
                  "h-10 justify-start gap-2.5 rounded-lg px-3 text-sm font-medium",
                  current
                    ? "text-foreground"
                    : "text-muted hover:text-foreground"
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-4.5 shrink-0",
                    current ? "text-accent" : "text-muted"
                  )}
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
