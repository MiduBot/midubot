import {
  ToggleGroup,
  ToggleGroupItem,
} from "@midubot/ui/components/ui/toggle-group";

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
  <ToggleGroup
    aria-label={label}
    selectionMode="single"
    size="sm"
    selectedKeys={new Set([value])}
    onSelectionChange={(keys) => {
      const [next] = [...keys];
      if (typeof next === "string") {
        onChange(next as T);
      }
    }}
    className="bg-muted/50 max-w-full flex-wrap"
  >
    {options.map((option) => (
      <ToggleGroupItem key={option.value} id={option.value} className="gap-1.5">
        <span>{option.label}</span>
        {option.count === undefined ? null : (
          <span className="text-xs tabular-nums opacity-80">
            {formatNumber(option.count)}
          </span>
        )}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);
