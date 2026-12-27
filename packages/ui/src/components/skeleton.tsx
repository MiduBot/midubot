import { cn } from "@midubot/ui/lib/utils";
import * as React from "react";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "rounded-control bg-surface-strong animate-pulse",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
