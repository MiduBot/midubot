import {
  CheckIcon,
  ChevronDownIcon,
  ServerIcon,
} from "@heroicons/react/24/outline";
import {
  Button,
  Description,
  Dropdown,
  Header,
  Label,
  Skeleton,
  Typography,
} from "@heroui/react";

import { formatNumber, shortId } from "@/lib/format";

import { useGuild } from "./guild-context";

export const GuildSwitcher = () => {
  const { guilds, guildId, setGuildId, isLoading, isError } = useGuild();

  if (isLoading) {
    return <Skeleton className="h-8 w-32 max-w-full rounded-lg" />;
  }

  if (isError || guilds.length === 0) {
    return (
      <Typography type="body-sm" color="muted">
        {isError ? "Error de servidor" : "Sin servidores"}
      </Typography>
    );
  }

  const current = guilds.find((item) => item.guildId === guildId) ?? guilds[0];

  return (
    <Dropdown>
      <Button
        variant="outline"
        size="sm"
        className="border-control-border bg-surface text-foreground hover:bg-default max-w-full min-w-0"
        aria-label={`Seleccionar servidor, actual: ${current.guildId}`}
      >
        <ServerIcon aria-hidden="true" className="size-4 shrink-0" />
        <span translate="no" className="truncate font-medium tabular-nums">
          {shortId(current.guildId, 6, 4)}
        </span>
        <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0" />
      </Button>
      <Dropdown.Popover
        placement="bottom end"
        className="w-[min(20rem,calc(100vw-2rem))] rounded-xl"
      >
        <Dropdown.Menu
          onAction={(key) => {
            if (typeof key === "string") {
              setGuildId(key);
            }
          }}
        >
          <Dropdown.Section>
            <Header>Servidor</Header>
            {guilds.map((item) => {
              const active = item.guildId === current.guildId;
              const text = `${item.guildId} · ${formatNumber(item.actions)} acciones · ${formatNumber(item.images)} imágenes · ${formatNumber(item.pendingCases)} pendientes`;
              return (
                <Dropdown.Item
                  key={item.guildId}
                  id={item.guildId}
                  textValue={text}
                >
                  <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Label className="block truncate font-mono text-xs">
                        {item.guildId}
                      </Label>
                      <Description className="mt-1 block text-xs whitespace-normal">
                        {formatNumber(item.actions)} acciones ·{" "}
                        {formatNumber(item.images)} imágenes ·{" "}
                        {formatNumber(item.pendingCases)} pendientes
                      </Description>
                    </div>
                    {active ? (
                      <CheckIcon
                        aria-hidden="true"
                        className="text-accent size-4 shrink-0"
                      />
                    ) : null}
                  </div>
                </Dropdown.Item>
              );
            })}
          </Dropdown.Section>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
};
