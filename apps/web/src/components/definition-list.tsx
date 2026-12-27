import type { ReactNode } from "react";

import { CopyButton } from "@/components/search-field";

export const IdValue = ({ value, label }: { value: string; label: string }) => (
  <span className="inline-flex max-w-full items-center gap-1">
    <span translate="no" className="text-micro font-mono break-all">
      {value}
    </span>
    <CopyButton value={value} label={label} className="-my-2 shrink-0" />
  </span>
);

export const IdChip = ({ value, label }: { value: string; label?: string }) => (
  <span
    translate="no"
    className="bg-ink text-micro text-ink-muted inline-flex max-w-full items-center rounded-md px-2 py-1 font-mono break-all"
    title={label ? `${label}: ${value}` : value}
  >
    {value}
  </span>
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
        <span
          key={`${item.targetType}-${item.targetId}`}
          className="bg-ink text-micro text-foreground inline-flex max-w-full items-center gap-2 rounded-md px-2 py-1 font-mono break-all"
        >
          <span className="text-muted-foreground">
            {typeLabels[item.targetType] ?? item.targetType}
          </span>
          <span translate="no">{item.targetId}</span>
        </span>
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
          : "bg-border-strong size-2 rounded-full"
      }
    />
    <span className="text-foreground">{value ? on : off}</span>
  </span>
);

export const DefinitionList = ({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) => (
  <dl className="divide-border @container divide-y">
    {items.map((item, index) => (
      <div
        key={`${item.label}-${index}`}
        className="grid gap-1 py-3 last:pb-0 @min-[24rem]:grid-cols-[minmax(8rem,32%)_1fr] @min-[24rem]:gap-4"
      >
        <dt className="text-meta text-muted-foreground">{item.label}</dt>
        <dd className="text-meta text-foreground min-w-0 wrap-anywhere">
          {item.value}
        </dd>
      </div>
    ))}
  </dl>
);
