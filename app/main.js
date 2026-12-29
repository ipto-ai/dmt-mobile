import { assess, licenses, matches, offer } from "@ipto-ai/dmt-profile";
import { check, readTable } from "./check.js";
import { contribution } from "./network.js";
import sample from "./observations.csv";
import stones from "./stones.csv";

const $ = (id) => document.getElementById(id);
let selected, profile;
let revision = 0,
  verification = 0;
for (const license of licenses) $("license").add(new Option(license, license));

function message(id, text, error = false) {
  $(id).textContent = text;
  $(id).classList.toggle("error", error);
}

function invalidate() {
  revision++;
  verification++;
  selected = profile = null;
  resetPermission();
  $("contribution").hidden = true;
  $("networkHint").hidden = false;
  $("preview").textContent = "";
  $("result").hidden = true;
  $("draft").reset();
  $("listing").value = "";
  for (const detail of document.querySelectorAll("#result details"))
    detail.open = false;
  for (const id of [
    "status",
    "verdict",
    "draftStatus",
    "hash",
    "name",
    "size",
    "missing",
    "duplicates",
    "irregular",
    "score",
    "shape",
    "unscored",
    "findingsTitle",
    "findings",
    "findingsNote",
  ])
    $(id).textContent = "";
}

function mode(note) {
  invalidate();
  $("file").value = "";
  $("files").hidden = note;
  $("notes").hidden = !note;
  $("noteMode").setAttribute("aria-pressed", String(note));
  $("fileMode").setAttribute("aria-pressed", String(!note));
}

// Column names come from the file: drop control characters and shorten them.
function plain(text) {
  const letters = [...text.replace(/\p{C}+|\s+/gu, " ").trim()];
  return letters.length > 60 ? `${letters.slice(0, 59).join("")}…` : letters.join("");
}

function showFindings(findings) {
  const shown = findings.slice(0, 8);
  $("findingsTitle").textContent = findings.length
    ? `Worth checking (${findings.length})`
    : "Worth checking";
  $("findings").replaceChildren(
    ...shown.map(({ column, title, why }) => {
      const item = document.createElement("li");
      const what = document.createElement("strong");
      what.textContent =
        column === undefined ? title : `“${plain(column)}” ${title}`;
      item.append(what, why);
      return item;
    }),
  );
  $("findingsNote").textContent = findings.length
    ? findings.length > shown.length
      ? `${findings.length - shown.length} more not shown.`
      : ""
    : "dmt’s checks found nothing else. They can’t tell whether values are true.";
}

async function inspect(file, saveCopy) {
  invalidate();
  if (!file) return;
  const version = revision;
  message("status", "Checking on this device…");
  try {
    const p = await assess(file);
    const { findings } = p.scores ? check(await readTable(file)) : {};
    if (version !== revision) return;
    selected = file;
    profile = p;
    $("name").textContent = file.name;
    $("hash").textContent = p.hash;
    $("size").textContent = `${p.bytes.toLocaleString()} B`;
    $("table").hidden = !p.scores;
    if (p.scores) {
      $("score").textContent = `${p.score}/100`;
      $("shape").textContent = `${p.count} rows · ${p.columns} columns`;
      for (const k of ["missing", "duplicates", "irregular"])
        $(k).textContent = p[k];
      showFindings(findings);
    } else {
      $("unscored").textContent =
        "Fingerprint only. Scoring applies to CSV files up to 8 MiB.";
    }
    $("save").hidden = !saveCopy;
    $("result").hidden = false;
    const { modality, volume } = contribution(p);
    const unit = modality === "tabular" ? (volume === 1 ? "row" : "rows") : "item";
    $("preview").textContent = `Modality: ${modality} · Volume: ${volume} ${unit}`;
    $("networkHint").hidden = true;
    $("contribution").hidden = false;
    message("status", "");
  } catch (e) {
    if (version === revision) message("status", e.message, true);
  }
}

$("fileMode").onclick = () => {
  if ($("files").hidden) mode(false);
};
$("noteMode").onclick = () => {
  if ($("notes").hidden) mode(true);
};
$("clear").onclick = () => {
  $("note").value = "";
  mode(false);
  message("status", "Workspace cleared.");
};
$("file").onchange = () => inspect($("file").files[0], false);
$("sample").onclick = () => {
  $("file").value = "";
  inspect(new File([sample], "observations.csv", { type: "text/csv" }), true);
};
$("stones").onclick = () => {
  $("file").value = "";
  inspect(new File([stones], "made-up-stones.csv", { type: "text/csv" }), true);
};
$("note").oninput = invalidate;
$("prepare").onclick = () => {
  if (!$("note").value.trim())
    return message("status", "Write a note first.", true);
  inspect(
    new File([$("note").value], "note.txt", {
      type: "text/plain;charset=utf-8",
    }),
    true,
  );
};
function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$("save").onclick = () => {
  if (selected) save(selected, selected.name);
};
$("listing").onchange = async () => {
  const file = $("listing").files[0];
  const current = ++verification;
  if (!file || !selected) return message("verdict", "");
  message("verdict", "Checking offer…");
  try {
    if (file.size > 16384) throw Error();
    const listing = offer(JSON.parse(await file.text()));
    if (current !== verification) return;
    if (profile.hash !== listing.hash)
      return message("verdict", "Mismatch: file bytes differ.", true);
    const p =
      (listing.score === null) === (profile.score === null)
        ? profile
        : await assess(selected, listing.score !== null);
    if (current !== verification) return;
    const ok = matches(listing, p);
    message(
      "verdict",
      ok
        ? "Fingerprint and statistics match."
        : "Mismatch: declared statistics differ.",
      !ok,
    );
  } catch {
    if (current === verification)
      message(
        "verdict",
        "Cannot verify. Check the DMT v1 offer and delivery format.",
        true,
      );
  }
};
$("draft").oninput = (event) => {
  message("draftStatus", "");
  if (event.target !== $("consent")) $("consent").checked = false;
};
$("draft").onsubmit = (e) => {
  e.preventDefault();
  if (!profile || !$("consent").checked) return;
  const price = $("price").value.trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(price))
    return message(
      "draftStatus",
      "Enter a USD price with up to two decimal places.",
      true,
    );
  const [whole, fraction = ""] = price.split(".");
  try {
    const listing = offer({
      ...profile,
      version: 1,
      title: $("title").value,
      license: $("license").value,
      contact: $("contact").value,
      terms: $("terms").value,
      usdCents: Number(whole) * 100 + Number(fraction.padEnd(2, "0")),
    });
    save(
      new Blob([JSON.stringify(listing, null, 2)], {
        type: "application/json",
      }),
      "offer.json",
    );
    $("consent").checked = false;
    message(
      "draftStatus",
      "Draft prepared for download. Nothing was published.",
    );
  } catch {
    message(
      "draftStatus",
      "Check all fields and enter a price of at least $0.01.",
      true,
    );
  }
};

const supplierSite = "https://network.ipto.ai/contribute";
function resetPermission() {
  $("permission").checked = false;
  $("contribute").disabled = true;
}
$("network").ontoggle = () => {
  if (!$("network").open) resetPermission();
};
$("account").onclick = () => {
  resetPermission();
  window.open(supplierSite, "_blank", "noopener,noreferrer");
};
$("permission").onchange = () => {
  $("contribute").disabled = !$("permission").checked;
};
$("contribute").onclick = () => {
  if (!profile || !$("permission").checked || !$("network").open) return;
  const { modality, volume } = contribution(profile);
  resetPermission();
  window.open(
    `${supplierSite}#modality=${modality}&volume=${volume}`,
    "_blank",
    "noopener,noreferrer",
  );
};

if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      $("ready").textContent = "Offline ready";
      $("ready").classList.add("ready");
    })
    .catch(() => {
      $("ready").textContent = "Online only";
    });
}
