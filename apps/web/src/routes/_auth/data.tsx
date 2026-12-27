import { ArrowPathIcon, CircleStackIcon } from "@heroicons/react/24/outline";
import { Badge } from "@midubot/ui/components/ui/badge";
import { Button, buttonStyles } from "@midubot/ui/components/ui/button";
import { Card, CardContent } from "@midubot/ui/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@midubot/ui/components/ui/dialog";
import { Label } from "@midubot/ui/components/ui/field";
import { Heading } from "@midubot/ui/components/ui/heading";
import {
  NativeSelect,
  NativeSelectContent,
} from "@midubot/ui/components/ui/native-select";
import { Skeleton } from "@midubot/ui/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@midubot/ui/components/ui/table";
import { Text } from "@midubot/ui/components/ui/text";
import { cn } from "@midubot/ui/lib/utils";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";

import { PageHeader } from "@/components/page-header";
import { CopyButton } from "@/components/search-field";
import {
  EmptyState,
  ErrorState,
  Pagination,
  TableSkeleton,
} from "@/components/state-views";
import { useValidPage } from "@/hooks/use-valid-page";
import { formatCellValue } from "@/lib/cells";
import type { CellValue } from "@/lib/cells";
import { formatNumber } from "@/lib/format";
import type { client } from "@/utils/orpc";
import { orpc } from "@/utils/orpc";

const dataSearchSchema = z.object({
  table: z.string().min(1).default("images").catch("images"),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

type RowRecord = Record<string, CellValue>;

const EMPTY_TABLES: {
  key: string;
  label: string;
  group: string;
  description: string;
  rows: number;
}[] = [];

const renderCell = (value: CellValue) => {
  const cell = formatCellValue(value);
  return (
    <span
      title={cell.fullText}
      className={cn(
        "block font-mono text-xs",
        (cell.kind === "null" || cell.kind === "empty") &&
          "text-muted-foreground",
        cell.kind === "number" && "tabular-nums",
        cell.kind === "string" && "max-w-[280px] truncate"
      )}
    >
      {cell.text}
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
      isOpen={row !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      size="2xl"
    >
      {row ? (
        <>
          <DialogHeader>
            <DialogTitle>Fila de {tableLabel}</DialogTitle>
            <DialogDescription>
              Tabla {tableKey} · fila {formatNumber(rowNumber)}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-muted-foreground text-sm font-semibold">
                Registro completo
              </p>
              <CopyButton value={json} label="Copiar JSON de la fila" />
            </div>
            <pre className="bg-muted max-h-[60vh] overflow-auto rounded-lg p-4 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
              {json}
            </pre>
            <div className="flex justify-end">
              <Button intent="outline" size="sm" onPress={onClose}>
                Cerrar
              </Button>
            </div>
          </DialogBody>
        </>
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
      <Heading level={2}>{data.label}</Heading>
      <Badge
        intent="secondary"
        isCircle={false}
        translate="no"
        className="max-w-full rounded-md px-2 py-1 font-mono text-xs break-all"
      >
        {data.key}
      </Badge>
      <span className="text-muted-foreground ml-auto text-sm tabular-nums">
        {formatNumber(data.total)} registros
      </span>
    </div>
    <Text className="mt-1 text-pretty">{data.description}</Text>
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
  const rowsWithKeys = useMemo(
    () =>
      data.rows.map((row, index) => ({
        row,
        index,
        id: rowKey(row, index, data.page),
      })),
    [data.rows, data.page]
  );

  if (invalidPage) {
    return <TableSkeleton />;
  }
  return (
    <>
      {rowsData(data)}
      {data.rows.length === 0 ? (
        <EmptyState
          icon={<CircleStackIcon aria-hidden="true" className="size-5" />}
          title="Esta tabla no tiene registros"
          description="Las filas aparecerán aquí cuando el bot o la consola escriban en ella."
        />
      ) : (
        <div aria-busy={isFetching}>
          <Card className="overflow-hidden [--card-spacing:1rem]">
            <CardContent>
              <Table
                aria-label={`Filas de ${data.label}`}
                className="[--gutter:1rem]"
              >
                <TableHeader>
                  {data.columns.map((column, index) => (
                    <TableColumn
                      key={column}
                      isRowHeader={index === 0}
                      className="whitespace-nowrap"
                    >
                      {column}
                    </TableColumn>
                  ))}
                  <TableColumn className="text-center">Registro</TableColumn>
                </TableHeader>
                <TableBody items={rowsWithKeys}>
                  {(item) => (
                    <TableRow id={item.id}>
                      {data.columns.map((column) => (
                        <TableCell key={column}>
                          {renderCell(item.row[column] ?? null)}
                        </TableCell>
                      ))}
                      <TableCell className="text-center">
                        <Button
                          intent="plain"
                          size="sm"
                          aria-label={`Ver registro ${item.index + 1} de ${data.label}`}
                          onPress={() =>
                            onSelectRow(
                              item.row,
                              (data.page - 1) * data.pageSize + item.index + 1
                            )
                          }
                        >
                          Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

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
            intent="outline"
            size="sm"
            isDisabled={tablesQuery.isFetching || rowsQuery.isFetching}
            onPress={() => {
              void tablesQuery.refetch();
              void rowsQuery.refetch();
            }}
          >
            <ArrowPathIcon
              aria-hidden="true"
              className={
                tablesQuery.isFetching || rowsQuery.isFetching
                  ? "animate-spin"
                  : undefined
              }
            />
            Actualizar
          </Button>
        }
      />

      {tablesQuery.isPending ? (
        <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <Skeleton className="bg-secondary h-96 w-full animate-pulse rounded-lg" />
          <Skeleton className="bg-secondary h-96 w-full animate-pulse rounded-lg" />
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
            <div className="flex flex-col gap-2 lg:hidden">
              <Label htmlFor="db-table-select" className="text-sm font-medium">
                Tabla
              </Label>
              <NativeSelect>
                <NativeSelectContent
                  id="db-table-select"
                  value={selectedKey}
                  onChange={(event) => selectTable(event.target.value)}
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
                </NativeSelectContent>
              </NativeSelect>
            </div>

            <Card className="hidden [--card-spacing:--spacing(3)] lg:block">
              <CardContent>
                <nav aria-label="Tablas de la base de datos">
                  {groupedTables.map(([group, items]) => (
                    <div key={group} className="mb-4 last:mb-0">
                      <p className="text-muted-foreground px-2 py-1.5 text-xs font-semibold">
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
                                  buttonStyles({
                                    intent: active ? "secondary" : "plain",
                                    size: "sm",
                                  }),
                                  "w-full justify-between gap-2 font-normal"
                                )}
                              >
                                <span className="text-left wrap-anywhere">
                                  {item.label}
                                </span>
                                <span className="text-muted-foreground text-xs tabular-nums">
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
              </CardContent>
            </Card>
          </div>

          <section className="min-w-0" aria-label="Contenido de la tabla">
            {rowsQuery.isPending ? (
              <>
                <Skeleton className="bg-secondary h-6 w-48 animate-pulse rounded-lg" />
                <Skeleton className="bg-secondary mt-2 h-3 w-72 animate-pulse rounded-lg" />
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
