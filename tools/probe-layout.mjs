/* geometric confirmation for the remaining visual checklist items:
   1. desktop home: polaroids vs letter text (no overlap, gap size)
   2. tablet + mobile home: photo stacked ABOVE text (polaroid bottom <= letter top)
   3. mobile gifts: hamburger opens the sidebar, active nav-deco sized
   Run: node tools/probe-layout.mjs                                        */
import puppeteer from "puppeteer-core";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ["--disable-gpu", "--no-sandbox"],
});
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR:", e.message));
  await page.setViewport({ width: 1440, height: 903 });
  await page.goto("http://localhost:5173/", { waitUntil: "domcontentloaded" });
  await wait(800);
  await page.type('input[type="text"]', "nemo");
  await page.type('input[type="password"]', "twentytwo");
  await page.click(".seal-btn");
  await page.waitForFunction(() => location.hash.includes("/home"), { timeout: 10000 });
  await wait(4700);

  const layoutProbe = () => {
    const rects = (sel) =>
      [...document.querySelectorAll(sel)].map((el) => {
        const r = el.getBoundingClientRect();
        return { sel, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      });
    const out = { viewport: innerWidth, polaroids: rects(".polaroid"), letter: rects(".letter") };
    // text runs of the letter
    out.letterTexts = [...document.querySelectorAll(".letter p, .letter h2")].map((el) => {
      const r = el.getBoundingClientRect();
      return { t: (el.textContent || "").slice(0, 30), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    });
    // overlap polaroid x letter (whole boxes) and polaroid x each text run
    out.boxOverlaps = [];
    for (const p of out.polaroids) {
      for (const l of [...out.letter, ...out.letterTexts]) {
        const ix = Math.max(0, Math.min(p.x + p.w, l.x + l.w) - Math.max(p.x, l.x));
        const iy = Math.max(0, Math.min(p.y + p.h, l.y + l.h) - Math.max(p.y, l.y));
        if (ix > 2 && iy > 2) out.boxOverlaps.push({ p: `(${p.x},${p.y},${p.w}x${p.h})`, l: l.t || "letter-box", ix, iy });
      }
    }
    // stacking: are polaroids above the letter vertically (stacked layout)?
    out.stacked = out.polaroids.length > 0 && out.letter.length > 0
      ? out.polaroids.every((p) => p.y + p.h <= out.letter[0].y + 4)
      : null;
    return out;
  };

  for (const vp of [
    { name: "desktop", width: 1440, height: 903 },
    { name: "tablet", width: 834, height: 1112 },
    { name: "mobile", width: 360, height: 741 },
  ]) {
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.evaluate(() => { location.hash = "#/home"; });
    await wait(vp.name === "desktop" ? 4700 : 1600);
    const r = await page.evaluate(layoutProbe);
    console.log(`\n--- home @ ${vp.name} (${r.viewport}px) ---`);
    console.log("polaroids:", JSON.stringify(r.polaroids));
    console.log("letter:", JSON.stringify(r.letter));
    console.log("box overlaps:", r.boxOverlaps.length ? JSON.stringify(r.boxOverlaps) : "none");
    console.log("all photos above text (stacked):", r.stacked);
  }

  /* mobile: hamburger opens sidebar, active deco sized */
  await page.setViewport({ width: 360, height: 741 });
  await page.evaluate(() => { location.hash = "#/gifts/chart"; });
  await wait(1600);
  const closed = await page.evaluate(() => {
    const s = document.querySelector(".spine");
    const r = s.getBoundingClientRect();
    return { open: s.classList.contains("open"), x: Math.round(r.x), w: Math.round(r.width) };
  });
  console.log("\n--- mobile sidebar (closed) ---", JSON.stringify(closed));
  await page.click(".spine-toggle");
  await wait(700);
  const opened = await page.evaluate(() => {
    const s = document.querySelector(".spine");
    const r = s.getBoundingClientRect();
    const d = document.querySelector(".nav-deco");
    const dr = d ? d.getBoundingClientRect() : null;
    const active = document.querySelector(".nav-item.active");
    return {
      open: s.classList.contains("open"),
      x: Math.round(r.x), w: Math.round(r.width), visible: r.x >= -2 && r.width > 100,
      activeText: active ? active.innerText.replace(/\n/g, " | ") : null,
      deco: dr ? [Math.round(dr.x), Math.round(dr.y), Math.round(dr.width), Math.round(dr.height)] : "MISSING",
      scrim: !!document.querySelector(".scrim"),
    };
  });
  console.log("--- mobile sidebar (open) ---", JSON.stringify(opened));
} finally {
  await browser.close();
}
