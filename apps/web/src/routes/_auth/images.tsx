import { PhotoIcon } from "@heroicons/react/24/outline";
import { Badge } from "@midubot/ui/components/ui/badge";
import { Button } from "@midubot/ui/components/ui/button";
import { Card } from "@midubot/ui/components/ui/card";
import { Skeleton } from "@midubot/ui/components/ui/skeleton";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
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
    <div
      aria-hidden="true"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: 10 }, (_item, index) => (
        <div key={index}>
          <Skeleton className="bg-secondary aspect-[4/3] w-full animate-pulse rounded-lg" />
          <Skeleton className="bg-secondary mt-3 h-4 w-24 animate-pulse rounded-lg" />
          <Skeleton className="bg-secondary mt-2 h-3 w-16 animate-pulse rounded-lg" />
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
      <EmptyState
        icon={icon}
        title={`Ninguna imagen coincide con «${search}»`}
        description="Prueba con otro nombre o limpia la búsqueda."
        action={
          <Button intent="outline" size="sm" onPress={onClear}>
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
    <ul
      aria-label="Imágenes registradas"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {items.map((image) => {
        const complete = image.phash && image.ahash && image.colorSig;
        return (
          <li key={image.id} className="min-w-0">
            <Card className="[--card-spacing:--spacing(4)]">
              <button
                type="button"
                onClick={() => onSelect(image)}
                className="group block w-full text-left outline-hidden"
              >
                <div className="ring-border group-hover:ring-primary group-focus-visible:ring-primary aspect-[4/3] overflow-hidden rounded-lg ring transition-shadow">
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
                    className="group-hover:text-primary min-w-0 truncate font-semibold"
                  >
                    {image.name}
                  </span>
                  <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                    #{image.id}
                  </span>
                </div>
                <div className="text-muted-foreground mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs tabular-nums">
                  <span>{formatDimensions(image.width, image.height)}</span>
                  <span>{image.createdAt?.slice(0, 10) ?? "—"}</span>
                </div>
                <Badge
                  intent={complete ? "success" : "warning"}
                  className="mt-2"
                >
                  {complete ? "Huella completa" : "Huella parcial"}
                </Badge>
              </button>
            </Card>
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
