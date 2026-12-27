import { Button } from "@midubot/ui/components/button";
import { Input } from "@midubot/ui/components/input";
import { cn } from "@midubot/ui/lib/utils";
import { CheckIcon, CopyIcon, SearchIcon } from "lucide-react";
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
  <div className="relative w-full sm:w-76">
    <label htmlFor={id} className="sr-only">
      {label}
    </label>
    <SearchIcon
      aria-hidden="true"
      size={16}
      strokeWidth={1.75}
      className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
    />
    <Input
      id={id}
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="bg-surface pl-10"
      autoComplete="off"
      spellCheck={false}
    />
  </div>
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
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      className={cn("text-muted-foreground hover:text-foreground", className)}
      onClick={() => {
        void handleCopy();
      }}
    >
      {copied ? (
        <CheckIcon aria-hidden="true" strokeWidth={1.75} />
      ) : (
        <CopyIcon aria-hidden="true" strokeWidth={1.75} />
      )}
    </Button>
  );
};
