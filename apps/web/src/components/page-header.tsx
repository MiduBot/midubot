import { Heading } from "@midubot/ui/components/ui/heading";
import { Text } from "@midubot/ui/components/ui/text";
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
      <Heading level={1}>{title}</Heading>
      {description ? (
        <Text className="mt-1 max-w-[67ch] text-pretty">{description}</Text>
      ) : null}
      {meta ? (
        <div className="text-muted-foreground mt-1.5 text-sm wrap-anywhere tabular-nums">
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
      <Heading level={2}>{title}</Heading>
      {description ? (
        <Text className="mt-1 text-pretty">{description}</Text>
      ) : null}
    </div>
    {aside ? <div className="shrink-0">{aside}</div> : null}
  </div>
);
