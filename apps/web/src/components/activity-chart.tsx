import { BarChart } from "@midubot/ui/components/ui/bar-chart";
import type { ChartConfig } from "@midubot/ui/components/ui/chart";
import { useIsMobile } from "@midubot/ui/hooks/use-mobile";

import { formatDateShort, formatNumber } from "@/lib/format";
import { actionTypeLabel } from "@/lib/labels";

export interface DailyPoint {
  date: string;
  total: number;
  counts: Record<string, number>;
}

export interface BreakdownItem {
  actionType: string;
  total: number;
}

export type ChartRow = Record<string, string | number>;

const actionsLabel = (count: number) =>
  `${formatNumber(count)} ${count === 1 ? "acción" : "acciones"}`;

const actionColors: Record<string, string> = {
  image_duplicate: "var(--chart-1)",
  link_newcomer: "var(--success)",
  puff: "var(--chart-4)",
  report_quorum: "var(--info-subtle-foreground)",
  link_cooldown: "var(--warning)",
  line_filter: "var(--danger)",
};

export const chartBarProps = { isAnimationActive: false };

const actionColor = (type: string): string =>
  actionColors[type] ?? "var(--chart-5)";

const collectTypes = (
  daily: DailyPoint[],
  breakdown: BreakdownItem[]
): string[] => [
  ...new Set([
    ...breakdown.map((item) => item.actionType),
    ...daily.flatMap((day) => Object.keys(day.counts)),
  ]),
];

export const toChartData = (
  daily: DailyPoint[],
  breakdown: BreakdownItem[]
): ChartRow[] => {
  const types = collectTypes(daily, breakdown);
  return daily.map((day) => {
    const row: ChartRow = {
      date: day.date,
      label: formatDateShort(day.date),
    };
    for (const type of types) {
      row[type] = day.counts[type] ?? 0;
    }
    return row;
  });
};

export const ActivityChart = ({
  daily,
  breakdown,
}: {
  daily: DailyPoint[];
  breakdown: BreakdownItem[];
}) => {
  const isMobile = useIsMobile();
  const total = daily.reduce((sum, day) => sum + day.total, 0);
  const types = collectTypes(daily, breakdown);
  const data = toChartData(daily, breakdown);
  const config: ChartConfig = Object.fromEntries(
    types.map((type) => [
      type,
      { label: actionTypeLabel(type), color: actionColor(type) },
    ])
  );

  return (
    <div>
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-1">
        <output className="text-muted-foreground text-sm tabular-nums">
          {actionsLabel(total)} en los últimos 14 días
        </output>
      </div>
      <BarChart
        data={data}
        dataKey="label"
        type="stacked"
        config={config}
        containerHeight={isMobile ? 220 : 320}
        displayEdgeLabelsOnly={isMobile}
        valueFormatter={formatNumber}
        barProps={chartBarProps}
        className="mt-2"
      />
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
