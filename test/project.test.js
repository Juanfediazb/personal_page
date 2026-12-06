// Guards the promises this project makes about itself: only Stripe is a
// runtime dependency, the blog and account Worker is intact, and the build and
// deploy commands exist.

import { describe, expect, it } from "vitest";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const read = (rel) => readFile(path.join(PROJECT_ROOT, rel), "utf8");
const exists = (rel) =>
  stat(path.join(PROJECT_ROOT, rel)).then(
    () => true,
    () => false,
  );

describe("the project", () => {
  it("keeps Stripe as its only runtime dependency", async () => {
    const pkg = JSON.parse(await read("package.json"));

    expect(pkg.dependencies ?? {}).toEqual({ stripe: expect.any(String) });
    expect(Object.keys(pkg.devDependencies).sort()).toEqual(
      ["jsdom", "prettier", "vitest", "wrangler"].sort(),
    );
  });

  it("imports nothing but Node's own modules and Stripe in the server", async () => {
    const source = await read("index.js");
    const imports = [...source.matchAll(/from "([^"]+)"/g)].map((match) => match[1]);

    expect(imports.length).toBeGreaterThan(0);
    for (const specifier of imports) {
      expect(specifier, specifier).toMatch(/^(node:|stripe)/);
    }
  });

  it("exposes the commands the pipelines call", async () => {
    const pkg = JSON.parse(await read("package.json"));

    for (const script of ["start", "dev", "dev:worker", "build", "test", "deploy"]) {
      expect(pkg.scripts[script], script).toBeTruthy();
    }
    expect(pkg.scripts.deploy).toContain("scripts/deploy.mjs");
    expect(pkg.type).toBe("module");
    expect(pkg.private).toBe(true);
  });

  it("binds the blog database, media bucket and Worker routes", async () => {
    const config = await read("wrangler.toml");

    expect(config).toMatch(/^\[previews\]$/m);
    expect(config).toContain("[assets]");
    expect(config).toContain('directory = "./dist"');
    expect(config).toContain('run_worker_first = ["/api/*", "/blog*"]');
    expect(config).toContain("[[d1_databases]]");
    expect(config).toContain("[[r2_buckets]]");
  });

  it("routes the blog, account and payment APIs in the Worker", async () => {
    const worker = await read("worker.js");

    for (const route of ["/api/blog", "/api/account", "/api/stripe/webhook"]) {
      expect(worker, route).toContain(route);
    }
  });

  it("builds the personal pages and not the portfolio", async () => {
    const build = await read("scripts/build.mjs");

    for (const page of ["services.html", "blog.html", "account.html"]) {
      expect(build, page).toContain(`"${page}"`);
    }
    expect(build).not.toContain('"world.html"');
    expect(build).not.toContain('"home.html"');
  });

  it("lets Cloudflare build the site, keeping CI to tests", async () => {
    expect(await exists("wrangler.toml")).toBe(true);
    expect(await read(".node-version")).toMatch(/^\d+\s*$/);
  });

  it("writes down the settings Cloudflare builds with", async () => {
    const readme = await read("README.md");
    const name = /name = "([^"]+)"/.exec(await read("wrangler.toml"))[1];

    expect(readme).toContain(name); // the Worker name
    expect(readme).toContain("pnpm build"); // the build command
    expect(readme).toContain("npx wrangler deploy"); // the deploy command
  });

  it("has a Dockerfile that serves the built site", async () => {
    const dockerfile = await read("Dockerfile");
    const nginx = await read("docker/nginx.conf");

    expect(dockerfile).toMatch(/FROM nginx:/);
    expect(dockerfile).toContain("COPY dist/");
    expect(nginx).toContain("404.html");
  });

  it("still has the files the scripts need", async () => {
    for (const file of [
      "index.html",
      "services.html",
      "blog.html",
      "style.css",
      "index.js",
      "worker.js",
      "vitest.config.js",
    ]) {
      expect(await exists(file), file).toBe(true);
    }
    for (const file of ["scripts/build.mjs", "scripts/deploy.mjs", "bar.js"]) {
      expect(await exists(file), file).toBe(true);
    }
  });
});
