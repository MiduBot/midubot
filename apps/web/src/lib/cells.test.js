import { expect, test } from "bun:test";

import { formatCellValue } from "./cells";
import { formatNumber } from "./format";

test("representa null, booleanos, números y vacío", () => {
  expect(formatCellValue(null)).toEqual({ kind: "null", text: "null" });
  expect(formatCellValue(true)).toEqual({ kind: "boolean", text: "true" });
  expect(formatCellValue(false)).toEqual({ kind: "boolean", text: "false" });
  expect(formatCellValue(1234)).toEqual({
    kind: "number",
    text: formatNumber(1234),
  });
  expect(formatCellValue("")).toEqual({ kind: "empty", text: '""' });
});

test("trunca strings largos y conserva el texto completo", () => {
  const long = "x".repeat(91);
  expect(formatCellValue(long)).toEqual({
    kind: "string",
    text: `${long.slice(0, 90)}…`,
    fullText: long,
  });
  expect(formatCellValue("hola")).toEqual({
    kind: "string",
    text: "hola",
    fullText: "hola",
  });
});
