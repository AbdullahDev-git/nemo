/* Browser verification for the gift-rebuild pass.
   - sidebar renumbering (gifts 1-4), heart/mirror routes gone
   - chart: 3D fold open/close, 6 photos, centre text, notepad kept
   - envelope: seal crack → flap → letter rise → single scrolling sheet
   - jar: cork, 22 chits, arc flight, counter, hearts, all-done, read again
   - rewind: countdown ticks from Date.now(), no video/Proceed before unlock
   - final: locked note (exact copy) vs memoryWatched flag
   - text-covering overlap check + page errors on the new screens
   Run: node tools/verify-gifts.mjs                                               */
import puppeteer from "puppeteer-core";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const OUT = "C:/Users/Admin/AppData/Local/Temp/opencode";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const errors = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  [" + detail + "]" : ""}`);
}

/* geometric overlap: decoration rectangles vs text rects.
   covers = decoration paints ON TOP of text (forbidden). */
function measure() {
  const overlaps = [];
  const noPE = [];
  const decorSels = [
    ".sprig", ".sparkle", ".drift", ".confetti", ".vine-corner",
    ".deco-svg", ".tape-deco", ".nav-deco", ".candle-glow",
    ".ribbon", ".seal-22", ".locked-tape", ".photo-tape",
    ".blue-sprig", ".bouquet-shadow",
  ];
  const decors = [];
  for (const sel of decorSels) {
    document.querySelectorAll(sel).forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      if (cs.pointerEvents !== "none") noPE.push(sel + " -> " + cs.pointerEvents);
      decors.push({
        sel, x: r.x, y: r.y, w: r.width, h: r.height,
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
      texts.push({ x: rect.x, y: rect.y, w: rect.width, h: rect.height, t: t.slice(0, 40), el });
    }
  }
  const effZ = (el) => {
    let m = el;
    while (m && m !== document.documentElement) {
      const cs = getComputedStyle(m);
      if (cs.position !== "static" && cs.zIndex !== "auto") {
        const z = parseInt(cs.zIndex, 10);
        if (!Number.isNaN(z)) return z;
      }
      m = m.parentElement;
    }
    return 0;
  };
  for (const d of decors) {
    for (const t of texts) {
      const ix = Math.max(0, Math.min(d.x + d.w, t.x + t.w) - Math.max(d.x, t.x));
      const iy = Math.max(0, Math.min(d.y + d.h, t.y + t.h) - Math.max(d.y, t.y));
      if (ix > 3 && iy > 3) {
        const tz = effZ(t.el);
        overlaps.push({ decor: d.sel, covers: d.effZ > tz, area: Math.round(ix * iy), text: t.t });
      }
    }
  }
  return { overlaps, noPE, texts: texts.length, decors: decors.length };
}

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ["--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage"],
});

try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text());
  });

  await page.setViewport({ width: 1440, height: 903 });
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await wait(800);

  /* ---------------- login ---------------- */
  await page.type('input[type="text"]', "nemo");
  await page.type('input[type="password"]', "twentytwo");
  await page.click(".seal-btn");
  await page.waitForFunction(() => location.hash.includes("/home"), { timeout: 10000 });
  await wait(1200);

  const go = async (hash, ms = 1500) => {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await wait(ms);
  };

  /* ---------------- A. sidebar renumbering + removed gifts ---------------- */
  await go("#/gifts", 1600);
  const nav = await page.evaluate(() =>
    [...document.querySelectorAll(".spine .nav-item")].map((b) =>
      b.querySelector(".nav-label")?.textContent?.trim()
    )
  );
  const expected = [
    "Gift 1 · Chart Paper",
    "Gift 2 · Nemo's Envelope",
    "Gift 3 · 22 Reasons Jar",
    "Gift 4 · 22 Blue Flowers",
    "Memory Rewind",
    "The last page",
  ];
  check("sidebar shows exactly gifts 1-4 + rewind + last page",
    JSON.stringify(nav) === JSON.stringify(expected), nav.join(" | "));
  const welcome = await page.evaluate(() => document.querySelector(".hub-welcome h2")?.textContent);
  check("welcome says 'Four little things'", /Four little things/.test(welcome || ""), welcome || "missing");
  const chips = await page.evaluate(() =>
    [...document.querySelectorAll(".chip")].map((c) => c.textContent.trim())
  );
  check("hub chips: 4 gifts + rewind, numbered 1-4",
    chips.length === 5 && chips[0].startsWith("1.") && chips[3].startsWith("4.") && !chips.join(" ").match(/Heart|Secret/),
    chips.join(" | "));

  await go("#/gifts/heart", 1200);
  const heartGone = await page.evaluate(() =>
    document.body.innerText.includes("Four little things") && !document.querySelector(".heart-wrap")
  );
  check("route /gifts/heart falls back to welcome", heartGone);
  await go("#/gifts/mirror", 1200);
  const mirrorGone = await page.evaluate(() =>
    document.body.innerText.includes("Four little things") && !document.querySelector(".env-mirror, .mirror-wrap")
  );
  check("route /gifts/mirror falls back to welcome", mirrorGone);

  const lockNav = await page.evaluate(() => {
    const btn = [...document.querySelectorAll(".nav-item.final-item")][0];
    return btn ? { locked: btn.classList.contains("locked"), lock: !!btn.querySelector(".nav-lock") } : null;
  });
  check("sidebar 'The last page' is locked with paper lock icon",
    lockNav && lockNav.locked && lockNav.lock, JSON.stringify(lockNav));

  /* ---------------- B. gift 1 chart ---------------- */
  await go("#/gifts/chart", 1600);
  const closed = await page.evaluate(() => ({
    fold: !!document.querySelector(".chart-folded"),
    board: !!document.querySelector(".board"),
    ribbon: !!document.querySelector(".ribbon"),
    seal: !!document.querySelector(".seal-22 b")?.textContent?.match(/22/),
    hint: document.querySelector(".tap-hint")?.textContent || "",
  }));
  check("chart closed: 3D fold + ribbon + 22 seal + tap hint",
    closed.fold && !closed.board && closed.ribbon && closed.seal && /ribbon/.test(closed.hint),
    JSON.stringify(closed));
  await page.screenshot({ path: `${OUT}/g-chart-closed.png` });

  await page.click(".chart-folded");
  await wait(2700);
  const opened = await page.evaluate(() => ({
    board: !!document.querySelector(".board"),
    photos: document.querySelectorAll(".board-photo").length,
    imgs: [...document.querySelectorAll(".board-photo img")].map((i) => i.getAttribute("src")),
    text: document.querySelector(".board-text h3")?.textContent || "",
    paras: document.querySelectorAll(".board-text p").length,
    close: !!document.querySelector(".board-close"),
    notepad: !!document.querySelector(".notepad textarea"),
    foldGone: !document.querySelector(".chart-folded"),
  }));
  check("chart opens into board with 6 polaroids + centre text + close + notepad",
    opened.board && opened.photos === 6 && opened.paras >= 1 && opened.close && opened.notepad && opened.foldGone,
    JSON.stringify({ ...opened, imgs: undefined }));
  check("board photos use <img> placeholders", opened.imgs.every((s) => /photo-/.test(s || "")), opened.imgs.join(","));
  const mChart = await page.evaluate(measure);
  const covChart = mChart.overlaps.filter((o) => o.covers);
  check("chart open: no decoration covers text", covChart.length === 0 && mChart.noPE.length === 0,
    `touches=${mChart.overlaps.length} covering=${covChart.length} noPE=${mChart.noPE.length} texts=${mChart.texts}`);
  await page.screenshot({ path: `${OUT}/g-chart-open.png` });

  await page.click(".board-close");
  await wait(900);
  const reclosed = await page.evaluate(() => ({
    fold: !!document.querySelector(".chart-folded"),
    board: !document.querySelector(".board"),
  }));
  check("chart close control folds it back", reclosed.fold && reclosed.board);

  /* ---------------- C. gift 2 envelope ---------------- */
  await go("#/gifts/envelope", 1600);
  const envClosed = await page.evaluate(() => ({
    stage: !!document.querySelector(".env-stage"),
    seal: document.querySelectorAll(".seal-piece").length,
    stamp: !!document.querySelector(".env-stamp svg"),
    postmark: !!document.querySelector(".env-postmark svg"),
    hand: document.querySelector(".hand-name")?.textContent || "",
    flap: !!document.querySelector(".env-flap"),
    letter: !document.querySelector(".letter-full"),
  }));
  check("envelope closed: 2-piece wax seal + stamp + postmark + handwriting + flap",
    envClosed.stage && envClosed.seal === 2 && envClosed.stamp && envClosed.postmark &&
    envClosed.hand === "Nemo's" && envClosed.flap && envClosed.letter,
    JSON.stringify(envClosed));
  await page.screenshot({ path: `${OUT}/g-envelope-closed.png` });

  await page.click(".env-stage");
  await wait(600);
  const midState = await page.evaluate(() => document.querySelector(".env-stage")?.getAttribute("data-state"));
  check("envelope sequence reaches cracking/opening after click",
    ["cracking", "opening", "letter"].includes(midState || ""), midState || "none");
  await wait(2900);
  const letter = await page.evaluate(() => {
    const scroll = document.querySelector(".letter-scroll");
    return {
      full: !!document.querySelector(".letter-full"),
      settled: !!document.querySelector(".letter-full.settled"),
      head: document.querySelector(".letter-head")?.textContent || "",
      rows: document.querySelectorAll(".letter-row").length,
      photos: document.querySelectorAll(".letter-photo img").length,
      scrollable: scroll ? scroll.scrollHeight > scroll.clientHeight : false,
      sign: !!document.querySelector(".letter-sign"),
      close: !!document.querySelector(".letter-close"),
      envHidden: !!document.querySelector(".env-center.hidden"),
    };
  });
  check("letter is ONE sheet: heading, paragraphs+photos side by side, own scroll, close control",
    letter.full && letter.settled && letter.rows === 4 && letter.photos === 4 &&
    letter.sign && letter.close && letter.envHidden,
    JSON.stringify(letter));
  check("letter scroll container actually scrolls", letter.scrollable);
  const mEnv = await page.evaluate(measure);
  const covEnv = mEnv.overlaps.filter((o) => o.covers);
  check("letter: no decoration covers text", covEnv.length === 0 && mEnv.noPE.length === 0,
    `covering=${covEnv.length} noPE=${mEnv.noPE.length} texts=${mEnv.texts}`);
  await page.screenshot({ path: `${OUT}/g-envelope-letter.png` });

  await page.click(".letter-close");
  await wait(900);
  const envBack = await page.evaluate(() => ({
    stage: !!document.querySelector(".env-stage:not(.gone)"),
    letterGone: !document.querySelector(".letter-full"),
    sealBack: getComputedStyle(document.querySelector(".seal-piece.p1")).opacity === "1",
  }));
  check("letter folds back into the envelope", envBack.stage && envBack.letterGone && envBack.sealBack,
    JSON.stringify(envBack));

  /* ---------------- D. gift 3 jar ---------------- */
  await go("#/gifts/jar", 1600);
  const jar0 = await page.evaluate(() => ({
    btn: !!document.querySelector(".jar-btn"),
    chits: document.querySelectorAll(".chit").length,
    corkOff: !!document.querySelector(".cork.off"),
    counter: document.querySelector(".counter")?.textContent?.trim(),
    live: document.querySelector(".counter")?.getAttribute("aria-live"),
    hearts: document.querySelectorAll(".hearts-row svg").length,
    on: document.querySelectorAll(".hearts-row svg.on").length,
  }));
  check("jar starts: 22 chits, cork on, counter 0 of 22 (aria-live), 22 hearts",
    jar0.btn && jar0.chits === 22 && !jar0.corkOff && /0 of 22 read/.test(jar0.counter || "") &&
    jar0.live === "polite" && jar0.hearts === 22 && jar0.on === 0,
    JSON.stringify(jar0));
  await page.screenshot({ path: `${OUT}/g-jar-initial.png` });

  await page.click(".jar-btn"); // click 1: cork
  await wait(1200);
  const cork = await page.evaluate(() => ({
    off: !!document.querySelector(".cork.off"),
    chits: document.querySelectorAll(".chit").length,
    counter: document.querySelector(".counter")?.textContent?.trim(),
  }));
  check("first click lifts the cork (chits untouched, counter still 0)",
    cork.off && cork.chits === 22 && /0 of 22/.test(cork.counter || ""), JSON.stringify(cork));

  await page.click(".jar-btn"); // click 2: first chit flies
  await wait(350);
  const flying = await page.evaluate(() => ({
    fly: !!document.querySelector(".fly-chit"),
    counter: document.querySelector(".counter")?.textContent?.trim(),
  }));
  check("topmost chit flies on an arc (WAAPI clone) and counter advances",
    flying.fly && /1 of 22/.test(flying.counter || ""), JSON.stringify(flying));
  await wait(1300);
  const note1 = await page.evaluate(() => ({
    note: !!document.querySelector(".reason-note"),
    text: document.querySelector(".reason-note p")?.textContent || "",
    num: document.querySelector(".reason-note .num")?.textContent || "",
  }));
  check("chit unfolds into handwritten reason 01 of 22",
    note1.note && /answer on the second ring/.test(note1.text) && /01 of 22/.test(note1.num),
    note1.text.slice(0, 50));

  /* remaining 21 chits under reduced motion (instant, no flight) */
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  for (let i = 0; i < 21; i++) {
    await page.click(".jar-btn");
    await wait(90);
  }
  await wait(600);
  const jarDone = await page.evaluate(() => ({
    chits: document.querySelectorAll(".chit").length,
    counter: document.querySelector(".counter")?.textContent?.trim(),
    heartsOn: document.querySelectorAll(".hearts-row svg.on").length,
    pile: document.querySelectorAll(".pile-note").length,
    allDone: document.querySelector(".all-done")?.textContent || "",
    readAgain: !!document.querySelector(".read-again"),
    corkOff: !!document.querySelector(".cork.off"),
  }));
  check("after 22nd: jar empty, counter 22 of 22, 22 hearts filled, pile of 21, 'That's just the start.' + Read again",
    jarDone.chits === 0 && /22 of 22 read/.test(jarDone.counter || "") && jarDone.heartsOn === 22 &&
    jarDone.pile === 21 && /That's just the start\./.test(jarDone.allDone) && jarDone.readAgain && jarDone.corkOff,
    JSON.stringify(jarDone));
  await page.screenshot({ path: `${OUT}/g-jar-done.png` });

  await page.click(".read-again");
  await wait(700);
  const jarReset = await page.evaluate(() => ({
    chits: document.querySelectorAll(".chit").length,
    counter: document.querySelector(".counter")?.textContent?.trim(),
    corkOff: !!document.querySelector(".cork.off"),
    heartsOn: document.querySelectorAll(".hearts-row svg.on").length,
  }));
  check("Read again resets the jar (22 chits, 0 read, cork back on)",
    jarReset.chits === 22 && /0 of 22/.test(jarReset.counter || "") && !jarReset.corkOff && jarReset.heartsOn === 0,
    JSON.stringify(jarReset));
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);

  const mJar = await page.evaluate(measure);
  const covJar = mJar.overlaps.filter((o) => o.covers);
  check("jar screen: no decoration covers text", covJar.length === 0 && mJar.noPE.length === 0,
    `covering=${covJar.length} noPE=${mJar.noPE.length}`);

  /* ---------------- E. rewind countdown ---------------- */
  await go("#/gifts/rewind", 1800);
  const cd1 = await page.evaluate(() => ({
    cd: !!document.querySelector(".countdown"),
    label: document.querySelector(".cd-label")?.textContent || "",
    when: document.querySelector(".cd-when")?.textContent || "",
    units: [...document.querySelectorAll(".cd-unit b")].map((b) => b.textContent),
    caps: [...document.querySelectorAll(".cd-unit i")].map((b) => b.textContent),
    timer: document.querySelector('[role="timer"]') ? true : false,
    video: !!document.querySelector(".memory-video"),
    proceed: !!document.querySelector(".rewind-proceed"),
    intro: document.querySelector(".intro")?.textContent || "",
    status: document.querySelector(".film-bar span")?.textContent || "",
  }));
  check("countdown panel: label + Pakistan time line + h/m/s + role=timer",
    cd1.cd && cd1.label === "Your memory unlocks in" &&
    cd1.when === "Unlocks 22 Dec, 9:00 PM (Pakistan time)" &&
    cd1.units.length === 3 && cd1.caps.join(",") === "hours,minutes,seconds" && cd1.timer,
    JSON.stringify(cd1));
  check("typewriter line kept", /Let's take a little trip back/.test(cd1.intro), cd1.intro);
  check("no video and no Proceed before unlock", !cd1.video && !cd1.proceed);
  const s1 = cd1.units[2];
  await wait(2200);
  const s2 = await page.evaluate(() => document.querySelectorAll(".cd-unit b")[2]?.textContent);
  check("countdown ticks every second (recomputed, not decremented)", s1 !== s2, `${s1} -> ${s2}`);
  const hiddenPause = await page.evaluate(async () => {
    const before = document.querySelectorAll(".cd-unit b")[2].textContent;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((r) => setTimeout(r, 1400));
    const during = document.querySelectorAll(".cd-unit b")[2].textContent;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((r) => setTimeout(r, 120));
    const after = document.querySelectorAll(".cd-unit b")[2].textContent;
    return { before, during, after };
  });
  check("ticks pause while tab hidden and recompute on return",
    hiddenPause.before === hiddenPause.during && hiddenPause.after !== hiddenPause.during,
    JSON.stringify(hiddenPause));
  await page.screenshot({ path: `${OUT}/g-rewind-countdown.png` });

  /* ---------------- F. final page lock ---------------- */
  await go("#/final", 1500);
  const locked = await page.evaluate(() => ({
    note: !!document.querySelector(".locked-note"),
    text: document.querySelector(".locked-note p")?.textContent || "",
    link: document.querySelector(".locked-link")?.textContent || "",
    href: document.querySelector(".locked-link")?.getAttribute("href") || "",
    finalContent: !!document.querySelector(".final-letter"),
    flag: localStorage.getItem("memoryWatched"),
    icon: !!document.querySelector(".locked-icon"),
  }));
  check("final locked: exact note copy + Go to Memory Rewind link, no final content",
    locked.note &&
    locked.text === "This page will be visible after the Memory Rewind video, so wait." &&
    locked.link === "Go to Memory Rewind" && !locked.finalContent && locked.flag !== "true" && locked.icon,
    JSON.stringify(locked));
  const mLock = await page.evaluate(measure);
  const covLock = mLock.overlaps.filter((o) => o.covers);
  check("locked note: no decoration covers text", covLock.length === 0 && mLock.noPE.length === 0,
    `covering=${covLock.length} noPE=${mLock.noPE.length}`);
  await page.screenshot({ path: `${OUT}/g-final-locked.png` });

  await page.click(".locked-link");
  await wait(1200);
  const wentToRewind = await page.evaluate(() => location.hash.includes("/gifts/rewind"));
  check("link goes to Memory Rewind", wentToRewind);

  /* set the flag the way the video's `ended` handler does */
  await page.evaluate(() => localStorage.setItem("memoryWatched", "true"));
  await go("#/final", 1600);
  const unlocked = await page.evaluate(() => ({
    finalContent: !!document.querySelector(".final-letter"),
    note: !!document.querySelector(".locked-note"),
    lockIcon: !!document.querySelector(".nav-lock"),
    lockedClass: !!document.querySelector(".nav-item.final-item.locked"),
  }));
  check("with flag set: final page opens normally, sidebar lock gone",
    unlocked.finalContent && !unlocked.note && !unlocked.lockIcon && !unlocked.lockedClass,
    JSON.stringify(unlocked));
  await page.screenshot({ path: `${OUT}/g-final-unlocked.png` });

  /* leave the site as the user found it: flag cleared again */
  await page.evaluate(() => localStorage.removeItem("memoryWatched"));

  /* ---------------- G. mobile spot-checks ---------------- */
  await page.setViewport({ width: 360, height: 741 });
  await go("#/gifts/chart", 1400);
  await page.click(".chart-folded");
  await wait(2700);
  const mChartM = await page.evaluate(measure);
  const covChartM = mChartM.overlaps.filter((o) => o.covers);
  check("mobile chart open: no decoration covers text", covChartM.length === 0 && mChartM.noPE.length === 0,
    `covering=${covChartM.length} noPE=${mChartM.noPE.length} texts=${mChartM.texts}`);
  await page.screenshot({ path: `${OUT}/g-chart-open-mobile.png`, fullPage: true });

  await go("#/gifts/envelope", 1400);
  await page.click(".env-stage");
  await wait(3600);
  const mEnvM = await page.evaluate(measure);
  const covEnvM = mEnvM.overlaps.filter((o) => o.covers);
  check("mobile letter: no decoration covers text", covEnvM.length === 0 && mEnvM.noPE.length === 0,
    `covering=${covEnvM.length} noPE=${mEnvM.noPE.length} texts=${mEnvM.texts}`);
  await page.screenshot({ path: `${OUT}/g-envelope-mobile.png`, fullPage: true });

  await go("#/gifts/jar", 1400);
  await page.screenshot({ path: `${OUT}/g-jar-mobile.png`, fullPage: true });

  await go("#/final", 1400);
  const lockM = await page.evaluate(() => !!document.querySelector(".locked-note"));
  check("mobile final still locked", lockM);
  await page.screenshot({ path: `${OUT}/g-final-locked-mobile.png` });

  /* ---------------- report ---------------- */
  const failed = results.filter((r) => !r.ok);
  console.log("\n=== SUMMARY ===");
  console.log(`${results.length - failed.length}/${results.length} checks passed`);
  console.log("\n=== PAGE ERRORS ===");
  console.log(errors.length ? errors.join("\n") : "none");
  if (failed.length) {
    console.log("\nFAILED:");
    failed.forEach((f) => console.log(" - " + f.name + (f.detail ? " [" + f.detail + "]" : "")));
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}
