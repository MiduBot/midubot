import { useQuery } from "@tanstack/react-query";

import { formatDateTime, shortId } from "@/lib/format";
import { orpc } from "@/utils/orpc";

export const SystemStatus = () => {
  const query = useQuery({
    ...orpc.system.status.queryOptions(),
    staleTime: 60_000,
  });

  const instance = query.data?.botInstance;

  if (!instance) {
    const unavailable = query.isError
      ? "Instancia no disponible"
      : "Sin instancia registrada";
    return (
      <span className="text-micro text-muted-foreground inline-flex items-center gap-2">
        <span
          aria-hidden="true"
          className="bg-border-strong size-2 rounded-full"
        />
        {query.isPending ? "Consultando instancia…" : unavailable}
      </span>
    );
  }

  return (
    <span
      className="text-micro text-muted-foreground inline-flex items-center gap-2"
      title={`Último reclamo de instancia: ${formatDateTime(instance.claimedAt)}`}
    >
      <span aria-hidden="true" className="bg-success size-2 rounded-full" />
      Instancia {shortId(instance.instanceId, 6, 4)}
    </span>
  );
};
