import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@movesbook/core": r("./packages/core/src/index.ts"),
      "@movesbook/design": r("./packages/design/src/index.ts"),
      "@movesbook/data": r("./packages/data/src/index.ts"),
      "@movesbook/contracts": r("./packages/contracts/src/index.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["packages/**/src/**/*.test.ts", "apps/api/src/**/*.test.ts", "apps/mobile/src/**/*.test.ts", "scripts/**/*.test.ts"],
    globals: false,
  },
});
