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
const WINDOW = { left: 72, top: 108, width: 1136, bar: 48 };
const CONTENT = { width: WINDOW.width, height: CANVAS.height - WINDOW.top - WINDOW.bar };
const SCALE = Number(process.env.SHOT_SCALE ?? 1.23);
const TOP_PAD = 26;
const VIEW_W = CONTENT.width / SCALE;
const VIEW_H = CONTENT.height / SCALE;
const ANCHOR = process.env.SHOT_ANCHOR ?? ".title";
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

async function captureContent(page, top) {
  const cdp = await page.context().newCDPSession(page);
  const { data } = await cdp.send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: Math.max(0, top), width: VIEW_W, height: VIEW_H, scale: SCALE },
  });
  await cdp.detach();
  return data;
}

async function topOf(page, selector) {
  return page
    .locator(selector)
    .first()
    .evaluate((node) => node.getBoundingClientRect().top);
}

async function centeredTop(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  return box.y - (VIEW_H - box.height) * 0.4;
}

const CHEVRON = (d) =>
  `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#a3a3a3" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

function frameHtml(caption, file, png) {
  const dots = ["#ff5f57", "#febc2e", "#28c840"]
    .map((c) => `<i style="width:13px;height:13px;border-radius:50%;background:${c}"></i>`)
    .join("");
  return `<!doctype html><meta charset=utf-8><style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{width:${CANVAS.width}px;height:${CANVAS.height}px;background:#f4f4f4;position:relative;overflow:hidden;
      font-family:'Inter Variable','Inter',system-ui,sans-serif;-webkit-font-smoothing:antialiased}
    h1{position:absolute;left:0;right:0;top:30px;text-align:center;color:#0061a6;font-size:44px;font-weight:700;
      letter-spacing:-0.025em;line-height:52px}
    .win{position:absolute;left:${WINDOW.left}px;top:${WINDOW.top}px;width:${WINDOW.width}px;
      height:${CANVAS.height - WINDOW.top + 40}px;background:#fff;border-radius:14px;overflow:hidden;
      box-shadow:0 0 0 1px rgb(0 0 0 / 0.07),0 2px 6px rgb(0 0 0 / 0.04),0 24px 64px rgb(0 0 0 / 0.10)}
    .bar{height:${WINDOW.bar}px;display:flex;align-items:center;gap:20px;padding:0 18px;border-bottom:1px solid #ececec}
    .dots{display:flex;gap:8px}.nav{display:flex;gap:6px}
    .url{flex:1;height:30px;border-radius:15px;background:#f3f3f3;display:flex;align-items:center;padding:0 16px;
      font-size:14px;color:#5f5f5f;font-weight:500}
    .url b{width:1px;height:14px;background:#d6d6d6;margin:0 10px}
    .url span{color:#9b9b9b;font-weight:400}
    img{display:block;width:${CONTENT.width}px;height:${CONTENT.height}px}
  </style>
  <h1>${caption}</h1>
  <div class="win"><div class="bar"><div class="dots">${dots}</div>
    <div class="nav">${CHEVRON("M10 3.5 5.5 8l4.5 4.5")}${CHEVRON("M6 3.5 10.5 8 6 12.5")}</div>
    <div class="url">DistractionTax<b></b><span>${file}</span></div></div>
    <img src="data:image/png;base64,${png}"></div>`;
}

async function compose(ctx, { caption, file, png }, path) {
  const page = await ctx.newPage();
  await page.setViewportSize(CANVAS);
  await page.setContent(frameHtml(caption, file, png));
  await page.evaluate(() => document.fonts.ready);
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
    await page.setViewportSize({ width: Math.round(VIEW_W), height: 1000 });
    for (let i = 0; i < 3 && !page.url().startsWith("chrome-extension://"); i++) {
      try {
        await page.goto("https://youtube.com/", { waitUntil: "commit", timeout: 20000 });
      } catch {}
      await page.waitForTimeout(800);
    }
    if (!page.url().startsWith(`chrome-extension://${extId}/challenge.html`))
      throw new Error("youtube.com did not redirect to the Challenge");
    await page.addStyleTag({ content: "html { scrollbar-width: none; }" });
    await page.waitForSelector(".speak:not([hidden])", { timeout: 15000 });
    await page.mouse.move(0, 0);

    for (let i = 0; i < 3; i++) {
      await pickByKey(page, true);
      await page.waitForTimeout(PICK_WAIT_MS + 400);
    }
    const anchor = (await topOf(page, ANCHOR)) - TOP_PAD;
    if (!(await page.locator(".speak").isVisible())) throw new Error("speaker button hidden");
    shots.push({
      name: "1-challenge.png",
      caption: "Open a blocked site, get a Spanish word",
      file: "challenge.html",
      png: await captureContent(page, anchor),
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
      caption: "Ten right answers unlock it",
      file: "challenge.html",
      png: await captureContent(page, anchor),
    });
    if (!(await page.locator(".options button.hit").count()))
      throw new Error("the correct-pick shot was taken after the next word appeared");
    await page.waitForTimeout(PICK_WAIT_MS + 400);

    for (let i = 0; i < 3; i++) {
      await pickByKey(page, true);
      await page.waitForTimeout(PICK_WAIT_MS + 400);
    }
    await page.waitForSelector(".passed-title", { timeout: 3000 });
    await page.waitForTimeout(150);
    shots.push({
      name: "3-unlocked.png",
      caption: "Then you get five minutes",
      file: "challenge.html",
      png: await captureContent(page, await centeredTop(page, ".card")),
    });
    await page.close();

    const opt = await ctx.newPage();
    await opt.setViewportSize({ width: Math.round(VIEW_W), height: 1000 });
    await opt.goto(`chrome-extension://${extId}/options.html`);
    await opt.waitForSelector(".site-input");
    await opt.addStyleTag({ content: "html { scrollbar-width: none; }" });
    await opt.fill(".site-input", "twitch.tv");
    await opt.click(".site-add");
    await answerPermissionPrompt(display, true);
    await opt.waitForSelector(".site-name:text('twitch.tv')");
    await opt.locator(".site-input").blur();
    await opt.mouse.move(0, 0);
    await opt.waitForTimeout(300);
    // 16px lower pushes the page footnote fully below the frame instead of halving it.
    shots.push({
      name: "4-blocklist.png",
      caption: "You pick the sites",
      file: "options.html",
      png: await captureContent(opt, (await topOf(opt, ".title")) - TOP_PAD - 16),
    });
    await opt.locator(".switch").click();
    await opt.close();

    const gate = await ctx.newPage();
    await gate.setViewportSize({ width: Math.round(VIEW_W), height: 1000 });
    await gate.goto(
      `chrome-extension://${extId}/challenge.html?surface=youtube.com#https://youtube.com/`,
    );
    await gate.waitForSelector("text=Open Anki to review your cards.", { timeout: 10000 });
    await gate.addStyleTag({ content: "html { scrollbar-width: none; }" });
    await gate.mouse.move(0, 0);
    await gate.waitForTimeout(300);
    shots.push({
      name: "5-anki.png",
      caption: "Or unlock with ten Anki reviews",
      file: "challenge.html",
      png: await captureContent(gate, (await topOf(gate, ANCHOR)) - TOP_PAD),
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
