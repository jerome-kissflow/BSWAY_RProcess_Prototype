import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./" so the build works from any GitHub Pages sub-path.
// The build goes to /docs so Pages can serve it straight from the main branch.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  build: { outDir: "docs", emptyOutDir: true },
});
