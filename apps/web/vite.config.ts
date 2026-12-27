import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { varlockVitePlugin } from "@varlock/vite-integration";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  server: {
    host: "::",
    port: 3001,
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [varlockVitePlugin(), tailwindcss(), tanstackStart(), viteReact()],
});
