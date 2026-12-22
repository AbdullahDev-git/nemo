/* Probe: which decoration/text pairs cover each other on the mobile letter? */
import puppeteer from "puppeteer-core";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function measure() {
  const overlaps = [];
  const decorSels = [
    ".sprig", ".sparkle", ".drift", ".confetti", ".vine-corner",
    ".deco-svg", ".tape-deco", ".tape-img", ".nav-deco", ".petal",
    ".candle-glow", ".bouquet-shadow",
  ];
  const effZ = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const cs = getComputedStyle(n);
      if (cs.position !== "static" && cs.zIndex !== "auto") {
        const z = parseInt(cs.zIndex, 10);
        if (!Number.isNaN(z)) return z;
      }
      n = n.parentElement;
    }
    return 0;
  };
  const decors = [];
  for (const sel of decorSels) {
    document.querySelectorAll(sel).forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      decors.push({
        sel, cls: typeof el.className === "string" ? el.className : "",
        x: r.x, y: r.y, w: r.width, h: r.height, effZ: effZ(el),
      });
    });
  }
  const texts = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    const t = (n.textContent || "").replace(/\s+/g, " ").trim();
    if (!t) continue;
    const el = n.parentElement;
    if (!el || el.closest('[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const rect of range.getClientRects()) {
      if (rect.width < 6 || rect.height < 6) continue;
      texts.push({
        x: rect.x, y: rect.y, w: rect.width, h: rect.height,
        t: t.slice(0, 60),
        sel: el.tagName + (typeof el.className === "string" && el.className ? "." + el.className.split(" ").join(".") : ""),
        effZ: effZ(el),
      });
    }
  }
  for (const d of decors) {
    for (const t of texts) {
      const ix = Math.max(0, Math.min(d.x + d.w, t.x + t.w) - Math.max(d.x, t.x));
      const iy = Math.max(0, Math.min(d.y + d.h, t.y + t.h) - Math.max(d.y, t.y));
      if (ix > 3 && iy > 3 && d.effZ > t.effZ) {
        overlaps.push({
          decor: d.sel + (d.cls ? "." + d.cls.split(" ").join(".") : ""),
          decorZ: d.effZ,
          decorRect: [Math.round(d.x), Math.round(d.y), Math.round(d.w), Math.round(d.h)],
          text: t.t, textSel: t.sel, textZ: t.effZ,
          textRect: [Math.round(t.x), Math.round(t.y), Math.round(t.w), Math.round(t.h)],
          area: Math.round(ix * iy),
        });
      }
    }
  }
  return overlaps;
}

const browser = await puppeteer.launch({
  executablePath: EDGE, headless: true,
  args: ["--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 741 });
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await wait(700);
  await page.type('input[type="text"]', "nemo");
  await page.type('input[type="password"]', "twentytwo");
  await page.click(".seal-btn");
  await page.waitForFunction(() => location.hash.includes("/home"), { timeout: 10000 });
  await wait(1200);
  await page.evaluate(() => { location.hash = "#/gifts/envelope"; });
  await wait(1600);
  await page.click(".env-stage");
  await wait(3600);
  const cov = await page.evaluate(measure);
  console.log(JSON.stringify(cov, null, 2));
} finally {
  await browser.close();
}
