import { expect, test } from "bun:test";

import { act, renderHook } from "@testing-library/react/pure";
import { JSDOM } from "jsdom";

import { useUrlSearch } from "./use-url-search";

test("limpiar la búsqueda no vuelve a guardar el término anterior en la URL", () => {
  const dom = new JSDOM();
  const { window, document } = globalThis;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  try {
    const commits = [];
    const onCommit = (value) => commits.push(value);
    const search = renderHook((q) => useUrlSearch(q, onCommit), {
      initialProps: "anterior",
    });
    act(() => search.result.current.clearSearch());
    search.rerender("");
    expect(search.result.current.inputValue).toBe("");
    expect(commits).toEqual([""]);
    search.unmount();
  } finally {
    dom.window.close();
    Object.assign(globalThis, { window, document });
  }
});

test("volver atrás descarta el borrador y muestra el término de la URL", () => {
  const dom = new JSDOM();
  const { window, document } = globalThis;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  try {
    const commits = [];
    const onCommit = (value) => commits.push(value);
    const search = renderHook((q) => useUrlSearch(q, onCommit), {
      initialProps: "",
    });
    act(() => search.result.current.setInputValue("borrador"));
    search.rerender("actual");
    expect(search.result.current.inputValue).toBe("actual");
    search.rerender("");
    expect(search.result.current.inputValue).toBe("");
    expect(commits).toEqual([]);
    search.unmount();
  } finally {
    dom.window.close();
    Object.assign(globalThis, { window, document });
  }
});
