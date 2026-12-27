import {
  CheckIcon,
  ChevronDownIcon,
  ServerIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@midubot/ui/components/ui/button";
import {
  Menu,
  MenuItem,
  MenuSection,
  MenuSectionHeader,
  MenuTrigger,
} from "@midubot/ui/components/ui/menu";
import { Skeleton } from "@midubot/ui/components/ui/skeleton";

import { formatNumber, shortId } from "@/lib/format";

import { useGuild } from "./guild-context";

export const GuildSwitcher = () => {
  const { guilds, guildId, setGuildId, isLoading, isError } = useGuild();

  if (isLoading) {
    return <Skeleton className="h-8 w-32 max-w-full" />;
  }

  if (isError || guilds.length === 0) {
    return (
      <span className="text-muted-foreground text-sm">
        {isError ? "Error de servidor" : "Sin servidores"}
      </span>
    );
  }

  const current = guilds.find((item) => item.guildId === guildId) ?? guilds[0];

  return (
    <MenuTrigger>
      <Button
        intent="outline"
        size="sm"
        className="max-w-full min-w-0"
        aria-label={`Seleccionar servidor, actual: ${current.guildId}`}
      >
        <ServerIcon aria-hidden="true" />
        <span translate="no" className="truncate font-medium tabular-nums">
          {shortId(current.guildId, 6, 4)}
        </span>
        <ChevronDownIcon aria-hidden="true" />
      </Button>
      <Menu
        placement="bottom right"
        className="w-[min(20rem,calc(100vw-2rem))]"
      >
        <MenuSection>
          <MenuSectionHeader>Servidor</MenuSectionHeader>
          {guilds.map((item) => {
            const active = item.guildId === current.guildId;
            const text = `${item.guildId} · ${formatNumber(item.actions)} acciones · ${formatNumber(item.images)} imágenes · ${formatNumber(item.pendingCases)} pendientes`;
            return (
              <MenuItem
                key={item.guildId}
                id={item.guildId}
                textValue={text}
                onAction={() => setGuildId(item.guildId)}
              >
                <span className="col-span-full flex min-w-0 items-center justify-between gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="text-foreground block truncate font-mono text-xs">
                      {item.guildId}
                    </span>
                    <span className="text-muted-foreground mt-1 block text-xs whitespace-normal">
                      {formatNumber(item.actions)} acciones ·{" "}
                      {formatNumber(item.images)} imágenes ·{" "}
                      {formatNumber(item.pendingCases)} pendientes
                    </span>
                  </span>
                  {active ? (
                    <CheckIcon
                      aria-hidden="true"
                      className="text-primary size-4 shrink-0"
                    />
                  ) : null}
                </span>
              </MenuItem>
            );
          })}
        </MenuSection>
      </Menu>
    </MenuTrigger>
  );
};
