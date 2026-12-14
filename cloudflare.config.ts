import { bindings, defineConfig } from "cf/config";

/**
 * Secret-like files were detected but not read or migrated: .dev.vars, .dev.vars.example, .env.example. Only `secrets.required` entries are migrated.
 * @see https://developers.cloudflare.com/workers/configuration/secrets/
 */

/**
 * This migration needs manual work. Resolve every TODO in this file, then remove the error below.
 */
/**
 * TODO(@cloudflare): cf migrate: d1_databases.0: The options `migrations_dir`, `preview_database_id` at `d1_databases.0` require manual migration.
 */
/**
 * TODO(@cloudflare): cf migrate: r2_buckets.0: The options `preview_bucket_name` at `r2_buckets.0` require manual migration.
 */
/**
 * TODO(@cloudflare): cf migrate: previews: Preview configuration was converted to `ctx.isPreview` handling. Review the generated Preview branch.
 * @see https://developers.cloudflare.com/workers/wrangler/configuration/#previews
 */
throw new Error("Migration incomplete. Resolve every cf migrate TODO in `cloudflare.config.ts`.");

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
					runWorkerFirst: [
						"/api/*",
						"/blog*",
					],
				},
				env: {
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
				runWorkerFirst: [
					"/api/*",
					"/blog*",
				],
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
			/**
			 * TODO(@cloudflare): cf migrate: The options `migrations_dir`, `preview_database_id` at `d1_databases.0` require manual migration.
			 */
			/**
			 * TODO(@cloudflare): cf migrate: The options `preview_bucket_name` at `r2_buckets.0` require manual migration.
			 */
			/**
			 * TODO(@cloudflare): cf migrate: Preview configuration was converted to `ctx.isPreview` handling. Review the generated Preview branch.
			 * @see https://developers.cloudflare.com/workers/wrangler/configuration/#previews
			 */
		},
	};
});
