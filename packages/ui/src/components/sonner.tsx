"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner } from "sonner";
import type { ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => (
  <Sonner
    theme="dark"
    className="toaster group"
    icons={{
      success: <CircleCheckIcon className="size-4" aria-hidden="true" />,
      info: <InfoIcon className="size-4" aria-hidden="true" />,
      warning: <TriangleAlertIcon className="size-4" aria-hidden="true" />,
      error: <OctagonXIcon className="size-4" aria-hidden="true" />,
      loading: (
        <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
      ),
    }}
    style={
      {
        "--normal-bg": "var(--color-surface)",
        "--normal-border": "var(--color-border-strong)",
        "--normal-text": "var(--color-foreground)",
        "--border-radius": "var(--radius-control)",
      } as React.CSSProperties
    }
    toastOptions={{
      classNames: {
        toast: "font-sans text-meta",
        description: "text-muted-foreground",
        actionButton: "bg-primary text-primary-foreground",
        cancelButton: "bg-surface text-foreground",
      },
    }}
    {...props}
  />
);

export { Toaster };
