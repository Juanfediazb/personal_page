import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { access, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PROJECT_ROOT,
  build,
  checkLinks,
  collectInternalLinks,
  resolveAsset,
} from "../scripts/build.mjs";

let outDir;

const read = (rel) => readFile(path.join(outDir, rel), "utf8");
const size = (rel) => stat(path.join(outDir, rel)).then((info) => info.size);
const exists = (rel) =>
  access(path.join(outDir, rel)).then(
    () => true,
    () => false,
  );

beforeAll(async () => {
  outDir = await mkdtemp(path.join(os.tmpdir(), "personal-build-"));
  await build({ outDir });
});

afterAll(async () => {
  await rm(outDir, { recursive: true, force: true });
});

describe("the build", () => {
  it("writes every personal page byte for byte", async () => {
    const pages = [
      "index.html",
      "services.html",
      "thanks.html",
      "terms.html",
      "login.html",
      "register.html",
      "account.html",
    ];

    for (const page of pages) {
      expect(await read(page), page).toBe(await readFile(path.join(PROJECT_ROOT, page), "utf8"));
    }
    expect(await read("blog-shell.html")).toBe(
      await readFile(path.join(PROJECT_ROOT, "blog.html"), "utf8"),
    );
    expect(await read("blog-editor.html")).toBe(
      await readFile(path.join(PROJECT_ROOT, "blog-write.html"), "utf8"),
    );
  });

  it("writes the stylesheet and the scripts the pages load", async () => {
    expect(await size("style.css")).toBeGreaterThan(500);
    for (const script of ["bar.js", "blog.js", "blog-write.js", "account.js"]) {
      expect(await size(script), script).toBeGreaterThan(100);
    }
    expect(await read("index.html")).toContain('src="/bar.js"');
    expect(await read("_headers")).toContain("/bar.js");
  });

  it("ships no portfolio pages and no film", async () => {
    for (const page of ["home.html", "school.html", "world.html"]) {
      expect(await exists(page), page).toBe(false);
    }
    expect(await exists("world")).toBe(false);
    expect(await exists("_redirects")).toBe(false);
  });

  it("leaves out tooling and hidden files", async () => {
    const entries = await readdir(outDir);

    expect(entries).not.toContain("node_modules");
    expect(entries.filter((name) => name.startsWith("."))).toEqual([]);
    expect(entries.sort()).toEqual([
      "404.html",
      "_headers",
      "account.html",
      "account.js",
      "bar.js",
      "blog-editor.html",
      "blog-shell.html",
      "blog-write.js",
      "blog.js",
      "index.html",
      "login.html",
      "register.html",
      "services.html",
      "style.css",
      "terms.html",
      "thanks.html",
    ]);
  });

  it("ships a 404 page in the same style", async () => {
    const page = await read("404.html");

    expect(page).toContain("<!doctype html>");
    expect(page).toContain("isn&#39;t here");
    expect(page).toContain("[ back to the personal page ]");
  });

  it("tells the host how to cache things", async () => {
    const headers = await read("_headers");

    expect(headers).toContain("/style.css");
    expect(headers).toMatch(/immutable|max-age=3600/);
  });

  it("has no links pointing at nothing", async () => {
    expect(await checkLinks(outDir)).toEqual([]);
  });

  it("does not leak local file paths into the site", async () => {
    for (const file of ["index.html", "404.html", "style.css"]) {
      expect(await read(file)).not.toContain(PROJECT_ROOT);
      expect(await read(file)).not.toContain("/home/");
    }
  });

  it("is repeatable", async () => {
    const first = await read("index.html");
    await build({ outDir });

    expect(await read("index.html")).toBe(first);
    expect(await checkLinks(outDir)).toEqual([]);
  });
});

describe("the link checker", () => {
  it("reads the internal links out of a page", () => {
    const html = `<a href="/a">a</a><a href="/b/">b</a><a href="#top">c</a><a href="mailto:x@y.z">d</a>`;

    expect(collectInternalLinks(html)).toEqual(["/a", "/b/"]);
  });

  it("resolves folders and pretty URLs to their files", () => {
    expect(resolveAsset("/site", "/")).toBe(path.join("/site", "index.html"));
    expect(resolveAsset("/site", "/blog")).toBe(path.join("/site", "blog-shell.html"));
    expect(resolveAsset("/site", "/blog/write")).toBe(path.join("/site", "blog-editor.html"));
  });

  it("catches a link that goes nowhere", async () => {
    const scratch = await mkdtemp(path.join(os.tmpdir(), "personal-broken-"));

    try {
      await writeFile(
        path.join(scratch, "index.html"),
        `<a href="/missing.html">missing</a><a href="/">home</a>`,
        "utf8",
      );

      expect(await checkLinks(scratch)).toEqual(["/missing.html"]);
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  });
});
