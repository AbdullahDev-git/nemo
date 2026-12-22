/* Verification for the navigation + next-button + shared-notes pass.
   - sidebar auto-close: desktop spine folds / mobile drawer closes on gift routes
   - next-gift tag chains chart → envelope → jar → flowers → rewind,
     and only appears once the gift has actually been opened
   - notepad notes persist across a reload, badge reads "local only"
     when no Supabase env keys are configured
   Run: node tools/verify-next.mjs                                          */
import puppeteer from "puppeteer-core";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const OUT = "C:/Users/Admin/AppData/Local/Temp/opencode";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  [" + detail + "]" : ""}`);
};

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

  const login = async () => {
    await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await wait(700);
    await page.type('input[type="text"]', "nemo");
    await page.type('input[type="password"]', "twentytwo");
    await page.click(".seal-btn");
    await page.waitForFunction(() => location.hash.includes("/home"), { timeout: 10000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await wait(1200);
  };

  const go = async (hash, ms = 1500) => {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await wait(ms);
  };

  const spine = () =>
    page.evaluate(() => {
      const s = document.querySelector(".spine");
      return {
        collapsed: !!s && s.classList.contains("collapsed"),
        open: !!s && s.classList.contains("open"),
      };
    });

  const tag = () =>
    page.evaluate(() => {
      const a = document.querySelector(".btn-next");
      if (!a) return null;
      return {
        href: a.getAttribute("href"),
        label: a.querySelector(".next-label")?.textContent || "",
        inStage: !!a.closest(".stage"),
        focusable: (a.focus(), document.activeElement === a),
      };
    });

  await page.setViewport({ width: 1440, height: 903 });
  await login();

  /* ---------------- A. sidebar auto-close ---------------- */
  await go("#/home", 1600);
  let sp = await spine();
  check("home: spine starts expanded", !sp.collapsed, JSON.stringify(sp));

  await go("#/gifts", 1600);
  sp = await spine();
  check("gifts hub: spine stays expanded", !sp.collapsed, JSON.stringify(sp));

  await go("#/gifts/chart", 1700);
  sp = await spine();
  check("gift route: desktop spine auto-collapses", sp.collapsed, JSON.stringify(sp));

  await page.click(".spine-toggle");
  await wait(600);
  sp = await spine();
  check("collapsed spine can be reopened manually on the same gift", !sp.collapsed, JSON.stringify(sp));

  await go("#/gifts/rewind", 1600);
  sp = await spine();
  check("rewind does NOT auto-collapse (only the four gifts do)", !sp.collapsed, JSON.stringify(sp));

  await go("#/gifts/jar", 1600);
  sp = await spine();
  check("gift route (jar): spine collapsed again", sp.collapsed, JSON.stringify(sp));

  /* ---------------- B. next-gift tag chain ---------------- */
  await go("#/gifts/chart", 1700);
  let t = await tag();
  check("chart closed: no next tag yet", t === null, JSON.stringify(t));

  await page.click(".chart-folded");
  await wait(2800);
  t = await tag();
  check(
    "chart open: next tag → Nemo's Envelope",
    !!t && t.href === "#/gifts/envelope" && /Envelope/.test(t.label) && t.inStage,
    JSON.stringify(t)
  );
  await page.screenshot({ path: `${OUT}/n-chart-open.png` });

  await go("#/gifts/envelope", 1700);
  t = await tag();
  check("envelope closed: no next tag yet", t === null, JSON.stringify(t));

  await page.click(".env-stage");
  await wait(3400); // cracking → opening → letter → settled at 2.88s
  t = await tag();
  check(
    "envelope open + settled: next tag → 22 Reasons Jar",
    !!t && t.href === "#/gifts/jar" && /Jar/.test(t.label),
    JSON.stringify(t)
  );
  await page.screenshot({ path: `${OUT}/n-envelope-letter.png` });

  await go("#/gifts/jar", 1700);
  t = await tag();
  check("jar before reading: no next tag yet", t === null, JSON.stringify(t));

  await page.click(".jar-btn"); // cork
  await wait(1200);
  await page.click(".jar-btn"); // first chit flies
  await wait(1700);
  t = await tag();
  check(
    "jar after first chit: next tag → 22 Blue Flowers",
    !!t && t.href === "#/gifts/flowers" && /Flowers/.test(t.label),
    JSON.stringify(t)
  );
  await page.screenshot({ path: `${OUT}/n-jar.png` });

  await go("#/gifts/flowers", 1700);
  t = await tag();
  check(
    "flowers: next tag → Memory rewind (marks itself on mount)",
    !!t && t.href === "#/gifts/rewind" && /rewind/i.test(t.label),
    JSON.stringify(t)
  );
  await page.screenshot({ path: `${OUT}/n-flowers.png` });

  await go("#/gifts/rewind", 1600);
  t = await tag();
  check("rewind: chain ends, no next tag", t === null, JSON.stringify(t));

  /* ---------------- C. shared-notes badge + persistence ---------------- */
  await go("#/gifts/chart", 1700);
  await page.click(".chart-folded");
  await wait(2800);
  const badge0 = await page.evaluate(
    () => document.querySelector(".notes-live")?.textContent?.trim() || ""
  );
  check("badge reads 'local only' without Supabase keys", /local only/.test(badge0), badge0);

  const MARKER = "verification note " + Date.now();
  await page.type(".notepad textarea", MARKER);
  await page.click(".notepad .row .btn");
  await wait(700);
  const pinned = await page.evaluate(() => ({
    slips: [...document.querySelectorAll(".note-slip")].map((s) => s.textContent),
    saved: localStorage.getItem("nemo-board-notes") || "",
  }));
  check(
    "note pins to the board and is saved to localStorage",
    pinned.slips.some((s) => s.includes(MARKER)) && pinned.saved.includes(MARKER),
    JSON.stringify({ slips: pinned.slips.length, saved: pinned.saved.slice(0, 60) })
  );

  /* reload — auth lives in memory, so log in again */
  await page.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await wait(700);
  await page.type('input[type="text"]', "nemo");
  await page.type('input[type="password"]', "twentytwo");
  await page.click(".seal-btn");
  await page.waitForFunction(() => location.hash.includes("/home"), { timeout: 10000 });
  await wait(1200);
  await go("#/gifts/chart", 1700);
  await page.click(".chart-folded");
  await wait(2800);
  const after = await page.evaluate(() => ({
    slips: [...document.querySelectorAll(".note-slip")].map((s) => s.textContent),
    badge: document.querySelector(".notes-live")?.textContent?.trim() || "",
    stored: localStorage.getItem("nemo-board-notes") || "",
  }));
  check(
    "note survives a full page reload",
    after.slips.some((s) => s.includes(MARKER)) && after.stored.includes(MARKER),
    JSON.stringify(after.slips)
  );
  check("badge still 'local only' after reload", /local only/.test(after.badge), after.badge);

  /* ---------------- D. mobile drawer ----------------
     the Sidebar only mounts inside /gifts/*, so start from the hub */
  await page.setViewport({ width: 360, height: 741 });
  await go("#/gifts", 1700);
  await page.click(".spine-toggle");
  await wait(700);
  sp = await spine();
  check("mobile: drawer opens from the toggle", sp.open, JSON.stringify(sp));

  await go("#/gifts/envelope", 1400); // navigate while the drawer is open
  sp = await spine();
  check("mobile: drawer auto-closes when a gift opens", !sp.open, JSON.stringify(sp));

  await page.click(".spine-toggle");
  await wait(600);
  sp = await spine();
  check("mobile: drawer can be reopened by hand on the gift", sp.open, JSON.stringify(sp));
  await page.click(".spine-toggle");
  await wait(500);

  /* mobile next tag must fit 360px */
  await go("#/gifts/chart", 1500);
  await page.click(".chart-folded");
  await wait(2800);
  const mTag = await page.evaluate(() => {
    const a = document.querySelector(".btn-next");
    if (!a) return null;
    const r = a.getBoundingClientRect();
    return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, w: Math.round(r.width) };
  });
  check(
    "mobile 360px: next tag fits inside the viewport",
    !!mTag && mTag.left >= -1 && mTag.right <= mTag.vw + 1 && mTag.w > 80,
    JSON.stringify(mTag)
  );
  await page.screenshot({ path: `${OUT}/n-chart-mobile.png`, fullPage: true });

  /* tidy up: drop only our test note, leave the user's board alone */
  await page.evaluate((marker) => {
    try {
      const raw = localStorage.getItem("nemo-board-notes");
      if (!raw) return;
      const kept = JSON.parse(raw).filter((n) => !String(n.text).includes(marker));
      localStorage.setItem("nemo-board-notes", JSON.stringify(kept));
    } catch {
      /* ignore */
    }
  }, MARKER);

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
