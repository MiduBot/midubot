import {
  ArrowRightEndOnRectangleIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import { Avatar } from "@midubot/ui/components/ui/avatar";
import { Button } from "@midubot/ui/components/ui/button";
import {
  Menu,
  MenuHeader,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
} from "@midubot/ui/components/ui/menu";
import { useSidebar } from "@midubot/ui/components/ui/sidebar";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import { initials } from "@/lib/format";

import { SystemStatus } from "./system-status";

export const UserMenu = ({
  user,
}: {
  user: { name: string; email: string };
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { state, isMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  const handleSignOut = async () => {
    let signedOut = false;
    try {
      const { error } = await authClient.signOut();
      signedOut = !error;
    } catch {
      signedOut = false;
    }
    if (!signedOut) {
      toast.error("No se pudo cerrar sesión. Inténtalo de nuevo.");
      return;
    }
    queryClient.clear();
    toast.success("Sesión cerrada");
    await navigate({ to: "/login" });
  };

  return (
    <MenuTrigger>
      <Button
        intent="plain"
        className={
          collapsed
            ? "size-10 justify-center p-0"
            : "w-full min-w-0 justify-between gap-2 px-2 py-2"
        }
        aria-label={`Menú de cuenta: ${user.name}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Avatar
            initials={initials(user.name)}
            size="md"
            className="bg-primary text-primary-foreground shrink-0"
          />
          {collapsed ? null : (
            <span className="min-w-0 text-left">
              <span className="block truncate text-sm font-medium">
                {user.name}
              </span>
              <span className="text-muted-foreground block truncate text-xs font-normal">
                {user.email}
              </span>
            </span>
          )}
        </span>
        {collapsed ? null : (
          <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0" />
        )}
      </Button>
      <Menu placement="top right" className="min-w-64">
        <MenuSection>
          <MenuHeader separator>
            <span className="block">{user.name}</span>
            <span className="text-muted-foreground block font-normal">
              {user.email}
            </span>
            <div className="pt-2 font-normal">
              <SystemStatus />
            </div>
          </MenuHeader>
        </MenuSection>
        <MenuSeparator />
        <MenuItem
          intent="danger"
          textValue="Cerrar sesión"
          onAction={() => {
            void handleSignOut();
          }}
        >
          <ArrowRightEndOnRectangleIcon aria-hidden="true" />
          Cerrar sesión
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};
