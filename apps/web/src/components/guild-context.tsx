import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from "react";
import type { ReactNode } from "react";

import { useGuildStore } from "@/stores/guild-store";
import { orpc } from "@/utils/orpc";

export interface GuildItem {
  guildId: string;
  images: number;
  actions: number;
  cases: number;
  pendingCases: number;
  configured: boolean;
}

interface GuildContextValue {
  guilds: GuildItem[];
  guildId: string | null;
  setGuildId: (guildId: string) => void;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
}

const EMPTY_GUILDS: GuildItem[] = [];

const GuildContext = createContext<GuildContextValue | null>(null);

export const GuildProvider = ({ children }: { children: ReactNode }) => {
  const query = useQuery({
    ...orpc.guilds.list.queryOptions(),
    staleTime: 60_000,
  });
  const preferred = useGuildStore((state) => state.preferredGuildId);
  const setPreferred = useGuildStore((state) => state.setPreferredGuildId);

  useEffect(() => {
    void useGuildStore.persist.rehydrate();
  }, []);

  const guilds = query.data?.items ?? EMPTY_GUILDS;
  const guildId =
    preferred && guilds.some((item) => item.guildId === preferred)
      ? preferred
      : (guilds[0]?.guildId ?? null);

  const setGuildId = useCallback(
    (nextGuildId: string) => {
      setPreferred(nextGuildId);
    },
    [setPreferred]
  );

  const { isPending: isLoading, isError, refetch: queryRefetch } = query;
  const refetch = useCallback(() => {
    void queryRefetch();
  }, [queryRefetch]);

  const value = useMemo<GuildContextValue>(
    () => ({
      guilds,
      guildId,
      setGuildId,
      isLoading,
      isError,
      refetch,
    }),
    [guilds, guildId, setGuildId, isLoading, isError, refetch]
  );

  return (
    <GuildContext.Provider value={value}>{children}</GuildContext.Provider>
  );
};

export const useGuild = (): GuildContextValue => {
  const context = useContext(GuildContext);
  if (!context) {
    throw new Error("useGuild debe usarse dentro de GuildProvider");
  }
  return context;
};
