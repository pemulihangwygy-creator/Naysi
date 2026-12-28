#!/usr/bin/env node
/* Render helpers: stills for QA or full video. Extracts @sparticuz/chromium libs on this Linux sandbox. */
import fs from "node:fs";
import zlib from "node:zlib";
import { execSync } from "node:child_process";

const LIBDIR = "/tmp/al-libs/lib";
if (!fs.existsSync(`${LIBDIR}/libnspr4.so`)) {
  fs.mkdirSync("/tmp/al-libs", { recursive: true });
  const tar = zlib.brotliDecompressSync(fs.readFileSync("node_modules/@sparticuz/chromium/bin/al2023.tar.br"));
  fs.writeFileSync("/tmp/al2023.tar", tar);
  execSync("tar -xf /tmp/al2023.tar -C /tmp/al-libs");
}
process.env.LD_LIBRARY_PATH = LIBDIR;

const chromiumMod = (await import("@sparticuz/chromium")).default;
const executable = await chromiumMod.executablePath();
const { bundle } = await import("@remotion/bundler");
const { renderMedia, renderStill, selectComposition } = await import("@remotion/renderer");

const entry = "src/index.ts";
const mode = process.argv[2] || "full";
const compId = "NaysiKalimantan";
const serveUrl = await bundle({ entryPoint: entry, webpackOverride: (c) => c });
const composition = await selectComposition({ serveUrl, id: compId, puppeteerInstance: undefined, browserExecutable: executable });
console.log("composition fps", composition.fps, "dur", composition.durationInFrames, composition.width, composition.height);
console.log("serveUrl", serveUrl);

async function still(frame, out) {
  await renderStill({ composition: { ...composition, height: composition.height }, frame, serveUrl, output: out, browserExecutable: executable, imageFormat: "png" });
  console.log("still", frame, out);
}

if (mode === "still") {
  const frame = Number(process.argv[3] || 120);
  const out = process.argv[4] || `out/still-${frame}.png`;
  fs.mkdirSync("out", { recursive: true });
  await still(frame, out);
} else if (mode === "stills") {
  fs.mkdirSync("out", { recursive: true });
  const frames = [700, 1300, 2300, 3400, 4300, 5400, 6400, 7500, 8600, 9600].filter((f) => f < composition.durationInFrames);
  for (const f of frames) await still(f, `out/still-${String(f).padStart(5, "0")}.png`);
  console.log("stills done");
} else if (mode === "clip") {
  const a = Number(process.argv[3]), b = Number(process.argv[4]);
  const out = process.argv[5] || "out/clip.mp4";
  fs.mkdirSync("out", { recursive: true });
  await renderMedia({ composition, serveUrl, outputLocation: out, codec: "h264", browserExecutable: executable, frameRange: [a, b], concurrency: Number(process.env.CONC || 1), imageFormat: "jpeg", pixelFormat: "yuv420p", crf: 18, onProgress: ({ progress }) => { if (Math.round(progress * 100) % 10 === 0) console.log("clip%", Math.round(progress * 100)); } });
  console.log("clip done", out);
} else {
  const out = process.argv[3] || "out/naysi-kalimantan-1080x1920-60fps.mp4";
  fs.mkdirSync("out", { recursive: true });
  await renderMedia({
    composition, serveUrl, outputLocation: out, codec: "h264",
    browserExecutable: executable,
    concurrency: Number(process.env.CONC || 1), imageFormat: "jpeg", pixelFormat: "yuv420p", crf: 16,
    audioBitrate: "192k",
    onProgress: ({ progress }) => console.log("render%", Math.round(progress * 100)),
  });
  console.log("FULL DONE", out);
}
