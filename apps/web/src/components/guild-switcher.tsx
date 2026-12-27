import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuTrigger,
} from "@midubot/ui/components/menu";
import { Skeleton } from "@midubot/ui/components/skeleton";
import { cn } from "@midubot/ui/lib/utils";
import { CheckIcon, ChevronDownIcon, ServerIcon } from "lucide-react";

import { formatNumber, shortId } from "@/lib/format";

import { useGuild } from "./guild-context";

export const GuildSwitcher = () => {
  const { guilds, guildId, setGuildId, isLoading, isError } = useGuild();

  if (isLoading) {
    return <Skeleton className="h-10 w-36 max-w-full" />;
  }

  if (isError || guilds.length === 0) {
    return (
      <span className="text-meta text-muted-foreground">
        {isError ? "Error de servidor" : "Sin servidores"}
      </span>
    );
  }

  const current = guilds.find((item) => item.guildId === guildId) ?? guilds[0];

  return (
    <Menu>
      <MenuTrigger
        className="rounded-control bg-surface border-border text-meta text-foreground hover:bg-surface-strong inline-flex h-10 min-w-0 items-center gap-2 border px-3 transition-colors"
        title={current.guildId}
      >
        <span className="sr-only">Seleccionar servidor, actual:</span>
        <ServerIcon
          aria-hidden="true"
          size={15}
          className="text-primary shrink-0"
        />
        <span translate="no" className="truncate font-medium tabular-nums">
          {shortId(current.guildId, 6, 4)}
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          size={14}
          strokeWidth={1.75}
          className="text-muted-foreground shrink-0"
        />
      </MenuTrigger>
      <MenuContent align="end" className="min-w-[min(20rem,92vw)]">
        <MenuGroup>
          <MenuLabel>Servidor</MenuLabel>
          {guilds.map((item) => {
            const active = item.guildId === current.guildId;
            return (
              <MenuItem
                key={item.guildId}
                onClick={() => setGuildId(item.guildId)}
                className={cn("items-center", active && "bg-ink-raised")}
              >
                <span className="min-w-0 flex-1">
                  <span className="text-micro text-foreground block truncate font-mono">
                    {item.guildId}
                  </span>
                  <span className="text-micro text-muted-foreground mt-1 block">
                    {formatNumber(item.actions)} acciones ·{" "}
                    {formatNumber(item.images)} imágenes ·{" "}
                    {formatNumber(item.pendingCases)} pendientes
                  </span>
                </span>
                {active ? (
                  <CheckIcon
                    aria-hidden="true"
                    size={14}
                    strokeWidth={1.75}
                    className="text-primary shrink-0"
                  />
                ) : null}
              </MenuItem>
            );
          })}
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
};
