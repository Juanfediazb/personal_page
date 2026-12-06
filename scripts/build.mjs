// Builds ./dist — the static site that Docker and Cloudflare serve.
//
//   pnpm build
//
// Everything the personal page links to is copied in, so the result is a
// self-contained folder with no server code and no dependencies. The portfolio
// is a separate site.

import { access, cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { errorPageHtml } from "../index.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const PROJECT_ROOT = path.resolve(HERE, "..");
export const DEFAULT_OUT = path.join(PROJECT_ROOT, "dist");

/** [source, path in dist] — the blog shells are rewritten by the Worker. */
export const PAGE_FILES = [
  ["index.html", "index.html"],
  ["services.html", "services.html"],
  ["thanks.html", "thanks.html"],
  ["terms.html", "terms.html"],
  ["blog.html", "blog-shell.html"],
  ["blog-write.html", "blog-editor.html"],
  ["login.html", "login.html"],
  ["register.html", "register.html"],
  ["account.html", "account.html"],
  ["blog.js", "blog.js"],
  ["blog-write.js", "blog-write.js"],
  ["account.js", "account.js"],
  ["style.css", "style.css"],
  ["bar.js", "bar.js"],
];

// Cloudflare and nginx both read these.
export const HEADERS = `/style.css
  Cache-Control: public, max-age=3600

/bar.js
  Cache-Control: public, max-age=3600

/blog.js
  Cache-Control: public, max-age=3600

/blog-write.js
  Cache-Control: public, max-age=3600

/account.js
  Cache-Control: public, max-age=3600
`;

export async function build({ outDir = DEFAULT_OUT } = {}) {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  for (const [from, to] of PAGE_FILES) {
    await cp(path.join(PROJECT_ROOT, from), path.join(outDir, to));
  }

  await writeFile(
    path.join(outDir, "404.html"),
    errorPageHtml({
      heading: "Sorry, this page isn't here.",
      message: "The link may be old, or the address may have a typo.",
    }),
    "utf8",
  );
  await writeFile(path.join(outDir, "_headers"), HEADERS, "utf8");

  const brokenLinks = [
    ...new Set([
      ...(await checkLinks(outDir, "index.html")),
      ...(await checkLinks(outDir, "services.html")),
      ...(await checkLinks(outDir, "thanks.html")),
      ...(await checkLinks(outDir, "terms.html")),
      ...(await checkLinks(outDir, "blog-shell.html")),
      ...(await checkLinks(outDir, "blog-editor.html")),
      ...(await checkLinks(outDir, "login.html")),
      ...(await checkLinks(outDir, "register.html")),
      ...(await checkLinks(outDir, "account.html")),
    ]),
  ];

  return { outDir, brokenLinks };
}

/** Every link on the page that points inside the site. */
export function collectInternalLinks(html) {
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  return [...new Set(hrefs.filter((href) => href.startsWith("/") && !href.startsWith("//")))];
}

/** The file a site-absolute link should resolve to inside dist. */
export function resolveAsset(outDir, href) {
  const clean = href.split("#")[0].split("?")[0];
  const prettyPages = {
    "/blog": "blog-shell.html",
    "/blog/write": "blog-editor.html",
    "/login": "login.html",
    "/register": "register.html",
    "/account": "account.html",
  };
  if (prettyPages[clean]) return path.join(outDir, prettyPages[clean]);
  let rel = clean.replace(/^\/+/, "");
  if (rel === "" || rel.endsWith("/")) rel += "index.html";
  return path.join(outDir, rel);
}

const exists = (target) =>
  access(target).then(
    () => true,
    () => false,
  );

/** Returns the links on a built page that point at nothing. */
export async function checkLinks(outDir, htmlFile = "index.html") {
  const html = await readFile(path.join(outDir, htmlFile), "utf8");
  const broken = [];

  for (const href of collectInternalLinks(html)) {
    const candidate = resolveAsset(outDir, href);
    const found =
      (await exists(candidate)) ||
      (await exists(`${candidate}.html`)) ||
      (await exists(path.join(candidate, "index.html")));
    if (!found) broken.push(href);
  }

  return broken;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const { outDir, brokenLinks } = await build();
  console.log(`built ${path.relative(process.cwd(), outDir) || outDir}`);

  if (brokenLinks.length > 0) {
    console.error(`broken links on the page: ${brokenLinks.join(", ")}`);
    process.exitCode = 1;
  }
}
