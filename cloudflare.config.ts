import { bindings, defineConfig } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .dev.vars, .dev.vars.example, .env.example. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

export default defineConfig((ctx) => {
  if (ctx.isPreview) {
    return {
      worker: {
        name: "personal-page",
        compatibilityDate: "2026-10-15",
        entrypoint: "./worker.js",
        observability: {
          enabled: true,
          logs: {
            enabled: true,
            headSamplingRate: 1,
          },
          traces: {
            enabled: true,
            headSamplingRate: 0.01,
          },
        },
        assets: {
          htmlHandling: "auto-trailing-slash",
          notFoundHandling: "404-page",
          runWorkerFirst: ["/api/*", "/blog*"],
        },
        env: {
          DB: bindings.d1({
            name: "portfolio-blog",
            id: "1c82447f-b392-46bb-975c-4e99474f32a2",
          }),
          MEDIA: bindings.r2({
            name: "portfolio-blog-media-preview",
          }),
          ASSETS: bindings.assets(),
        },
      },
    };
  }
  return {
    worker: {
      name: "personal-page",
      compatibilityDate: "2026-10-15",
      entrypoint: "./worker.js",
      observability: {
        enabled: true,
        logs: {
          enabled: true,
          headSamplingRate: 1,
        },
        traces: {
          enabled: true,
          headSamplingRate: 0.01,
        },
      },
      assets: {
        htmlHandling: "auto-trailing-slash",
        notFoundHandling: "404-page",
        runWorkerFirst: ["/api/*", "/blog*"],
      },
      env: {
        DB: bindings.d1({
          name: "portfolio-blog",
          id: "1863d20f-307d-44d5-9d69-24f0ba876a81",
        }),
        MEDIA: bindings.r2({
          name: "portfolio-blog-media",
        }),
        ASSETS: bindings.assets(),
      },
    },
  };
});
