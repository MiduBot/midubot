import type { ReactNode } from "react";

import { useGuild } from "@/components/guild-context";
import { EmptyState, ErrorState } from "@/components/state-views";

export const GuildQueryBoundary = ({
  loadingFallback,
  errorTitle,
  isPending,
  isError,
  errorMessage,
  onRetry,
  children,
}: {
  loadingFallback: ReactNode;
  errorTitle: string;
  isPending: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  children: ReactNode;
}) => {
  const guild = useGuild();

  if (guild.isLoading) {
    return loadingFallback;
  }

  if (guild.isError) {
    return (
      <ErrorState
        title="No se pudieron cargar los servidores"
        message="Comprueba la conexión con la base de datos y vuelve a intentarlo."
        onRetry={() => {
          guild.refetch();
        }}
      />
    );
  }

  if (!guild.guildId) {
    return (
      <EmptyState
        title="Sin servidores disponibles"
        description="La base de datos todavía no contiene registros asociados a ningún servidor."
      />
    );
  }

  if (isPending) {
    return loadingFallback;
  }

  if (isError) {
    return (
      <ErrorState title={errorTitle} message={errorMessage} onRetry={onRetry} />
    );
  }

  return children;
};
