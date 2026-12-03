// news-image-20261203 — entry program.
//
// Copies the bundled front-page image (entry.png) to the output path the
// grader expects. Node 22+, standard library only, no network, deterministic:
// the same input bytes are written out unchanged on every run.
import { readFileSync, writeFileSync, mkdirSync, chmodSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const MAX_BYTES = 1048576; // 1 MiB
const MAX_SIDE = 1024; // px
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const IEND_CHUNK = Buffer.from([
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

function fail(message) {
  throw new Error(`entry.png rejected: ${message}`);
}

function checkPng(buf) {
  if (buf.length < PNG_SIGNATURE.length + 25 + IEND_CHUNK.length) {
    fail("file too short to be a PNG");
  }
  if (!buf.subarray(0, 8).equals(PNG_SIGNATURE)) fail("bad PNG signature");
  if (buf.toString("ascii", 12, 16) !== "IHDR") fail("first chunk is not IHDR");
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width === 0 || height === 0) fail("zero dimension");
  if (width > MAX_SIDE || height > MAX_SIDE) {
    fail(`dimensions ${width}x${height} exceed ${MAX_SIDE}x${MAX_SIDE}`);
  }
  if (buf.length > MAX_BYTES) fail(`${buf.length} bytes exceeds 1 MiB`);
  if (!buf.subarray(buf.length - IEND_CHUNK.length).equals(IEND_CHUNK)) {
    fail("missing IEND trailer");
  }
  return { width, height };
}

function outputPath() {
  const dir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  // Accept either a directory or a full .png file path.
  return basename(dir) === "entry.png" || dir.endsWith(".png")
    ? dir
    : join(dir, "entry.png");
}

const repoDir = dirname(fileURLToPath(import.meta.url));
const image = readFileSync(join(repoDir, "entry.png"));
const { width, height } = checkPng(image);

const dest = outputPath();
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, image);
chmodSync(dest, 0o644);
const digest = createHash("sha256").update(image).digest("hex");
console.log(`entry.png OK: ${width}x${height}, ${image.length} bytes, sha256 ${digest}`);
console.log(`wrote ${dest}`);
