import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";

// Standard TanStack Start setup. `src/server.ts` is auto-detected as the SSR
// server entry. `customViteReactPlugin: true` tells TanStack Start we supply
// our own @vitejs/plugin-react (required for React Refresh in dev) — it must
// come after tanstackStart().
export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    nitro(),
    tanstackStart({ customViteReactPlugin: true }),
    viteReact(),
  ],
});
