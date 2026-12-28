import { useIsMobile } from "@midubot/ui/hooks/use-mobile";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
  image_duplicate: "var(--chart-image)",
  link_newcomer: "var(--chart-newcomer)",
  puff: "var(--chart-puff)",
  report_quorum: "var(--chart-report)",
  link_cooldown: "var(--chart-cooldown)",
  line_filter: "var(--chart-line)",
};

export const chartBarProps = { isAnimationActive: false } as const;

const actionColor = (type: string): string =>
  actionColors[type] ?? "var(--color-muted)";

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

  return (
    <div className="flex flex-1 flex-col">
      <div className="mb-2 flex min-h-5 flex-wrap items-center justify-between gap-1">
        <output className="text-muted text-sm tabular-nums">
          {actionsLabel(total)} en los últimos 14 días
        </output>
      </div>
      <ResponsiveContainer width="100%" height={isMobile ? 196 : 208}>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
          <CartesianGrid stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={isMobile ? "preserveStartEnd" : 0}
            tick={{ fill: "var(--color-muted)", fontSize: 11 }}
          />
          <YAxis hide />
          <Tooltip
            cursor={{ fill: "var(--color-default)" }}
            formatter={(value) => formatNumber(Number(value))}
            contentStyle={{
              backgroundColor: "var(--color-overlay)",
              borderColor: "var(--control-border)",
              borderRadius: "var(--radius-lg)",
              color: "var(--color-overlay-foreground)",
            }}
            labelStyle={{ color: "var(--color-muted)" }}
          />
          {types.map((type) => (
            <Bar
              key={type}
              dataKey={type}
              name={actionTypeLabel(type)}
              stackId="actions"
              fill={actionColor(type)}
              {...chartBarProps}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <ul
        aria-label="Tipos de acción"
        className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 lg:flex lg:flex-wrap lg:gap-x-5"
      >
        {types.map((type) => (
          <li
            key={type}
            className="text-muted flex items-center gap-2 text-xs leading-4"
          >
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: actionColor(type) }}
            />
            {actionTypeLabel(type)}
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
