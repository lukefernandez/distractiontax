import pw from "playwright";
import { mkdirSync } from "node:fs";
const { chromium } = pw;
import { fileURLToPath } from "node:url";
const REPO = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");

function svg(size, tile) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 16 16">
    <rect x="0" y="0" width="16" height="16" rx="3.6" fill="${tile}"/>
    <path d="m3.6 8.4 2.9 2.8L12.6 4.7" fill="none" stroke="#ffffff" stroke-width="1.9"
      stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

// The store wants 96x96 artwork inside 16px of transparent padding at 128. Toolbar sizes stay full bleed.
const targets = [
  { ext: "distractiontax", tile: "#0061a6", inset: { 128: 16 } },
  { ext: "distractiontax-x", tile: "#0f1419", inset: {} },
].filter(({ ext }) => !process.argv[2] || process.argv[2] === ext);
const sizes = [16, 32, 48, 128];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const { ext, tile, inset } of targets) {
  const dir = `${REPO}/packages/${ext}/src/icons`;
  mkdirSync(dir, { recursive: true });
  for (const size of sizes) {
    const pad = inset[size] ?? 0;
    const markup = `<div style="width:${size}px;height:${size}px;padding:${pad}px;box-sizing:border-box">${svg(size - 2 * pad, tile)}</div>`;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<!doctype html><meta charset=utf-8><style>*{margin:0}svg{display:block}</style>${markup}`,
    );
    await page.locator("div").screenshot({ path: `${dir}/icon-${size}.png`, omitBackground: true });
  }
  console.log(`icons written to ${dir}`);
}
await browser.close();
