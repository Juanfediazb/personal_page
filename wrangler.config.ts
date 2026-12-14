import { defineWranglerConfig } from "wrangler/experimental-config";

export default defineWranglerConfig((ctx) => {
	if (ctx.isPreview) {
		return {
			assetsDirectory: "./dist",
		};
	}
	return {
		assetsDirectory: "./dist",
	};
});
