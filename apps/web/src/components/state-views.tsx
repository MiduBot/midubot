import { Button } from "@midubot/ui/components/ui/button";
import { Loader } from "@midubot/ui/components/ui/loader";
import { Note } from "@midubot/ui/components/ui/note";
import { Skeleton } from "@midubot/ui/components/ui/skeleton";
import { Text } from "@midubot/ui/components/ui/text";
import { cn } from "@midubot/ui/lib/utils";
import type { ReactNode } from "react";

import { formatNumber } from "@/lib/format";

export const getPaginationState = (
  page: number,
  pageSize: number,
  total: number
) => ({
  totalPages: Math.max(1, Math.ceil(total / pageSize)),
  start: total === 0 ? 0 : (page - 1) * pageSize + 1,
  end: Math.min(total, page * pageSize),
});

export const LoadingBlock = ({
  label = "Cargando datos",
  className,
}: {
  label?: string;
  className?: string;
}) => (
  <output
    className={cn(
      "text-muted-foreground flex min-h-40 items-center justify-center gap-2 p-6 text-sm",
      className
    )}
  >
    <Loader aria-label={label} />
    {label}
  </output>
);

export const ErrorState = ({
  title = "No se pudo cargar la información",
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) => (
  <Note intent="danger" role="alert" className="wrap-anywhere">
    <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
      <div>
        <p className="text-foreground font-medium">{title}</p>
        <Text className="mx-auto mt-1 max-w-[64ch] text-pretty">
          {message ??
            "Comprueba la conexión con la base de datos y vuelve a intentarlo."}
        </Text>
      </div>
      {onRetry ? (
        <Button intent="outline" size="sm" onPress={onRetry}>
          Reintentar
        </Button>
      ) : null}
    </div>
  </Note>
);

export const EmptyState = ({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) => (
  <div className="flex min-h-40 flex-col items-center justify-center gap-3 px-4 py-7 text-center wrap-anywhere">
    {icon ? <span className="text-primary">{icon}</span> : null}
    <div>
      <Text className="text-foreground font-medium">{title}</Text>
      {description ? (
        <Text className="mx-auto mt-1 max-w-[64ch] text-pretty">
          {description}
        </Text>
      ) : null}
    </div>
    {action}
  </div>
);

export const Pagination = ({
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
    <nav
      aria-label="Paginación"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <Text className="text-sm tabular-nums">
        {total === 0
          ? "0 resultados"
          : `${formatNumber(start)}–${formatNumber(end)} de ${formatNumber(total)}`}
      </Text>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          intent="outline"
          size="sm"
          isDisabled={page <= 1}
          onPress={() => onPageChange(page - 1)}
        >
          Anterior
        </Button>
        <Text className="text-sm tabular-nums">
          {formatNumber(page)} / {formatNumber(totalPages)}
        </Text>
        <Button
          intent="outline"
          size="sm"
          isDisabled={page >= totalPages}
          onPress={() => onPageChange(page + 1)}
        >
          Siguiente
        </Button>
      </div>
    </nav>
  );
};

export const TableSkeleton = ({ rows = 6 }: { rows?: number }) => (
  <div className="space-y-2" aria-hidden="true">
    <Skeleton className="bg-secondary h-8 w-full animate-pulse rounded-lg" />
    {Array.from({ length: rows }, (_item, index) => (
      <Skeleton
        key={index}
        className="bg-secondary h-10 w-full animate-pulse rounded-lg"
        style={{ opacity: 1 - index * 0.08 }}
      />
    ))}
  </div>
);
