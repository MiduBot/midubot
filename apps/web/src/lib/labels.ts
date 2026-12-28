export type Tone =
  | "neutral"
  | "ink"
  | "flame"
  | "danger"
  | "success"
  | "warning"
  | "info";

export const ACTION_TYPE_LABELS: Record<string, string> = {
  image_duplicate: "Imagen duplicada",
  link_newcomer: "Enlace de recién llegado",
  puff: "Puff",
  report_quorum: "Reporte comunitario",
  link_cooldown: "Cooldown de enlaces",
  line_filter: "Filtro de líneas",
};

export const actionTypeLabel = (type: string): string =>
  ACTION_TYPE_LABELS[type] ?? type;

export type ChipColor = "default" | "accent" | "success" | "warning" | "danger";

const TONE_COLORS: Record<Tone, ChipColor> = {
  neutral: "default",
  ink: "accent",
  flame: "warning",
  danger: "danger",
  success: "success",
  warning: "warning",
  info: "accent",
};

export const toneColor = (tone: Tone): ChipColor => TONE_COLORS[tone];

const actionStyles: Record<string, { tone: Tone; bar: string }> = {
  image_duplicate: { tone: "ink", bar: "bg-accent" },
  link_newcomer: { tone: "success", bar: "bg-success" },
  puff: { tone: "flame", bar: "bg-warning" },
  report_quorum: { tone: "info", bar: "bg-accent-soft-foreground" },
  link_cooldown: { tone: "warning", bar: "bg-warning" },
  line_filter: { tone: "danger", bar: "bg-danger" },
};

export const actionTypeTone = (type: string): Tone =>
  actionStyles[type]?.tone ?? "neutral";

export const actionTypeBarClass = (type: string): string =>
  actionStyles[type]?.bar ?? "bg-muted";

export const CASE_LABELS: Record<string, { label: string; tone: Tone }> = {
  malicious: { label: "Malicioso", tone: "danger" },
  selfpromo: { label: "Autopromoción", tone: "warning" },
  allow: { label: "Permitido", tone: "success" },
  block: { label: "Bloqueado", tone: "danger" },
  unknown: { label: "Sin clasificar", tone: "neutral" },
};

export const caseLabel = (label: string) =>
  CASE_LABELS[label] ?? { label, tone: "neutral" as Tone };

export const SOURCE_LABELS: Record<string, string> = {
  "ai-mod": "Moderación IA",
  "job-guard": "Job guard",
};

export const RESOLUTION_LABELS: Record<string, string> = {
  confirm: "Confirmado",
  correct: "Corregido",
};

export const resolutionInfo = (item: {
  resolved: boolean;
  resolvedAction: string | null;
}): { label: string; tone: Tone } => {
  if (!item.resolved) {
    return { label: "Pendiente", tone: "neutral" };
  }
  if (item.resolvedAction === "confirm") {
    return { label: "Confirmado", tone: "success" };
  }
  if (item.resolvedAction === "correct") {
    return { label: "Corregido", tone: "info" };
  }
  return {
    label: item.resolvedAction
      ? (RESOLUTION_LABELS[item.resolvedAction] ?? item.resolvedAction)
      : "Resuelto",
    tone: "success",
  };
};

export const FEATURE_LABELS: Record<string, string> = {
  "ai-mod": "Moderación IA",
  "job-guard": "Job guard",
};

export const MODE_LABELS: Record<string, string> = {
  shadow: "Shadow",
  assisted: "Asistida",
  autonomous: "Autónoma",
};

export const MODE_DESCRIPTIONS: Record<string, string> = {
  shadow: "Observa y registra sin actuar.",
  assisted: "Propone acciones para revisión humana.",
  autonomous: "Aplica sanciones automáticamente.",
};

export const CHAT_MODE_LABELS: Record<string, string> = {
  ambient: "Ambiente",
  mentions: "Menciones",
};

export const WHITELIST_TYPE_LABELS: Record<string, string> = {
  role: "Rol",
  member: "Miembro",
  permission: "Permiso",
  special: "Especial",
};

export const TARGET_TYPE_LABELS: Record<string, string> = {
  channel: "Canal",
  category: "Categoría",
  user: "Usuario",
  role: "Rol",
};

export const COOLDOWN_MODE_LABELS: Record<string, string> = {
  same: "Mismo enlace",
  any: "Cualquier enlace",
};

export const LANGUAGE_LABELS: Record<string, string> = {
  es: "Español",
  en: "Inglés",
};

export const caseActionText = (item: {
  actionTaken: string | null;
  deleted: boolean | null;
}): string => {
  if (item.actionTaken) {
    return item.actionTaken;
  }
  if (item.deleted) {
    return "Mensaje eliminado";
  }
  return "Solo alerta (revisar)";
};
