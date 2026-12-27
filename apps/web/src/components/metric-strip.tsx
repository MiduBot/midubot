export interface MetricItem {
  label: string;
  value: string;
  hint: string;
}

export const MetricStrip = ({ items }: { items: MetricItem[] }) => (
  <dl className="panel divide-border flex flex-col divide-y px-6">
    {items.map((item) => (
      <div
        key={item.label}
        className="grid min-w-0 flex-1 grid-cols-[1fr_auto] content-center gap-x-3 gap-y-1 py-5"
      >
        <dt className="font-semibold">{item.label}</dt>
        <dd className="text-metric text-primary-hover row-span-2 self-center font-semibold tracking-tight tabular-nums">
          {item.value}
        </dd>
        <dd className="text-meta text-muted-foreground text-pretty">
          {item.hint}
        </dd>
      </div>
    ))}
  </dl>
);
