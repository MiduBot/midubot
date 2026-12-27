import { expect, test } from "bun:test";

import { loginSchema } from "./login-schema";

test("rechaza correo inválido con mensaje en español", () => {
  const result = loginSchema.safeParse({
    email: "no-es-correo",
    password: "12345678",
  });
  expect(result.success).toBe(false);
  if (!result.success) {
    expect(result.error.issues[0]?.message).toBe(
      "Introduce un correo electrónico válido"
    );
  }
});

test("rechaza contraseña de menos de 8 caracteres", () => {
  const result = loginSchema.safeParse({
    email: "mod@midu.dev",
    password: "corta",
  });
  expect(result.success).toBe(false);
  if (!result.success) {
    expect(result.error.issues[0]?.message).toBe(
      "La contraseña debe tener al menos 8 caracteres"
    );
  }
});

test("acepta correo y contraseña válidos", () => {
  const result = loginSchema.safeParse({
    email: "mod@midu.dev",
    password: "12345678",
  });
  expect(result.success).toBe(true);
});
