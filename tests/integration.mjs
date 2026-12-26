// Exercise the built browser apps and the compiled Rust executable, not mocks.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const desktop = resolve(process.env.DMT_DESKTOP ?? "../dmt");
const cli = resolve(process.env.DMT_CLI ?? "../dmt-cli");
const exe = join(
  cli,
  "target",
  "debug",
  process.platform === "win32" ? "dmt-cli.exe" : "dmt-cli",
);
const files = await mkdtemp(join(tmpdir(), "dmt-suite-"));
const sample = join(files, "sample.csv"),
  listing = join(files, "phone-offer.json");
const expected = JSON.parse(
  await readFile(join(cli, "examples/observations-offer.json")),
);
const desktopApi = await import(
  pathToFileURL(join(desktop, "src/profile.js")).href
);
const metadata = join(cli, "examples/metadata.json");
const click = (page, name) =>
  page.getByRole("button", { name, exact: true }).first().click();
const read = (path) => readFile(path, "utf8");
const normalize = (s) => s.replaceAll("\r\n", "\n");
assert.equal(
  normalize(await read("index.html")),
  normalize(await read(join(desktop, "src-tauri/mobile.html"))),
);
assert.deepEqual(
  await readFile("app/observations.csv"),
  await readFile(join(desktop, "examples/observations.csv")),
);

function run(args, code = 0) {
  const p = spawnSync(exe, args, { encoding: "utf8", timeout: 15000 });
  assert.equal(p.status, code, p.error?.message ?? p.stderr);
  return JSON.parse(code === 2 ? p.stderr : p.stdout);
}
async function download(page, button, path) {
  const pending = page.waitForEvent("download");
  await click(page, button);
  await (await pending).saveAs(path);
}
async function serve(root) {
  const mime = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".webmanifest": "application/manifest+json",
    ".woff2": "font/woff2",
  };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const name = url.pathname.slice(1) || "index.html";
    if (
      req.method !== "GET" ||
      !/^[a-z0-9_./-]+$/i.test(name) ||
      name.includes("..")
    ) {
      res.writeHead(400).end();
      return;
    }
    try {
      const bytes = await readFile(join(root, name));
      res
        .writeHead(200, {
          "content-type": mime[extname(name)] ?? "application/octet-stream",
        })
        .end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const mobile = await serve("dist"),
  app = await serve(join(desktop, "dist"));
const errors = [];
try {
  for (const [name, bytes] of [
    ["observations.csv", await readFile("app/observations.csv")],
    ["quoted.csv", Buffer.from('id,note\r\n1,"two\r\nlines"\r\n2,"x, y"')],
    ["note.txt", Buffer.from("Synthetic note 🌊")],
    ["opaque.bin", Buffer.from([0, 255, 17, 98])],
  ]) {
    const path = join(files, name);
    await writeFile(path, bytes);
    const rust = run(["profile", path]);
    const js = await desktopApi.assess(new File([bytes], name));
    for (const key of Object.keys(rust)) {
      if (JSON.stringify(js[key]) !== JSON.stringify(rust[key]))
        throw Error(`Desktop and CLI disagree on ${key} for ${name}`);
    }
    const o = desktopApi.offer(run(["draft", path, metadata]));
    assert(desktopApi.matches(o, js));
    const edited = Buffer.from(bytes);
    edited[0] ^= 1;
    assert(
      !desktopApi.matches(o, await desktopApi.assess(new File([edited], name))),
    );
  }
  console.log(
    "PASS desktop vs CLI field comparison: sample, quoted CSV, text, binary and edits",
  );
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const pc = await browser.newPage({ viewport: { width: 1320, height: 910 } });
  for (const page of [phone, pc]) {
    page.setDefaultTimeout(10000);
    page.on("pageerror", (e) => errors.push(e.message));
  }
  await phone.goto(process.env.DMT_LIVE_URL || mobile.url);
  await phone.getByText("Offline ready", { exact: true }).waitFor();
  await phone.waitForFunction(() => !!navigator.serviceWorker.controller);
  await phone.context().setOffline(true);
  await phone.reload();
  await phone.getByText("Offline ready", { exact: true }).waitFor();
  const traffic = [];
  phone.on("request", (request) => {
    if (/^https?:/.test(request.url())) traffic.push(request.method());
  });
  await click(phone, "Try a sample CSV →");
  await phone.getByText("89/100").waitFor();
  if (process.env.DMT_SCREENSHOT)
    await phone.screenshot({ path: "standalone.png", fullPage: true });
  for (const width of [320, 390, 768, 390]) {
    await phone.setViewportSize({ width, height: 844 });
    assert(
      await phone.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await download(phone, "Save a copy", sample);
  const p = run(["profile", sample]);
  assert.equal(p.score, 89);
  assert.equal(await phone.locator("#hash").textContent(), p.hash);
  assert.equal(p.hash, expected.hash);
  console.log(
    "PASS offline launch, responsive layout and mobile → Rust CSV profile",
  );

  await phone.locator("#create summary").click();
  for (const id of ["title", "contact", "terms"])
    await phone.locator("#" + id).fill(expected[id]);
  await phone.locator("#price").fill("1.20");
  await phone.locator("#consent").check();
  await phone.locator("#price").fill("12.00");
  assert.equal(await phone.locator("#consent").isChecked(), false);
  await phone.locator("#consent").check();
  await download(phone, "Save draft JSON", listing);
  assert.deepEqual(JSON.parse(await read(listing)), expected);
  assert.equal(run(["validate", listing]).valid, true);
  const renamed = join(files, "delivery.bin");
  await writeFile(renamed, await readFile(sample));
  assert.equal(run(["verify", listing, renamed]).matches, true);
  const changed = join(files, "changed.csv");
  await writeFile(
    changed,
    (await read(sample)).replace("North,19", "North,18"),
  );
  assert.equal(run(["verify", listing, changed], 1).reason, "fingerprint");
  const wrong = join(files, "wrong.json");
  await writeFile(wrong, JSON.stringify({ ...expected, score: 90 }));
  assert.equal(run(["verify", wrong, sample], 1).reason, "statistics");
  console.log(
    "PASS consent reset, phone draft, renamed match, changed bytes and inconsistent statistics",
  );

  await pc.goto(app.url);
  const inputs = pc.locator("input[type=file]");
  await click(pc, "Verify delivery");
  await inputs.first().setInputFiles(listing);
  await pc.getByText("Check file").waitFor();
  await inputs.last().setInputFiles(changed);
  await pc.getByText(/Mismatch/).waitFor();
  await inputs.last().setInputFiles(renamed);
  await pc.getByText(/statistics match/).waitFor();
  await pc
    .getByRole("button", { name: /^Library/ })
    .first()
    .click();
  await inputs.first().setInputFiles(sample);
  await click(pc, "Create offer");
  await pc.getByLabel("Listing title").fill(expected.title);
  await pc.getByLabel("Price").fill("12");
  await pc.getByLabel("Seller contact").fill(expected.contact);
  await pc.getByLabel("Usage and delivery").fill(expected.terms);
  await pc.getByRole("checkbox").check();
  await click(pc, "Save offer");
  const desktopOffer = join(files, "desktop.json");
  await download(pc, "Export offer", desktopOffer);
  assert.equal(run(["verify", desktopOffer, sample]).matches, true);
  await phone.locator("#verify summary").click();
  async function check(path, message) {
    await phone.locator("#listing").setInputFiles(path);
    await phone.locator("#verdict").filter({ hasText: message }).waitFor();
  }
  await check(desktopOffer, /statistics match/);
  await check(wrong, /declared statistics differ/);
  await check(sample, /Cannot verify/);
  console.log(
    "PASS desktop UI verifies phone offer; phone and CLI verify desktop export",
  );

  await click(phone, "Note");
  const text = "Synthetic field note 🌊\nSecond line";
  await phone.locator("#note").fill(text);
  await click(phone, "Check note");
  await phone.getByText(/Fingerprint only/).waitFor();
  const note = join(files, "note.txt");
  await download(phone, "Save a copy", note);
  assert.equal(await read(note), text);
  const noteOffer = join(files, "note.json");
  const o = run(["draft", note, metadata]);
  assert.equal(o.score, null);
  assert.equal(o.hash, await phone.locator("#hash").textContent());
  await writeFile(noteOffer, JSON.stringify(o));
  await phone.locator("#verify summary").click();
  await check(noteOffer, /statistics match/);
  await click(pc, "Verify delivery");
  await inputs.first().setInputFiles(noteOffer);
  await pc.getByText("Check file").waitFor();
  await inputs.last().setInputFiles(note);
  await pc.getByText(/statistics match/).waitFor();
  await phone.locator("#note").fill("new unsaved input");
  assert.equal(await phone.locator("#result").isVisible(), false);
  await click(phone, "Clear");
  assert.equal(await phone.locator("#note").inputValue(), "");
  assert.equal(await phone.locator("#contact").inputValue(), "");
  assert.deepEqual(
    await phone.evaluate(() => [localStorage.length, sessionStorage.length]),
    [0, 0],
  );
  assert.deepEqual(traffic, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS offline Unicode note → CLI draft → mobile and desktop verification; no HTTP requests during work",
  );
} finally {
  await browser.close();
  for (const s of [mobile.server, app.server]) s.close();
  await rm(files, { recursive: true, force: true });
}
