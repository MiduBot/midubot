import { cn } from "@midubot/ui/lib/utils";

import { formatNumber } from "@/lib/format";

export const SegmentControl = <T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
}) => (
  <fieldset className="bg-ink inline-flex max-w-full min-w-0 flex-wrap gap-1 rounded-2xl p-1">
    <legend className="sr-only">{label}</legend>
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(option.value)}
          className={cn(
            "text-meta ease-snappy rounded-control inline-flex min-h-9 items-center gap-1.5 px-2 py-1 font-medium transition-colors duration-150 sm:px-3",
            active
              ? "bg-ink-raised text-primary-hover inset-ring-primary/40 inset-ring"
              : "text-muted-foreground hover:bg-surface-strong hover:text-foreground"
          )}
        >
          <span>{option.label}</span>
          {option.count === undefined ? null : (
            <span className="text-micro tabular-nums">
              {formatNumber(option.count)}
            </span>
          )}
        </button>
      );
    })}
  </fieldset>
);
