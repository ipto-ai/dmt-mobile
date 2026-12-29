import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contribution } from "../app/network.js";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("standalone contribution uses only a fixed modality and a positive count", () => {
  const profile = { name: "private.txt", hash: "private", contact: "private" };
  for (const [type, modality] of [
    ["Audio", "speech"],
    ["Photo", "image"],
    ["Video", "video"],
    ["Text", "text"],
    ["File", "other"],
    ["__proto__", "other"],
    ["video&name=secret", "other"],
  ]) {
    assert.deepEqual(contribution({ ...profile, type, count: 42 }), { modality, volume: 1 });
  }
  const table = { ...profile, scores: [100, 100, 100] };
  assert.deepEqual(contribution({ ...table, count: 42 }), { modality: "tabular", volume: 42 });
  for (const count of ["42&name=secret", NaN, Infinity, 0, -1, 1.5, 2 ** 53])
    assert.deepEqual(contribution({ ...table, count }), { modality: "other", volume: 1 });
});

test("standalone account access keeps the offline CSP and paired page isolated", () => {
  const standalone = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
  assert.match(standalone, /connect-src 'self'; form-action 'none'; base-uri 'none'/);
  assert.doesNotMatch(standalone, /(?:src|href)="https?:\/\/network\.ipto\.ai/i);
  assert.doesNotMatch(html, /network\.ipto\.ai/);
});

// Parse a tag's attributes into a Map so checks do not depend on attribute
// order, quoting style or spacing. Names are lower-cased; values are kept.
function attributes(tag) {
  const attrs = new Map();
  const body = tag.replace(/^<[a-z][\w-]*/i, "").replace(/\/?>$/, "");
  const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const [, name, dq, sq, bare] of body.matchAll(re)) {
    const key = name.toLowerCase();
    if (!attrs.has(key)) attrs.set(key, dq ?? sq ?? bare ?? "");
  }
  return attrs;
}

function tags(source, name) {
  const re = new RegExp(`<${name}\\b(?:"[^"]*"|'[^']*'|[^'">])*>`, "gi");
  return [...source.matchAll(re)].map(([tag]) => attributes(tag));
}

function forms(source) {
  return [...source.matchAll(/(<form\b(?:"[^"]*"|'[^']*'|[^'">])*>)([\s\S]*?)<\/form>/gi)].map(
    ([, open, inner]) => ({ attrs: attributes(open), inner }),
  );
}

// Returns a list of contract violations; an empty list means the template is valid.
function contractProblems(source) {
  const problems = [];
  const found = forms(source);
  if (found.length !== 2) return [`expected 2 forms, found ${found.length}`];

  found.forEach(({ attrs }, i) => {
    if (attrs.get("method")?.toLowerCase() !== "post") problems.push(`form ${i}: method must be post`);
    if (attrs.get("enctype")?.toLowerCase() !== "multipart/form-data") {
      problems.push(`form ${i}: enctype must be multipart/form-data`);
    }
    // Same-session target: no action (or formaction on a button) may redirect the post.
    if (attrs.has("action")) problems.push(`form ${i}: action must be absent to post to the session URL`);
    for (const el of [...tags(found[i].inner, "button"), ...tags(found[i].inner, "input")]) {
      if (el.has("formaction")) problems.push(`form ${i}: formaction must be absent`);
    }
  });

  const file = tags(found[0].inner, "input").find((a) => a.get("name") === "file");
  if (!file) problems.push('form 0: missing field name="file"');
  else if (file.get("type")?.toLowerCase() !== "file") problems.push('form 0: field "file" must be type="file"');

  if (!tags(found[1].inner, "textarea").some((a) => a.get("name") === "message")) {
    problems.push('form 1: missing textarea name="message"');
  }
  return problems;
}

test("desktop can insert one escaped offer", () => {
  assert.equal(html.split("<!--OFFER-->").length, 2);
});

test("uploads and notes post to the current session URL", () => {
  assert.deepEqual(contractProblems(html), []);
  assert.doesNotMatch(html, /<script|<base|(?:src|href)="https?:/i);
});

// Synthetic fixture mirroring the two forms in index.html.
const fixture = `
<form method="post" enctype="multipart/form-data">
<input type="file" name="file" required>
<button>Send file to desktop</button>
</form>
<form method="post" enctype="multipart/form-data">
<textarea name="message" rows="3" required></textarea>
<button>Send message</button>
</form>`;

test("fixture satisfies the contract", () => {
  assert.deepEqual(contractProblems(fixture), []);
});

test("harmless attribute reorder and quoting changes still pass", () => {
  const reordered = fixture
    .replaceAll('<form method="post" enctype="multipart/form-data">', "<form\n  enctype='multipart/form-data'\n  METHOD=POST>")
    .replace('<input type="file" name="file" required>', '<input required name="file"  type="file">')
    .replace('<textarea name="message" rows="3" required>', '<textarea required rows="3" name="message">');
  assert.notEqual(reordered, fixture);
  assert.deepEqual(contractProblems(reordered), []);
});

test("missing or renamed multipart fields fail", () => {
  const cases = {
    "missing file field": fixture.replace(/<input[^>]*>/, ""),
    "renamed file field": fixture.replace('name="file"', 'name="upload"'),
    "file field not a file input": fixture.replace('type="file"', 'type="text"'),
    "missing message field": fixture.replace(/<textarea[^>]*><\/textarea>/, ""),
    "renamed message field": fixture.replace('name="message"', 'name="note"'),
    "message field not a textarea": fixture.replace(/<textarea[^>]*><\/textarea>/, '<input name="message">'),
  };
  for (const [label, source] of Object.entries(cases)) {
    assert.notEqual(source, fixture, label);
    assert.notDeepEqual(contractProblems(source), [], label);
  }
});

test("wrong method, encoding or target fail", () => {
  const cases = {
    "get method": fixture.replace('method="post"', 'method="get"'),
    "missing method": fixture.replace(' method="post"', ""),
    "urlencoded": fixture.replace('enctype="multipart/form-data"', 'enctype="application/x-www-form-urlencoded"'),
    "missing enctype": fixture.replace(' enctype="multipart/form-data"', ""),
    "action elsewhere": fixture.replace("<form ", '<form action="https://example.invalid/collect" '),
    "empty action": fixture.replace("<form ", '<form action="" '),
    "button formaction": fixture.replace("<button>", '<button formaction="/other">'),
    "extra form": `${fixture}<form method="post" enctype="multipart/form-data"></form>`,
  };
  for (const [label, source] of Object.entries(cases)) {
    assert.notEqual(source, fixture, label);
    assert.notDeepEqual(contractProblems(source), [], label);
  }
});

test("file picker keeps a visible label and size hint as its name and description", () => {
  const input = html.match(/<input\b[^>]*type="file"[^>]*>/i)[0];
  const id = input.match(/\bid="([^"]+)"/)?.[1];
  assert.ok(id, "file input needs an id for its label");
  assert.doesNotMatch(input, /\baria-label(?:ledby)?=/i, "name must come from the visible label");
  const label = html.match(new RegExp(`<label\\b[^>]*\\bfor="${id}"[^>]*>([\\s\\S]*?)<\\/label>`, "i"));
  assert.ok(label, "file input needs an associated <label>");
  assert.equal(label[1].replace(/<[^>]+>/g, "").trim(), "Photos, videos &amp; files");
  const hintId = input.match(/\baria-describedby="([^"]+)"/)?.[1];
  assert.ok(hintId, "file input needs the size hint as its description");
  const hint = html.match(new RegExp(`<[a-z]+\\b[^>]*\\bid="${hintId}"[^>]*>([^<]*)<`, "i"));
  assert.ok(hint, "size hint element must exist");
  assert.match(hint[1], /\b64 MiB\b/);
});

test("note field keeps a visible label and hint after typing", () => {
  const textarea = html.match(/<textarea\b[^>]*>/i)[0];
  const id = textarea.match(/\bid="([^"]+)"/)?.[1];
  assert.ok(id, "textarea needs an id for its label");
  const label = html.match(new RegExp(`<label\\b[^>]*\\bfor="${id}"[^>]*>([\\s\\S]*?)<\\/label>`, "i"));
  assert.ok(label, "textarea needs an associated <label>");
  assert.match(label[1].replace(/<[^>]+>/g, ""), /\S/, "label needs visible text");
  const hintId = textarea.match(/\baria-describedby="([^"]+)"/)?.[1];
  assert.ok(hintId, "textarea needs a persistent description");
  const hint = html.match(new RegExp(`<[a-z]+\\b[^>]*\\bid="${hintId}"[^>]*>([^<]*)<`, "i"));
  assert.ok(hint, "description element must exist");
  assert.match(hint[1], /permission/i, "consent hint must not live only in the placeholder");
  const placeholder = textarea.match(/\bplaceholder="([^"]*)"/)?.[1] ?? "";
  assert.doesNotMatch(placeholder, /permission/i);
});

test("keyboard focus stays visible on every control", () => {
  const css = html.match(/<style>([\s\S]*?)<\/style>/i)[1];
  assert.match(css, /(?:^|\n|\})\s*:focus-visible\s*\{[^}]*outline:\s*3px solid/);
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    if (/outline:\s*(?:none|0)\b/.test(body)) {
      assert.match(selector, /:not\(:focus-visible\)/, `${selector.trim()} hides keyboard focus`);
    }
  }
});

test("long file names cannot widen narrow screens", () => {
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const rule = (selector) => css.match(new RegExp(`(?:^|\\n)${selector}\\{([^}]*)\\}`))[1];
  assert.match(rule("article,form"), /grid-template-columns:minmax\(0,1fr\)/);
  const controls = rule("button,input,textarea");
  for (const decl of ["max-width:100%", "min-width:0", "width:100%"]) assert.ok(controls.includes(decl), decl);
  assert.match(css, /@media \(max-width:420px\)\{input::file-selector-button\{display:block;/);
});

test("layout respects display cutout safe areas with a zero-inset fallback", () => {
  assert.match(html, /<meta name="viewport" content="[^"]*viewport-fit=cover/);
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  const [base, safe] = style.split(/@supports[^{]*\{/);
  assert.ok(safe, "safe-area rules sit behind an @supports guard");
  assert.match(base, /body\{[^}]*padding:0 18px 25px/);
  assert.match(base, /header\{[^}]*padding:24px 24px 52px;margin:0 -18px -36px/);
  for (const side of ["top", "right", "bottom", "left"]) {
    assert.match(safe, new RegExp(`env\\(safe-area-inset-${side},0px\\)`));
  }
  const body = safe.match(/body\{([^}]*)\}/)[1];
  const header = safe.match(/header\{([^}]*)\}/)[1];
  assert.match(body, /max\(18px,env\(safe-area-inset-left,0px\)\)/);
  assert.match(body, /max\(18px,env\(safe-area-inset-right,0px\)\)/);
  assert.match(body, /max\(25px,env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(header, /calc\(24px \+ env\(safe-area-inset-top,0px\)\)/);
  assert.match(header, /calc\(-1\*max\(18px,env\(safe-area-inset-left,0px\)\)\)/);
  assert.match(header, /calc\(-1\*max\(18px,env\(safe-area-inset-right,0px\)\)\)/);
});

// Mirrors the desktop handler: escape() and Offer::render() in ipto-ai/dmt src-tauri/src/mobile.rs.
const escape = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const renderOffer = ({ license, title, terms, contact, hash }) =>
  html.replace(
    "<!--OFFER-->",
    `<small>${escape(license)}</small><h1>${escape(title)}</h1><strong>$99999.99 USD</strong>` +
      `<p>4294967295 rows · 65535 columns · Quality 100/100</p><p>${escape(terms)}</p>` +
      `<p>Seller · ${escape(contact)}</p><small>SHA-256</small><code>${escape(hash)}</code>`,
  );
const hash = "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
const longOffers = {
  "an unbroken word": "Synthetic" + "x".repeat(500) + " terms. ".repeat(40),
  "line breaks and Unicode": "Line one: résumé ✓ 日本語 🧾 <b>&amp;\n\n  Indented line\nلغة عربية\r\n".repeat(20),
};
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
const rule = (selector) => css.match(new RegExp(`^${selector}\\{([^}]*)\\}`, "m"))?.[1] ?? "";

for (const [name, raw] of Object.entries(longOffers)) {
  test(`maximum-length offer terms with ${name} render verbatim`, () => {
    const terms = [...raw].slice(0, 800).join("");
    assert.equal([...terms].length, 800);
    const page = renderOffer({ license: "CC-BY-4.0", title: "Synthetic weekly totals", terms, contact: "seller@example.invalid", hash });
    const end = page.indexOf("</p><p>Seller");
    const paragraph = page.slice(page.lastIndexOf("<p>", end) + 3, end);
    const unescape = (s) => s.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
    assert.equal(unescape(paragraph), terms);
    assert.doesNotMatch(paragraph, /<(?!\/?p>)/);
    assert.match(page, new RegExp(`<code>${hash}</code>`));
  });
}

test("long offers wrap inside the card and the digest stays selectable", () => {
  assert.match(rule("article,form"), /overflow-wrap:anywhere/);
  assert.match(rule("p"), /white-space:pre-wrap/);
  assert.match(rule("code"), /display:block/);
  assert.match(rule("code"), /user-select:all/);
  assert.doesNotMatch(css, /user-select:none|white-space:nowrap|overflow:hidden|text-overflow/);
  const viewport = html.match(/<meta name="viewport" content="([^"]*)"/)[1].split(/\s*,\s*/);
  assert.ok(viewport.includes("width=device-width"));
  assert.ok(viewport.includes("initial-scale=1"));
});

test("each form explains metadata and bystander consent before sending", () => {
  const forms = html.match(/<form\b[^>]*>[\s\S]*?<\/form>/gi);
  for (const form of forms) {
    const hint = form.match(/<details>[\s\S]*?<\/details>/i);
    assert.ok(hint, "form has a selection-time hint");
    assert.ok(form.indexOf(hint[0]) < form.indexOf("<button"), "hint precedes the send button");
    assert.doesNotMatch(hint[0], /<(?:input|textarea|button|a)\b|\bname=/i);
    assert.match(hint[0], /back out/i);
  }
  assert.match(forms[0], /<details>[\s\S]*location[\s\S]*other people/i);
  assert.match(forms[1], /<details>[\s\S]*personal note[\s\S]*group chat/i);
  assert.match(html, /<footer>[\s\S]*LAN HTTP is unencrypted/);
});

test("files are collected only by explicit single selection", () => {
  const input = html.match(/<input\b[^>]*type="file"[^>]*>/i)[0];
  assert.doesNotMatch(input, /\b(?:capture|multiple|webkitdirectory|autofocus)\b/i);
  assert.doesNotMatch(html, /getUserMedia|navigator\.|on(?:change|load|input)=/i);
});

test("spending diary fixture holds only weekly category totals", () => {
  const csv = readFileSync(new URL("fixtures/spending-diary-weekly.csv", import.meta.url), "utf8");
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  assert.equal(header, "week,category,currency,total");
  assert.equal(new Set(rows.map((row) => row.split(",")[0])).size, 4);
  for (const row of rows) {
    assert.match(row, /^\d{4}-W\d{2},[a-z ]+,[A-Z]{3},\d+\.\d{2}$/);
  }
});
