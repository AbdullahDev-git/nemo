/* End-to-end test for the unlock → ended → Proceed → final path.
   Prerequisites (all temporary, restore afterwards):
     1. ffmpeg -f lavfi -i color=c=0x6B1E2E:s=320x180:d=1 -pix_fmt yuv420p public/memory-test.mp4
     2. src/config.js: UNLOCK_AT in the past, MEMORY_VIDEO_SRC = "memory-test.mp4"
   Run: node tools/test-ended.mjs                                                */
import puppeteer from "puppeteer-core";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const BASE = "http://localhost:5173/";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const ck = (n, ok, d = "") => out.push(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  [" + d + "]" : ""}`);
const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ["--disable-gpu", "--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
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
  await page.evaluate(() => localStorage.removeItem("memoryWatched"));

  await page.evaluate(() => (location.hash = "#/gifts/rewind"));
  await wait(900);
  const playing = await page.evaluate(() => {
    const v = document.querySelector(".memory-video");
    return { present: !!v, src: v?.getAttribute("src") || "", controls: v ? v.controls : null };
  });
  ck("real file: <video> mounts in the film frame with controls",
    playing.present && playing.src.includes("memory-test.mp4") && playing.controls, JSON.stringify(playing));

  /* the visitor presses play (a real click gesture on the frame) */
  await page.evaluate(() => document.querySelector(".memory-video").play());

  /* wait for `ended` (1s clip + dissolve) */
  await page.waitForFunction(() => !!document.querySelector(".rewind-proceed"), { timeout: 8000 });
  const ended = await page.evaluate(() => ({
    proceed: document.querySelector(".rewind-proceed")?.innerText.trim() || "",
    flag: localStorage.getItem("memoryWatched"),
    status: document.querySelector(".film-bar span")?.textContent || "",
    cd: !!document.querySelector(".countdown"),
  }));
  ck("on ended: maroon Proceed appears, memoryWatched flag stored",
    /Proceed/.test(ended.proceed) && ended.flag === "true" && !ended.cd, JSON.stringify(ended));

  await page.click(".rewind-proceed .btn");
  await wait(1400);
  const fin = await page.evaluate(() => ({
    hash: location.hash,
    final: !!document.querySelector(".final-letter"),
    note: !!document.querySelector(".locked-note"),
    lock: !!document.querySelector(".nav-lock"),
  }));
  ck("Proceed leads to the final page (unlocked, sidebar lock gone)",
    fin.hash.includes("/final") && fin.final && !fin.note && !fin.lock, JSON.stringify(fin));

  /* reload: flag persists, final opens directly (re-login if the session dropped) */
  await page.reload({ waitUntil: "domcontentloaded" });
  await wait(1800);
  const needLogin = await page.evaluate(() => !!document.querySelector('input[type="password"]'));
  if (needLogin) {
    await page.type('input[type="text"]', "nemo");
    await page.type('input[type="password"]', "twentytwo");
    await page.click(".seal-btn");
    await page.waitForFunction(() => location.hash.includes("/home"), { timeout: 8000 });
    await wait(700);
    await page.evaluate(() => (location.hash = "#/final"));
    await wait(1300);
  }
  const after = await page.evaluate(() => ({
    hash: location.hash,
    final: !!document.querySelector(".final-letter"),
    note: !!document.querySelector(".locked-note"),
    flag: localStorage.getItem("memoryWatched"),
  }));
  ck("after reload the final page stays open (flag persists)",
    after.final && !after.note && after.flag === "true", JSON.stringify(after));

  /* cleanup: clear the flag the way a fresh visitor has it */
  await page.evaluate(() => localStorage.removeItem("memoryWatched"));
  console.log(out.join("\n"));
  if (out.some((l) => l.startsWith("FAIL") || l.startsWith("pageerror"))) process.exitCode = 1;
} finally { await browser.close(); }
