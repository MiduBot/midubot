import { cn } from "@midubot/ui/lib/utils";
import * as React from "react";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "rounded-control border-border-strong bg-background text-foreground ease-snappy placeholder:text-muted-foreground hover:border-muted-foreground focus:border-primary focus:ring-primary/25 disabled:bg-surface aria-invalid:border-danger sm:text-body flex min-h-24 w-full resize-y border px-3.5 py-3 text-base outline-hidden transition-[border-color,box-shadow] duration-150 focus:ring-3 disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
