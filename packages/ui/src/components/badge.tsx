import { cn } from "@midubot/ui/lib/utils";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

const badgeVariants = cva(
  "text-micro inline-flex max-w-full items-center gap-1.5 rounded-lg px-2 py-0.5 font-medium wrap-anywhere",
  {
    variants: {
      tone: {
        neutral: "bg-surface-strong text-ink-muted",
        ink: "bg-ink-raised text-primary-hover",
        flame: "bg-accent-soft text-accent-strong",
        danger: "bg-danger-soft text-danger",
        success: "bg-success-soft text-success",
        warning: "bg-warning-soft text-warning",
        info: "bg-info-soft text-info",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  }
);

function Badge({
  className,
  tone = "neutral",
  marker = true,
  children,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    marker?: boolean;
  }) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ tone, className }))}
      {...props}
    >
      {marker ? (
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full bg-current"
        />
      ) : null}
      {children}
    </span>
  );
}

export { Badge, badgeVariants };
