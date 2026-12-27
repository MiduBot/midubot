import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...ultracite.ignorePatterns,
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
  ],
});
