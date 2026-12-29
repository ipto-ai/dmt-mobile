import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { serve } from "./serve.mjs";

const site = "https://network.ipto.ai/contribute";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const { server, url } = await serve("dist");
try {
  const phone = await browser.newPage({
    viewport: { width: 320, height: 640 },
    isMobile: true,
    hasTouch: true,
  });
  const context = phone.context();
  context.setDefaultTimeout(10000);
  // Fulfil external navigations locally. No supplier account or live requests.
  const requests = [];
  await context.route("**/*", (route) => {
    const request = route.request();
    if (request.url().startsWith(url)) return route.continue();
    requests.push([request.method(), request.url(), request.headers().referer]);
    return route.fulfill({ contentType: "text/html", body: "<p>Supplier</p>" });
  });
  await phone.goto(url);
  await phone.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await phone.reload();
  await phone.getByText("Offline ready", { exact: true }).waitFor();
  // Device software may inject scripts on page load. Check for any supplier
  // contact at startup, then measure all external traffic during the workflow.
  assert.equal(requests.some(([, href]) => new URL(href).origin === new URL(site).origin), false);
  requests.length = 0;
  const permission = phone.locator("#permission");
  const send = phone.locator("#contribute");
  const review = phone.locator("#network summary");
  async function open(button, fragment) {
    assert.deepEqual(requests, []);
    const pending = context.waitForEvent("page");
    await button.click();
    const tab = await pending;
    await tab.waitForLoadState();
    assert.equal(tab.url(), site + fragment);
    assert.deepEqual(requests.splice(0), [["GET", site, undefined]]);
    assert.equal(await tab.evaluate(() => window.opener), null);
    await tab.close();
    assert.equal(await permission.isChecked(), false);
    assert.equal(await send.isDisabled(), true);
  }

  await review.click();
  assert.equal(await send.isVisible(), false);
  await phone.locator("#file").setInputFiles({
    name: "private-name.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("name,age\nprivate,42\nanother,33\n"),
  });
  await phone.locator("#preview").waitFor();
  assert.equal(await phone.locator("#preview").innerText(), "Modality: tabular · Volume: 2 rows");
  await phone.locator("#create summary").click();
  await phone.locator("#contact").fill("private@example.invalid");
  assert.equal(await send.isDisabled(), true);
  await permission.check();
  await open(phone.locator("#account"), "");
  await permission.check();
  await open(send, "#modality=tabular&volume=2");
  await permission.check();
  await phone.locator("#noteMode").click();
  await phone.locator("#note").fill("Private note");
  await phone.locator("#prepare").click();
  await phone.locator("#preview").waitFor();
  assert.equal(await phone.locator("#preview").innerText(), "Modality: text · Volume: 1 item");
  assert.equal(await send.isDisabled(), true);
  await permission.check();
  await review.click();
  await review.click();
  assert.equal(await send.isDisabled(), true);
  await permission.check();
  await open(send, "#modality=text&volume=1");
  await permission.check();
  await phone.locator("#note").fill("Changed note");
  assert.equal(await permission.isChecked(), false);
  assert.equal(await send.isVisible(), false);
  await phone.locator("#fileMode").click();
  await phone.locator("#stones").click();
  await permission.check();
  assert.equal(await phone.locator("#score").textContent(), "100/100");
  assert.equal(await phone.locator("#preview").innerText(), "Modality: tabular · Volume: 40 rows");
  await phone.locator("#clear").click();
  assert.equal(await permission.isChecked(), false);
  assert.equal(await phone.locator("#preview").textContent(), "");
  assert.deepEqual(requests, []);
  assert.deepEqual(
    await phone.evaluate(() => [localStorage.length, sessionStorage.length]),
    [0, 0],
  );
  console.log("PASS offline contribution review, consent reset and isolated browser handoff");
} finally {
  await browser.close();
  server.close();
}
