import {
  ArrowPathIcon,
  ChatBubbleLeftRightIcon,
  CpuChipIcon,
  ServerIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import { Button, Card, Chip, Skeleton, Typography } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import {
  BoolLabel,
  DefinitionList,
  IdChip,
  IdList,
  TypedIdList,
} from "@/components/definition-list";
import { GuildQueryBoundary } from "@/components/guild-boundary";
import { useGuild } from "@/components/guild-context";
import {
  formatDateTime,
  formatDurationMs,
  formatLatency,
  formatNumber,
} from "@/lib/format";
import {
  CHAT_MODE_LABELS,
  COOLDOWN_MODE_LABELS,
  FEATURE_LABELS,
  LANGUAGE_LABELS,
  MODE_DESCRIPTIONS,
  MODE_LABELS,
  TARGET_TYPE_LABELS,
  WHITELIST_TYPE_LABELS,
} from "@/lib/labels";
import type { client } from "@/utils/orpc";
import { orpc } from "@/utils/orpc";

type SettingsData = Awaited<ReturnType<typeof client.settings.get>>;

const SubHeading = ({ children }: { children: ReactNode }) => (
  <Typography.Heading
    level={3}
    className="text-muted mb-2 text-sm font-semibold"
  >
    {children}
  </Typography.Heading>
);

const EmptyNote = ({ children }: { children: ReactNode }) => (
  <Typography type="body-sm" color="muted" className="py-3">
    {children}
  </Typography>
);

const SettingsSkeleton = () => (
  <>
    <output className="sr-only">Cargando configuración</output>
    <div aria-hidden="true" className="grid gap-6 lg:grid-cols-2">
      {Array.from({ length: 4 }, (_item, index) => (
        <Card key={index}>
          <Card.Content className="space-y-3">
            <Skeleton className="h-5 w-40 rounded-lg" />
            <Skeleton className="h-3 w-64 rounded-lg" />
            <div className="space-y-2 pt-1">
              {Array.from({ length: 5 }, (_row, rowIndex) => (
                <div
                  key={rowIndex}
                  className="border-border flex items-center justify-between gap-4 border-t py-3"
                >
                  <Skeleton className="h-3 w-32 rounded-lg" />
                  <Skeleton className="h-3 w-40 rounded-lg" />
                </div>
              ))}
            </div>
          </Card.Content>
        </Card>
      ))}
    </div>
  </>
);

const ChatSection = ({ data }: { data: SettingsData }) => {
  const chat = data.aiChat;
  if (!chat.config) {
    return (
      <EmptyNote>El chat IA no está configurado en este servidor.</EmptyNote>
    );
  }

  return (
    <div className="space-y-4">
      <DefinitionList
        items={[
          {
            label: "Estado",
            value: (
              <BoolLabel
                value={chat.config.enabled}
                on="Activado"
                off="Desactivado"
              />
            ),
          },
          {
            label: "Canal",
            value: chat.config.channelId ? (
              <IdChip value={chat.config.channelId} />
            ) : (
              <span className="text-muted">Sin canal asignado</span>
            ),
          },
          {
            label: "Modo",
            value: CHAT_MODE_LABELS[chat.config.mode] ?? chat.config.mode,
          },
          {
            label: "Lista de acceso",
            value:
              chat.allowlist.length === 0 ? (
                <span className="text-muted">
                  Sin restricciones: cualquiera puede hablarle
                </span>
              ) : (
                <TypedIdList
                  values={chat.allowlist.map((entry) => ({
                    targetId: entry.entityId,
                    targetType: entry.type,
                  }))}
                  typeLabels={WHITELIST_TYPE_LABELS}
                  emptyLabel="Sin restricciones"
                />
              ),
          },
          {
            label: "Configurado",
            value: formatDateTime(chat.config.createdAt),
          },
        ]}
      />

      <div>
        <SubHeading>Actividad del chat</SubHeading>
        {chat.stats.total === 0 ? (
          <p className="border-border text-muted border-t py-3 text-sm">
            Sin respuestas registradas en este servidor.
          </p>
        ) : (
          <>
            <DefinitionList
              items={[
                {
                  label: "Respuestas",
                  value: formatNumber(chat.stats.total),
                },
                {
                  label: "Latencia media",
                  value: formatLatency(chat.stats.avgLatencyMs),
                },
                {
                  label: "Valoradas",
                  value:
                    chat.stats.rated > 0
                      ? formatNumber(chat.stats.rated)
                      : "Ninguna",
                },
              ]}
            />
            <ul className="mt-3 space-y-2">
              {chat.models.map((model) => (
                <li
                  key={model.model}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm"
                >
                  <span translate="no" className="font-mono text-xs">
                    {model.model}
                  </span>
                  <span className="text-muted font-mono text-xs tabular-nums">
                    {formatNumber(model.total)} ·{" "}
                    {formatLatency(model.avgLatencyMs)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

const ServerSection = ({ data }: { data: SettingsData }) => {
  if (!data.guild) {
    return (
      <EmptyNote>
        Este servidor todavía no tiene configuración guardada.
      </EmptyNote>
    );
  }

  const { guild } = data;
  return (
    <DefinitionList
      items={[
        {
          label: "Idioma",
          value: LANGUAGE_LABELS[guild.language] ?? guild.language,
        },
        {
          label: "Filtro de líneas",
          value: (
            <BoolLabel
              value={guild.lineFilterEnabled}
              on="Activado"
              off="Desactivado"
            />
          ),
        },
        {
          label: "Umbral de líneas",
          value: `${formatNumber(guild.lineFilterThreshold)} líneas`,
        },
        {
          label: "Límite de riesgo",
          value: `${formatNumber(guild.lineFilterRiskLimit)} / 10`,
        },
        {
          label: "Canales exentos",
          value: <IdList values={guild.lineFilterExemptChannels} />,
        },
        {
          label: "Enlaces de nuevos miembros",
          value: (
            <BoolLabel
              value={guild.linkNewcomerEnabled}
              on="Bloqueo activado"
              off="Bloqueo desactivado"
            />
          ),
        },
        {
          label: "Antigüedad mínima",
          value: formatDurationMs(guild.linkNewcomerThresholdMs),
        },
        {
          label: "Moderación IA",
          value: (
            <BoolLabel
              value={guild.aiModEnabled}
              on="Activada"
              off="Desactivada"
            />
          ),
        },
        {
          label: "Última actualización",
          value: formatDateTime(guild.updatedAt),
        },
      ]}
    />
  );
};

const AiModSection = ({ data }: { data: SettingsData }) => {
  const { featureConfigs, aiMod, pendingPrompts } = data;
  const totalPendingPrompts = pendingPrompts.aiMod + pendingPrompts.jobGuard;

  return (
    <div className="space-y-4">
      {featureConfigs.length > 0 ? (
        <ul className="divide-border divide-y">
          {featureConfigs.map((config) => (
            <li key={config.feature} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">
                  {FEATURE_LABELS[config.feature] ?? config.feature}
                </span>
                <Chip color="accent" size="sm">
                  {MODE_LABELS[config.mode] ?? config.mode}
                </Chip>
              </div>
              <Typography type="body-sm" color="muted" className="mt-1">
                {MODE_DESCRIPTIONS[config.mode] ?? ""}
              </Typography>
              <p className="text-muted mt-1 text-xs tabular-nums">
                {formatDateTime(config.updatedAt)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyNote>Sin modos de operación guardados en esta tabla.</EmptyNote>
      )}

      <DefinitionList
        items={[
          {
            label: "Roles de moderación",
            value: <IdList values={aiMod.modRoles} />,
          },
          {
            label: "Destinatarios de alertas",
            value: (
              <TypedIdList
                values={aiMod.notifyTargets.map((target) => ({
                  targetId: target.targetId,
                  targetType: target.targetType,
                }))}
                typeLabels={TARGET_TYPE_LABELS}
              />
            ),
          },
          {
            label: "Canales ignorados",
            value: (
              <TypedIdList
                values={aiMod.ignoredChannels.map((target) => ({
                  targetId: target.targetId,
                  targetType: target.targetType,
                }))}
                typeLabels={TARGET_TYPE_LABELS}
              />
            ),
          },
          {
            label: "Exenciones de autopromoción",
            value: <IdList values={aiMod.selfpromoBypass} />,
          },
          {
            label: "Miembros en cuarentena",
            value:
              aiMod.quarantineCount > 0
                ? formatNumber(aiMod.quarantineCount)
                : "Ninguno",
          },
          {
            label: "Ejemplos de aprendizaje",
            value: (
              <span className="flex flex-wrap gap-2">
                <Chip color="danger" size="sm">
                  {formatNumber(aiMod.maliciousExamples)} maliciosos
                </Chip>
                <Chip color="success" size="sm">
                  {formatNumber(aiMod.cleanExamples)} descartados
                </Chip>
              </span>
            ),
          },
          {
            label: "Prompts pendientes",
            value:
              totalPendingPrompts > 0 ? (
                <Chip color="warning" size="sm">
                  {formatNumber(totalPendingPrompts)} pendientes
                </Chip>
              ) : (
                <span className="text-muted">Al día</span>
              ),
          },
        ]}
      />
    </div>
  );
};

const ChannelPermissionsSection = ({ data }: { data: SettingsData }) => {
  const { channels, permissions } = data;

  return (
    <div className="space-y-4">
      <DefinitionList
        items={[
          {
            label: "Canales de registro",
            value: (
              <IdList
                values={channels.logChannels}
                emptyLabel="Sin canal configurado"
              />
            ),
          },
          {
            label: "Canal único",
            value: channels.uniqueChannel ? (
              <span className="flex flex-wrap items-center gap-2">
                <IdChip value={channels.uniqueChannel.channelId} />
                <span className="text-muted">·</span>
                <span>reacción {channels.uniqueChannel.emoji}</span>
              </span>
            ) : (
              <span className="text-muted">Sin canal único</span>
            ),
          },
          {
            label: "Lista de acceso",
            value: (
              <TypedIdList
                values={permissions.whitelist.map((entry) => ({
                  targetId: entry.entityId,
                  targetType: entry.type,
                }))}
                typeLabels={WHITELIST_TYPE_LABELS}
                emptyLabel="Sin entradas"
              />
            ),
          },
        ]}
      />

      <div>
        <SubHeading>Intervalo entre enlaces</SubHeading>
        {channels.linkCooldowns.length === 0 ? (
          <p className="border-border text-muted border-t py-3 text-sm">
            Sin límites de frecuencia en este servidor.
          </p>
        ) : (
          <ul className="border-border border-t">
            {channels.linkCooldowns.map((rule) => (
              <li
                key={rule.channelId}
                className="border-border flex flex-wrap items-center justify-between gap-2 border-b py-3 text-sm"
              >
                <span className="flex flex-wrap items-center gap-2">
                  <IdChip value={rule.channelId} />
                  <span>{COOLDOWN_MODE_LABELS[rule.mode] ?? rule.mode}</span>
                  <Chip color={rule.enabled ? "success" : "default"} size="sm">
                    {rule.enabled ? "Activo" : "Pausado"}
                  </Chip>
                </span>
                <span className="text-muted font-mono text-xs tabular-nums">
                  {formatNumber(rule.maxLinks)}{" "}
                  {rule.maxLinks === 1 ? "enlace" : "enlaces"} ·{" "}
                  {formatDurationMs(rule.windowMs)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <SubHeading>Exenciones de archivos</SubHeading>
        {permissions.fileExemptions.length === 0 ? (
          <p className="border-border text-muted border-t py-3 text-sm">
            Sin exenciones permanentes en este servidor.
          </p>
        ) : (
          <ul className="border-border border-t">
            {permissions.fileExemptions.map((entry) => (
              <li
                key={entry.userId}
                className="border-border flex flex-wrap items-center justify-between gap-2 border-b py-3 text-sm"
              >
                <IdChip value={entry.userId} />
                <span className="text-muted font-mono text-xs">
                  {entry.addedBy ? `por ${entry.addedBy}` : "sistema"} ·{" "}
                  {formatDateTime(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const sections = [
  { title: "Servidor", icon: ServerIcon, content: ServerSection },
  { title: "Moderación IA", icon: ShieldCheckIcon, content: AiModSection },
  { title: "Chat IA", icon: CpuChipIcon, content: ChatSection },
  {
    title: "Canales y permisos",
    icon: ChatBubbleLeftRightIcon,
    content: ChannelPermissionsSection,
  },
];

const SettingsPage = () => {
  const guild = useGuild();
  const { guildId } = guild;

  const query = useQuery({
    ...orpc.settings.get.queryOptions({ input: { guildId: guildId ?? "" } }),
    enabled: Boolean(guildId),
  });

  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <Typography.Heading level={1}>Configuración</Typography.Heading>
          <Typography.Paragraph
            color="muted"
            className="mt-1 max-w-[67ch] text-pretty"
          >
            Solo lectura. Para cambiar estos ajustes, usa los comandos de
            Discord.
          </Typography.Paragraph>
          {guildId ? (
            <div className="text-muted mt-1.5 text-sm wrap-anywhere tabular-nums">
              Servidor {guildId}
            </div>
          ) : null}
        </div>
        <div className="flex max-w-full items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            isDisabled={query.isFetching || guild.isLoading}
            onPress={() => {
              if (guildId) {
                void query.refetch();
              } else {
                guild.refetch();
              }
            }}
          >
            <ArrowPathIcon
              aria-hidden="true"
              className={query.isFetching ? "size-4 animate-spin" : "size-4"}
            />
            Actualizar
          </Button>
        </div>
      </header>

      <GuildQueryBoundary
        loadingFallback={<SettingsSkeleton />}
        errorTitle="No se pudo cargar la configuración"
        isPending={query.isPending}
        isError={query.isError}
        errorMessage={query.error?.message}
        onRetry={() => {
          void query.refetch();
        }}
      >
        {guildId && query.data ? (
          <div className="grid gap-6 lg:grid-cols-2">
            {sections.map(({ title, icon: Icon, content: Content }) => (
              <Card key={title} className="wrap-anywhere">
                <Card.Header>
                  <div className="flex items-center gap-3">
                    <Icon
                      aria-hidden="true"
                      className="text-accent size-5 shrink-0"
                    />
                    <Typography.Heading level={2}>{title}</Typography.Heading>
                  </div>
                </Card.Header>
                <Card.Content>
                  <Content data={query.data} />
                </Card.Content>
              </Card>
            ))}
          </div>
        ) : null}
      </GuildQueryBoundary>
    </>
  );
};

export const Route = createFileRoute("/_auth/settings")({
  head: () => ({ meta: [{ title: "Configuración · Midubot" }] }),
  component: SettingsPage,
});
