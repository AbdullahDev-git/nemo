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

  await go("#/gifts/chart");
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(500);
  await page.screenshot({ path: `${OUT}/a-${stamp}-1-chart-closed.png` });

  await page.click(".chart-folded");
  await wait(2800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(300);
  await page.screenshot({ path: `${OUT}/a-${stamp}-2-chart-open.png` });
  await page.screenshot({ path: `${OUT}/a-${stamp}-3-chart-open-full.png`, fullPage: true });

  await go("#/gifts/envelope");
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(500);
  await page.screenshot({ path: `${OUT}/a-${stamp}-4-env-closed.png` });

  await page.click(".env-stage");
  await wait(3800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(300);
  await page.screenshot({ path: `${OUT}/a-${stamp}-5-letter.png` });
  await page.screenshot({ path: `${OUT}/a-${stamp}-6-letter-full.png`, fullPage: true });
  /* scroll the letter to its middle and end */
  await page.evaluate(() => { const s = document.querySelector(".letter-scroll"); if (s) s.scrollTop = s.scrollHeight * 0.45; });
  await wait(400);
  await page.screenshot({ path: `${OUT}/a-${stamp}-7-letter-mid.png` });
  console.log("stamp:", stamp);
} finally { await browser.close(); }
