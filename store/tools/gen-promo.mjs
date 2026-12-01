import pw from "playwright";
import { readFileSync } from "node:fs";
const { chromium } = pw;
import { fileURLToPath } from "node:url";
const REPO = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");

const STORE = `${REPO}/store`;
const FONT = "'Inter Variable','Inter',system-ui,-apple-system,'Segoe UI',sans-serif";

const listings = [
  {
    ext: "distractiontax-x",
    ground: "#0f1419",
    ink: "#ffffff",
    sub: "rgba(255,255,255,0.78)",
    mark: "#ffffff",
    check: "#0f1419",
    name: "DistractionTax for X",
    line: "For You and Explore cost ten Spanish words.",
    marquee: "No sidebar, no Grok, no chat. For You and Explore cost ten Spanish words.",
  },
];

const markSvg = (size, l) => `<svg width="${size}" height="${size}" viewBox="0 0 16 16">
  <rect width="16" height="16" rx="3.6" fill="${l.mark}"/>
  <path d="m3.6 8.4 2.9 2.8L12.6 4.7" fill="none" stroke="${l.check}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function small(l) {
  return `<div style="width:440px;height:280px;background:${l.ground};display:flex;flex-direction:column;
    justify-content:center;padding:0 40px;box-sizing:border-box;font-family:${FONT};color:${l.ink}">
    ${markSvg(56, l)}
    <div style="font-size:${l.name.length > 16 ? 30 : 36}px;font-weight:700;letter-spacing:-0.02em;margin-top:22px">${l.name}</div>
    <div style="font-size:18px;color:${l.sub};margin-top:8px;line-height:1.35">${l.line}</div></div>`;
}

function marquee(l, cardUri) {
  return `<div style="width:1400px;height:560px;background:${l.ground};display:flex;align-items:center;
    box-sizing:border-box;padding:0 80px;gap:70px;font-family:${FONT};color:${l.ink};overflow:hidden">
    <div style="flex:1">
      ${markSvg(72, l)}
      <div style="font-size:56px;font-weight:700;letter-spacing:-0.025em;margin-top:28px;line-height:1.05">${l.name}</div>
      <div style="font-size:26px;color:${l.sub};margin-top:18px;line-height:1.35;max-width:560px">${l.marquee}</div>
    </div>
    <img src="${cardUri}" style="height:470px;border-radius:24px;box-shadow:0 24px 60px rgba(0,0,0,0.28)"/></div>`;
}

const BLUE = "#0061a6";
const SITES_TILE = `<svg width="100%" height="100%" viewBox="0 0 16 16">
  <rect width="16" height="16" rx="3.6" fill="#ffffff"/>
  <path d="m3.6 8.4 2.9 2.8L12.6 4.7" fill="none" stroke="${BLUE}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const SPEAKER = `<svg width="26" height="26" viewBox="0 0 16 16" fill="${BLUE}"><path d="M8 2.5 4.5 5.5H2a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h2.5L8 13.5v-11Z"/><path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.3 3.7a6 6 0 0 1 0 8.6" stroke="${BLUE}" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
const CARD = {
  word: "vivir",
  earned: 7,
  options: ["to injure", "definitely", "to live", "pardon", "to kiss"],
  right: 2,
};

function sitesSmall() {
  return `<div style="width:440px;height:280px;background:${BLUE};display:flex;flex-direction:column;
    align-items:center;justify-content:center;gap:22px;font-family:${FONT};color:#fff">
    <div style="width:96px;height:96px">${SITES_TILE}</div>
    <div style="font-size:46px;font-weight:700;letter-spacing:-0.03em;line-height:1">DistractionTax</div></div>`;
}

function challengeCard() {
  const dashes = Array.from(
    { length: 10 },
    (_, i) =>
      `<i style="flex:1;height:9px;border-radius:9px;background:${i < CARD.earned ? "#00ce44" : "#efeef3"}"></i>`,
  ).join("");
  const rows = CARD.options
    .map((label, i) => {
      const hit = i === CARD.right;
      return `<div style="height:52px;border-radius:14px;display:flex;align-items:center;padding:0 24px;font-size:22px;font-weight:500;
        background:${hit ? "#e9fbef" : "#f7f6f6"};color:${hit ? "#0a6900" : "#262626"};
        box-shadow:${hit ? "inset 0 0 0 2.5px #00ce44" : "none"}">${label}</div>`;
    })
    .join("");
  return `<div style="width:500px;background:#fff;border-radius:30px;padding:38px 40px 40px;box-sizing:border-box;
    box-shadow:0 30px 80px rgb(0 0 0 / 0.28),0 4px 14px rgb(0 0 0 / 0.12);color:#262626">
    <div style="display:flex;gap:6px">${dashes}</div>
    <div style="display:flex;align-items:center;justify-content:center;gap:16px;margin:26px 0 30px">
      <span lang="es" style="font-size:62px;font-weight:700;letter-spacing:-0.03em;line-height:1">${CARD.word}</span>
      <span style="width:54px;height:54px;border-radius:50%;background:#e8f5ff;display:flex;align-items:center;justify-content:center">${SPEAKER}</span>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px">${rows}</div></div>`;
}

function sitesMarquee() {
  return `<div style="width:1400px;height:560px;background:${BLUE};display:flex;align-items:center;justify-content:space-between;
    box-sizing:border-box;padding:0 130px 0 110px;font-family:${FONT};color:#fff;overflow:hidden">
    <div style="display:flex;align-items:center;gap:28px">
      <div style="width:112px;height:112px">${SITES_TILE}</div>
      <div style="font-size:68px;font-weight:700;letter-spacing:-0.035em;line-height:1">DistractionTax</div>
    </div>
    ${challengeCard()}</div>`;
}

async function writeTiles(browser, ext, tiles) {
  for (const [file, w, h, html] of tiles) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(`<!doctype html><meta charset=utf-8><style>*{margin:0}</style>${html}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${STORE}/${ext}/assets/${file}` });
    await page.close();
  }
  console.log(`${ext}: promo tiles written`);
}

const only = process.argv[2];
const browser = await chromium.launch();
if (!only || only === "distractiontax")
  await writeTiles(browser, "distractiontax", [
    ["promo-small-440x280.png", 440, 280, sitesSmall()],
    ["promo-marquee-1400x560.png", 1400, 560, sitesMarquee()],
  ]);
for (const l of listings.filter(({ ext }) => !only || only === ext)) {
  const shotPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const shot = readFileSync(
    `${STORE}/${l.ext}/assets/screenshots/1-challenge-correct.png`,
  ).toString("base64");
  await shotPage.setContent(`<style>*{margin:0}</style><img src="data:image/png;base64,${shot}">`);
  const card = await shotPage.screenshot({ clip: { x: 385, y: 115, width: 510, height: 655 } });
  await shotPage.close();
  const cardUri = `data:image/png;base64,${card.toString("base64")}`;

  for (const [file, w, h, html] of [
    ["promo-small-440x280.png", 440, 280, small(l)],
    ["promo-marquee-1400x560.png", 1400, 560, marquee(l, cardUri)],
  ]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(`<!doctype html><meta charset=utf-8><style>*{margin:0}</style>${html}`);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${STORE}/${l.ext}/assets/${file}` });
    await page.close();
  }
  console.log(`${l.ext}: promo tiles written`);
}
await browser.close();
