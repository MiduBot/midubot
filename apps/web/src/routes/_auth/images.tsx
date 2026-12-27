import { Button } from "@midubot/ui/components/button";
import { Skeleton } from "@midubot/ui/components/skeleton";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ImageOffIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { z } from "zod";

import { ImagePreview } from "@/components/fingerprint";
import { GuildQueryBoundary } from "@/components/guild-boundary";
import { useGuild } from "@/components/guild-context";
import { ImageDetailDialog } from "@/components/image-detail-dialog";
import { PageHeader } from "@/components/page-header";
import { SearchField } from "@/components/search-field";
import { EmptyState, Pagination } from "@/components/state-views";
import { useUrlSearch } from "@/hooks/use-url-search";
import { useValidPage } from "@/hooks/use-valid-page";
import { formatDimensions, formatNumber } from "@/lib/format";
import type { ImageRecord } from "@/lib/types";
import { orpc } from "@/utils/orpc";

const imagesSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

const ImagesSkeleton = () => (
  <>
    <output className="sr-only">Cargando imágenes</output>
    <div aria-hidden="true" className="gallery">
      {Array.from({ length: 10 }, (_item, index) => (
        <div key={index}>
          <Skeleton className="aspect-[4/3] w-full" />
          <Skeleton className="mt-3 h-4 w-24" />
          <Skeleton className="mt-2 h-3 w-16" />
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
  const icon = <ImageOffIcon aria-hidden="true" size={18} strokeWidth={1.75} />;
  if (search) {
    return (
      <EmptyState
        icon={icon}
        title={`Ninguna imagen coincide con «${search}»`}
        description="Prueba con otro nombre o limpia la búsqueda."
        action={
          <Button variant="outline" size="sm" onClick={onClear}>
            Limpiar búsqueda
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      icon={icon}
      title="No hay imágenes registradas en este servidor"
      description="Las imágenes añadidas con el comando images add de Discord aparecerán aquí junto con su huella visual."
    />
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
    <ul aria-label="Imágenes registradas" className="gallery">
      {items.map((image) => {
        const complete = image.phash && image.ahash && image.colorSig;
        return (
          <li key={image.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(image)}
              className="group w-full rounded-2xl text-left"
            >
              <div className="ring-border group-hover:ring-primary aspect-[4/3] overflow-hidden rounded-2xl ring transition-shadow">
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
                  className="group-hover:text-primary-hover min-w-0 truncate font-semibold"
                >
                  {image.name}
                </span>
                <span className="text-micro text-muted-foreground shrink-0 tabular-nums">
                  #{image.id}
                </span>
              </div>
              <div className="text-micro text-muted-foreground mt-1 flex flex-wrap items-center justify-between gap-x-2 tabular-nums">
                <span>{formatDimensions(image.width, image.height)}</span>
                <span>{image.createdAt?.slice(0, 10) ?? "—"}</span>
              </div>
              <div className="text-micro text-ink-muted mt-1.5 flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={
                    complete
                      ? "bg-success size-1.5 rounded-full"
                      : "bg-warning size-1.5 rounded-full"
                  }
                />
                {complete ? "Huella completa" : "Huella parcial"}
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  </div>
);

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
      <PageHeader
        title="Imágenes"
        description="Compara las huellas visuales que usa el bot para detectar duplicados."
        meta={buildCoverageMeta(data?.coverage)}
        actions={
          <SearchField
            id="images-search"
            label="Buscar imágenes por nombre"
            value={inputValue}
            onChange={setInputValue}
            placeholder="Buscar por nombre"
          />
        }
      />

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
                    <Pagination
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
