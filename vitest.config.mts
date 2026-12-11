import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // "server-only" tira fuera de un componente de servidor: en los tests no aplica.
      "server-only": path.resolve(import.meta.dirname, "src/test/vacio.ts"),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    setupFiles: ["dotenv/config"],
    // Los tests de base (*.db.test.ts) comparten la misma Postgres: uno por vez.
    fileParallelism: false,
  },
});
