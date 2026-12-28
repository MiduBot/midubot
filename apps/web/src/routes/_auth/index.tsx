import {
  ArrowPathIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import {
  Accordion,
  Button,
  buttonVariants,
  Chip,
  Skeleton,
} from "@heroui/react";
import { cn } from "@midubot/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ActivityChart } from "@/components/activity-chart";
import { IdValue } from "@/components/definition-list";
import { GuildQueryBoundary } from "@/components/guild-boundary";
import { useGuild } from "@/components/guild-context";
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
  toneColor,
} from "@/lib/labels";
import type { client } from "@/utils/orpc";
import { orpc } from "@/utils/orpc";

type OverviewData = Awaited<ReturnType<typeof client.overview.get>>;

const tileClass =
  "border-border bg-surface flex min-w-0 flex-col rounded-xl border p-5 lg:p-6";
const tileHeadingClass =
  "text-foreground text-base font-semibold tracking-tight";
const tileLinkClass =
  "text-link hover:text-foreground focus-visible:ring-focus focus-visible:ring-offset-surface inline-flex items-center gap-1 rounded-sm text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none";

const actionToneClass = (actionTaken: string | null) => {
  if (!actionTaken) {
    return "text-muted";
  }
  if (actionTaken === "Solo alerta (revisar)") {
    return "text-warning-soft-foreground";
  }
  return "text-success-soft-foreground";
};

const OverviewSkeleton = () => (
  <div aria-busy="true">
    <output className="sr-only">Cargando resumen</output>
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="border-hero-border bg-hero flex flex-col rounded-xl border p-5 lg:col-span-5 lg:p-6">
          <Skeleton className="h-4 w-36 rounded-md" />
          <Skeleton className="mt-6 h-20 w-36 rounded-lg lg:h-32 lg:w-48" />
          <div className="mt-8 flex flex-col gap-3">
            <Skeleton className="h-16 w-full rounded-lg lg:h-20" />
            <Skeleton className="h-16 w-full rounded-lg lg:h-20" />
          </div>
          <Skeleton className="mt-auto h-11 w-44 rounded-lg" />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
          <div className="border-border bg-surface flex flex-1 flex-col rounded-xl border p-5 lg:p-6">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-4 w-48 rounded-md" />
              <Skeleton className="h-4 w-20 rounded-md" />
            </div>
            <Skeleton className="mt-3 h-4 w-56 rounded-md" />
            <Skeleton className="mt-3 min-h-56 flex-1 rounded-lg" />
          </div>
          <div className="border-border bg-surface flex flex-col gap-4 rounded-xl border p-5 lg:p-6">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-4 w-24 rounded-md" />
            </div>
            <Skeleton className="h-4 w-56 rounded-md" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Skeleton className="h-12 rounded-md" />
              <Skeleton className="h-12 rounded-md" />
              <Skeleton className="h-12 rounded-md" />
              <Skeleton className="h-12 rounded-md" />
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="border-border bg-surface rounded-xl border p-5 lg:col-span-7 lg:p-6">
          <Skeleton className="h-4 w-44 rounded-md" />
          <div className="mt-4 flex flex-col gap-3">
            <Skeleton className="h-16 rounded-lg" />
            <Skeleton className="h-16 rounded-lg" />
            <Skeleton className="h-16 rounded-lg" />
          </div>
        </div>
        <div className="border-border bg-surface rounded-xl border p-5 lg:col-span-5 lg:p-6">
          <Skeleton className="h-4 w-40 rounded-md" />
          <div className="mt-4 flex flex-col gap-3">
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        {[
          "lg:col-span-2",
          "lg:col-span-3",
          "lg:col-span-4",
          "lg:col-span-3",
        ].map((span) => (
          <div
            key={span}
            className={cn(
              "border-border bg-surface flex flex-col gap-3 rounded-xl border p-5 lg:p-6",
              span
            )}
          >
            <Skeleton className="h-3 w-20 rounded-md" />
            <Skeleton className="h-10 w-24 rounded-lg" />
            <Skeleton className="h-3 w-28 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

const PendingSummary = ({ data }: { data: OverviewData }) => {
  const { aiPending, jobPending } = data.summary.cases;
  const count = aiPending + jobPending;
  const sources = [
    { source: "ai-mod", total: aiPending, icon: ShieldCheckIcon },
    { source: "job-guard", total: jobPending, icon: BriefcaseIcon },
  ] as const;

  return (
    <section
      aria-labelledby="pending-cases-heading"
      className={cn(tileClass, "border-hero-border bg-hero h-full")}
    >
      <h2 id="pending-cases-heading" className={tileHeadingClass}>
        Casos pendientes
      </h2>
      <p className="text-accent mt-5 text-7xl leading-none font-semibold tracking-tighter tabular-nums lg:mt-6 lg:text-9xl">
        {formatNumber(count)}
      </p>
      <div className="mt-8 flex flex-col gap-3">
        {sources.map(({ source, total, icon: Icon }) => (
          <Link
            key={source}
            to="/cases"
            search={{ source, status: "pending", page: 1 }}
            className="border-hero-raised-border bg-hero-raised hover:bg-hero-raised-hover focus-visible:ring-focus focus-visible:ring-offset-hero flex min-h-16 items-center gap-3 rounded-lg border px-4 py-3 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none lg:min-h-20 lg:px-5"
          >
            <Icon
              aria-hidden="true"
              className="text-accent-soft-foreground size-5 shrink-0"
            />
            <span className="text-foreground text-sm font-semibold">
              {SOURCE_LABELS[source]}
            </span>
            <span className="text-foreground ml-auto text-2xl font-semibold tabular-nums">
              {formatNumber(total)}
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-auto pt-8">
        <Link
          to="/cases"
          search={{
            source: data.pendingCases[0]?.source ?? "ai-mod",
            status: "pending",
            page: 1,
          }}
          className={cn(
            buttonVariants({ variant: "primary", size: "md" }),
            "h-11 gap-2 px-5 text-sm font-semibold"
          )}
        >
          {count ? "Revisar casos" : "Ver casos"}
          <ArrowRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  );
};

const ActionHistory = ({ data }: { data: OverviewData }) => {
  const { total } = data.summary.actions;
  const hasActions = data.daily.some((day) => day.total > 0);
  return (
    <section
      aria-labelledby="moderation-activity-heading"
      className={cn(tileClass, "flex-1")}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="moderation-activity-heading" className={tileHeadingClass}>
          Actividad de moderación
        </h2>
        <Link to="/activity" className={tileLinkClass}>
          Historial
          <ChevronRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <div className="mt-3 flex flex-1 flex-col">
        {hasActions ? (
          <ActivityChart daily={data.daily} breakdown={data.breakdown} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-8 text-center">
            <p className="text-foreground text-sm font-medium">
              {total
                ? "Sin acciones en los últimos 14 días"
                : "Aún no hay acciones registradas"}
            </p>
            <p className="text-muted max-w-md text-sm text-pretty">
              {total
                ? `Las ${formatNumber(total)} acciones del historial son anteriores a este periodo.`
                : "Aquí aparecerán las acciones de moderación que registre el bot."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

const PendingList = ({ cases }: { cases: OverviewData["pendingCases"] }) => (
  <section
    aria-labelledby="open-cases-heading"
    className={cn(tileClass, "h-full")}
  >
    <h2 id="open-cases-heading" className={tileHeadingClass}>
      Últimos casos abiertos
    </h2>
    {cases.length ? (
      <Accordion className="mt-2">
        {cases.map((item) => {
          const label = caseLabel(item.label);
          const actionLabel = item.actionTaken ?? "Sin acción";
          return (
            <Accordion.Item key={`${item.source}-${item.id}`}>
              <Accordion.Heading>
                <Accordion.Trigger className="focus-visible:ring-focus items-start gap-4 px-0 py-4 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset">
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="text-muted flex flex-wrap items-center gap-2 text-xs">
                      <Chip
                        color={toneColor(label.tone)}
                        variant="soft"
                        size="sm"
                        className="rounded-md px-2 py-0.5 font-semibold"
                      >
                        {label.label}
                      </Chip>
                      {SOURCE_LABELS[item.source]}
                      <span className="ml-auto inline-flex items-center gap-1.5 tabular-nums">
                        <span className="sr-only">Confianza </span>
                        {formatPercent(item.confidence)}
                      </span>
                    </span>
                    <span className="text-foreground line-clamp-2 text-sm leading-snug wrap-anywhere">
                      {item.content}
                    </span>
                    <span className="text-muted flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                      <span translate="no">#{item.id}</span>
                      {formatDateTime(item.createdAt)}
                      <span
                        className={cn(
                          "ml-auto text-right",
                          actionToneClass(item.actionTaken)
                        )}
                      >
                        {actionLabel}
                      </span>
                    </span>
                  </span>
                  <Accordion.Indicator className="text-muted mt-1">
                    <ChevronDownIcon aria-hidden="true" className="size-4" />
                  </Accordion.Indicator>
                </Accordion.Trigger>
              </Accordion.Heading>
              <Accordion.Panel>
                <Accordion.Body className="text-muted px-0 pt-0 pb-4 text-sm">
                  <div className="bg-surface-secondary space-y-3 rounded-lg p-4">
                    <p className="text-foreground wrap-anywhere">
                      {actionLabel}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <IdValue
                        value={item.authorId}
                        label="Copiar ID de autor"
                      />
                      <Link
                        to="/cases"
                        search={{
                          source: item.source,
                          status: "pending",
                          q: item.authorId,
                          page: 1,
                        }}
                        className={tileLinkClass}
                      >
                        Buscar este ID en pendientes
                        <ChevronRightIcon
                          aria-hidden="true"
                          className="size-4"
                        />
                      </Link>
                    </div>
                  </div>
                </Accordion.Body>
              </Accordion.Panel>
            </Accordion.Item>
          );
        })}
      </Accordion>
    ) : (
      <div className="border-border bg-background-secondary mt-4 flex flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed p-8 text-center">
        <p className="text-foreground text-sm font-medium">
          No hay casos pendientes
        </p>
        <p className="text-muted text-sm text-pretty">
          Los nuevos casos aparecerán aquí cuando la IA los registre.
        </p>
      </div>
    )}
  </section>
);

const RecentActions = ({
  actions,
}: {
  actions: OverviewData["recentActions"];
}) => (
  <section
    aria-labelledby="recent-actions-heading"
    className={cn(tileClass, "h-full")}
  >
    <div className="flex items-center justify-between gap-3">
      <h2 id="recent-actions-heading" className={tileHeadingClass}>
        Actividad reciente
      </h2>
      <Link to="/activity" className={tileLinkClass}>
        Ver todo
        <ChevronRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </div>
    {actions.length ? (
      <div className="divide-border mt-2 flex flex-1 flex-col divide-y">
        {actions.map((action) => (
          <div
            key={action.id}
            className="flex flex-col gap-1.5 py-4 first:pt-3 last:pb-0"
          >
            <div className="text-muted flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
              <Chip
                color={toneColor(actionTypeTone(action.actionType))}
                variant="soft"
                size="sm"
                className="rounded-md px-2 py-0.5 font-semibold"
              >
                {actionTypeLabel(action.actionType)}
              </Chip>
              <span
                translate="no"
                title={action.targetUserId}
                className="text-muted font-mono text-xs"
              >
                {shortId(action.targetUserId)}
              </span>
              <span className="ml-auto tabular-nums">
                {formatDateTime(action.createdAt)}
              </span>
            </div>
            <p className="text-muted line-clamp-2 text-sm wrap-anywhere">
              {action.reason ?? "Sin motivo registrado"}
            </p>
          </div>
        ))}
      </div>
    ) : (
      <div className="border-border bg-background-secondary mt-4 flex flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed p-8 text-center">
        <p className="text-foreground text-sm font-medium">
          Sin actividad reciente
        </p>
        <p className="text-muted text-sm text-pretty">
          Aquí verás los filtros y las sanciones aplicados por el bot.
        </p>
      </div>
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
    <section aria-labelledby="bot-status-heading" className={tileClass}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="bot-status-heading" className={tileHeadingClass}>
          Estado del bot
        </h2>
        <Link to="/settings" className={tileLinkClass}>
          Configuración
          <ChevronRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 text-sm lg:grid-cols-12">
        <div className="col-span-2 flex flex-col gap-1.5 lg:col-span-12">
          <dt className="text-muted text-xs">Instancia del bot</dt>
          <dd className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {bot ? (
              <>
                <span
                  aria-hidden="true"
                  className="bg-success size-2 shrink-0 rounded-full"
                />
                <IdValue
                  value={bot.instanceId}
                  label="Copiar ID de instancia"
                />
                <span className="text-muted">
                  Último reclamo: {formatDateTime(bot.claimedAt)}
                </span>
              </>
            ) : (
              <span className="text-muted">Sin instancia registrada</span>
            )}
          </dd>
        </div>
        <div className="flex flex-col gap-1 lg:col-span-3">
          <dt className="text-muted text-xs">Ejecuciones en 24 h</dt>
          <dd className="text-foreground text-sm">
            {system.runs24h.length ? (
              <span className="flex flex-col gap-0.5">
                {system.runs24h.map((run) => (
                  <span key={run.feature}>
                    {FEATURE_LABELS[run.feature] ?? run.feature}{" "}
                    {formatNumber(run.total)}
                  </span>
                ))}
              </span>
            ) : (
              <span className="text-muted">
                Sin ejecuciones en las últimas 24 horas
              </span>
            )}
          </dd>
        </div>
        <div className="flex flex-col gap-1 lg:col-span-3">
          <dt className="text-muted text-xs">Modos de IA</dt>
          <dd className="flex flex-col gap-1.5 text-xs">
            {system.featureConfigs.length ? (
              system.featureConfigs.map((config) => (
                <span
                  key={config.feature}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span className="text-muted text-xs">
                    {FEATURE_LABELS[config.feature] ?? config.feature}
                  </span>
                  <Chip
                    color="accent"
                    variant="soft"
                    size="sm"
                    className="rounded-md px-2 py-0.5 font-semibold"
                  >
                    {MODE_LABELS[config.mode] ?? config.mode}
                  </Chip>
                </span>
              ))
            ) : (
              <span className="text-muted">
                Sin modos guardados en este servidor
              </span>
            )}
          </dd>
        </div>
        <div className="flex flex-col gap-1 lg:col-span-2">
          <dt className="text-muted text-xs">Prompts pendientes</dt>
          <dd>
            {system.pendingPrompts > 0 ? (
              <Chip
                color="warning"
                variant="soft"
                size="sm"
                className="rounded-md px-2 py-0.5 font-semibold"
              >
                {formatNumber(system.pendingPrompts)}
              </Chip>
            ) : (
              <span className="text-foreground text-sm">Al día</span>
            )}
          </dd>
        </div>
        <div className="col-span-2 flex flex-col gap-1 lg:col-span-4">
          <dt className="text-muted text-xs">Servidor</dt>
          <dd>
            <IdValue value={guildId} label="Copiar ID de servidor" />
          </dd>
        </div>
      </dl>
    </section>
  );
};

const MetricTile = ({
  className,
  label,
  value,
  hint,
  children,
}: {
  className?: string;
  label: string;
  value: string;
  hint: string;
  children?: ReactNode;
}) => (
  <div className={cn(tileClass, className)}>
    <p className="text-muted text-xs font-medium">{label}</p>
    <p className="text-foreground mt-2 text-5xl leading-none font-semibold tracking-tight tabular-nums">
      {value}
    </p>
    <p className="text-muted mt-3 text-xs leading-relaxed text-pretty">
      {hint}
    </p>
    {children}
  </div>
);

const OverviewContent = ({
  data,
  guildId,
}: {
  data: OverviewData;
  guildId: string;
}) => {
  const { summary } = data;
  const imagesPercent =
    summary.images.total > 0
      ? Math.min(100, (summary.images.complete / summary.images.total) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <PendingSummary data={data} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
          <ActionHistory data={data} />
          <SystemInfo system={data.system} guildId={guildId} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <PendingList cases={data.pendingCases} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <RecentActions actions={data.recentActions} />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <MetricTile
          className="lg:col-span-2"
          label="Casos resueltos"
          value={formatNumber(
            summary.cases.aiResolved + summary.cases.jobResolved
          )}
          hint={`${formatNumber(summary.cases.aiResolved)} de moderación IA · ${formatNumber(summary.cases.jobResolved)} de Job guard`}
        />
        <MetricTile
          className="lg:col-span-3"
          label="Acciones en 7 días"
          value={formatNumber(summary.actions.last7d)}
          hint={`${formatNumber(summary.actions.total)} registradas en total`}
        />
        <MetricTile
          className="lg:col-span-4"
          label="Imágenes"
          value={formatNumber(summary.images.total)}
          hint={`${formatNumber(summary.images.complete)} con huella completa`}
        >
          <div
            aria-hidden="true"
            className="bg-border mt-3 h-1.5 w-full overflow-hidden rounded-full"
          >
            <div
              className="bg-accent h-full rounded-full"
              style={{ width: `${imagesPercent}%` }}
            />
          </div>
        </MetricTile>
        <MetricTile
          className="lg:col-span-3"
          label="Chat IA"
          value={formatNumber(summary.chat.total)}
          hint={`${formatLatency(summary.chat.avgLatencyMs)} de latencia · ${formatNumber(summary.chat.models)} modelos · ${formatNumber(summary.chat.rated)} valoraciones`}
        />
      </div>
    </div>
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
      <header className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-foreground text-3xl font-semibold tracking-tight">
            Resumen
          </h1>
          <div className="text-muted mt-1.5 text-sm wrap-anywhere tabular-nums">
            <SystemStatus />
          </div>
        </div>
        <div className="flex max-w-full items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="border-control-border bg-surface text-foreground hover:bg-default h-9 gap-2 px-3"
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
              className={query.isFetching ? "size-4 animate-spin" : "size-4"}
            />
            <span className="max-[24rem]:sr-only">Actualizar</span>
          </Button>
        </div>
      </header>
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
