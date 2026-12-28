import { CheckIcon, DocumentDuplicateIcon } from "@heroicons/react/24/outline";
import { Button } from "@heroui/react";
import { cn } from "@midubot/ui/lib/utils";
import { useEffect, useRef, useState } from "react";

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
      size="sm"
      isIconOnly
      aria-label={label}
      className={cn("text-muted size-8 shrink-0", className)}
      onPress={() => {
        void handleCopy();
      }}
    >
      {copied ? (
        <CheckIcon aria-hidden="true" className="size-4" />
      ) : (
        <DocumentDuplicateIcon aria-hidden="true" className="size-4" />
      )}
    </Button>
  );
};
