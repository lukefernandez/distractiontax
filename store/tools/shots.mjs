import { writeFileSync } from "node:fs";
import { answerPermissionPrompt, launch, GLOSS, REPO, unpackStoreZip } from "./harness.mjs";
import { PICK_WAIT_MS } from "./pick-wait.mjs";
const ROOT = `${REPO}/store`;

async function prep(page) {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.waitForTimeout(300);
}

async function shoot(page, path, { y = 0, width = 1152 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y, width, height: (width * 5) / 8, scale: 1280 / width },
  });
  writeFileSync(path, Buffer.from(data, "base64"));
}

async function correctIndex(page) {
  const gloss = GLOSS.get((await page.locator(".prompt").first().textContent()).trim());
  const texts = await page.locator(".options button").allTextContents();
  return texts.findIndex((t) => t.replace(/^\s*\d+\s*/, "").trim() === gloss);
}

async function answer(page, n) {
  for (let i = 0; i < n; i++) {
    await page
      .locator(".options button")
      .nth(await correctIndex(page))
      .click();
    await page.waitForTimeout(700);
  }
}

async function shootAnkiMode(opt, out) {
  await shoot(opt, `${out}/4-anki-mode.png`);
}

async function capture({ ext, port, open }) {
  const { ctx, extId, kill } = await launch(unpackStoreZip(ext), port);
  const out = `${ROOT}/${ext}/assets/screenshots`;
  try {
    const page = await ctx.newPage();
    await open(page, extId);
    await page.waitForSelector(".options button");
    await prep(page);

    await answer(page, 6);
    await page
      .locator(".options button")
      .nth(await correctIndex(page))
      .click();
    await page.waitForTimeout(120);
    await shoot(page, `${out}/1-challenge-correct.png`);
    await page.waitForTimeout(700);

    const right = await correctIndex(page);
    await page
      .locator(".options button")
      .nth((right + 1) % 5)
      .click();
    await page.waitForTimeout(250);
    await shoot(page, `${out}/2-challenge-miss.png`);
    await page.waitForTimeout(900);

    await answer(page, 2);
    await page
      .locator(".options button")
      .nth(await correctIndex(page))
      .click();
    await page.waitForSelector(".passed-title", { timeout: 3000 });
    await page.waitForTimeout(150);
    await shoot(page, `${out}/3-pass.png`);
    await page.close();

    const opt = await ctx.newPage();
    await opt.goto(`chrome-extension://${extId}/options.html`);
    await opt.waitForSelector(".switch");
    await prep(opt);
    await shootAnkiMode(opt, out);

    await opt.locator(".switch").click();
    await opt.close();
    const gate = await ctx.newPage();
    await open(gate, extId);
    await gate.waitForSelector("text=Open Anki to review your cards.", { timeout: 10000 });
    await prep(gate);
    await shoot(gate, `${out}/5-anki-gate.png`);
    console.log(`${ext}: screenshots written to ${out}`);
  } finally {
    await kill();
  }
}

const CANVAS = { width: 1280, height: 800 };
const VIEWPORT = { width: 1152, height: 1000 };
// Seeds the quiz draw so the words repeat run to run and every gloss fits on one line.
const SEED = 5523;

function seedRandom(seed) {
  let a = seed;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The UI's own ink and paper tokens, and its Inter, so caption and capture read as one surface.
const INK = "#262626";
const PAPER = "#f7f6f6";
// 23/16 keeps the 26rem card a whole number of pixels wide, so the capture is never resampled.
const SCALE = 1.4375;

async function captureCard(card) {
  const box = await card.boundingBox();
  const cdp = await card.page().context().newCDPSession(card.page());
  const { data } = await cdp.send("Page.captureScreenshot", {
    format: "png",
    clip: {
      x: box.x,
      y: Math.round(box.y),
      width: box.width,
      height: Math.ceil(box.height),
      scale: SCALE,
    },
  });
  await cdp.detach();
  return data;
}

function frameHtml({ caption, png }) {
  return `<!doctype html><meta charset=utf-8><style>
    *{margin:0;box-sizing:border-box}
    body{width:${CANVAS.width}px;height:${CANVAS.height}px;overflow:hidden;background:${PAPER};
      display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:72px;padding:0 96px;
      -webkit-font-smoothing:antialiased}
    h1{font-family:'Inter',sans-serif;font-size:48px;line-height:1.2;font-weight:500;letter-spacing:-0.02em;
      color:${INK};text-wrap:balance}
    img{display:block;border-radius:${20 * SCALE}px;box-shadow:0 1px 2px rgb(0 0 0/.04),0 12px 32px -8px rgb(0 0 0/.1)}
  </style><h1>${caption}</h1><img src="data:image/png;base64,${png}">`;
}

async function renderedFont(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  const { root } = await cdp.send("DOM.getDocument");
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  await cdp.send("CSS.enable");
  const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  await cdp.detach();
  return fonts.map((f) => f.familyName);
}

async function compose(ctx, shot, path) {
  const page = await ctx.newPage();
  await page.setViewportSize(CANVAS);
  await page.setContent(frameHtml(shot));
  await page.evaluate(() => document.fonts.ready);
  const fonts = await renderedFont(page, "h1");
  if (fonts.join() !== "Inter") throw new Error(`caption rendered in ${fonts}, not Inter`);
  await page.screenshot({ path });
  await page.close();
}

async function pickByKey(page, right) {
  const options = await page.locator(".options button").count();
  const index = await correctIndex(page);
  await page.keyboard.press(String((right ? index : (index + 1) % options) + 1));
}

async function captureSites() {
  const out = `${ROOT}/distractiontax/assets/screenshots`;
  const { ctx, extId, display, kill } = await launch(unpackStoreZip("distractiontax"), 9471, [
    "--enable-speech-dispatcher",
  ]);
  const shots = [];
  try {
    await ctx.addInitScript(seedRandom, SEED);
    const page = await ctx.newPage();
    await page.setViewportSize(VIEWPORT);
    for (let i = 0; i < 3 && !page.url().startsWith("chrome-extension://"); i++) {
      try {
        await page.goto("https://youtube.com/", { waitUntil: "commit", timeout: 20000 });
      } catch {}
      await page.waitForTimeout(800);
    }
    if (!page.url().startsWith(`chrome-extension://${extId}/challenge.html`))
      throw new Error("youtube.com did not redirect to the Challenge");
    await page.waitForSelector(".speak:not([hidden])", { timeout: 15000 });
    await page.mouse.move(0, 0);
    const uiFonts = await renderedFont(page, ".prompt");
    if (uiFonts.join() !== "Inter")
      throw new Error(`the Challenge rendered in ${uiFonts}, not Inter`);
    const challenge = page.locator(".card").first();

    for (let i = 0; i < 3; i++) {
      await pickByKey(page, true);
      await page.waitForTimeout(PICK_WAIT_MS + 400);
    }
    if (!(await page.locator(".speak").isVisible())) throw new Error("speaker button hidden");
    shots.push({
      name: "1-challenge.png",
      caption: "Block distracting sites.",
      png: await captureCard(challenge),
    });

    for (let i = 0; i < 3; i++) {
      await pickByKey(page, true);
      await page.waitForTimeout(PICK_WAIT_MS + 400);
    }
    await pickByKey(page, true);
    await page.waitForSelector(".options button.hit");
    await page.waitForTimeout(330);
    shots.push({
      name: "2-correct.png",
      caption: "Unlock them by studying Spanish vocab words.",
      png: await captureCard(challenge),
    });
    if (!(await page.locator(".options button.hit").count()))
      throw new Error("the correct-pick shot was taken after the next word appeared");
    await page.close();

    const opt = await ctx.newPage();
    await opt.setViewportSize(VIEWPORT);
    await opt.goto(`chrome-extension://${extId}/options.html`);
    await opt.waitForSelector(".site-input");
    await opt.fill(".site-input", "twitch.tv");
    await opt.click(".site-add");
    await answerPermissionPrompt(display, true);
    await opt.waitForSelector(".site-name:text('twitch.tv')");
    await opt.locator(".site-input").blur();
    await opt.mouse.move(0, 0);
    await opt.waitForTimeout(300);
    shots.push({
      name: "3-blocklist.png",
      caption: "You choose what to block",
      png: await captureCard(opt.locator(".card", { has: opt.locator(".site-input") })),
    });

    for (const shot of shots) await compose(ctx, shot, `${out}/${shot.name}`);
    console.log(`distractiontax: screenshots written to ${out}`);
  } finally {
    await kill();
  }
}

const only = process.argv[2];
if (!only || only === "distractiontax") await captureSites();
if (!only || only === "distractiontax-x")
  await capture({
    ext: "distractiontax-x",
    port: 9481,
    open: (page, extId) =>
      page.goto(
        `chrome-extension://${extId}/challenge.html?surface=x-discovery&name=${encodeURIComponent("For You & Explore")}` +
          `&return=${encodeURIComponent("https://x.com/home")}&label=${encodeURIComponent("For You is locked.")}`,
      ),
  });
