const pad = (value: number) => String(value).padStart(2, "0");

const NUMBER_FORMATTER = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 0,
  useGrouping: true,
});

export const formatNumber = (value: number): string =>
  NUMBER_FORMATTER.format(Math.round(value));

export const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
};

export const formatDateShort = (dateKey: string): string => {
  const [, month, day] = dateKey.split("-");
  return month && day ? `${day}/${month}` : dateKey;
};

export const formatDimensions = (
  width: number | null | undefined,
  height: number | null | undefined
): string => (width && height ? `${width}×${height}` : "—");

export const formatPercent = (value: number): string =>
  `${Math.round(value * 100)}%`;

export const formatLatency = (ms: number): string =>
  ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`;

export const formatDurationMs = (ms: number): string => {
  const seconds = Math.round(ms / 1000);
  if (seconds >= 86_400) {
    const days = Math.round(seconds / 86_400);
    return `${days} ${days === 1 ? "día" : "días"}`;
  }
  if (seconds >= 3600) {
    const hours = Math.round(seconds / 3600);
    return `${hours} ${hours === 1 ? "hora" : "horas"}`;
  }
  if (seconds >= 60) {
    return `${Math.round(seconds / 60)} min`;
  }
  return `${seconds} s`;
};

export const shortId = (
  id: string | null | undefined,
  head = 6,
  tail = 4
): string => {
  if (!id) {
    return "—";
  }
  if (id.length <= head + tail + 1) {
    return id;
  }
  return `${id.slice(0, head)}…${id.slice(-tail)}`;
};

export const formatJson = (value: string | null | undefined): string => {
  if (!value) {
    return "—";
  }
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
};

export const initials = (name: string): string => {
  const parts = name.trim().split(/\s+/u).filter(Boolean);
  const [first = "", second = ""] = parts;
  if (!first) {
    return "?";
  }
  if (!second) {
    return first.slice(0, 2).toUpperCase();
  }
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
};
