import {
  ChevronRightIcon,
  ShieldExclamationIcon,
} from "@heroicons/react/24/outline";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Pagination,
  SearchField,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@heroui/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { z } from "zod";

import { CaseDetailDialog } from "@/components/case-detail-dialog";
import { GuildQueryBoundary } from "@/components/guild-boundary";
import { useGuild } from "@/components/guild-context";
import { useUrlSearch } from "@/hooks/use-url-search";
import { useValidPage } from "@/hooks/use-valid-page";
import {
  formatDateTime,
  formatNumber,
  formatPercent,
  shortId,
} from "@/lib/format";
import {
  caseActionText,
  caseLabel,
  resolutionInfo,
  SOURCE_LABELS,
  toneColor,
} from "@/lib/labels";
import { getPaginationState } from "@/lib/pagination";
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

const TableSkeleton = ({ rows = 6 }: { rows?: number }) => (
  <div className="space-y-2" aria-hidden="true">
    <Skeleton className="h-8 w-full rounded-lg" />
    {Array.from({ length: rows }, (_item, index) => (
      <Skeleton
        key={index}
        className="h-10 w-full rounded-lg"
        style={{ opacity: 1 - index * 0.08 }}
      />
    ))}
  </div>
);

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
  <div className="flex flex-wrap items-center gap-2">
    <ToggleButtonGroup
      aria-label="Fuente de los casos"
      selectionMode="single"
      disallowEmptySelection
      size="sm"
      selectedKeys={new Set([source])}
      onSelectionChange={(keys) => {
        const [next] = [...keys];
        if (typeof next === "string") {
          onSourceChange(next as CaseSource);
        }
      }}
    >
      {[
        {
          value: "ai-mod" as const,
          label: SOURCE_LABELS["ai-mod"] ?? "Moderación IA",
          count: aiTotal,
        },
        {
          value: "job-guard" as const,
          label: SOURCE_LABELS["job-guard"] ?? "Job guard",
          count: jobTotal,
        },
      ].map((option, index) => (
        <ToggleButton key={option.value} id={option.value} className="gap-1.5">
          {index > 0 ? <ToggleButtonGroup.Separator /> : null}
          <span>{option.label}</span>
          {option.count === undefined ? null : (
            <span className="text-xs tabular-nums opacity-80">
              {formatNumber(option.count)}
            </span>
          )}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>

    <ToggleButtonGroup
      aria-label="Estado de los casos"
      selectionMode="single"
      disallowEmptySelection
      size="sm"
      selectedKeys={new Set([status])}
      onSelectionChange={(keys) => {
        const [next] = [...keys];
        if (typeof next === "string") {
          onStatusChange(next as CaseStatus);
        }
      }}
    >
      {[
        {
          value: "pending" as const,
          label: "Pendientes",
          count: currentStats?.pending,
        },
        {
          value: "resolved" as const,
          label: "Resueltos",
          count: currentStats?.resolved,
        },
        { value: "all" as const, label: "Todos", count: currentStats?.total },
      ].map((option, index) => (
        <ToggleButton key={option.value} id={option.value} className="gap-1.5">
          {index > 0 ? <ToggleButtonGroup.Separator /> : null}
          <span>{option.label}</span>
          {option.count === undefined ? null : (
            <span className="text-xs tabular-nums opacity-80">
              {formatNumber(option.count)}
            </span>
          )}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  </div>
);

const CasePagination = ({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) => {
  const { totalPages, start, end } = getPaginationState(page, pageSize, total);
  return (
    <Pagination
      size="sm"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <Pagination.Summary className="text-muted text-sm tabular-nums">
        {total === 0
          ? "0 resultados"
          : `${formatNumber(start)}–${formatNumber(end)} de ${formatNumber(total)}`}
      </Pagination.Summary>
      <Pagination.Content>
        <Pagination.Item>
          <Pagination.Previous
            isDisabled={page <= 1}
            onPress={() => onPageChange(page - 1)}
          >
            <Pagination.PreviousIcon />
            Anterior
          </Pagination.Previous>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link isActive aria-current="page">
            {formatNumber(page)} / {formatNumber(totalPages)}
          </Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Next
            isDisabled={page >= totalPages}
            onPress={() => onPageChange(page + 1)}
          >
            Siguiente
            <Pagination.NextIcon />
          </Pagination.Next>
        </Pagination.Item>
      </Pagination.Content>
    </Pagination>
  );
};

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
            <Card className="hover:border-accent/40 border border-transparent transition-colors">
              <Card.Content className="grid items-center gap-3 md:grid-cols-[10rem_minmax(0,1fr)_11rem] md:gap-6">
                <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-start">
                  <Chip color={toneColor(labelInfo.tone)} size="sm">
                    {labelInfo.label}
                  </Chip>
                  <span className="text-muted text-xs tabular-nums">
                    {formatPercent(item.confidence)} de confianza
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 font-medium wrap-anywhere">
                    {item.content}
                  </p>
                  <p className="text-muted mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums">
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
                    <Chip color={toneColor(resolution.tone)} size="sm">
                      {resolution.label}
                    </Chip>
                    {item.promptPending ? (
                      <span className="text-warning-soft-foreground mt-1 block text-xs">
                        Prompt pendiente
                      </span>
                    ) : null}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onPress={() => onSelect(item)}
                  >
                    Ver caso #{item.id}
                    <ChevronRightIcon aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </Card.Content>
            </Card>
          </li>
        );
      })}
    </ul>

    <div className="mt-4">
      <CasePagination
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
      <EmptyState className="border-border flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center wrap-anywhere">
        <span className="text-accent">
          <ShieldExclamationIcon aria-hidden="true" className="size-5" />
        </span>
        <div>
          <Typography type="body-sm" className="font-medium">
            {empty.title}
          </Typography>
          <Typography
            type="body-sm"
            color="muted"
            className="mx-auto mt-1 max-w-[64ch] text-pretty"
          >
            {empty.description}
          </Typography>
        </div>
        {search ? (
          <Button variant="outline" size="sm" onPress={onClearSearch}>
            Limpiar búsqueda
          </Button>
        ) : null}
      </EmptyState>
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
      <header className="mb-6 min-w-0">
        <Typography.Heading level={1}>Casos IA</Typography.Heading>
        <Typography.Paragraph
          color="muted"
          className="mt-1 max-w-[67ch] text-pretty"
        >
          Revisa los mensajes y las decisiones de cada filtro.
        </Typography.Paragraph>
      </header>

      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <CasesControls
          source={source}
          status={status}
          onSourceChange={setSource}
          onStatusChange={setStatus}
          aiTotal={aiStats?.total}
          jobTotal={jobStats?.total}
          currentStats={currentStats}
        />
        <SearchField
          aria-label="Buscar casos por contenido o ID de usuario"
          fullWidth
          value={inputValue}
          onChange={setInputValue}
          className="w-full xl:w-76 xl:max-w-full"
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input
              id="cases-search"
              className="w-full"
              placeholder="Contenido o ID de usuario"
              autoComplete="off"
              spellCheck={false}
            />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </div>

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
