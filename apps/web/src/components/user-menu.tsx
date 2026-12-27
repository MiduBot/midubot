import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
} from "@midubot/ui/components/menu";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { LogOutIcon } from "lucide-react";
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
    <Menu>
      <MenuTrigger
        className="text-meta text-primary-foreground bg-primary-hover hover:bg-primary inline-grid size-10 shrink-0 place-items-center rounded-full font-bold transition-colors"
        title={user.name}
      >
        <span className="sr-only">Menú de cuenta:</span>
        {initials(user.name)}
      </MenuTrigger>
      <MenuContent align="end" className="min-w-64">
        <MenuGroup>
          <MenuLabel>Cuenta</MenuLabel>
          <div className="px-2 pb-2">
            <p className="text-meta text-foreground truncate font-medium">
              {user.name}
            </p>
            <p className="text-micro text-muted-foreground truncate">
              {user.email}
            </p>
            <div className="mt-3">
              <SystemStatus />
            </div>
          </div>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem
          variant="destructive"
          onClick={() => {
            void handleSignOut();
          }}
        >
          <LogOutIcon aria-hidden="true" strokeWidth={1.75} />
          Cerrar sesión
        </MenuItem>
      </MenuContent>
    </Menu>
  );
};
