import puppeteer from "puppeteer-core";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const ck = (n, ok, d = "") => { out.push(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  [" + d + "]" : ""}`); };
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ["--disable-gpu", "--no-sandbox"] });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => out.push("pageerror: " + e.message));
  await page.setViewport({ width: 1440, height: 903 });
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await wait(700);
  await page.type('input[type="text"]', "nemo");
  await page.type('input[type="password"]', "twentytwo");
  await page.click(".seal-btn");
  await page.waitForFunction(() => location.hash.includes("/home"));
  await wait(800);
  const go = async (h, ms = 1400) => { await page.evaluate((x) => (location.hash = x), h); await wait(ms); };

  /* chart: Tab onto the folded chart, press Enter */
  await go("#/gifts/chart");
  let reached = false;
  for (let i = 0; i < 25 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await page.evaluate(() =>
      document.activeElement?.classList?.contains("chart-folded") ?? false
    );
  }
  const ring = await page.evaluate(() => {
    const cs = getComputedStyle(document.activeElement);
    return { outline: cs.outlineStyle + " " + cs.outlineWidth, tag: document.activeElement.className };
  });
  await page.keyboard.press("Enter");
  await wait(2700);
  const chartOpen = await page.evaluate(() => !!document.querySelector(".board"));
  ck("chart opens with Enter (focus ring present)", chartOpen && reached && ring.outline !== "none",
    JSON.stringify({ ...ring, reached, chartOpen }));
  const closeFocus = await page.evaluate(() => { const b = document.querySelector(".board-close"); b.focus(); return document.activeElement === b; });
  await page.keyboard.press("Enter");
  await wait(900);
  const chartClosed = await page.evaluate(() => !!document.querySelector(".chart-folded"));
  ck("chart closes with Enter on close control", closeFocus && chartClosed);

  /* envelope: Enter on the seal */
  await go("#/gifts/envelope");
  await page.evaluate(() => document.querySelector(".env-stage").focus());
  await page.keyboard.press("Enter");
  await wait(3600);
  const envOpen = await page.evaluate(() => !!document.querySelector(".letter-full.settled"));
  ck("envelope opens with Enter", envOpen);
  await page.evaluate(() => document.querySelector(".letter-close").focus());
  await page.keyboard.press("Enter");
  await wait(900);
  const envClosed = await page.evaluate(() => !!document.querySelector(".env-stage:not(.gone)"));
  ck("letter folds back with Enter", envClosed);

  /* jar: Enter pops the cork, then a chit */
  await go("#/gifts/jar");
  await page.evaluate(() => document.querySelector(".jar-btn").focus());
  await page.keyboard.press("Enter");
  await wait(1100);
  await page.keyboard.press("Enter");
  await wait(1500);
  const jar = await page.evaluate(() => ({
    cork: !!document.querySelector(".cork.off"),
    counter: document.querySelector(".counter")?.textContent?.trim(),
    note: !!document.querySelector(".reason-note"),
  }));
  ck("jar: Enter pops cork then pulls a chit", jar.cork && /1 of 22/.test(jar.counter || "") && jar.note, JSON.stringify(jar));

  console.log(out.join("\n"));
  if (out.some((l) => l.startsWith("FAIL") || l.startsWith("pageerror"))) process.exitCode = 1;
} finally { await browser.close(); }
