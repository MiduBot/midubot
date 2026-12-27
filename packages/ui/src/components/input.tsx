import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@midubot/ui/lib/utils";
import * as React from "react";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "rounded-control border-border-strong bg-background text-foreground ease-snappy placeholder:text-muted-foreground hover:border-muted-foreground focus:border-primary focus:ring-primary/25 disabled:bg-surface aria-invalid:border-danger sm:text-body h-11 w-full min-w-0 border px-3.5 text-base outline-hidden transition-[border-color,box-shadow] duration-150 focus:ring-3 disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}

export { Input };
