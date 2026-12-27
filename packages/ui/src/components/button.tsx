import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cn } from "@midubot/ui/lib/utils";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  "group/button rounded-control text-meta ease-snappy inline-flex shrink-0 items-center justify-center gap-2 border border-transparent font-semibold whitespace-nowrap transition-colors duration-150 select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover inset-ring inset-ring-white/20",
        outline:
          "border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-strong",
        ghost: "text-primary hover:bg-ink-raised hover:text-primary-hover",
        destructive:
          "text-danger hover:bg-danger-soft aria-expanded:bg-danger-soft",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-3.5 pointer-coarse:min-h-10",
        default: "h-10 px-4 pointer-coarse:min-h-11",
        lg: "text-body h-12 px-5",
        icon: "size-9 pointer-coarse:size-11",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
