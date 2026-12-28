import { useEffect, useState } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";

export const useUrlSearch = (
  urlValue: string,
  onCommit: (nextValue: string) => void,
  delayMs = 200
) => {
  const [syncedUrl, setSyncedUrl] = useState(urlValue);
  const [inputValue, setInputValue] = useState(urlValue);
  if (syncedUrl !== urlValue) {
    setSyncedUrl(urlValue);
    setInputValue(urlValue);
  }
  const term = inputValue.trim();
  const debouncedValue = useDebouncedValue(term, delayMs);

  useEffect(() => {
    if (debouncedValue !== term || debouncedValue === urlValue) {
      return;
    }
    onCommit(debouncedValue);
  }, [debouncedValue, term, urlValue, onCommit]);

  const clearSearch = () => {
    setInputValue("");
    onCommit("");
  };

  return { inputValue, setInputValue, clearSearch };
};
