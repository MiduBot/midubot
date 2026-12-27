import { Badge } from "@midubot/ui/components/ui/badge";
import type { BadgeProps } from "@midubot/ui/components/ui/badge";

import type { Tone } from "@/lib/labels";

const toneIntent: Record<Tone, NonNullable<BadgeProps["intent"]>> = {
  neutral: "secondary",
  ink: "primary",
  flame: "warning",
  danger: "danger",
  success: "success",
  warning: "warning",
  info: "info",
};

export const ToneBadge = ({
  tone,
  ...props
}: Omit<BadgeProps, "intent"> & { tone: Tone }) => (
  <Badge intent={toneIntent[tone]} {...props} />
);
