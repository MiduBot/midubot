import { Badge } from "@midubot/ui/components/badge";
import { Button } from "@midubot/ui/components/button";
import { Skeleton } from "@midubot/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { ActivityChart } from "@/components/activity-chart";
import { DefinitionList, IdValue } from "@/components/definition-list";
import { GuildQueryBoundary } from "@/components/guild-boundary";
import { useGuild } from "@/components/guild-context";
import { MetricStrip } from "@/components/metric-strip";
import { PageHeader, SectionHeader } from "@/components/page-header";
import { EmptyState } from "@/components/state-views";
import { SystemStatus } from "@/components/system-status";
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
    <div aria-hidden="true" className="overview">
      <Skeleton className="h-60 lg:h-80" />
      <Skeleton className="h-80" />
      <Skeleton className="h-48" />
      <Skeleton className="h-48" />
    </div>
  </>
);

const PendingPass = ({ data }: { data: OverviewData }) => {
  const { aiPending, jobPending } = data.summary.cases;
  const count = aiPending + jobPending;
  const sources = [
    { source: "ai-mod", total: aiPending, icon: ShieldCheckIcon },
    { source: "job-guard", total: jobPending, icon: BriefcaseBusinessIcon },
  ] as const;

  return (
    <section className="pass pending-pass flex flex-col overflow-hidden">
      <div className="pending-scene relative isolate flex flex-1 flex-col items-start justify-center p-4 min-[24rem]:p-5 sm:p-7">
        <h2 className="text-heading font-semibold">Casos pendientes</h2>
        <p className="mt-2 mb-3 text-5xl leading-none font-bold tracking-tight tabular-nums min-[24rem]:mb-5 sm:text-6xl">
          {formatNumber(count)}
        </p>
        <Link
          to="/cases"
          search={{
            source: data.pendingCases[0]?.source ?? "ai-mod",
            status: "pending",
            page: 1,
          }}
          className="bg-primary text-primary-foreground hover:bg-primary-hover text-meta rounded-control inline-flex min-h-10 items-center gap-3 px-4 font-semibold transition-colors"
        >
          {count ? "Revisar casos" : "Ver casos"}
          <ArrowRightIcon size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="pass-seam" />
      <div className="grid min-h-[var(--stub-height)] grid-cols-2 items-center px-2">
        {sources.map(({ source, total, icon: Icon }) => (
          <Link
            key={source}
            to="/cases"
            search={{ source, status: "pending", page: 1 }}
            className="text-meta hover:bg-surface-strong rounded-control flex min-h-11 flex-wrap items-center justify-center gap-x-2 px-1 transition-colors"
          >
            <Icon
              className="text-primary hidden min-[28rem]:block"
              aria-hidden="true"
              size={17}
            />
            {SOURCE_LABELS[source]}
            <strong className="text-primary-hover tabular-nums">
              {formatNumber(total)}
            </strong>
          </Link>
        ))}
      </div>
    </section>
  );
};

const ActionHistory = ({ data }: { data: OverviewData }) => {
  const { total } = data.summary.actions;
  const hasActions = data.daily.some((day) => day.total > 0);
  return (
    <section className="panel flex flex-col justify-center px-2.5 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h2 className="text-lead min-[24rem]:text-heading font-semibold">
          Actividad de moderación
        </h2>
        <Link to="/activity" className="more-link">
          Historial <ChevronRightIcon size={15} aria-hidden="true" />
        </Link>
      </div>
      {hasActions ? (
        <ActivityChart daily={data.daily} breakdown={data.breakdown} />
      ) : (
        <div className="mt-4">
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
        </div>
      )}
    </section>
  );
};

const PendingList = ({ cases }: { cases: OverviewData["pendingCases"] }) => (
  <section className="min-w-0">
    <SectionHeader title="Últimos casos abiertos" />
    {cases.length ? (
      <div className="panel divide-border divide-y">
        {cases.map((item) => {
          const label = caseLabel(item.label);
          return (
            <details className="group" key={`${item.source}-${item.id}`}>
              <summary className="hover:bg-surface-strong list-none rounded-2xl px-5 py-4 transition-colors [&::-webkit-details-marker]:hidden">
                <span className="text-micro text-muted-foreground flex flex-wrap items-center gap-2">
                  <Badge tone={label.tone}>{label.label}</Badge>
                  {SOURCE_LABELS[item.source]}
                  <span className="ml-auto inline-flex items-center gap-1.5 tabular-nums">
                    <span className="sr-only">Confianza </span>
                    {formatPercent(item.confidence)}
                    <ChevronDownIcon
                      size={15}
                      aria-hidden="true"
                      className="transition-transform group-open:rotate-180"
                    />
                  </span>
                </span>
                <span className="mt-2 line-clamp-2 wrap-anywhere group-open:line-clamp-none group-open:whitespace-pre-wrap">
                  {item.content}
                </span>
                <span className="text-muted-foreground text-micro mt-1.5 flex flex-wrap justify-between gap-x-3 tabular-nums">
                  <span>#{item.id}</span>
                  {formatDateTime(item.createdAt)}
                </span>
              </summary>
              <div className="text-meta text-muted-foreground space-y-3 px-5 pb-4">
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
                    className="more-link"
                  >
                    Buscar este ID en pendientes{" "}
                    <ChevronRightIcon size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </details>
          );
        })}
      </div>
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
        <Link to="/activity" className="more-link">
          Ver todo <ChevronRightIcon size={15} aria-hidden="true" />
        </Link>
      }
    />
    {actions.length ? (
      <ul className="panel divide-border divide-y px-5">
        {actions.map((action) => (
          <li key={action.id} className="py-3">
            <div className="text-micro text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <Badge tone={actionTypeTone(action.actionType)}>
                {actionTypeLabel(action.actionType)}
              </Badge>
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
            <p className="text-meta mt-1.5 line-clamp-2 wrap-anywhere">
              {action.reason ?? "Sin motivo registrado"}
            </p>
          </li>
        ))}
      </ul>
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
    <section className="panel p-5 sm:p-6">
      <SectionHeader
        title="Estado del bot"
        aside={
          <Link className="more-link" to="/settings">
            Configuración <ChevronRightIcon size={15} aria-hidden="true" />
          </Link>
        }
      />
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
                <span className="text-micro text-muted-foreground">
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
                    <Badge tone="ink">
                      {MODE_LABELS[config.mode] ?? config.mode}
                    </Badge>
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
                <Badge tone="warning">
                  {formatNumber(system.pendingPrompts)}
                </Badge>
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
    </section>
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
      <div className="overview">
        <PendingPass data={data} />
        <ActionHistory data={data} />
        <PendingList cases={data.pendingCases} />
        <RecentActions actions={data.recentActions} />
      </div>
      <div className="overview mt-7">
        <MetricStrip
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
            variant="outline"
            size="sm"
            onClick={() => {
              if (guildId) {
                void query.refetch();
              } else {
                guild.refetch();
              }
            }}
            disabled={query.isFetching || guild.isLoading}
          >
            <RefreshCwIcon
              aria-hidden="true"
              className={query.isFetching ? "animate-spin" : ""}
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
