import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function pwaBuildId(buildId: string): Plugin {
  return {
    name: "pwa-build-id",
    apply: "build",
    enforce: "post",
    closeBundle() {
      const file = resolve("dist/sw.js");
      writeFileSync(file, readFileSync(file, "utf8").replaceAll("__PPOS_BUILD__", buildId));
    },
  };
}

export default defineConfig(({ command }) => {
  const buildId = command === "build" ? Date.now().toString(36) : "dev";
  return {
    define: {
      __PPOS_BUILD__: JSON.stringify(buildId),
    },
    plugins: [react(), tailwindcss(), pwaBuildId(buildId)],
  };
});
