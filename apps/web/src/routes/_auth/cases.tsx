import {
  ChevronRightIcon,
  ShieldExclamationIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@midubot/ui/components/ui/button";
import { Card, CardContent } from "@midubot/ui/components/ui/card";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { z } from "zod";

import { CaseDetailDialog } from "@/components/case-detail-dialog";
import { GuildQueryBoundary } from "@/components/guild-boundary";
import { useGuild } from "@/components/guild-context";
import { PageHeader } from "@/components/page-header";
import { SearchField } from "@/components/search-field";
import { SegmentControl } from "@/components/segment-control";
import {
  EmptyState,
  Pagination,
  TableSkeleton,
} from "@/components/state-views";
import { ToneBadge } from "@/components/tone-badge";
import { useUrlSearch } from "@/hooks/use-url-search";
import { useValidPage } from "@/hooks/use-valid-page";
import { formatDateTime, formatPercent, shortId } from "@/lib/format";
import {
  caseActionText,
  caseLabel,
  resolutionInfo,
  SOURCE_LABELS,
} from "@/lib/labels";
import type { CaseItem } from "@/lib/types";
import { orpc } from "@/utils/orpc";

const casesSearchSchema = z.object({
  source: z.enum(["ai-mod", "job-guard"]).default("ai-mod").catch("ai-mod"),
  status: z
    .enum(["pending", "resolved", "all"])
    .default("pending")
    .catch("pending"),
  q: z.string().optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

type CaseSource = "ai-mod" | "job-guard";
type CaseStatus = "pending" | "resolved" | "all";

const emptyCopy = (
  search: string,
  source: CaseSource,
  status: CaseStatus
): { title: string; description: string } => {
  if (search) {
    return {
      title: `Sin resultados para «${search}»`,
      description: "Prueba con otro término o limpia la búsqueda.",
    };
  }
  const description =
    source === "ai-mod"
      ? "Cuando la moderación IA detecte spam o autopromoción, los casos aparecerán aquí."
      : "Los mensajes evaluados en el canal de ofertas de trabajo aparecerán aquí.";
  if (status === "pending") {
    return { title: "No hay casos pendientes", description };
  }
  if (status === "resolved") {
    return { title: "No hay casos resueltos", description };
  }
  return { title: "Sin casos registrados", description };
};

const CasesControls = ({
  source,
  status,
  onSourceChange,
  onStatusChange,
  aiTotal,
  jobTotal,
  currentStats,
}: {
  source: CaseSource;
  status: CaseStatus;
  onSourceChange: (value: CaseSource) => void;
  onStatusChange: (value: CaseStatus) => void;
  aiTotal?: number;
  jobTotal?: number;
  currentStats?: { pending: number; resolved: number; total: number };
}) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
    <SegmentControl
      label="Fuente de los casos"
      value={source}
      onChange={onSourceChange}
      options={[
        {
          value: "ai-mod",
          label: SOURCE_LABELS["ai-mod"] ?? "Moderación IA",
          count: aiTotal,
        },
        {
          value: "job-guard",
          label: SOURCE_LABELS["job-guard"] ?? "Job guard",
          count: jobTotal,
        },
      ]}
    />
    <SegmentControl
      label="Estado de los casos"
      value={status}
      onChange={onStatusChange}
      options={[
        {
          value: "pending",
          label: "Pendientes",
          count: currentStats?.pending,
        },
        {
          value: "resolved",
          label: "Resueltos",
          count: currentStats?.resolved,
        },
        { value: "all", label: "Todos", count: currentStats?.total },
      ]}
    />
  </div>
);

const CaseList = ({
  items,
  isFetching,
  page,
  pageSize,
  total,
  onPageChange,
  onSelect,
}: {
  items: CaseItem[];
  isFetching: boolean;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onSelect: (item: CaseItem) => void;
}) => (
  <div aria-busy={isFetching}>
    <ul className="space-y-3" aria-label="Casos">
      {items.map((item) => {
        const labelInfo = caseLabel(item.label);
        const resolution = resolutionInfo(item);
        return (
          <li key={`${item.source}-${item.id}`}>
            <Card className="hover:border-primary/40 transition-colors [--card-spacing:--spacing(4)]">
              <CardContent className="grid items-center gap-3 md:grid-cols-[10rem_minmax(0,1fr)_11rem] md:gap-6">
                <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-start">
                  <ToneBadge tone={labelInfo.tone}>{labelInfo.label}</ToneBadge>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {formatPercent(item.confidence)} de confianza
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 font-medium wrap-anywhere">
                    {item.content}
                  </p>
                  <p className="text-muted-foreground mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums">
                    <span translate="no" title={item.authorId}>
                      {shortId(item.authorId)}
                    </span>
                    <span>{formatDateTime(item.createdAt)}</span>
                    <span className="wrap-anywhere">
                      {caseActionText(item)}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 md:flex-col md:items-start">
                  <div>
                    <ToneBadge tone={resolution.tone}>
                      {resolution.label}
                    </ToneBadge>
                    {item.promptPending ? (
                      <span className="text-warning-subtle-foreground mt-1 block text-xs">
                        Prompt pendiente
                      </span>
                    ) : null}
                  </div>
                  <Button
                    intent="plain"
                    size="sm"
                    onPress={() => onSelect(item)}
                  >
                    Ver caso #{item.id}
                    <ChevronRightIcon aria-hidden="true" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>

    <div className="mt-4">
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={onPageChange}
      />
    </div>
  </div>
);

const CasesResults = ({
  guildId,
  data,
  isFetching,
  empty,
  search,
  onClearSearch,
  onPageChange,
  onSelect,
}: {
  guildId: string | null;
  data:
    | {
        items: CaseItem[];
        page: number;
        pageSize: number;
        total: number;
      }
    | undefined;
  isFetching: boolean;
  empty: { title: string; description: string };
  search: string;
  onClearSearch: () => void;
  onPageChange: (page: number) => void;
  onSelect: (item: CaseItem) => void;
}) => {
  if (!guildId || !data) {
    return null;
  }
  if (data.items.length === 0) {
    return (
      <EmptyState
        icon={<ShieldExclamationIcon aria-hidden="true" className="size-5" />}
        title={empty.title}
        description={empty.description}
        action={
          search ? (
            <Button intent="outline" size="sm" onPress={onClearSearch}>
              Limpiar búsqueda
            </Button>
          ) : undefined
        }
      />
    );
  }
  return (
    <CaseList
      items={data.items}
      isFetching={isFetching}
      page={data.page}
      pageSize={data.pageSize}
      total={data.total}
      onPageChange={onPageChange}
      onSelect={onSelect}
    />
  );
};

const CasesPage = () => {
  const { guildId } = useGuild();
  const { source, status, q = "", page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const commitSearch = useCallback(
    (nextQuery: string) => {
      void navigate({
        search: (prev) => ({
          ...prev,
          q: nextQuery || undefined,
          page: 1,
        }),
        replace: true,
      });
    },
    [navigate]
  );
  const { inputValue, setInputValue, clearSearch } = useUrlSearch(
    q,
    commitSearch
  );
  const [selected, setSelected] = useState<CaseItem | null>(null);

  const setSource = (nextSource: CaseSource) => {
    void navigate({
      search: (prev) => ({ ...prev, source: nextSource, page: 1 }),
    });
  };

  const setStatus = (nextStatus: CaseStatus) => {
    void navigate({
      search: (prev) => ({ ...prev, status: nextStatus, page: 1 }),
    });
  };

  const setPage = (nextPage: number) => {
    void navigate({
      search: (prev) => ({ ...prev, page: nextPage }),
    });
  };
  const goToFirstPage = useCallback(() => {
    void navigate({
      search: (prev) => ({ ...prev, page: 1 }),
      replace: true,
    });
  }, [navigate]);

  const query = useQuery({
    ...orpc.cases.list.queryOptions({
      input: {
        guildId: guildId ?? "",
        source,
        status,
        search: q || undefined,
        page,
        pageSize: 15,
      },
    }),
    enabled: Boolean(guildId),
    placeholderData: keepPreviousData,
  });

  const { data } = query;
  const invalidPage = useValidPage(
    data,
    Boolean(data?.items.length),
    goToFirstPage
  );
  const aiStats = data?.stats["ai-mod"];
  const jobStats = data?.stats["job-guard"];
  const currentStats = data?.stats[source];
  const empty = emptyCopy(q, source, status);

  return (
    <>
      <PageHeader
        title="Casos IA"
        description="Revisa los mensajes y las decisiones de cada filtro."
        actions={
          <SearchField
            id="cases-search"
            label="Buscar casos por contenido o ID de usuario"
            value={inputValue}
            onChange={setInputValue}
            placeholder="Contenido o ID de usuario"
          />
        }
      />

      <CasesControls
        source={source}
        status={status}
        onSourceChange={setSource}
        onStatusChange={setStatus}
        aiTotal={aiStats?.total}
        jobTotal={jobStats?.total}
        currentStats={currentStats}
      />

      <GuildQueryBoundary
        loadingFallback={<TableSkeleton />}
        errorTitle="No se pudieron cargar los casos"
        isPending={query.isPending}
        isError={query.isError}
        errorMessage={query.error?.message}
        onRetry={() => {
          void query.refetch();
        }}
      >
        {invalidPage ? (
          <TableSkeleton />
        ) : (
          <CasesResults
            guildId={guildId}
            data={data}
            isFetching={query.isFetching}
            empty={empty}
            search={q}
            onClearSearch={clearSearch}
            onPageChange={setPage}
            onSelect={setSelected}
          />
        )}
      </GuildQueryBoundary>

      <CaseDetailDialog item={selected} onClose={() => setSelected(null)} />
    </>
  );
};

export const Route = createFileRoute("/_auth/cases")({
  validateSearch: casesSearchSchema,
  head: () => ({ meta: [{ title: "Casos IA · Midubot" }] }),
  component: CasesPage,
});
