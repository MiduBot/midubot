import { cn } from "@midubot/ui/lib/utils";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ActivityIcon,
  DatabaseIcon,
  HouseIcon,
  ImagesIcon,
  Settings2Icon,
  ShieldAlertIcon,
} from "lucide-react";

const links = [
  { to: "/", label: "Resumen", icon: HouseIcon },
  { to: "/cases", label: "Casos IA", icon: ShieldAlertIcon },
  { to: "/activity", label: "Actividad", icon: ActivityIcon },
  { to: "/images", label: "Imágenes", icon: ImagesIcon },
  { to: "/data", label: "Base de datos", icon: DatabaseIcon },
  { to: "/settings", label: "Configuración", icon: Settings2Icon },
] as const;

export const AppNav = ({ onNavigate }: { onNavigate?: () => void }) => {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  return (
    <nav aria-label="Navegación principal">
      <ul className="flex flex-col gap-1 lg:flex-row">
        {links.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              onClick={onNavigate}
              aria-current={pathname === to ? "page" : undefined}
              className={cn(
                "rounded-control lg:text-meta flex h-12 items-center gap-3 px-4 font-medium whitespace-nowrap transition-colors lg:h-10 lg:gap-2 lg:px-2.5 xl:px-3",
                pathname === to
                  ? "bg-ink-raised text-primary-hover"
                  : "text-muted-foreground hover:bg-surface-strong hover:text-foreground"
              )}
            >
              <Icon
                aria-hidden="true"
                className="size-4.5 lg:hidden xl:block"
                strokeWidth={1.8}
              />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};
