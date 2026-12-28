import { Alert, Button, EmptyState, Typography } from "@heroui/react";
import type { ReactNode } from "react";

import { useGuild } from "@/components/guild-context";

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
      <Alert status="danger" role="alert">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>No se pudieron cargar los servidores</Alert.Title>
          <Alert.Description>
            Comprueba la conexión con la base de datos y vuelve a intentarlo.
          </Alert.Description>
          <Button
            size="sm"
            variant="outline"
            className="mt-2 w-fit"
            onPress={() => {
              guild.refetch();
            }}
          >
            Reintentar
          </Button>
        </Alert.Content>
      </Alert>
    );
  }

  if (!guild.guildId) {
    return (
      <EmptyState className="border-border flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center">
        <Typography.Heading level={2} className="text-base">
          Sin servidores disponibles
        </Typography.Heading>
        <Typography type="body-sm" color="muted">
          La base de datos todavía no contiene registros asociados a ningún
          servidor.
        </Typography>
      </EmptyState>
    );
  }

  if (isPending) {
    return loadingFallback;
  }

  if (isError) {
    return (
      <Alert status="danger" role="alert">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>{errorTitle}</Alert.Title>
          <Alert.Description>
            {errorMessage ??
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
  }

  return children;
};
