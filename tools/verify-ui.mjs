/* Browser verification for the overlay pass.
   - logs in, walks every screen at desktop / tablet / 360px
   - geometric check: does any decoration rectangle touch a text rect?
   - pointer-events check on every decoration
   - prefers-reduced-motion computed-style check
   - screenshots the key states for eyeballing
   Run: node tools/verify-ui.mjs                                          */
import puppeteer from "puppeteer-core";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const OUT = "C:/Users/Admin/AppData/Local/Temp/opencode";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 834, height: 1112 },
  { name: "mobile", width: 360, height: 740 },
];

const ROUTES = [
  ["home", "#/home"],
  ["hub", "#/gifts"],
  ["chart", "#/gifts/chart"],
  ["flowers", "#/gifts/flowers"],
  ["rewind", "#/gifts/rewind"],
  ["final", "#/final"],
];

/* measured inside the page */
function measure() {
  const overlaps = [];
  const noPE = [];
  const counts = { texts: 0, decors: 0 };

  // ---- decoration leaves
  const decorSels = [
    ".sprig", ".sparkle", ".drift", ".confetti", ".vine-corner",
    ".deco-svg", ".tape-deco", ".tape-img", ".nav-deco", ".petal",
    ".candle-glow", ".bouquet-shadow",
  ];
  const decors = [];
  for (const sel of decorSels) {
    document.querySelectorAll(sel).forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      if (cs.pointerEvents !== "none") {
        noPE.push(sel + " -> " + cs.pointerEvents);
      }
      decors.push({
        sel,
        cls: typeof el.className === "string" ? el.className : "",
        x: r.x, y: r.y, w: r.width, h: r.height,
        z: cs.zIndex,
        effZ: (() => {
          let n = el;
          while (n && n !== document.documentElement) {
            const s = getComputedStyle(n);
            if (s.position !== "static" && s.zIndex !== "auto") {
              const z = parseInt(s.zIndex, 10);
              if (!Number.isNaN(z)) return z;
            }
            n = n.parentElement;
          }
          return 0;
        })(),
      });
    });
  }
  counts.decors = decors.length;

  // ---- text rects (client rects of each text node)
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
        t: t.slice(0, 46),
        sel: el.tagName + (typeof el.className === "string" && el.className ? "." + el.className.split(" ")[0] : ""),
        el,
      });
    }
  }
  counts.texts = texts.length;

  // ---- intersections: geometric touch, then paint-order classification.
  // The spec forbids decorations COVERING text (painting on top of it);
  // sitting behind at a lower z-index is explicitly allowed. effZ() finds
  // the stacking level an element actually paints at (nearest positioned
  // ancestor with a numeric z-index, else 0).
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
  for (const d of decors) {
    for (const t of texts) {
      const ix = Math.max(0, Math.min(d.x + d.w, t.x + t.w) - Math.max(d.x, t.x));
      const iy = Math.max(0, Math.min(d.y + d.h, t.y + t.h) - Math.max(d.y, t.y));
      if (ix > 3 && iy > 3) {
        // resolve paint order: decor's effective z vs the text run's
        const tz = t.el ? effZ(t.el) : 0;
        overlaps.push({
          decor: d.sel + (d.cls ? "." + d.cls.split(" ")[0] : ""),
          decorZ: d.z,
          decorEffZ: d.effZ,
          text: t.t,
          textSel: t.sel,
          textEffZ: tz,
          covers: d.effZ > tz,
          area: Math.round(ix * iy),
        });
      }
    }
  }
  return { overlaps, noPE, counts };
}

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ["--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage"],
});

try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text());
  });

  await page.setViewport({ width: 1440, height: 901 });
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await wait(900);

  /* ---------- login states ---------- */
  await page.type('input[type="text"]', "nemo");
  await page.type('input[type="password"]', "twentytwo");
  await page.screenshot({ path: `${OUT}/ui-login-D1441.png` });
  const btn = await page.$(".seal-btn");
  if (btn) {
    await btn.screenshot({ path: `${OUT}/ui-seal-default-S11.png` });
    await page.hover(".seal-btn");
    await wait(450);
    await btn.screenshot({ path: `${OUT}/ui-seal-hover-S12.png` });
  } else {
    errors.push("MISSING .seal-btn on login");
  }

  /* ---------- wrong password error copy (fresh load) ---------- */
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await wait(700);
  await page.type('input[type="text"]', "wrong");
  await page.type('input[type="password"]', "nope");
  await page.click(".seal-btn");
  await wait(700);
  const errText = await page.evaluate(() => document.body.innerText.includes("Hmm, that doesn't look right. Try again."));
  console.log("LOGIN ERROR COPY:", errText ? "ok" : "MISSING");

  /* ---------- log in for real (fresh load, no stale react state) ---------- */
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await wait(700);
  await page.type('input[type="text"]', "nemo");
  await page.type('input[type="password"]', "twentytwo");
  await page.click(".seal-btn");
  await page.waitForFunction(() => location.hash.includes("/home"), { timeout: 10000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await wait(4600); // let the blooms finish before measuring/screenshotting

  /* ---------- measurements: every route x viewport ---------- */
  const report = {};
  for (const vp of VIEWPORTS) {
    await page.setViewport({ width: vp.width, height: vp.height + (vp.name === "desktop" ? 3 : 1) });
    for (const [key, hash] of ROUTES) {
      await page.evaluate((h) => { location.hash = h; }, hash);
      await wait(key === "home" ? 4600 : 1600);
      const m = await page.evaluate(measure);
      report[`${key}@${vp.name}`] = m;
    }
  }

  /* ---------- reduced motion ---------- */
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.evaluate(() => { location.hash = "#/home"; });
  await wait(1200);
  const rm = await page.evaluate(() => {
    const cs = (sel) => (document.querySelector(sel) ? getComputedStyle(document.querySelector(sel)) : null);
    const dur = (sel) => {
      const s = cs(sel);
      if (!s) return "MISSING";
      const v = s.animationDuration;
      const sec = v.includes("ms") ? parseFloat(v) / 1000 : parseFloat(v);
      return s.animationName + "@" + v + (sec > 0.01 ? " LONG!" : " ok");
    };
    const bloom = cs(".bloom");
    return {
      sprig: dur(".sprig"),
      sparkleOpacity: cs(".sparkle") ? cs(".sparkle").opacity : "MISSING",
      petals: cs(".petals") ? cs(".petals").display : "MISSING",
      vine: dur(".vine"),
      petal: dur(".petal"),
      bloomScale: bloom ? (bloom.scale || bloom.transform) : "MISSING",
      bloomOpacity: bloom ? bloom.opacity : "MISSING",
      sprigCount: document.querySelectorAll(".sprig").length,
      decoStillVisible: (() => {
        const s = cs(".sprig");
        return s && s.display !== "none" && s.visibility !== "hidden" && parseFloat(s.opacity) > 0.5;
      })(),
    };
  });
  console.log("REDUCED MOTION:", JSON.stringify(rm, null, 1));
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);

  /* ---------- screenshots ---------- */
  const shot = async (file, opts = {}) => {
    await page.screenshot({ path: `${OUT}/${file}`, ...opts });
    console.log("shot:", file);
  };

  // desktop home
  await page.setViewport({ width: 1440, height: 903 });
  await page.evaluate(() => { location.hash = "#/home"; });
  await wait(4600);
  await shot("ui-home-D1443.png");

  // gifts hub, nothing selected (welcome note)
  await page.evaluate(() => { location.hash = "#/gifts"; });
  await wait(1700);
  await shot("ui-hub-D1445.png");

  // chart with active sidebar item (washi + flower)
  await page.evaluate(() => { location.hash = "#/gifts/chart"; });
  await wait(1700);
  await shot("ui-chart-D1447.png");

  // flowers: static bouquet on the page surface
  await page.evaluate(() => { location.hash = "#/gifts/flowers"; });
  await wait(1700);
  await shot("ui-flowers-D1449.png");

  // final
  await page.evaluate(() => { location.hash = "#/final"; });
  await wait(4800);
  await shot("ui-final-D1451.png");

  // mobile home (full page: photos stacked above text)
  await page.setViewport({ width: 360, height: 741 });
  await page.evaluate(() => { location.hash = "#/home"; });
  await wait(4600);
  await shot("ui-home-M361.png", { fullPage: true });

  // mobile gifts: sidebar open from hamburger
  await page.evaluate(() => { location.hash = "#/gifts/chart"; });
  await wait(1700);
  const toggle = await page.$(".spine-toggle");
  if (toggle) {
    await toggle.click();
    await wait(700);
    await shot("ui-chart-MSide363.png");
  } else {
    errors.push("MISSING .spine-toggle on mobile");
  }

  // mobile flowers (vertical scroll)
  await page.evaluate(() => { location.hash = "#/gifts/flowers"; });
  await wait(600);
  const t2 = await page.$(".spine-toggle");
  if (t2) { await t2.click(); await wait(600); await t2.click(); await wait(600); }
  await wait(900);
  await shot("ui-flowers-M365.png", { fullPage: true });

  /* ---------- report ---------- */
  console.log("\n=== OVERLAP / POINTER-EVENTS REPORT ===");
  let totalCovering = 0;
  for (const [k, v] of Object.entries(report)) {
    const covering = v.overlaps.filter((o) => o.covers);
    const behind = v.overlaps.length - covering.length;
    totalCovering += covering.length;
    console.log(
      `${k}: texts=${v.counts.texts} decors=${v.counts.decors} touches=${v.overlaps.length} (behind-ok=${behind} COVERING=${covering.length}) noPE=${v.noPE.length}`
    );
    for (const o of covering.slice(0, 8)) {
      console.log(`   !! COVERS: ${o.decor} effZ=${o.decorEffZ} x ${o.textSel} "${o.text}" area=${o.area} (text z=${o.textEffZ})`);
    }
    for (const o of v.noPE.slice(0, 4)) console.log(`   pe: ${o}`);
  }
  console.log("\nTOTAL covering-text overlaps:", totalCovering);
  console.log("\n=== PAGE ERRORS ===");
  console.log(errors.length ? errors.join("\n") : "none");
} finally {
  await browser.close();
}
