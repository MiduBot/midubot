import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "@midubot/ui/lib/utils";
import { XIcon } from "lucide-react";
import * as React from "react";

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogContent({
  className,
  children,
  variant = "center",
  ...props
}: DialogPrimitive.Popup.Props & { variant?: "center" | "left" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop
        data-slot="dialog-backdrop"
        className="bg-overlay ease-snappy fixed inset-0 z-50 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
      />
      <DialogPrimitive.Popup
        data-slot="dialog-popup"
        className={cn(
          variant === "center"
            ? "panel shadow-popup text-foreground ease-snappy fixed top-1/2 left-1/2 z-50 flex max-h-[min(90dvh,880px)] w-[calc(100vw-24px)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden transition-[opacity,scale] duration-200 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0"
            : "panel shadow-popup ease-snappy fixed inset-y-2 left-2 z-50 flex w-[min(320px,90vw)] flex-col overflow-hidden transition-[translate] duration-200 data-[ending-style]:-translate-x-[105%] data-[starting-style]:-translate-x-[105%]",
          className
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "border-border bg-ink flex shrink-0 items-start justify-between gap-4 border-b border-dashed p-5 pr-16 sm:pl-6",
        className
      )}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-heading text-foreground font-semibold", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-meta text-muted-foreground mt-1", className)}
      {...props}
    />
  );
}

function DialogCloseButton({
  className,
  ...props
}: DialogPrimitive.Close.Props) {
  return (
    <DialogPrimitive.Close
      data-slot="dialog-close-button"
      className={cn(
        "text-muted-foreground bg-surface-strong ease-snappy hover:bg-ink-raised hover:text-foreground absolute top-4 right-4 inline-flex size-9 items-center justify-center rounded-full transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      <XIcon aria-hidden="true" size={16} strokeWidth={1.75} />
      <span className="sr-only">Cerrar</span>
    </DialogPrimitive.Close>
  );
}

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 wrap-anywhere sm:p-6",
        className
      )}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "border-border flex shrink-0 flex-wrap items-center justify-end gap-2 border-t p-4",
        className
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogCloseButton,
  DialogBody,
  DialogFooter,
};
