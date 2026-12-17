/**
 * `pnpm test:e2e:video` – records every end-to-end test and edits one demo
 * video: title cards, one clip per test, the API checks as a list, the
 * tests with two windows side by side, and a results card.
 *
 * 1. runs the suite in demo mode (E2E_DEMO=1: one worker, slowed down,
 *    a video of every page);
 * 2. collects the clips in story order (SECTIONS below; new test files are
 *    added at the end on their own);
 * 3. plays them in player.html and records that page with Playwright.
 *
 * Output: e2e-demo.webm in the client folder (not committed). Needs only
 * Playwright: no ffmpeg. Same requirements as `pnpm test:e2e` (database
 * running and seeded, E2E_PASSWORD if your seed uses another password).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const here = path.dirname(fileURLToPath(import.meta.url));
const client = path.resolve(here, "../..");
const results = path.join(client, "test-results");
const work = path.join(results, "demo-video");
const output = path.join(client, "e2e-demo.webm");
const json = path.join(client, "playwright-report", "demo-results.json");

/** Order and titles of the video's sections, by test file. */
const SECTIONS = [
  [
    "login.spec.ts",
    "Autentificare cu date multiple",
    "KAN-107 · conturi care intră și date care trebuie refuzate",
  ],
  [
    "access.spec.ts",
    "Acces refuzat",
    "KAN-107 · fără cont, rol greșit, după ieșirea din cont",
  ],
  [
    "lab-search.spec.ts",
    "Căutarea unui laborator",
    "KAN-87 · greșeli de scriere, fără diacritice, fără rezultate",
  ],
  [
    "direct-booking.spec.ts",
    "Rezervare directă (profesor)",
    "KAN-85 · tragere, interval ocupat, conflict, participanți, trecut",
  ],
  [
    "booking-labs.spec.ts",
    "Rezervare în mai multe laboratoare",
    "KAN-107 · aceiași pași, laboratoare cu capacități diferite",
  ],
  [
    "refusals.spec.ts",
    "Rezervări refuzate",
    "KAN-107 · cereri greșite trimise direct la API + studentul cu penalizare",
  ],
  [
    "request-approval.spec.ts",
    "Cerere de rezervare: student → profesor",
    "KAN-86 · două ferestre: studentul și profesorul",
  ],
  [
    "recurring-series.spec.ts",
    "Rezervare săptămânală (profesor)",
    "KAN-102 · o serie pe 4 săptămâni, anularea ei, o săptămână deja ocupată",
  ],
];

/** Captions of the extra windows a test opens (e2e/helpers/requests.ts). */
const WINDOWS = {
  student: "<span>Student</span> · Mihai Rusu",
  professor: "<span>Profesor</span> · Andrei Ionescu",
  admin: "<span>Administrator</span>",
  "penalized-student": "<span>Student</span> · Ioana Lungu",
};

function record() {
  console.log("1/3 Recording the tests in demo mode…");
  fs.rmSync(results, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(json), { recursive: true });
  const run = spawnSync("pnpm exec playwright test --reporter=list,json", {
    cwd: client,
    shell: true,
    stdio: "inherit",
    env: { ...process.env, E2E_DEMO: "1", PLAYWRIGHT_JSON_OUTPUT_NAME: json },
  });
  if (!fs.existsSync(json)) {
    throw new Error(
      "The tests did not run (no JSON report): see the output above.",
    );
  }
  if (run.status !== 0) {
    console.log("Some tests failed: the video shows them as «✗ eșuat».");
  }
}

/** Every test of the run, in the order it ran. */
function testsOf(report) {
  const out = [];
  const walk = (suite, file) => {
    for (const child of suite.suites ?? []) walk(child, child.file ?? file);
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests) {
        const result = test.results.at(-1);
        out.push({
          file: path.basename(spec.file ?? file),
          title: spec.title,
          status: result.status,
          start: result.startTime,
          videos: (result.attachments ?? [])
            .filter((a) => a.contentType?.startsWith("video") && a.path)
            .map((a) => a.path),
          // windows opened by pageWithSession (e2e/helpers/requests.ts)
          windows: (result.attachments ?? [])
            .filter((a) => a.name.startsWith("demo-window:") && a.body)
            .map((a) => ({
              who: a.name.slice("demo-window:".length),
              dir: Buffer.from(a.body, "base64").toString("utf-8"),
            })),
        });
      }
    }
  };
  for (const suite of report.suites) walk(suite, suite.file);
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

function collect() {
  console.log("2/3 Collecting the clips…");
  const report = JSON.parse(fs.readFileSync(json, "utf-8"));
  const all = testsOf(report);
  const setup = all.filter((t) => t.file === "auth.setup.ts");
  const tests = all.filter((t) => t.file !== "auth.setup.ts");

  fs.mkdirSync(path.join(work, "clips"), { recursive: true });
  let n = 0;
  const copy = (src) => {
    n += 1;
    const name = `clips/${String(n).padStart(2, "0")}.webm`;
    fs.copyFileSync(src, path.join(work, name));
    return name;
  };

  // known files in story order, then any new test file
  const sections = [...SECTIONS];
  for (const file of new Set(tests.map((t) => t.file))) {
    if (!sections.some(([known]) => known === file)) {
      sections.push([file, file.replace(/\.spec\.ts$/, ""), "teste noi"]);
    }
  }

  const items = [];
  let index = 0;
  for (const [file, title, subtitle] of sections) {
    const mine = tests.filter((t) => t.file === file);
    if (mine.length === 0) continue;
    items.push({
      type: "section",
      title,
      subtitle: `${file} · ${subtitle}`,
      count: mine.length,
      passed: mine.filter((t) => t.status === "passed").length,
    });

    const windows = (t) =>
      t.windows
        .filter((w) => fs.existsSync(w.dir))
        .map((w) => ({
          who: w.who,
          src: path.join(w.dir, fs.readdirSync(w.dir)[0]),
        }))
        .filter((w) => w.src.endsWith(".webm"));

    // tests without any video (API only) become one animated list
    const apiOnly = mine.filter(
      (t) => t.videos.length === 0 && windows(t).length === 0,
    );
    if (apiOnly.length > 0) {
      items.push({
        type: "apilist",
        section: title,
        first: index + 1,
        rows: apiOnly.map((t) => ({ title: t.title, status: t.status })),
      });
      index += apiOnly.length;
    }
    for (const test of mine) {
      if (apiOnly.includes(test)) continue;
      index += 1;
      const base = {
        title: test.title,
        index,
        section: title,
        status: test.status,
      };
      const extra = windows(test);
      if (extra.length >= 2) {
        items.push({
          ...base,
          type: "pair",
          windows: extra.slice(0, 2).map((w) => ({
            label: WINDOWS[w.who] ?? `<span>${w.who}</span>`,
            src: copy(w.src),
          })),
        });
      } else {
        const src = test.videos[0] ?? extra[0]?.src;
        items.push({ ...base, type: "clip", src: copy(src) });
      }
    }
  }

  const passed = tests.filter((t) => t.status === "passed").length;
  const summary = {
    tests: tests.length,
    passed: passed + setup.filter((t) => t.status === "passed").length,
    failed: all.filter((t) => !["passed", "skipped"].includes(t.status)).length,
    setup: setup.length,
    date: new Date().toLocaleDateString("ro-RO", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  };
  fs.writeFileSync(
    path.join(work, "playlist.json"),
    JSON.stringify({ items, summary }),
  );
  fs.copyFileSync(
    path.join(here, "player.html"),
    path.join(work, "player.html"),
  );
  console.log(`   ${tests.length} tests, ${n} clips`);
}

async function edit() {
  console.log("3/3 Editing the video (it plays in real time, a few minutes)…");
  const types = {
    ".html": "text/html; charset=utf-8",
    ".json": "application/json",
    ".webm": "video/webm",
  };
  const server = http.createServer((req, res) => {
    const file = path.join(
      work,
      decodeURIComponent(new URL(req.url, "http://x").pathname),
    );
    if (!file.startsWith(work) || !fs.existsSync(file)) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] ?? "application/octet-stream",
    });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  const browser = await chromium.launch({
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  const size = { width: 1280, height: 720 };
  const context = await browser.newContext({
    viewport: size,
    recordVideo: { dir: path.join(work, "recording"), size },
  });
  const page = await context.newPage();
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/player.html`);
    await page.waitForFunction(() => window.__done || window.__error, null, {
      timeout: 30 * 60_000,
      polling: 500,
    });
    const error = await page.evaluate(() => window.__error);
    if (error) throw new Error(`The montage page failed: ${error}`);
  } finally {
    await context.close();
    await browser.close();
    server.close();
  }
  fs.copyFileSync(await page.video().path(), output);
  const mb = (fs.statSync(output).size / 1e6).toFixed(1);
  console.log(
    `Done: ${path.relative(process.cwd(), output) || output} (${mb} MB)`,
  );
}

const onlyEdit = process.argv.includes("--edit-only");
if (!onlyEdit) record();
collect();
await edit();
