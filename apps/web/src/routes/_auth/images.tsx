import { PhotoIcon } from "@heroicons/react/24/outline";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Pagination,
  SearchField,
  Skeleton,
  Typography,
} from "@heroui/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { z } from "zod";

import { ImagePreview } from "@/components/fingerprint";
import { GuildQueryBoundary } from "@/components/guild-boundary";
import { useGuild } from "@/components/guild-context";
import { ImageDetailDialog } from "@/components/image-detail-dialog";
import { useUrlSearch } from "@/hooks/use-url-search";
import { useValidPage } from "@/hooks/use-valid-page";
import { formatDimensions, formatNumber } from "@/lib/format";
import { getPaginationState } from "@/lib/pagination";
import type { ImageRecord } from "@/lib/types";
import { orpc } from "@/utils/orpc";

const imagesSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

const ImagesSkeleton = () => (
  <>
    <output className="sr-only">Cargando imágenes</output>
    <div
      aria-hidden="true"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: 10 }, (_item, index) => (
        <div key={index}>
          <Skeleton className="aspect-[4/3] w-full rounded-lg" />
          <Skeleton className="mt-3 h-4 w-24 rounded-lg" />
          <Skeleton className="mt-2 h-3 w-16 rounded-lg" />
        </div>
      ))}
    </div>
  </>
);

const buildCoverageMeta = (
  coverage: { total: number; complete: number } | undefined
): string | undefined => {
  if (!coverage) {
    return undefined;
  }
  const parts = [
    `${formatNumber(coverage.total)} imágenes`,
    `${formatNumber(coverage.complete)} con huella completa`,
  ];
  const legacy = coverage.total - coverage.complete;
  if (legacy > 0) {
    parts.push(`${formatNumber(legacy)} con huella parcial`);
  }
  return parts.join(" · ");
};

const ImagesEmpty = ({
  search,
  onClear,
}: {
  search: string;
  onClear: () => void;
}) => {
  const icon = <PhotoIcon aria-hidden="true" className="size-5" />;
  if (search) {
    return (
      <EmptyState className="border-border flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center wrap-anywhere">
        <span className="text-accent">{icon}</span>
        <div>
          <Typography type="body-sm" className="font-medium">
            Ninguna imagen coincide con «{search}»
          </Typography>
          <Typography
            type="body-sm"
            color="muted"
            className="mx-auto mt-1 max-w-[64ch] text-pretty"
          >
            Prueba con otro nombre o limpia la búsqueda.
          </Typography>
        </div>
        <Button variant="outline" size="sm" onPress={onClear}>
          Limpiar búsqueda
        </Button>
      </EmptyState>
    );
  }
  return (
    <EmptyState className="border-border flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center wrap-anywhere">
      <span className="text-accent">{icon}</span>
      <div>
        <Typography type="body-sm" className="font-medium">
          No hay imágenes registradas en este servidor
        </Typography>
        <Typography
          type="body-sm"
          color="muted"
          className="mx-auto mt-1 max-w-[64ch] text-pretty"
        >
          Las imágenes añadidas con el comando images add de Discord aparecerán
          aquí junto con su huella visual.
        </Typography>
      </div>
    </EmptyState>
  );
};

const ImagesGrid = ({
  items,
  isFetching,
  onSelect,
}: {
  items: ImageRecord[];
  isFetching: boolean;
  onSelect: (image: ImageRecord) => void;
}) => (
  <div
    aria-busy={isFetching}
    className={
      isFetching ? "opacity-70 transition-opacity duration-150" : undefined
    }
  >
    <ul
      aria-label="Imágenes registradas"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {items.map((image) => {
        const complete = image.phash && image.ahash && image.colorSig;
        return (
          <li key={image.id} className="min-w-0">
            <Card>
              <Button
                variant="ghost"
                className="group block h-auto w-full flex-col items-stretch justify-start gap-0 p-0 text-left font-normal"
                onPress={() => onSelect(image)}
              >
                <div className="ring-border group-hover:ring-accent aspect-[4/3] w-full overflow-hidden rounded-lg ring transition-shadow">
                  <ImagePreview
                    url={image.url}
                    colorSig={image.colorSig}
                    fit="cover"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    translate="no"
                    title={image.name}
                    className="group-hover:text-accent min-w-0 truncate font-semibold"
                  >
                    {image.name}
                  </span>
                  <span className="text-muted shrink-0 text-xs tabular-nums">
                    #{image.id}
                  </span>
                </div>
                <div className="text-muted mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs tabular-nums">
                  <span>{formatDimensions(image.width, image.height)}</span>
                  <span>{image.createdAt?.slice(0, 10) ?? "—"}</span>
                </div>
                <Chip
                  color={complete ? "success" : "warning"}
                  size="sm"
                  className="mt-2 self-start"
                >
                  {complete ? "Huella completa" : "Huella parcial"}
                </Chip>
              </Button>
            </Card>
          </li>
        );
      })}
    </ul>
  </div>
);

const ImagesPagination = ({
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

const ImagesPage = () => {
  const guild = useGuild();
  const { guildId } = guild;
  const { q = "", page } = Route.useSearch();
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
  const [selected, setSelected] = useState<ImageRecord | null>(null);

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
    ...orpc.images.list.queryOptions({
      input: {
        guildId: guildId ?? "",
        search: q || undefined,
        page,
        pageSize: 24,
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

  return (
    <>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <Typography.Heading level={1}>Imágenes</Typography.Heading>
          <Typography.Paragraph
            color="muted"
            className="mt-1 max-w-[67ch] text-pretty"
          >
            Compara las huellas visuales que usa el bot para detectar
            duplicados.
          </Typography.Paragraph>
          {buildCoverageMeta(data?.coverage) ? (
            <div className="text-muted mt-1.5 text-sm wrap-anywhere tabular-nums">
              {buildCoverageMeta(data?.coverage)}
            </div>
          ) : null}
        </div>
        <div className="flex max-w-full items-center gap-2 has-[input]:w-full sm:has-[input]:w-auto">
          <SearchField
            aria-label="Buscar imágenes por nombre"
            fullWidth
            value={inputValue}
            onChange={setInputValue}
            className="w-full sm:w-76 sm:max-w-full"
          >
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input
                id="images-search"
                className="w-full"
                placeholder="Buscar por nombre"
                autoComplete="off"
                spellCheck={false}
              />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </div>
      </header>

      <GuildQueryBoundary
        loadingFallback={<ImagesSkeleton />}
        errorTitle="No se pudieron cargar las imágenes"
        isPending={query.isPending}
        isError={query.isError}
        errorMessage={query.error?.message}
        onRetry={() => {
          void query.refetch();
        }}
      >
        {guildId && data ? (
          <>
            {invalidPage ? <ImagesSkeleton /> : null}
            {invalidPage ? null : (
              <>
                {data.items.length === 0 ? (
                  <ImagesEmpty search={q} onClear={clearSearch} />
                ) : (
                  <ImagesGrid
                    items={data.items}
                    isFetching={query.isFetching}
                    onSelect={setSelected}
                  />
                )}

                {data.total > 0 ? (
                  <div className="mt-4">
                    <ImagesPagination
                      page={data.page}
                      pageSize={data.pageSize}
                      total={data.total}
                      onPageChange={setPage}
                    />
                  </div>
                ) : null}
              </>
            )}
          </>
        ) : null}
      </GuildQueryBoundary>

      <ImageDetailDialog image={selected} onClose={() => setSelected(null)} />
    </>
  );
};

export const Route = createFileRoute("/_auth/images")({
  validateSearch: imagesSearchSchema,
  head: () => ({ meta: [{ title: "Imágenes · Midubot" }] }),
  component: ImagesPage,
});
