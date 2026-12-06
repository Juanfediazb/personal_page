import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const timeline = JSON.parse(readFileSync(join(root, "timeline.json"), "utf8"));
const duration = timeline[timeline.length - 1].until;
const chrome = process.env.CHROME || "/usr/bin/google-chrome";

const types = {
  ".html": "text/html",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
  ".js": "text/javascript",
};

const server = createServer((req, res) => {
  const path = join(root, decodeURIComponent(new URL(req.url, "http://local").pathname));
  try {
    const body = readFileSync(path);
    res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const fps = 30;
const frames = Math.ceil(duration * fps);
const outDir = join(root, "frames");
spawn("mkdir", ["-p", outDir]).on("close", () => {});
await new Promise((r) => setTimeout(r, 50));

const html = readFileSync(join(root, "index.html"), "utf8").replace(
  "</body>",
  `<script>window.__SCENES = ${JSON.stringify(timeline)};</script></body>`,
);
writeFileSync(join(root, "play.html"), html);

function shot(t, file) {
  return new Promise((resolve, reject) => {
    const child = spawn(chrome, [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--window-size=1080,1920",
      `--screenshot=${file}`,
      `http://127.0.0.1:${port}/play.html?t=${t}`,
    ]);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`chrome ${code}`))));
  });
}

console.log(`rendering ${frames} frames`);
for (let i = 0; i < frames; i++) {
  const t = (i / fps).toFixed(3);
  await shot(t, join(outDir, `f${String(i).padStart(4, "0")}.png`));
  if (i % 15 === 0) console.log(t);
}

server.close();
console.log("frames done");
