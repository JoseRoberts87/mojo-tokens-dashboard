import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
  resolve: {
    // Mirror the tsconfig "@/*" -> "./*" path alias. Scoped to "@/" so it
    // doesn't shadow scoped npm packages like @databricks/aibi-client.
    alias: [{ find: /^@\/(.*)$/, replacement: `${rootDir}/$1` }],
  },
});
