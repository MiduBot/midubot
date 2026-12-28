import {
  ArrowRightEndOnRectangleIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import {
  Avatar,
  Button,
  Dropdown,
  Header,
  Separator,
  toast,
} from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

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
      toast.danger("No se pudo cerrar sesión. Inténtalo de nuevo.");
      return;
    }
    queryClient.clear();
    toast.success("Sesión cerrada");
    await navigate({ to: "/login" });
  };

  return (
    <Dropdown>
      <Button
        variant="ghost"
        className="h-auto w-full min-w-0 justify-between gap-2 px-2 py-2"
        aria-label={`Menú de cuenta: ${user.name}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Avatar size="sm" color="default" className="shrink-0 rounded-full">
            <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
          </Avatar>
          <span className="min-w-0 text-left">
            <span className="block truncate text-sm font-medium">
              {user.name}
            </span>
            <span className="text-muted block truncate text-xs font-normal">
              {user.email}
            </span>
          </span>
        </span>
        <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0" />
      </Button>
      <Dropdown.Popover placement="top end" className="min-w-64">
        <Dropdown.Menu
          onAction={(key) => {
            if (key === "sign-out") {
              void handleSignOut();
            }
          }}
        >
          <Dropdown.Section>
            <Header className="flex flex-col items-start gap-0.5 whitespace-normal">
              <span className="block font-medium">{user.name}</span>
              <span className="text-muted block font-normal">{user.email}</span>
              <div className="pt-2 font-normal">
                <SystemStatus />
              </div>
            </Header>
          </Dropdown.Section>
          <Separator />
          <Dropdown.Item
            id="sign-out"
            textValue="Cerrar sesión"
            variant="danger"
          >
            <ArrowRightEndOnRectangleIcon
              aria-hidden="true"
              className="size-4 shrink-0"
            />
            <span>Cerrar sesión</span>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
};
