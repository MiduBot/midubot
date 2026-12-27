import { expect, test } from "bun:test";

import { getPaginationState } from "./state-views";

test("página vacía reporta 0 resultados y una sola página", () => {
  expect(getPaginationState(1, 15, 0)).toEqual({
    totalPages: 1,
    start: 0,
    end: 0,
  });
});

test("última página parcial calcula inicio y fin", () => {
  expect(getPaginationState(2, 15, 20)).toEqual({
    totalPages: 2,
    start: 16,
    end: 20,
  });
});

test("primera página con total exacto calcula fin", () => {
  expect(getPaginationState(1, 20, 40)).toEqual({
    totalPages: 2,
    start: 1,
    end: 20,
  });
});
