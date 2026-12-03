// News-image entry for make.fun bounty news-image-20261203 (Node 22, stdlib only).
//
// The entry is a single picture, entry.png, drawn for Thursday 3 December 2026.
// This program copies it, byte for byte, to the output directory the grader
// reads (/output/entry.png in the container, MAKEFUN_OUTPUT_DIR outside it).
// It takes no input, makes no network calls, and writes the same bytes on
// every run, so the two grading runs agree.
//
// Usage (local): mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, openSync, closeSync, fstatSync, readSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1_048_576;
const MAX_WIDTH = 1024;
const MAX_HEIGHT = 1024;

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

copyFileSync(source, target);

// The gate refuses a picture past its limits, not this program, which copies
// it either way. These checks name on stderr each limit entry.png is past, so
// a local run shows it before submitting. A PNG's size comes from its IHDR
// chunk; anything else is reported as not a PNG.

const problems = checkPicture(source);
for (const line of problems) console.error(line);

function checkPicture(file: string): string[] {
  const fd = openSync(file, 'r');
  let size: number;
  let head: Buffer;
  try {
    size = fstatSync(fd).size;
    head = Buffer.alloc(Math.min(size, 33));
    head = head.subarray(0, readSync(fd, head, 0, head.length, 0));
  } finally {
    closeSync(fd);
  }

  const found: string[] = [];
  if (size > MAX_BYTES) {
    found.push(`picture cap: entry.png is ${size.toLocaleString('en-US')} bytes (max ${MAX_BYTES.toLocaleString('en-US')})`);
  }
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng = head.length >= 24
    && pngMagic.every((byte, i) => head[i] === byte)
    && head.toString('latin1', 12, 16) === 'IHDR';
  if (!isPng) {
    found.push('picture: entry.png is not a PNG (bad signature or missing IHDR)');
  } else {
    const width = head.readUInt32BE(16);
    const height = head.readUInt32BE(20);
    if (width > MAX_WIDTH || height > MAX_HEIGHT) {
      found.push(`picture cap: entry.png is ${width}x${height} pixels (max ${MAX_WIDTH}x${MAX_HEIGHT})`);
    }
  }
  return found;
}
