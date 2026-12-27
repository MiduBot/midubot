import type { ReactNode } from "react";

export const PageHeader = ({
  title,
  description,
  meta,
  actions,
}: {
  title: string;
  description?: string;
  meta?: ReactNode;
  actions?: ReactNode;
}) => (
  <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
    <div className="min-w-0">
      <h1 className="sm:text-title text-[1.625rem] leading-tight font-bold">
        {title}
      </h1>
      {description ? (
        <p className="text-muted-foreground mt-1.5 max-w-[67ch] text-pretty">
          {description}
        </p>
      ) : null}
      {meta ? (
        <div className="text-meta text-ink-muted mt-1.5 wrap-anywhere tabular-nums">
          {meta}
        </div>
      ) : null}
    </div>
    {actions ? (
      <div className="flex max-w-full items-center gap-2 has-[input]:w-full sm:has-[input]:w-auto">
        {actions}
      </div>
    ) : null}
  </header>
);

export const SectionHeader = ({
  title,
  description,
  aside,
}: {
  title: string;
  description?: string;
  aside?: ReactNode;
}) => (
  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
    <div className="min-w-0">
      <h2 className="text-heading font-semibold">{title}</h2>
      {description ? (
        <p className="text-meta text-muted-foreground mt-1 text-pretty">
          {description}
        </p>
      ) : null}
    </div>
    {aside ? <div className="shrink-0">{aside}</div> : null}
  </div>
);
