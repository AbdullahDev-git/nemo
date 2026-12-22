/* one-off DOM probe for the sidebar active-item decoration */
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
  await page.evaluate(() => { location.hash = "#/gifts/chart"; });
  await wait(2000);

  const info = await page.evaluate(() => {
    const out = {};
    out.hash = location.hash;
    const actives = [...document.querySelectorAll(".nav-item.active")];
    out.activeCount = actives.length;
    out.activeTexts = actives.map((a) => a.innerText.replace(/\n/g, " | ").slice(0, 60));
    const decos = [...document.querySelectorAll(".nav-deco")];
    out.decoCount = decos.length;
    out.decos = decos.map((d) => {
      const r = d.getBoundingClientRect();
      const cs = getComputedStyle(d);
      const w = d.querySelector(".washi");
      const f = d.querySelector(".nav-flower");
      const wr = w ? w.getBoundingClientRect() : null;
      const wcs = w ? getComputedStyle(w) : null;
      const fr = f ? f.getBoundingClientRect() : null;
      return {
        rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        display: cs.display, vis: cs.visibility, op: cs.opacity, z: cs.zIndex, pe: cs.pointerEvents,
        parentPos: getComputedStyle(d.parentElement).position,
        washi: wr ? [Math.round(wr.x), Math.round(wr.y), Math.round(wr.width), Math.round(wr.height)] : null,
        washiOp: wcs ? wcs.opacity : null,
        washiAnim: wcs ? wcs.animationName + " " + wcs.animationDuration : null,
        flower: fr ? [Math.round(fr.x), Math.round(fr.y), Math.round(fr.width), Math.round(fr.height)] : null,
      };
    });
    // what does the active item look like
    const a0 = actives[0];
    if (a0) {
      const cs = getComputedStyle(a0);
      out.activeItem = { bg: cs.backgroundColor, overflow: cs.overflow, pos: cs.position };
      out.activeHTML = a0.innerHTML.slice(0, 400);
    }
    return out;
  });
  console.log(JSON.stringify(info, null, 1));

  // close-up screenshot of the sidebar
  const spine = await page.$(".spine");
  if (spine) {
    await spine.screenshot({ path: "C:/Users/Admin/AppData/Local/Temp/opencode/probe-spine.png" });
    console.log("shot: probe-spine.png");
  }
} finally {
  await browser.close();
}
