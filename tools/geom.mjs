import puppeteer from "puppeteer-core";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ["--disable-gpu", "--no-sandbox"] });
const fmt = (o) => JSON.stringify(o, null, 1);
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.setViewport({ width: 1440, height: 903 });
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await wait(700);
  await page.type('input[type="text"]', "nemo");
  await page.type('input[type="password"]', "twentytwo");
  await page.click(".seal-btn");
  await page.waitForFunction(() => location.hash.includes("/home"));
  await wait(900);
  const go = async (h, ms = 1500) => { await page.evaluate((x) => (location.hash = x), h); await wait(ms); };
  const all = (sels) => page.evaluate((ss) => {
    const out = {};
    for (const s of ss) {
      out[s] = [...document.querySelectorAll(s)].map((el) => {
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), st: (el.getAttribute("style") || "").slice(0, 80) };
      });
    }
    return out;
  }, sels);

  await go("#/gifts/chart");
  console.log("CHART CLOSED");
  console.log(fmt(await all([".chart-folded", ".ribbon", ".seal-22", ".tap-hint", ".stage-head .sub", ".crease"])));

  await page.click(".chart-folded");
  await wait(2800);
  console.log("CHART OPEN");
  console.log(fmt(await all([
    ".board", ".board-photo", ".board-text h3", ".board-close",
    ".tape-deco", ".deco-svg", ".heart-deco", ".sparkle", ".sprig",
  ])));

  await go("#/gifts/envelope");
  console.log("ENV CLOSED");
  console.log(fmt(await all([
    ".env-stage", ".env-flap", ".wax-seal", ".env-stamp", ".env-postmark",
    ".hand-name", ".hand-22", ".env-hand", ".stage-head .sub",
  ])));

  await page.click(".env-stage");
  await wait(3600);
  console.log("LETTER");
  console.log(fmt(await all([
    ".letter-full", ".letter-head", ".head-orn", ".letter-row", ".letter-copy",
    ".letter-photo", ".letter-sign", ".tape-deco", ".sprig", ".blue-sprig", ".letter-close",
  ])));
} finally { await browser.close(); }
