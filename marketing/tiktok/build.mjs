import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const sans = "/usr/share/fonts/opentype/inter/Inter-Medium.otf";
const text = "/usr/share/fonts/opentype/inter/Inter-Regular.otf";
const mono = "/usr/share/fonts/truetype/paratype/PTM55F.ttf";

const scenes = [
  {
    until: 4.7,
    kicker: "SERVICES",
    lines: ["No agency", "quote."],
    sub: "Need a website?",
  },
  {
    until: 9.35,
    kicker: "FIVE SERVICES",
    lines: ["Fixed", "price."],
    sub: "Before you pay.",
  },
  {
    until: 12.9,
    index: "01",
    kicker: "A WEBSITE",
    price: "€100",
    sub: "Live in five days.",
  },
  {
    until: 15.0,
    index: "02",
    kicker: "AN API",
    price: "€200",
    sub: "One job, done well.",
  },
  {
    until: 17.0,
    index: "03",
    kicker: "THE WHOLE SITE",
    price: "€500",
    sub: "Design, build, handover.",
  },
  {
    until: 18.05,
    index: "04",
    kicker: "PAYMENTS",
    price: "€20",
    sub: "Checkout, wired up.",
  },
  {
    until: 21.4,
    index: "05",
    kicker: "BUSINESS AI",
    price: "€300",
    sub: "One real job. Not a demo.",
  },
  {
    until: 22.9,
    kicker: "YOU OWN THE CODE",
    lines: ["Link", "in bio."],
    sub: "jfdiazbus@gmail.com",
  },
];

const filters = [];
let cursor = 0;

function esc(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\u2019")
    .replace(/%/g, "\\%")
    .replace(/,/g, "\\,");
}

function between(start, end) {
  return `between(t\\,${start}\\,${end})`;
}

function rise(start, y) {
  return `${y}+22*max(0\\,1-(t-${start})/0.26)`;
}

for (const scene of scenes) {
  const start = cursor;
  const end = scene.until;
  const on = between(start, end);
  filters.push(
    `drawtext=fontfile=${mono}:text='${esc(":-)")}':x=88:y=168:fontsize=34:fontcolor=0xff6b5a:enable='${on}'`,
  );
  if (scene.index) {
    filters.push(
      `drawtext=fontfile=${mono}:text='${esc(scene.index)}':x=88:y=${rise(start, 250)}:fontsize=30:fontcolor=0x737373:enable='${on}'`,
    );
  }
  filters.push(
    `drawtext=fontfile=${sans}:text='${esc(scene.kicker)}':x=88:y=${rise(start, 310)}:fontsize=32:fontcolor=0xff6b5a:enable='${on}'`,
  );
  filters.push(
    `drawbox=x=88:y=378:w='min(220\\,220*max(0\\,(t-${start})/0.35))':h=3:color=0xff6b5a@1:t=fill:enable='${on}'`,
  );
  if (scene.lines) {
    scene.lines.forEach((line, i) => {
      filters.push(
        `drawtext=fontfile=${sans}:text='${esc(line)}':x=88:y=${rise(start, 430 + i * 150)}:fontsize=128:fontcolor=white:enable='${on}'`,
      );
    });
  }
  if (scene.price) {
    filters.push(
      `drawtext=fontfile=${sans}:text='${esc(scene.price)}':x=88:y=${rise(start, 470)}:fontsize=168:fontcolor=0xff6b5a:enable='${on}'`,
    );
  }
  filters.push(
    `drawtext=fontfile=${text}:text='${esc(scene.sub)}':x=88:y=${rise(start, 1180)}:fontsize=42:fontcolor=0xa3a3a3:enable='${on}'`,
  );
  filters.push(
    `drawtext=fontfile=${text}:text='${esc("Juan Felipe")}':x=88:y=1268:fontsize=28:fontcolor=0x737373:enable='${on}'`,
  );
  cursor = end;
}

const duration = scenes[scenes.length - 1].until;
const graph = filters.join(",");
writeFileSync(join(root, "filter.txt"), graph);

const result = spawnSync(
  "ffmpeg",
  [
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=0x0a0a0a:s=1080x1920:d=${duration}:r=30`,
    "-i",
    join(root, "voice.mp3"),
    "-filter_script:v",
    join(root, "filter.txt"),
    "-map",
    "0:v",
    "-map",
    "1:a",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-r",
    "30",
    "-crf",
    "18",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    "-movflags",
    "+faststart",
    join(root, "services-tiktok.mp4"),
  ],
  { encoding: "utf8" },
);

if (result.status !== 0) {
  console.error(result.stderr?.slice(-4000) || result.stdout);
  process.exit(result.status || 1);
}
console.log(join(root, "services-tiktok.mp4"));
