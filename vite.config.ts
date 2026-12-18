import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Keep the default base of "/". scripts/seal-lib.ts rewrites "/assets/" to
// document-relative "assets/" so dist/ works at a site root or in a subdirectory.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  define: {
    __VIVIDLIFE_SEALED__: JSON.stringify(command === "build"),
  },
  build: {
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    setupFiles: ["./src/test/setup.ts"],
  },
}));
