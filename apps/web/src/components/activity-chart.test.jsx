import { expect, test } from "bun:test";

import { fireEvent, render } from "@testing-library/react/pure";
import { JSDOM } from "jsdom";

import { ActivityChart } from "./activity-chart";

test("seleccionar un día sin acciones muestra cero y permite volver al total", () => {
  const dom = new JSDOM();
  const { window, document } = globalThis;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  try {
    const chart = render(
      <ActivityChart
        daily={[
          { date: "2026-12-21", total: 3, counts: { image_duplicate: 3 } },
          { date: "2026-12-22", total: 0, counts: {} },
        ]}
        breakdown={[{ actionType: "image_duplicate", total: 3 }]}
      />
    );
    const day = chart.queryByRole("button", { name: /22\/12/u });
    expect(day).not.toBeNull();
    fireEvent.click(day);
    expect(chart.getByRole("status").textContent).toContain("0 acciones");
    expect(day.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(day);
    expect(chart.getByRole("status").textContent).toContain("3 acciones");
    expect(day.getAttribute("aria-pressed")).toBe("false");
    chart.unmount();
  } finally {
    dom.window.close();
    Object.assign(globalThis, { window, document });
  }
});
