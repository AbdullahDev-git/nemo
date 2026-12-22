/* Post-unlock state test: countdown gone, video frame shows the friendly
   "on its way" placeholder when the file is missing, no Proceed, final locked.
   Prerequisite: set UNLOCK_AT in the past in src/config.js (restore after).
   Run: node tools/test-unlock.mjs                                               */
import puppeteer from "puppeteer-core";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const ck = (n, ok, d = "") => out.push(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  [" + d + "]" : ""}`);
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

  /* UNLOCK_AT is in the past (config temporarily edited) */
  await page.evaluate(() => (location.hash = "#/gifts/rewind"));
  await wait(2600); /* past the dissolve transition */
  const st = await page.evaluate(() => ({
    cd: !!document.querySelector(".countdown"),
    cdGone: !!document.querySelector(".countdown.dissolving"),
    video: !!document.querySelector(".memory-video"),
    videoSrc: document.querySelector(".memory-video")?.getAttribute("src") || "",
    missing: document.querySelector(".film-missing")?.innerText || "",
    proceed: !!document.querySelector(".rewind-proceed"),
    status: document.querySelector(".film-bar span")?.textContent || "",
    intro: document.querySelector(".intro")?.textContent || "",
  }));
  ck("past UNLOCK_AT: countdown gone, video frame takes over",
    !st.cd && (st.video || /on its way/.test(st.missing)), JSON.stringify(st));
  ck("missing video file shows the friendly 'on its way' placeholder",
    /on its way/.test(st.missing), st.missing.replace(/\n/g, " / "));
  ck("no Proceed button without an ended video", !st.proceed);
  ck("status bar + typewriter line kept", /stand by|roll|end/i.test(st.status) && /trip back/.test(st.intro),
    `${st.status} | ${st.intro}`);

  /* navigating away and back recomputes (no stale countdown) */
  await page.evaluate(() => (location.hash = "#/gifts"));
  await wait(700);
  await page.evaluate(() => (location.hash = "#/gifts/rewind"));
  await wait(1500);
  const st2 = await page.evaluate(() => ({
    cd: !!document.querySelector(".countdown"),
    missing: !!document.querySelector(".film-missing"),
    proceed: !!document.querySelector(".rewind-proceed"),
  }));
  ck("re-entry stays unlocked (no countdown returns)", !st2.cd && st2.missing && !st2.proceed, JSON.stringify(st2));

  /* final page still locked until the flag is set (video never ended) */
  await page.evaluate(() => (location.hash = "#/final"));
  await wait(1200);
  const fin = await page.evaluate(() => ({
    note: !!document.querySelector(".locked-note"),
    flag: localStorage.getItem("memoryWatched"),
  }));
  ck("final still locked when the video never ended", fin.note && fin.flag !== "true", JSON.stringify(fin));

  console.log(out.join("\n"));
  if (out.some((l) => l.startsWith("FAIL") || l.startsWith("pageerror"))) process.exitCode = 1;
} finally { await browser.close(); }
