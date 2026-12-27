import { Button } from "@midubot/ui/components/button";
import { Skeleton } from "@midubot/ui/components/skeleton";
import { cn } from "@midubot/ui/lib/utils";
import { AlertTriangleIcon, Loader2Icon } from "lucide-react";
import type { ReactNode } from "react";

import { formatNumber } from "@/lib/format";

export const LoadingBlock = ({
  label = "Cargando datos",
  className,
}: {
  label?: string;
  className?: string;
}) => (
  <output
    className={cn(
      "text-meta text-muted-foreground flex min-h-40 items-center justify-center gap-2 p-6",
      className
    )}
  >
    <Loader2Icon
      aria-hidden="true"
      size={16}
      strokeWidth={1.75}
      className="animate-spin"
    />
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
  <div
    role="alert"
    className="rounded-panel bg-danger-soft flex flex-col items-center justify-center gap-3 px-5 py-10 text-center wrap-anywhere"
  >
    <AlertTriangleIcon
      aria-hidden="true"
      size={20}
      strokeWidth={1.75}
      className="text-danger"
    />
    <div>
      <p className="text-body text-foreground font-medium">{title}</p>
      <p className="text-meta text-muted-foreground mt-1 max-w-[64ch] text-pretty">
        {message ??
          "Comprueba la conexión con la base de datos y vuelve a intentarlo."}
      </p>
    </div>
    {onRetry ? (
      <Button variant="outline" size="sm" onClick={onRetry}>
        Reintentar
      </Button>
    ) : null}
  </div>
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
      <p className="text-body text-foreground font-medium">{title}</p>
      {description ? (
        <p className="text-meta text-muted-foreground mx-auto mt-1 max-w-[64ch] text-pretty">
          {description}
        </p>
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
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <nav
      aria-label="Paginación"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-meta text-muted-foreground tabular-nums">
        {total === 0
          ? "0 resultados"
          : `${formatNumber(start)}–${formatNumber(end)} de ${formatNumber(total)}`}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Anterior
        </Button>
        <span className="text-meta text-muted-foreground tabular-nums">
          {formatNumber(page)} / {formatNumber(totalPages)}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Siguiente
        </Button>
      </div>
    </nav>
  );
};

export const TableSkeleton = ({ rows = 6 }: { rows?: number }) => (
  <div className="space-y-2" aria-hidden="true">
    <Skeleton className="h-8 w-full" />
    {Array.from({ length: rows }, (_item, index) => (
      <Skeleton
        key={index}
        className="h-10 w-full"
        style={{ opacity: 1 - index * 0.08 }}
      />
    ))}
  </div>
);
