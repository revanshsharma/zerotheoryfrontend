import path from "node:path";
import { defineConfig } from "vitest/config";

// Runs the FirstLine tests in the browser code and the server code. The app's vite.config.ts
// sets the client folder as its root, so tests outside client/ need their own config.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
    },
  },
  test: {
    root: import.meta.dirname,
    include: ["client/src/**/*.test.ts", "server/**/*.test.ts", "shared/**/*.test.ts"],
    environment: "node",
  },
});
