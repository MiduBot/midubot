import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test("el CSS global respeta prefers-reduced-motion", () => {
  const css = readFileSync(
    new URL("../../../packages/ui/src/styles/globals.css", import.meta.url),
    "utf-8"
  );
  expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  expect(css).toContain("animation-iteration-count: 1 !important");
});
