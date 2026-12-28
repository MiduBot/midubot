import { expect, test } from "bun:test";

import { renderHook } from "@testing-library/react/pure";
import { JSDOM } from "jsdom";

import { useValidPage } from "./use-valid-page";

test("una página avanzada sin filas con resultados vuelve a la primera", () => {
  const dom = new JSDOM();
  const { window, document } = globalThis;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  try {
    let resets = 0;
    const reset = () => {
      resets += 1;
    };
    const search = renderHook(
      ({ data, hasItems }) => useValidPage(data, hasItems, reset),
      {
        initialProps: {
          data: { page: 2, total: 42 },
          hasItems: false,
        },
      }
    );
    expect(search.result.current).toBe(true);
    expect(resets).toBe(1);
    search.rerender({ data: { page: 2, total: 42 }, hasItems: false });
    expect(resets).toBe(1);
    search.rerender({ data: { page: 1, total: 42 }, hasItems: false });
    expect(search.result.current).toBe(false);
    search.rerender({ data: { page: 2, total: 42 }, hasItems: false });
    expect(resets).toBe(2);
    search.unmount();
  } finally {
    dom.window.close();
    Object.assign(globalThis, { window, document });
  }
});
