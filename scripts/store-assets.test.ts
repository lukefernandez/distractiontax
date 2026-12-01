import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";

const ROOT = join(import.meta.dir, "..");
const STORE = join(ROOT, "store/distractiontax");
const RGB = 2;
const RGBA = 6;

interface Png {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  interlace: number;
  data: Buffer;
}

function readPng(path: string): Png {
  const bytes = readFileSync(path);
  expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  const idat: Buffer[] = [];
  let ihdr: Buffer | undefined;
  for (let at = 8; at < bytes.length;) {
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString("latin1", at + 4, at + 8);
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") ihdr = body;
    if (type === "IDAT") idat.push(body);
    at += 12 + length;
  }
  if (!ihdr) throw new Error(`${path} has no IHDR`);
  return {
    width: ihdr.readUInt32BE(0),
    height: ihdr.readUInt32BE(4),
    bitDepth: ihdr[8],
    colorType: ihdr[9],
    interlace: ihdr[12],
    data: Buffer.concat(idat),
  };
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

// Returns [left, top, right, bottom) of the non-transparent pixels in an 8-bit RGBA PNG.
function alphaBox(png: Png): [number, number, number, number] {
  expect(png.colorType).toBe(RGBA);
  expect(png.bitDepth).toBe(8);
  expect(png.interlace).toBe(0);
  const raw = inflateSync(png.data);
  const stride = png.width * 4;
  let prev = new Uint8Array(stride);
  const box: [number, number, number, number] = [png.width, png.height, 0, 0];
  for (let y = 0; y < png.height; y++) {
    const start = y * (stride + 1);
    const filter = raw[start];
    const line = new Uint8Array(raw.subarray(start + 1, start + 1 + stride));
    for (let i = 0; i < stride; i++) {
      const left = i >= 4 ? line[i - 4] : 0;
      const up = prev[i];
      const upLeft = i >= 4 ? prev[i - 4] : 0;
      const predictor = [0, left, up, (left + up) >> 1, paeth(left, up, upLeft)][filter];
      line[i] = (line[i] + predictor) & 0xff;
    }
    for (let x = 0; x < png.width; x++) {
      if (line[x * 4 + 3] === 0) continue;
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x + 1);
      box[3] = Math.max(box[3], y + 1);
    }
    prev = line;
  }
  return box;
}

const manifest = JSON.parse(
  readFileSync(join(ROOT, "packages/distractiontax/src/manifest.json"), "utf8"),
) as { name: string; description: string };

describe("DistractionTax store listing assets", () => {
  test("the store icon is 128x128 RGBA with 96x96 artwork and 16px transparent padding", () => {
    const icon = readPng(join(ROOT, "packages/distractiontax/src/icons/icon-128.png"));
    expect([icon.width, icon.height, icon.colorType]).toEqual([128, 128, RGBA]);
    expect(alphaBox(icon)).toEqual([16, 16, 112, 112]);
  });

  test("the screenshots are the three listed, each 1280x800 with no alpha", () => {
    const dir = join(STORE, "assets/screenshots");
    const files = readdirSync(dir).filter((file) => file.endsWith(".png"));
    expect(files.sort()).toEqual(["1-challenge.png", "2-correct.png", "3-blocklist.png"]);
    for (const file of files) {
      const shot = readPng(join(dir, file));
      expect([file, shot.width, shot.height, shot.colorType]).toEqual([file, 1280, 800, RGB]);
    }
  });

  test.each([
    ["promo-small-440x280.png", 440, 280],
    ["promo-marquee-1400x560.png", 1400, 560],
  ])("%s is %dx%d with no alpha", (file, width, height) => {
    const tile = readPng(join(STORE, "assets", file));
    expect([tile.width, tile.height, tile.colorType]).toEqual([width, height, RGB]);
  });

  test("the manifest fits the store's name and summary limits", () => {
    expect(manifest.name.length).toBeLessThanOrEqual(75);
    expect(manifest.description.length).toBeLessThanOrEqual(132);
  });

  test("SUBMISSION.md quotes the manifest summary and its true length", () => {
    const submission = readFileSync(join(STORE, "SUBMISSION.md"), "utf8");
    const row = submission.match(/^\| Summary \(132 max\) \| `([^`]+)` \((\d+) chars\)/m);
    expect(row?.[1]).toBe(manifest.description);
    expect(Number(row?.[2])).toBe(manifest.description.length);
  });
});
