import puppeteer from "puppeteer-core";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const OUT = "C:/Users/Admin/AppData/Local/Temp/opencode";
const stamp = Date.now().toString(36);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ["--disable-gpu", "--no-sandbox"] });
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

  await go("#/gifts/jar");
  await page.click(".jar-btn"); // cork
  await wait(1100);
  await page.click(".jar-btn"); // chit 1
  await wait(1600);
  await page.screenshot({ path: `${OUT}/v-${stamp}-jar-early.png` });

  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  for (let i = 0; i < 21; i++) { await page.click(".jar-btn"); await wait(90); }
  await wait(700);
  await page.screenshot({ path: `${OUT}/v-${stamp}-jar-done.png` });

  await go("#/gifts/rewind");
  await wait(800);
  await page.screenshot({ path: `${OUT}/v-${stamp}-rewind.png` });

  await go("#/final");
  await wait(800);
  await page.screenshot({ path: `${OUT}/v-${stamp}-final-locked.png` });

  await go("#/gifts/chart");
  await page.click(".chart-folded");
  await wait(2800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(300);
  await page.screenshot({ path: `${OUT}/v-${stamp}-chart-open.png` });

  await go("#/gifts/envelope");
  await page.screenshot({ path: `${OUT}/v-${stamp}-env-closed.png` });
  console.log("stamp:", stamp);
} finally { await browser.close(); }
