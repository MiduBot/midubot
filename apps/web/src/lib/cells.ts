import { formatNumber } from "./format";

export type CellValue = string | number | boolean | null;

export interface FormattedCell {
  kind: "null" | "boolean" | "number" | "empty" | "string";
  text: string;
  fullText?: string;
}

export const formatCellValue = (value: CellValue): FormattedCell => {
  if (value === null) {
    return { kind: "null", text: "null" };
  }
  if (typeof value === "boolean") {
    return { kind: "boolean", text: value ? "true" : "false" };
  }
  if (typeof value === "number") {
    return { kind: "number", text: formatNumber(value) };
  }
  if (value === "") {
    return { kind: "empty", text: '""' };
  }
  if (value.length > 90) {
    return {
      kind: "string",
      text: `${value.slice(0, 90)}…`,
      fullText: value,
    };
  }
  return { kind: "string", text: value, fullText: value };
};
