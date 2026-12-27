import {
  ArrowPathIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import { Button, buttonStyles } from "@midubot/ui/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
} from "@midubot/ui/components/ui/card";
import { Heading } from "@midubot/ui/components/ui/heading";
import { Skeleton } from "@midubot/ui/components/ui/skeleton";
import { Text } from "@midubot/ui/components/ui/text";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { ActivityChart } from "@/components/activity-chart";
import { DefinitionList, IdValue } from "@/components/definition-list";
import { GuildQueryBoundary } from "@/components/guild-boundary";
import { useGuild } from "@/components/guild-context";
import { MetricCards } from "@/components/metric-cards";
import { PageHeader, SectionHeader } from "@/components/page-header";
import { EmptyState } from "@/components/state-views";
import { SystemStatus } from "@/components/system-status";
import { ToneBadge } from "@/components/tone-badge";
import {
  formatDateTime,
  formatLatency,
  formatNumber,
  formatPercent,
  shortId,
} from "@/lib/format";
import {
  actionTypeLabel,
  actionTypeTone,
  caseLabel,
  FEATURE_LABELS,
  MODE_LABELS,
  SOURCE_LABELS,
} from "@/lib/labels";
import type { client } from "@/utils/orpc";
import { orpc } from "@/utils/orpc";

type OverviewData = Awaited<ReturnType<typeof client.overview.get>>;

const OverviewSkeleton = () => (
  <>
    <output className="sr-only">Cargando resumen</output>
    <div aria-hidden="true" className="grid gap-6 lg:grid-cols-2">
      <Skeleton className="bg-secondary h-60 w-full animate-pulse rounded-lg" />
      <Skeleton className="bg-secondary h-80 w-full animate-pulse rounded-lg" />
      <Skeleton className="bg-secondary h-48 w-full animate-pulse rounded-lg" />
      <Skeleton className="bg-secondary h-48 w-full animate-pulse rounded-lg" />
    </div>
  </>
);

const PendingSummary = ({ data }: { data: OverviewData }) => {
  const { aiPending, jobPending } = data.summary.cases;
  const count = aiPending + jobPending;
  const sources = [
    { source: "ai-mod", total: aiPending, icon: ShieldCheckIcon },
    { source: "job-guard", total: jobPending, icon: BriefcaseIcon },
  ] as const;

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <Heading level={2}>Casos pendientes</Heading>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-6">
        <p className="text-5xl leading-none font-semibold tracking-tight tabular-nums min-[24rem]:text-6xl">
          {formatNumber(count)}
        </p>
        <Link
          to="/cases"
          search={{
            source: data.pendingCases[0]?.source ?? "ai-mod",
            status: "pending",
            page: 1,
          }}
          className={`${buttonStyles({ intent: "primary", size: "md" })} w-fit`}
        >
          {count ? "Revisar casos" : "Ver casos"}
          <ArrowRightIcon aria-hidden="true" />
        </Link>
      </CardContent>
      <div className="grid grid-cols-2 gap-2 px-(--card-spacing)">
        {sources.map(({ source, total, icon: Icon }) => (
          <Link
            key={source}
            to="/cases"
            search={{ source, status: "pending", page: 1 }}
            className="hover:bg-muted/60 flex min-h-11 flex-wrap items-center justify-center gap-x-2 rounded-lg px-2 py-2 text-sm font-medium transition-colors"
          >
            <Icon
              aria-hidden="true"
              className="text-primary hidden size-4 shrink-0 min-[28rem]:block"
            />
            {SOURCE_LABELS[source]}
            <strong className="text-primary font-semibold tabular-nums">
              {formatNumber(total)}
            </strong>
          </Link>
        ))}
      </div>
    </Card>
  );
};

const ActionHistory = ({ data }: { data: OverviewData }) => {
  const { total } = data.summary.actions;
  const hasActions = data.daily.some((day) => day.total > 0);
  return (
    <Card>
      <CardHeader>
        <Heading level={2}>Actividad de moderación</Heading>
        <CardAction>
          <Link
            to="/activity"
            className={buttonStyles({ intent: "plain", size: "xs" })}
          >
            Historial
            <ChevronRightIcon aria-hidden="true" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        {hasActions ? (
          <ActivityChart daily={data.daily} breakdown={data.breakdown} />
        ) : (
          <EmptyState
            title={
              total
                ? "Sin acciones en los últimos 14 días"
                : "Aún no hay acciones registradas"
            }
            description={
              total
                ? `Las ${formatNumber(total)} acciones del historial son anteriores a este periodo.`
                : "Aquí aparecerán las acciones de moderación que registre el bot."
            }
          />
        )}
      </CardContent>
    </Card>
  );
};

const PendingList = ({ cases }: { cases: OverviewData["pendingCases"] }) => (
  <section className="min-w-0">
    <SectionHeader title="Últimos casos abiertos" />
    {cases.length ? (
      <Card>
        <CardContent className="divide-border divide-y">
          {cases.map((item) => {
            const label = caseLabel(item.label);
            return (
              <details className="group" key={`${item.source}-${item.id}`}>
                <summary className="hover:bg-muted/40 cursor-pointer list-none rounded-lg py-3 transition-colors [&::-webkit-details-marker]:hidden">
                  <span className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                    <ToneBadge tone={label.tone}>{label.label}</ToneBadge>
                    {SOURCE_LABELS[item.source]}
                    <span className="ml-auto inline-flex items-center gap-1.5 tabular-nums">
                      <span className="sr-only">Confianza </span>
                      {formatPercent(item.confidence)}
                      <ChevronDownIcon
                        aria-hidden="true"
                        className="size-4 transition-transform group-open:rotate-180"
                      />
                    </span>
                  </span>
                  <span className="mt-2 line-clamp-2 wrap-anywhere group-open:line-clamp-none group-open:whitespace-pre-wrap">
                    {item.content}
                  </span>
                  <span className="text-muted-foreground mt-1.5 flex flex-wrap justify-between gap-x-3 text-xs tabular-nums">
                    <span>#{item.id}</span>
                    {formatDateTime(item.createdAt)}
                  </span>
                </summary>
                <div className="text-muted-foreground space-y-3 pb-3 text-sm">
                  <p className="wrap-anywhere">
                    {item.actionTaken ?? "Sin acción"}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <IdValue value={item.authorId} label="Copiar ID de autor" />
                    <Link
                      to="/cases"
                      search={{
                        source: item.source,
                        status: "pending",
                        q: item.authorId,
                        page: 1,
                      }}
                      className={buttonStyles({ intent: "plain", size: "xs" })}
                    >
                      Buscar este ID en pendientes
                      <ChevronRightIcon aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </details>
            );
          })}
        </CardContent>
      </Card>
    ) : (
      <EmptyState
        title="No hay casos pendientes"
        description="Los nuevos casos aparecerán aquí cuando la IA los registre."
      />
    )}
  </section>
);

const RecentActions = ({
  actions,
}: {
  actions: OverviewData["recentActions"];
}) => (
  <section className="min-w-0">
    <SectionHeader
      title="Actividad reciente"
      aside={
        <Link
          to="/activity"
          className={buttonStyles({ intent: "plain", size: "xs" })}
        >
          Ver todo
          <ChevronRightIcon aria-hidden="true" />
        </Link>
      }
    />
    {actions.length ? (
      <Card>
        <CardContent className="divide-border divide-y">
          {actions.map((action) => (
            <div key={action.id} className="py-3">
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                <ToneBadge tone={actionTypeTone(action.actionType)}>
                  {actionTypeLabel(action.actionType)}
                </ToneBadge>
                <span
                  translate="no"
                  title={action.targetUserId}
                  className="font-mono"
                >
                  {shortId(action.targetUserId)}
                </span>
                <span className="ml-auto tabular-nums">
                  {formatDateTime(action.createdAt)}
                </span>
              </div>
              <Text className="mt-1.5 line-clamp-2 wrap-anywhere">
                {action.reason ?? "Sin motivo registrado"}
              </Text>
            </div>
          ))}
        </CardContent>
      </Card>
    ) : (
      <EmptyState
        title="Sin actividad reciente"
        description="Aquí verás los filtros y las sanciones aplicados por el bot."
      />
    )}
  </section>
);

const SystemInfo = ({
  system,
  guildId,
}: {
  system: OverviewData["system"];
  guildId: string;
}) => {
  const bot = system.botInstance;
  return (
    <Card>
      <CardHeader>
        <Heading level={2}>Estado del bot</Heading>
        <CardAction>
          <Link
            to="/settings"
            className={buttonStyles({ intent: "plain", size: "xs" })}
          >
            Configuración
            <ChevronRightIcon aria-hidden="true" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <DefinitionList
          items={[
            {
              label: "Instancia del bot",
              value: bot ? (
                <div className="flex flex-wrap items-center gap-x-4">
                  <IdValue
                    value={bot.instanceId}
                    label="Copiar ID de instancia"
                  />
                  <span className="text-muted-foreground text-xs">
                    Último reclamo: {formatDateTime(bot.claimedAt)}
                  </span>
                </div>
              ) : (
                "Sin instancia registrada"
              ),
            },
            {
              label: "Ejecuciones en 24 h",
              value: system.runs24h.length ? (
                <ul className="flex flex-wrap gap-x-6 gap-y-2">
                  {system.runs24h.map((run) => (
                    <li key={run.feature}>
                      {FEATURE_LABELS[run.feature] ?? run.feature}:{" "}
                      {formatNumber(run.total)}
                    </li>
                  ))}
                </ul>
              ) : (
                "Sin ejecuciones en las últimas 24 horas"
              ),
            },
            {
              label: "Modos de IA",
              value: system.featureConfigs.length ? (
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {system.featureConfigs.map((config) => (
                    <div
                      key={config.feature}
                      className="flex flex-wrap items-center gap-2"
                    >
                      {FEATURE_LABELS[config.feature] ?? config.feature}
                      <ToneBadge tone="ink">
                        {MODE_LABELS[config.mode] ?? config.mode}
                      </ToneBadge>
                    </div>
                  ))}
                </div>
              ) : (
                "Sin modos guardados en este servidor"
              ),
            },
            {
              label: "Prompts pendientes",
              value:
                system.pendingPrompts > 0 ? (
                  <ToneBadge tone="warning">
                    {formatNumber(system.pendingPrompts)}
                  </ToneBadge>
                ) : (
                  "Al día"
                ),
            },
            {
              label: "Servidor",
              value: <IdValue value={guildId} label="Copiar ID de servidor" />,
            },
          ]}
        />
      </CardContent>
    </Card>
  );
};

const OverviewContent = ({
  data,
  guildId,
}: {
  data: OverviewData;
  guildId: string;
}) => {
  const { summary } = data;
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <PendingSummary data={data} />
        <ActionHistory data={data} />
        <PendingList cases={data.pendingCases} />
        <RecentActions actions={data.recentActions} />
      </div>
      <div className="mt-6 space-y-6">
        <MetricCards
          items={[
            {
              label: "Casos resueltos",
              value: formatNumber(
                summary.cases.aiResolved + summary.cases.jobResolved
              ),
              hint: `${formatNumber(summary.cases.aiResolved)} de moderación IA · ${formatNumber(summary.cases.jobResolved)} de Job guard`,
            },
            {
              label: "Acciones en 7 días",
              value: formatNumber(summary.actions.last7d),
              hint: `${formatNumber(summary.actions.total)} registradas en total`,
            },
            {
              label: "Imágenes",
              value: formatNumber(summary.images.total),
              hint: `${formatNumber(summary.images.complete)} con huella completa`,
            },
            {
              label: "Chat IA",
              value: formatNumber(summary.chat.total),
              hint: `${formatLatency(summary.chat.avgLatencyMs)} de latencia · ${formatNumber(summary.chat.models)} modelos · ${formatNumber(summary.chat.rated)} valoraciones`,
            },
          ]}
        />
        <SystemInfo system={data.system} guildId={guildId} />
      </div>
    </>
  );
};

const OverviewPage = () => {
  const guild = useGuild();
  const { guildId } = guild;
  const query = useQuery({
    ...orpc.overview.get.queryOptions({ input: { guildId: guildId ?? "" } }),
    enabled: Boolean(guildId),
  });

  return (
    <>
      <PageHeader
        title="Resumen"
        meta={<SystemStatus />}
        actions={
          <Button
            intent="outline"
            size="sm"
            onPress={() => {
              if (guildId) {
                void query.refetch();
              } else {
                guild.refetch();
              }
            }}
            isDisabled={query.isFetching || guild.isLoading}
          >
            <ArrowPathIcon
              aria-hidden="true"
              className={query.isFetching ? "animate-spin" : undefined}
            />
            <span className="max-[24rem]:sr-only">Actualizar</span>
          </Button>
        }
      />
      <GuildQueryBoundary
        loadingFallback={<OverviewSkeleton />}
        errorTitle="No se pudo cargar el resumen"
        isPending={query.isPending}
        isError={query.isError}
        errorMessage={query.error?.message}
        onRetry={() => {
          void query.refetch();
        }}
      >
        {guildId && query.data ? (
          <OverviewContent key={guildId} data={query.data} guildId={guildId} />
        ) : null}
      </GuildQueryBoundary>
    </>
  );
};

export const Route = createFileRoute("/_auth/")({
  head: () => ({ meta: [{ title: "Resumen · Midubot" }] }),
  component: OverviewPage,
});
