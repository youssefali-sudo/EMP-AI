import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "e39f099cb334f0965ad39d0f23879694",
  worker: defineWorker({
    name: "emp-ai",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-10",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
    },
  }),
});
