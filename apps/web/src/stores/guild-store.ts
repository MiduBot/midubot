import { create } from "zustand";
import { persist } from "zustand/middleware";

interface GuildPreferencesState {
  preferredGuildId: string | null;
  setPreferredGuildId: (guildId: string) => void;
  clearPreferredGuildId: () => void;
}

export const useGuildStore = create<GuildPreferencesState>()(
  persist(
    (set) => ({
      preferredGuildId: null,
      setPreferredGuildId: (guildId) => set({ preferredGuildId: guildId }),
      clearPreferredGuildId: () => set({ preferredGuildId: null }),
    }),
    {
      name: "midubot:guild",
      skipHydration: true,
    }
  )
);
