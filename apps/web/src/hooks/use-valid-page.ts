import { useEffect } from "react";

export const useValidPage = (
  data: { page: number; total: number } | undefined,
  hasItems: boolean,
  resetPage: () => void
) => {
  const invalid = Boolean(data && data.page > 1 && data.total > 0 && !hasItems);

  useEffect(() => {
    if (invalid) {
      resetPage();
    }
  }, [invalid, resetPage]);

  return invalid;
};
