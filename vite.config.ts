import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

// Standard TanStack Start setup. `src/server.ts` is auto-detected as the SSR
// server entry. tanstackStart() bundles the React + router plugins, so no
// separate @vitejs/plugin-react entry is needed here.
export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    nitro(),
    tanstackStart(),
  ],
});
