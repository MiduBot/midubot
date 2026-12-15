import { defineConfig } from "oxlint";

export default defineConfig({
  plugins: ["typescript", "unicorn", "oxc"],
  categories: {
    correctness: "warn",
  },
  options: {
    denyWarnings: true,
  },
  rules: {
    "typescript/no-deprecated": "error",
  },
  ignorePatterns: ["node_modules/**", "dist/**", "out/**", "coverage/**", ".agents/**"],
});
