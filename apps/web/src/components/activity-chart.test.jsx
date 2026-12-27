import { expect, test } from "bun:test";

import { chartBarProps, toChartData } from "./activity-chart";

test("rellena en cero los tipos ausentes y conserva todas las fechas", () => {
  const rows = toChartData(
    [
      { date: "2026-12-21", total: 3, counts: { image_duplicate: 3 } },
      { date: "2026-12-22", total: 0, counts: {} },
    ],
    [
      { actionType: "image_duplicate", total: 3 },
      { actionType: "puff", total: 0 },
    ]
  );

  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({
    date: "2026-12-21",
    label: "21/12",
    image_duplicate: 3,
    puff: 0,
  });
  expect(rows[1]).toMatchObject({
    date: "2026-12-22",
    label: "22/12",
    image_duplicate: 0,
    puff: 0,
  });
});

test("desactiva la animación del gráfico para respetar movimiento reducido", () => {
  expect(chartBarProps.isAnimationActive).toBe(false);
});
