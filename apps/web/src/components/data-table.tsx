import { cn } from "@midubot/ui/lib/utils";
import type { ComponentProps, ReactNode } from "react";

export const TableScroll = ({
  children,
  className,
  minWidth = "min-w-[720px]",
}: {
  children: ReactNode;
  className?: string;
  minWidth?: string;
}) => (
  <div className="panel overflow-x-auto">
    <table
      className={cn(
        "text-meta w-full border-separate border-spacing-0 text-left",
        minWidth,
        className
      )}
    >
      {children}
    </table>
  </div>
);

export const Th = ({ className, ...props }: ComponentProps<"th">) => (
  <th
    scope="col"
    className={cn(
      "border-border bg-surface-strong text-meta text-ink-muted border-b px-3 py-3.5 font-medium first:pl-5 last:pr-5",
      className
    )}
    {...props}
  />
);

export const Td = ({ className, ...props }: ComponentProps<"td">) => (
  <td
    className={cn(
      "border-border text-foreground border-b px-3 py-4 align-middle first:pl-5 last:pr-5",
      className
    )}
    {...props}
  />
);

export const TBody = ({ className, ...props }: ComponentProps<"tbody">) => (
  <tbody
    className={cn(
      "[&>tr:hover]:bg-surface-strong/60 [&>tr:focus-within]:bg-surface-strong/60 [&>tr:last-child>td]:border-b-0",
      className
    )}
    {...props}
  />
);
