import { cn } from "@midubot/ui/lib/utils";
import { useState } from "react";

import { formatDateShort, formatNumber } from "@/lib/format";
import { actionTypeBarClass, actionTypeLabel } from "@/lib/labels";

export interface DailyPoint {
  date: string;
  total: number;
  counts: Record<string, number>;
}

export interface BreakdownItem {
  actionType: string;
  total: number;
}

const actionsLabel = (count: number) =>
  `${formatNumber(count)} ${count === 1 ? "acción" : "acciones"}`;

export const ActivityChart = ({
  daily,
  breakdown,
}: {
  daily: DailyPoint[];
  breakdown: BreakdownItem[];
}) => {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selected = daily.find((day) => day.date === selectedDate);
  const total =
    selected?.total ?? daily.reduce((sum, day) => sum + day.total, 0);
  const types = breakdown.map((item) => item.actionType);
  const max = Math.max(1, ...daily.map((day) => day.total));

  return (
    <div className="@container">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-1">
        <output className="text-meta text-muted-foreground tabular-nums">
          {actionsLabel(total)}{" "}
          {selected
            ? `el ${formatDateShort(selected.date)}`
            : "en los últimos 14 días"}
        </output>
        {selected ? (
          <button
            type="button"
            className="text-micro text-primary min-h-7 hover:underline"
            onClick={() => setSelectedDate(null)}
          >
            Ver periodo completo
          </button>
        ) : null}
      </div>
      <div className="my-3 grid grid-cols-7 gap-y-2 @min-[21rem]:grid-cols-[repeat(14,minmax(0,1fr))]">
        {daily.map((day) => {
          const active = day === selected;
          return (
            <button
              key={day.date}
              type="button"
              title={`${formatDateShort(day.date)}: ${actionsLabel(day.total)}`}
              aria-pressed={active}
              onClick={() => setSelectedDate(active ? null : day.date)}
              className="text-micro text-muted-foreground hover:bg-surface-strong aria-pressed:bg-ink-raised aria-pressed:text-foreground flex min-w-0 flex-col items-center gap-1 rounded-lg py-1 tabular-nums"
            >
              <span className="flex h-18 w-full flex-col items-center justify-end @min-[21rem]:h-32">
                <span className="mb-1 max-w-full shrink-0 truncate">
                  {formatNumber(day.total)}
                </span>
                <span
                  aria-hidden="true"
                  className="activity-bar bg-border-strong flex w-2/3 max-w-8 shrink-0 flex-col-reverse overflow-hidden rounded-t-sm"
                  style={{
                    height: day.total
                      ? `calc((100% - 1.5rem) * ${day.total / max})`
                      : 2,
                  }}
                >
                  {types.map((type) => (
                    <span
                      key={type}
                      className={actionTypeBarClass(type)}
                      style={{ flexGrow: day.counts[type] ?? 0 }}
                    />
                  ))}
                </span>
              </span>
              <span className="sr-only">
                {day.total === 1 ? "acción" : "acciones"} el
              </span>
              <span className="sr-only @min-[36rem]:not-sr-only">
                {formatDateShort(day.date)}
              </span>
              <span aria-hidden="true" className="@min-[36rem]:hidden">
                {day.date.slice(-2)}
              </span>
            </button>
          );
        })}
      </div>
      <ul
        className="flex flex-wrap gap-x-5 gap-y-1.5"
        aria-label="Tipos de acción"
      >
        {breakdown.map(({ actionType, total: count }) => (
          <li
            key={actionType}
            className="text-micro text-muted-foreground flex items-center gap-2"
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-2.5 rounded-xs",
                actionTypeBarClass(actionType)
              )}
            />
            {actionTypeLabel(actionType)}
            <span className="text-foreground font-medium tabular-nums">
              {formatNumber(
                selected ? (selected.counts[actionType] ?? 0) : count
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className="sr-only">
        <table>
          <caption>
            Acciones de moderación por día y tipo en los últimos 14 días
          </caption>
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              {types.map((type) => (
                <th key={type} scope="col">
                  {actionTypeLabel(type)}
                </th>
              ))}
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {daily.map((day) => (
              <tr key={day.date}>
                <th scope="row">{day.date}</th>
                {types.map((type) => (
                  <td key={type}>{day.counts[type] ?? 0}</td>
                ))}
                <td>{day.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
