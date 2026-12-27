import { Badge } from "@midubot/ui/components/badge";
import { Button } from "@midubot/ui/components/button";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ActivityIcon, ChevronRightIcon, FileTextIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { z } from "zod";

import { ActionDetailDialog } from "@/components/action-detail-dialog";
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
import { useUrlSearch } from "@/hooks/use-url-search";
import { useValidPage } from "@/hooks/use-valid-page";
import { formatDateTime, formatNumber, shortId } from "@/lib/format";
import { actionTypeLabel, actionTypeTone } from "@/lib/labels";
import type { ActionItem, NoteItem } from "@/lib/types";
import { orpc } from "@/utils/orpc";

const activitySearchSchema = z.object({
  kind: z.enum(["actions", "notes"]).default("actions").catch("actions"),
  type: z.string().optional().catch(undefined),
  q: z.string().optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

type ActivityKind = "actions" | "notes";

const searchCopy = (kind: ActivityKind) => {
  if (kind === "actions") {
    return {
      label: "Buscar acciones por usuario o motivo",
      placeholder: "ID de usuario o motivo",
    };
  }
  return {
    label: "Buscar notas por contenido o usuario",
    placeholder: "Contenido o ID de usuario",
  };
};

const actionsEmptyCopy = (
  search: string,
  actionType: string
): { title: string; description: string } => {
  if (search) {
    return {
      title: `Sin resultados para «${search}»`,
      description: "Prueba con otro término o limpia la búsqueda.",
    };
  }
  if (actionType) {
    return {
      title: "Sin acciones de este tipo",
      description: "Prueba con otro tipo de acción o muestra todas.",
    };
  }
  return {
    title: "Sin acciones registradas",
    description:
      "Cuando el bot aplique un filtro o una sanción, la acción aparecerá aquí.",
  };
};

const notesEmptyCopy = (
  search: string
): { title: string; description: string } => {
  if (search) {
    return {
      title: `Sin resultados para «${search}»`,
      description: "Prueba con otro término o limpia la búsqueda.",
    };
  }
  return {
    title: "Sin notas de moderación",
    description:
      "Las notas internas que los moderadores crean desde Discord con note add o el menú contextual aparecerán aquí.",
  };
};

const ActivityControls = ({
  kind,
  onKindChange,
  actionType,
  onActionTypeChange,
  actionsTotal,
  notesTotal,
  breakdown,
}: {
  kind: ActivityKind;
  onKindChange: (value: ActivityKind) => void;
  actionType: string;
  onActionTypeChange: (value: string) => void;
  actionsTotal?: number;
  notesTotal?: number;
  breakdown: { actionType: string; total: number }[];
}) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
    <SegmentControl
      label="Tipo de registro"
      value={kind}
      onChange={onKindChange}
      options={[
        { value: "actions", label: "Acciones", count: actionsTotal },
        { value: "notes", label: "Notas", count: notesTotal },
      ]}
    />
    {kind === "actions" && (breakdown.length > 0 || actionType) ? (
      <select
        aria-label="Filtrar por tipo de acción"
        value={actionType}
        onChange={(event) => onActionTypeChange(event.target.value)}
        className="select-field w-full sm:w-76"
      >
        <option value="">Todos los tipos de acción</option>
        {actionType &&
        !breakdown.some((item) => item.actionType === actionType) ? (
          <option value={actionType}>{actionTypeLabel(actionType)}</option>
        ) : null}
        {breakdown.map((item) => (
          <option key={item.actionType} value={item.actionType}>
            {actionTypeLabel(item.actionType)} ({formatNumber(item.total)})
          </option>
        ))}
      </select>
    ) : null}
  </div>
);

const ActionList = ({
  items,
  isFetching,
  page,
  pageSize,
  total,
  onPageChange,
  onSelect,
}: {
  items: ActionItem[];
  isFetching: boolean;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onSelect: (item: ActionItem) => void;
}) => (
  <div aria-busy={isFetching}>
    <ol
      className="panel divide-border divide-y"
      aria-label="Acciones de moderación"
    >
      {items.map((item) => (
        <li
          key={item.id}
          className="hover:bg-surface-strong/60 focus-within:bg-surface-strong/60 first:rounded-t-panel last:rounded-b-panel relative grid items-center gap-x-5 gap-y-2 px-4 py-4 sm:px-6 md:grid-cols-[12rem_1fr_auto]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 md:flex-col md:items-start">
            <Badge tone={actionTypeTone(item.actionType)}>
              {actionTypeLabel(item.actionType)}
            </Badge>
            <span className="text-micro text-muted-foreground tabular-nums">
              {formatDateTime(item.createdAt)}
            </span>
          </div>
          <div className="min-w-0">
            <p className="line-clamp-2 wrap-anywhere">
              {item.reason ?? "Sin motivo registrado"}
            </p>
            <p className="text-meta text-muted-foreground mt-1.5 flex flex-wrap gap-x-4 tabular-nums">
              <span title={item.targetUserId}>
                Usuario {shortId(item.targetUserId)}
              </span>
              {item.executorId ? (
                <span title={item.executorId}>
                  Ejecutor {shortId(item.executorId)}
                </span>
              ) : (
                <span>Automático</span>
              )}
            </p>
          </div>
          <button
            type="button"
            className="record-link justify-self-end"
            onClick={() => onSelect(item)}
          >
            Ver detalle<span className="sr-only"> de la acción {item.id}</span>
            <ChevronRightIcon size={16} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ol>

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

const NoteList = ({
  items,
  isFetching,
  page,
  pageSize,
  total,
  onPageChange,
}: {
  items: NoteItem[];
  isFetching: boolean;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) => (
  <div aria-busy={isFetching}>
    <ol
      className="grid items-start gap-4 md:grid-cols-2"
      aria-label="Notas internas"
    >
      {items.map((note) => (
        <li key={note.id} className="panel p-5 tabular-nums">
          <p className="text-primary-hover flex items-center gap-2 font-medium">
            <FileTextIcon size={17} aria-hidden="true" />
            Usuario {note.targetUserId}
          </p>
          <p className="my-4 wrap-anywhere whitespace-pre-wrap">
            {note.content}
          </p>
          <div className="text-micro text-muted-foreground border-border flex flex-wrap justify-between gap-2 border-t border-dashed pt-3">
            <span>Autor {note.authorId}</span>
            {formatDateTime(note.createdAt)}
          </div>
        </li>
      ))}
    </ol>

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

const activityMeta = (
  kind: ActivityKind,
  actionsData: { stats: { total: number; last7d: number } } | undefined,
  notesData: { total: number } | undefined
): string | undefined => {
  if (kind === "actions" && actionsData) {
    return `${formatNumber(actionsData.stats.total)} acciones · ${formatNumber(actionsData.stats.last7d)} en los últimos 7 días`;
  }
  if (kind === "notes" && notesData) {
    return `${formatNumber(notesData.total)} notas de moderación`;
  }
  return undefined;
};

const ActivityResults = ({
  guildId,
  kind,
  actionsData,
  notesData,
  actionsFetching,
  notesFetching,
  actionsEmpty,
  notesEmpty,
  search,
  onClearSearch,
  onPageChange,
  onSelect,
}: {
  guildId: string | null;
  kind: ActivityKind;
  actionsData:
    | {
        items: ActionItem[];
        page: number;
        pageSize: number;
        total: number;
      }
    | undefined;
  notesData:
    | {
        items: NoteItem[];
        page: number;
        pageSize: number;
        total: number;
      }
    | undefined;
  actionsFetching: boolean;
  notesFetching: boolean;
  actionsEmpty: { title: string; description: string };
  notesEmpty: { title: string; description: string };
  search: string;
  onClearSearch: () => void;
  onPageChange: (page: number) => void;
  onSelect: (item: ActionItem) => void;
}) => {
  if (!guildId) {
    return null;
  }
  const clearAction = search ? (
    <Button variant="outline" size="sm" onClick={onClearSearch}>
      Limpiar búsqueda
    </Button>
  ) : undefined;
  if (kind === "actions") {
    if (!actionsData) {
      return null;
    }
    if (actionsData.items.length === 0) {
      return (
        <EmptyState
          icon={
            <ActivityIcon aria-hidden="true" size={18} strokeWidth={1.75} />
          }
          title={actionsEmpty.title}
          description={actionsEmpty.description}
          action={clearAction}
        />
      );
    }
    return (
      <ActionList
        items={actionsData.items}
        isFetching={actionsFetching}
        page={actionsData.page}
        pageSize={actionsData.pageSize}
        total={actionsData.total}
        onPageChange={onPageChange}
        onSelect={onSelect}
      />
    );
  }
  if (!notesData) {
    return null;
  }
  if (notesData.items.length === 0) {
    return (
      <EmptyState
        icon={<FileTextIcon aria-hidden="true" size={18} strokeWidth={1.75} />}
        title={notesEmpty.title}
        description={notesEmpty.description}
        action={clearAction}
      />
    );
  }
  return (
    <NoteList
      items={notesData.items}
      isFetching={notesFetching}
      page={notesData.page}
      pageSize={notesData.pageSize}
      total={notesData.total}
      onPageChange={onPageChange}
    />
  );
};

const useActivityQueries = ({
  guildId,
  kind,
  actionType,
  search,
  page,
}: {
  guildId: string | null;
  kind: ActivityKind;
  actionType: string;
  search: string;
  page: number;
}) => {
  const inputGuildId = guildId ?? "";
  const enabled = Boolean(guildId);

  const countsQuery = useQuery({
    ...orpc.activity.counts.queryOptions({
      input: { guildId: inputGuildId },
    }),
    enabled,
    staleTime: 60_000,
  });

  const actionsQuery = useQuery({
    ...orpc.activity.list.queryOptions({
      input: {
        guildId: inputGuildId,
        actionType: actionType || undefined,
        search: search || undefined,
        page,
        pageSize: 20,
      },
    }),
    enabled: enabled && kind === "actions",
    placeholderData: keepPreviousData,
  });

  const notesQuery = useQuery({
    ...orpc.activity.notes.queryOptions({
      input: {
        guildId: inputGuildId,
        search: search || undefined,
        page,
        pageSize: 20,
      },
    }),
    enabled: enabled && kind === "notes",
    placeholderData: keepPreviousData,
  });

  return { countsQuery, actionsQuery, notesQuery };
};

const ActivityPage = () => {
  const { guildId } = useGuild();
  const { kind, type: actionType = "", q = "", page } = Route.useSearch();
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
  const [selected, setSelected] = useState<ActionItem | null>(null);

  const setKind = (nextKind: ActivityKind) => {
    void navigate({
      search: (prev) => ({ ...prev, kind: nextKind, page: 1 }),
    });
  };

  const setActionType = (nextType: string) => {
    void navigate({
      search: (prev) => ({ ...prev, type: nextType || undefined, page: 1 }),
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

  const { countsQuery, actionsQuery, notesQuery } = useActivityQueries({
    guildId,
    kind,
    actionType,
    search: q,
    page,
  });

  const activeQuery = kind === "actions" ? actionsQuery : notesQuery;
  const activeData = kind === "actions" ? actionsQuery.data : notesQuery.data;
  const invalidPage = useValidPage(
    activeData,
    Boolean(activeData?.items.length),
    goToFirstPage
  );
  const actionsData = actionsQuery.data;
  const notesData = notesQuery.data;
  const breakdown = actionsData?.stats.breakdown ?? [];
  const copy = searchCopy(kind);
  const actionsEmpty = actionsEmptyCopy(q, actionType);
  const notesEmpty = notesEmptyCopy(q);
  const meta: string | undefined = activityMeta(kind, actionsData, notesData);

  return (
    <>
      <PageHeader
        title="Actividad"
        meta={meta}
        actions={
          <SearchField
            id="activity-search"
            label={copy.label}
            value={inputValue}
            onChange={setInputValue}
            placeholder={copy.placeholder}
          />
        }
      />

      <ActivityControls
        kind={kind}
        onKindChange={setKind}
        actionType={actionType}
        onActionTypeChange={setActionType}
        actionsTotal={countsQuery.data?.actions ?? actionsData?.stats.total}
        notesTotal={countsQuery.data?.notes ?? notesData?.total}
        breakdown={breakdown}
      />

      <GuildQueryBoundary
        loadingFallback={<TableSkeleton />}
        errorTitle="No se pudo cargar la actividad"
        isPending={activeQuery.isPending}
        isError={activeQuery.isError}
        errorMessage={activeQuery.error?.message}
        onRetry={() => {
          void activeQuery.refetch();
        }}
      >
        {invalidPage ? (
          <TableSkeleton />
        ) : (
          <ActivityResults
            guildId={guildId}
            kind={kind}
            actionsData={actionsData}
            notesData={notesData}
            actionsFetching={actionsQuery.isFetching}
            notesFetching={notesQuery.isFetching}
            actionsEmpty={actionsEmpty}
            notesEmpty={notesEmpty}
            search={q}
            onClearSearch={clearSearch}
            onPageChange={setPage}
            onSelect={setSelected}
          />
        )}
      </GuildQueryBoundary>

      <ActionDetailDialog item={selected} onClose={() => setSelected(null)} />
    </>
  );
};

export const Route = createFileRoute("/_auth/activity")({
  validateSearch: activitySearchSchema,
  head: () => ({ meta: [{ title: "Actividad · Midubot" }] }),
  component: ActivityPage,
});
