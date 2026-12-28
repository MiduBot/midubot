import { ArrowPathIcon, CircleStackIcon } from "@heroicons/react/24/outline";
import {
  Alert,
  Button,
  Card,
  Chip,
  EmptyState,
  Header,
  ListBox,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Table,
  Typography,
} from "@heroui/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";

import { CopyButton } from "@/components/copy-button";
import { useValidPage } from "@/hooks/use-valid-page";
import { formatCellValue } from "@/lib/cells";
import type { CellValue } from "@/lib/cells";
import { formatNumber } from "@/lib/format";
import { getPaginationState } from "@/lib/pagination";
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

const DataError = ({
  title,
  message,
  onRetry,
}: {
  title: string;
  message?: string;
  onRetry: () => void;
}) => (
  <Alert status="danger" role="alert">
    <Alert.Indicator />
    <Alert.Content>
      <Alert.Title>{title}</Alert.Title>
      <Alert.Description>
        {message ??
          "Comprueba la conexión con la base de datos y vuelve a intentarlo."}
      </Alert.Description>
      <Button
        size="sm"
        variant="outline"
        className="mt-2 w-fit"
        onPress={onRetry}
      >
        Reintentar
      </Button>
    </Alert.Content>
  </Alert>
);

const DataPagination = ({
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

const renderCell = (value: CellValue) => {
  const cell = formatCellValue(value);
  return (
    <span
      title={cell.fullText}
      className={`block font-mono text-xs ${
        cell.kind === "null" || cell.kind === "empty" ? "text-muted" : ""
      } ${cell.kind === "number" ? "tabular-nums" : ""} ${
        cell.kind === "string" ? "max-w-[280px] truncate" : ""
      }`}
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
    <Modal.Backdrop
      isOpen={row !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <Modal.Container size="lg">
        <Modal.Dialog className="sm:max-w-4xl">
          <Modal.CloseTrigger />
          {row ? (
            <>
              <Modal.Header>
                <Modal.Heading>Fila de {tableLabel}</Modal.Heading>
                <Typography type="body-sm" color="muted">
                  Tabla {tableKey} · fila {formatNumber(rowNumber)}
                </Typography>
              </Modal.Header>
              <Modal.Body className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-muted text-sm font-semibold">
                    Registro completo
                  </p>
                  <CopyButton value={json} label="Copiar JSON de la fila" />
                </div>
                <pre className="bg-default max-h-[60vh] overflow-auto rounded-lg p-4 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
                  {json}
                </pre>
              </Modal.Body>
            </>
          ) : null}
          <Modal.Footer>
            <Button slot="close" variant="outline" size="sm">
              Cerrar
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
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
      <Typography.Heading level={2}>{data.label}</Typography.Heading>
      <Chip
        color="default"
        variant="secondary"
        size="sm"
        translate="no"
        className="max-w-full rounded-md px-2 py-1 font-mono text-xs break-all"
      >
        {data.key}
      </Chip>
      <span className="text-muted ml-auto text-sm tabular-nums">
        {formatNumber(data.total)} registros
      </span>
    </div>
    <Typography.Paragraph size="sm" color="muted" className="mt-1 text-pretty">
      {data.description}
    </Typography.Paragraph>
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
        <EmptyState className="border-border flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center wrap-anywhere">
          <span className="text-accent">
            <CircleStackIcon aria-hidden="true" className="size-5" />
          </span>
          <div>
            <Typography type="body-sm" className="font-medium">
              Esta tabla no tiene registros
            </Typography>
            <Typography
              type="body-sm"
              color="muted"
              className="mx-auto mt-1 max-w-[64ch] text-pretty"
            >
              Las filas aparecerán aquí cuando el bot o la consola escriban en
              ella.
            </Typography>
          </div>
        </EmptyState>
      ) : (
        <div aria-busy={isFetching}>
          <Card>
            <Card.Content>
              <Table>
                <Table.ScrollContainer>
                  <Table.Content
                    aria-label={`Filas de ${data.label}`}
                    className="min-w-[720px]"
                  >
                    <Table.Header>
                      {data.columns.map((column, index) => (
                        <Table.Column
                          key={column}
                          isRowHeader={index === 0}
                          className="whitespace-nowrap"
                        >
                          {column}
                        </Table.Column>
                      ))}
                      <Table.Column className="text-center">
                        Registro
                      </Table.Column>
                    </Table.Header>
                    <Table.Body>
                      {rowsWithKeys.map((item) => (
                        <Table.Row key={item.id} id={item.id}>
                          {data.columns.map((column) => (
                            <Table.Cell key={column}>
                              {renderCell(item.row[column] ?? null)}
                            </Table.Cell>
                          ))}
                          <Table.Cell className="text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Ver registro ${item.index + 1} de ${data.label}`}
                              onPress={() =>
                                onSelectRow(
                                  item.row,
                                  (data.page - 1) * data.pageSize +
                                    item.index +
                                    1
                                )
                              }
                            >
                              Ver
                            </Button>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Content>
                </Table.ScrollContainer>
              </Table>
            </Card.Content>
          </Card>

          <div className="mt-4">
            <DataPagination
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
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <Typography.Heading level={1}>Base de datos</Typography.Heading>
          <Typography.Paragraph
            color="muted"
            className="mt-1 max-w-[67ch] text-pretty"
          >
            Solo lectura. Las tablas compartidas no incluyen los datos de
            autenticación.
          </Typography.Paragraph>
          {tablesQuery.data ? (
            <div className="text-muted mt-1.5 text-sm wrap-anywhere tabular-nums">
              {formatNumber(tables.length)} tablas · {formatNumber(totalRows)}{" "}
              registros
            </div>
          ) : null}
        </div>
        <div className="flex max-w-full items-center gap-2">
          <Button
            variant="outline"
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
                  ? "size-4 animate-spin"
                  : "size-4"
              }
            />
            Actualizar
          </Button>
        </div>
      </header>

      {tablesQuery.isPending ? (
        <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <Skeleton className="h-96 w-full rounded-lg" />
          <Skeleton className="h-96 w-full rounded-lg" />
        </div>
      ) : null}

      {tablesQuery.isError ? (
        <DataError
          title="No se pudo cargar el catálogo de tablas"
          message={tablesQuery.error.message}
          onRetry={() => {
            void tablesQuery.refetch();
          }}
        />
      ) : null}

      {tablesQuery.data ? (
        <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <div className="min-w-0 lg:sticky lg:top-20">
            <Select
              aria-label="Tabla"
              className="w-full lg:hidden"
              placeholder="Seleccionar tabla"
              value={selectedKey}
              onChange={(key) => {
                if (typeof key === "string") {
                  selectTable(key);
                }
              }}
            >
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {groupedTables.map(([group, items]) => (
                    <ListBox.Section key={group} id={group}>
                      <Header>{group}</Header>
                      {items.map((item) => (
                        <ListBox.Item
                          key={item.key}
                          id={item.key}
                          textValue={`${item.label} (${formatNumber(item.rows)})`}
                        >
                          {item.label} ({formatNumber(item.rows)})
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox.Section>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>

            <Card className="hidden lg:block">
              <Card.Content>
                <nav aria-label="Tablas de la base de datos">
                  {groupedTables.map(([group, items]) => (
                    <div key={group} className="mb-4 last:mb-0">
                      <p className="text-muted px-2 py-1.5 text-xs font-semibold">
                        {group}
                      </p>
                      <ul className="space-y-1">
                        {items.map((item) => {
                          const active = item.key === selectedKey;
                          return (
                            <li key={item.key}>
                              <Button
                                variant={active ? "secondary" : "ghost"}
                                size="sm"
                                fullWidth
                                aria-current={active ? "true" : undefined}
                                onPress={() => selectTable(item.key)}
                                className="justify-between gap-2 font-normal"
                              >
                                <span className="text-left wrap-anywhere">
                                  {item.label}
                                </span>
                                <span className="text-muted text-xs tabular-nums">
                                  {formatNumber(item.rows)}
                                </span>
                              </Button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </nav>
              </Card.Content>
            </Card>
          </div>

          <section className="min-w-0" aria-label="Contenido de la tabla">
            {rowsQuery.isPending ? (
              <>
                <Skeleton className="h-6 w-48 rounded-lg" />
                <Skeleton className="mt-2 h-3 w-72 rounded-lg" />
                <div className="mt-4">
                  <TableSkeleton />
                </div>
              </>
            ) : null}

            {rowsQuery.isError ? (
              <DataError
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
