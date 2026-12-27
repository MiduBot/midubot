import { Badge } from "@midubot/ui/components/ui/badge";
import {
  DescriptionDetails,
  DescriptionList,
  DescriptionTerm,
} from "@midubot/ui/components/ui/description-list";
import type { ReactNode } from "react";

import { CopyButton } from "@/components/search-field";

export const IdValue = ({ value, label }: { value: string; label: string }) => (
  <span className="inline-flex max-w-full items-center gap-1">
    <span translate="no" className="font-mono text-xs break-all">
      {value}
    </span>
    <CopyButton value={value} label={label} className="-my-1 shrink-0" />
  </span>
);

export const IdChip = ({ value, label }: { value: string; label?: string }) => (
  <Badge
    intent="secondary"
    isCircle={false}
    translate="no"
    className="max-w-full rounded-md px-2 py-1 font-mono text-xs break-all"
    title={label ? `${label}: ${value}` : value}
  >
    {value}
  </Badge>
);

export const IdList = ({
  values,
  emptyLabel = "Ninguno",
}: {
  values: string[];
  emptyLabel?: string;
}) => {
  if (values.length === 0) {
    return <span className="text-muted-foreground">{emptyLabel}</span>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {values.map((value) => (
        <IdChip key={value} value={value} />
      ))}
    </div>
  );
};

export const TypedIdList = ({
  values,
  typeLabels,
  emptyLabel = "Ninguno",
}: {
  values: { targetId: string; targetType: string }[];
  typeLabels: Record<string, string>;
  emptyLabel?: string;
}) => {
  if (values.length === 0) {
    return <span className="text-muted-foreground">{emptyLabel}</span>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {values.map((item) => (
        <Badge
          key={`${item.targetType}-${item.targetId}`}
          intent="secondary"
          isCircle={false}
          className="max-w-full gap-2 rounded-md px-2 py-1 font-mono text-xs break-all"
        >
          <span className="text-muted-foreground">
            {typeLabels[item.targetType] ?? item.targetType}
          </span>
          <span translate="no">{item.targetId}</span>
        </Badge>
      ))}
    </div>
  );
};

export const BoolLabel = ({
  value,
  on = "Activado",
  off = "Desactivado",
}: {
  value: boolean;
  on?: string;
  off?: string;
}) => (
  <span className="inline-flex items-center gap-2">
    <span
      aria-hidden="true"
      className={
        value
          ? "bg-success size-2 rounded-full"
          : "bg-muted-foreground/50 size-2 rounded-full"
      }
    />
    <span className="text-foreground">{value ? on : off}</span>
  </span>
);

export const DefinitionList = ({
  items,
  className,
}: {
  items: { label: string; value: ReactNode }[];
  className?: string;
}) => (
  <DescriptionList className={className}>
    {items.map((item, index) => (
      <div key={`${item.label}-${index}`} className="contents">
        <DescriptionTerm>{item.label}</DescriptionTerm>
        <DescriptionDetails className="min-w-0 wrap-anywhere">
          {item.value}
        </DescriptionDetails>
      </div>
    ))}
  </DescriptionList>
);
