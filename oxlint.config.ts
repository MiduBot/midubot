import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import tanstack from "ultracite/oxlint/tanstack";

const ignored = [
  ...core.ignorePatterns,
  "apps/bot/**",
  ".agents/**",
  ".cursor/**",
  "packages/ui/src/components/ui/**",
  "packages/ui/src/components/theme-provider.tsx",
  "packages/ui/src/hooks/use-mobile.ts",
  "packages/ui/src/lib/primitive.ts",
  "packages/ui/src/styles/globals.css",
  "apps/web/src/routeTree.gen.ts",
  "packages/db/src/migrations/**",
  "env.d.ts",
  "mise.toml",
  "docs/**",
  "public/**",
  ".github/**",
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  "Dockerfile",
  "Procfile",
  "docker-compose.yml",
  ".env*",
];

export default defineConfig({
  env: core.env,
  extends: [core, react, tanstack],
  ignorePatterns: ignored,
  overrides: [
    {
      files: ["packages/ui/src/components/**"],
      rules: {
        "func-style": "off",
        "jsx-a11y/click-events-have-key-events": "off",
        "jsx-a11y/label-has-associated-control": "off",
        "jsx-a11y/no-noninteractive-element-interactions": "off",
        "jsx-a11y/prefer-tag-over-role": "off",
      },
    },
    {
      files: ["**/schema/index.ts"],
      rules: {
        "oxc/no-barrel-file": "off",
      },
    },
    {
      files: ["**/routes/api/rpc/**"],
      rules: {
        "promise/prefer-await-to-callbacks": "off",
      },
    },
  ],
});
