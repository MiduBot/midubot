import { Button } from "@midubot/ui/components/button";
import {
  Dialog,
  DialogBody,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@midubot/ui/components/dialog";
import { Label } from "@midubot/ui/components/label";
import { Skeleton } from "@midubot/ui/components/skeleton";
import { cn } from "@midubot/ui/lib/utils";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { DatabaseIcon, RefreshCwIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";

import { TBody, TableScroll, Td, Th } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { CopyButton } from "@/components/search-field";
import {
  EmptyState,
  ErrorState,
  Pagination,
  TableSkeleton,
} from "@/components/state-views";
import { useValidPage } from "@/hooks/use-valid-page";
import { formatNumber } from "@/lib/format";
import type { client } from "@/utils/orpc";
import { orpc } from "@/utils/orpc";

const dataSearchSchema = z.object({
  table: z.string().min(1).default("images").catch("images"),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

type CellValue = string | number | boolean | null;
type RowRecord = Record<string, CellValue>;

const EMPTY_TABLES: {
  key: string;
  label: string;
  group: string;
  description: string;
  rows: number;
}[] = [];

const renderCell = (value: CellValue) => {
  if (value === null) {
    return (
      <span className="text-micro text-muted-foreground font-mono">null</span>
    );
  }
  if (typeof value === "boolean") {
    return (
      <span className="text-micro font-mono">{value ? "true" : "false"}</span>
    );
  }
  if (typeof value === "number") {
    return (
      <span className="text-micro font-mono tabular-nums">
        {formatNumber(value)}
      </span>
    );
  }
  if (value === "") {
    return (
      <span className="text-micro text-muted-foreground font-mono">
        &quot;&quot;
      </span>
    );
  }
  const preview = value.length > 90 ? `${value.slice(0, 90)}…` : value;
  return (
    <span
      title={value}
      className="text-micro block max-w-[280px] truncate font-mono"
    >
      {preview}
    </span>
  );
};

const RowDetailDialog = ({
  tableLabel,
  tableKey,
  row,
  rowNumber,
  onClose,
}: {
  tableLabel: string;
  tableKey: string;
  row: RowRecord | null;
  rowNumber: number;
  onClose: () => void;
}) => {
  const json = row ? JSON.stringify(row, null, 2) : "";

  return (
    <Dialog
      open={row !== null}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {row ? (
        <DialogContent>
          <DialogHeader>
            <div className="min-w-0">
              <DialogTitle>Fila de {tableLabel}</DialogTitle>
              <DialogDescription>
                Tabla {tableKey} · fila {formatNumber(rowNumber)}
              </DialogDescription>
            </div>
            <DialogCloseButton />
          </DialogHeader>
          <DialogBody>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="detail-label">Registro completo</p>
              <CopyButton value={json} label="Copiar JSON de la fila" />
            </div>
            <pre className="evidence text-meta font-mono leading-relaxed">
              {json}
            </pre>
          </DialogBody>
        </DialogContent>
      ) : null}
    </Dialog>
  );
};

const rowKey = (row: RowRecord, index: number, page: number): string => {
  const id = row.id ?? row.guild_id ?? row.channel_id ?? row.user_id;
  if (id !== null && id !== undefined) {
    return `${String(id)}-${index}`;
  }
  return `${page}-${index}`;
};

const rowsData = (data: Awaited<ReturnType<typeof client.database.rows>>) => (
  <div className="mb-4">
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 className="text-heading font-semibold">{data.label}</h2>
      <span
        translate="no"
        className="text-micro text-primary-hover bg-ink-raised rounded-md px-2 py-1 font-mono wrap-anywhere"
      >
        {data.key}
      </span>
      <span className="text-meta text-muted-foreground ml-auto tabular-nums">
        {formatNumber(data.total)} registros
      </span>
    </div>
    <p className="text-meta text-muted-foreground mt-1 text-pretty">
      {data.description}
    </p>
  </div>
);

const RowsPanel = ({
  data,
  isFetching,
  invalidPage,
  onPageChange,
  onSelectRow,
}: {
  data: Awaited<ReturnType<typeof client.database.rows>>;
  isFetching: boolean;
  invalidPage: boolean;
  onPageChange: (page: number) => void;
  onSelectRow: (row: RowRecord, number: number) => void;
}) => {
  if (invalidPage) {
    return <TableSkeleton />;
  }
  return (
    <>
      {rowsData(data)}
      {data.rows.length === 0 ? (
        <EmptyState
          icon={
            <DatabaseIcon aria-hidden="true" size={18} strokeWidth={1.75} />
          }
          title="Esta tabla no tiene registros"
          description="Las filas aparecerán aquí cuando el bot o la consola escriban en ella."
        />
      ) : (
        <div aria-busy={isFetching}>
          <TableScroll minWidth="min-w-[760px]">
            <thead>
              <tr>
                {data.columns.map((column) => (
                  <Th key={column} className="whitespace-nowrap">
                    {column}
                  </Th>
                ))}
                <Th className="border-border sticky right-0 border-l text-center">
                  Registro
                </Th>
              </tr>
            </thead>
            <TBody>
              {data.rows.map((row, index) => (
                <tr key={rowKey(row, index, data.page)}>
                  {data.columns.map((column) => (
                    <Td key={column}>{renderCell(row[column] ?? null)}</Td>
                  ))}
                  <Td className="border-border bg-surface sticky right-0 w-20 border-l text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Ver registro ${index + 1} de ${data.label}`}
                      onClick={() =>
                        onSelectRow(
                          row,
                          (data.page - 1) * data.pageSize + index + 1
                        )
                      }
                    >
                      Ver
                    </Button>
                  </Td>
                </tr>
              ))}
            </TBody>
          </TableScroll>

          <div className="mt-4">
            <Pagination
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPageChange={onPageChange}
            />
          </div>
        </div>
      )}
    </>
  );
};

const DataPage = () => {
  const { table: selectedKey, page } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [selectedRow, setSelectedRow] = useState<{
    row: RowRecord;
    number: number;
  } | null>(null);

  const tablesQuery = useQuery({
    ...orpc.database.tables.queryOptions(),
    staleTime: 60_000,
  });

  const rowsQuery = useQuery({
    ...orpc.database.rows.queryOptions({
      input: { key: selectedKey, page, pageSize: 25 },
    }),
    placeholderData: keepPreviousData,
  });

  const tables = tablesQuery.data?.items ?? EMPTY_TABLES;
  const totalRows = tables.reduce((sum, item) => sum + item.rows, 0);

  const groupedTables = useMemo(() => {
    const groups = new Map<
      string,
      { key: string; label: string; rows: number }[]
    >();
    for (const item of tables) {
      const list = groups.get(item.group) ?? [];
      list.push({ key: item.key, label: item.label, rows: item.rows });
      groups.set(item.group, list);
    }
    return [...groups.entries()];
  }, [tables]);

  const selectTable = (key: string) => {
    setSelectedRow(null);
    void navigate({
      search: { table: key, page: 1 },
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
  const invalidPage = useValidPage(
    rowsQuery.data,
    Boolean(rowsQuery.data?.rows.length),
    goToFirstPage
  );

  return (
    <>
      <PageHeader
        title="Base de datos"
        description="Solo lectura. Las tablas compartidas no incluyen los datos de autenticación."
        meta={
          tablesQuery.data
            ? `${formatNumber(tables.length)} tablas · ${formatNumber(totalRows)} registros`
            : undefined
        }
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={tablesQuery.isFetching || rowsQuery.isFetching}
            onClick={() => {
              void tablesQuery.refetch();
              void rowsQuery.refetch();
            }}
          >
            <RefreshCwIcon
              aria-hidden="true"
              size={14}
              strokeWidth={1.75}
              className={
                tablesQuery.isFetching || rowsQuery.isFetching
                  ? "animate-spin"
                  : ""
              }
            />
            Actualizar
          </Button>
        }
      />

      {tablesQuery.isPending ? (
        <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : null}

      {tablesQuery.isError ? (
        <ErrorState
          title="No se pudo cargar el catálogo de tablas"
          message={tablesQuery.error.message}
          onRetry={() => {
            void tablesQuery.refetch();
          }}
        />
      ) : null}

      {tablesQuery.data ? (
        <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="space-y-2 lg:hidden">
              <Label htmlFor="db-table-select">Tabla</Label>
              <select
                id="db-table-select"
                value={selectedKey}
                onChange={(event) => selectTable(event.target.value)}
                className="select-field w-full"
              >
                {groupedTables.map(([group, items]) => (
                  <optgroup key={group} label={group}>
                    {items.map((item) => (
                      <option key={item.key} value={item.key}>
                        {item.label} ({formatNumber(item.rows)})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <nav
              aria-label="Tablas de la base de datos"
              className="bg-ink rounded-panel hidden p-3 lg:block"
            >
              {groupedTables.map(([group, items]) => (
                <div key={group} className="mb-4 last:mb-0">
                  <p className="text-meta text-ink-muted px-3 py-2 font-semibold">
                    {group}
                  </p>
                  <ul className="space-y-1">
                    {items.map((item) => {
                      const active = item.key === selectedKey;
                      return (
                        <li key={item.key}>
                          <button
                            type="button"
                            aria-current={active ? "true" : undefined}
                            onClick={() => selectTable(item.key)}
                            className={cn(
                              "rounded-control text-meta flex min-h-10 w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors",
                              active
                                ? "bg-ink-raised text-primary-hover font-semibold"
                                : "text-muted-foreground hover:bg-surface-strong hover:text-foreground"
                            )}
                          >
                            <span className="wrap-anywhere">{item.label}</span>
                            <span className="text-micro shrink-0 tabular-nums">
                              {formatNumber(item.rows)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          <section className="min-w-0" aria-label="Contenido de la tabla">
            {rowsQuery.isPending ? (
              <>
                <Skeleton className="h-6 w-48" />
                <Skeleton className="mt-2 h-3 w-72" />
                <div className="mt-4">
                  <TableSkeleton />
                </div>
              </>
            ) : null}

            {rowsQuery.isError ? (
              <ErrorState
                title="No se pudo cargar la tabla"
                message={rowsQuery.error.message}
                onRetry={() => {
                  void rowsQuery.refetch();
                }}
              />
            ) : null}

            {rowsQuery.data ? (
              <RowsPanel
                data={rowsQuery.data}
                isFetching={rowsQuery.isFetching}
                invalidPage={invalidPage}
                onPageChange={setPage}
                onSelectRow={(row, number) => {
                  setSelectedRow({ row, number });
                }}
              />
            ) : null}
          </section>
        </div>
      ) : null}

      {rowsQuery.data ? (
        <RowDetailDialog
          tableLabel={rowsQuery.data.label}
          tableKey={rowsQuery.data.key}
          row={selectedRow?.row ?? null}
          rowNumber={selectedRow?.number ?? 0}
          onClose={() => setSelectedRow(null)}
        />
      ) : null}
    </>
  );
};

export const Route = createFileRoute("/_auth/data")({
  validateSearch: dataSearchSchema,
  head: () => ({ meta: [{ title: "Base de datos · Midubot" }] }),
  component: DataPage,
});
