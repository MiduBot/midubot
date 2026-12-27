import { CheckIcon, DocumentDuplicateIcon } from "@heroicons/react/24/outline";
import { Button } from "@midubot/ui/components/ui/button";
import {
  SearchField as IntentSearchField,
  SearchInput,
} from "@midubot/ui/components/ui/search-field";
import { cn } from "@midubot/ui/lib/utils";
import { useEffect, useRef, useState } from "react";

export const SearchField = ({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) => (
  <IntentSearchField
    aria-label={label}
    value={value}
    onChange={onChange}
    className="w-full sm:w-76 sm:max-w-full"
  >
    <SearchInput
      id={id}
      placeholder={placeholder}
      autoComplete="off"
      spellCheck={false}
    />
  </IntentSearchField>
);

export const CopyButton = ({
  value,
  label = "Copiar",
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    },
    []
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 1500);
    } catch {
      // Clipboard access can be denied; the value stays selectable in place.
    }
  };

  return (
    <Button
      intent="plain"
      size="sq-sm"
      aria-label={label}
      className={cn("text-muted-foreground shrink-0", className)}
      onPress={() => {
        void handleCopy();
      }}
    >
      {copied ? (
        <CheckIcon aria-hidden="true" />
      ) : (
        <DocumentDuplicateIcon aria-hidden="true" />
      )}
    </Button>
  );
};
