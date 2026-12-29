import Papa from "papaparse";

// Findings carry column names and counts, never cell contents, so a report
// can be shared without sharing the data.
//
// Taken from src/check.js in ipto-ai/dmt#73. Import it from
// @ipto-ai/dmt-profile instead once a release includes it.

const markers = new Set(
  "n/a,na,#n/a,null,nan,unknown,tbd,?,-,--,-999,-9999,-99999".split(","),
);
// Starts at the @, so one very long cell can't slow it down.
const email = /(?<=[^\s@,;<>])@[^\s@,;<>]+\.[a-z]{2,}/i;
const percent = (part, whole) => Math.round((1000 * part) / whole) / 10;
const plural = (n, one, many = `${one}s`) =>
  `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

function phone(value) {
  if (!/^\+?\(?\d[\d\s().-]{8,17}\d$/.test(value)) return false;
  const digits = value.replace(/\D/g, "").length;
  if (digits < 10 || digits > 15 || !/[+\s()-]/.test(value)) return false;
  // Dates, ISBNs and coordinate pairs use the same characters.
  return !(
    /^\d{4}-\d\d-\d\d/.test(value) ||
    /^97[89][-\s]/.test(value) ||
    /\d\.\d+\s+-?\d+\.\d/.test(value)
  );
}

const cell = (row, i) => (row[i] ?? "").trim();

// 0, 1, 2… or 1, 2, 3… down the file. Counting it as data would make every
// repeated row look different.
const isRowNumber = (rows, i) => {
  const first = cell(rows[0], i);
  return (
    rows.length > 2 &&
    (first === "0" || first === "1") &&
    rows.every((row, n) => cell(row, i) === String(+first + n))
  );
};

function checkColumn(name, values, add) {
  const total = values.length;
  const full = values.filter(Boolean);
  const missing = total - full.length;
  if (missing)
    add("missing", percent(missing, total) >= 20 ? "fix" : "check", {
      column: name,
      count: missing,
      total,
      title: `is empty in ${missing.toLocaleString("en-US")} of ${plural(total, "row")}`,
      why: "Anything built on this column works from partial data.",
    });
  if (!full.length) return;

  // In a column of two-letter codes, NA is more likely Namibia than a gap.
  const codes =
    full.filter((v) => /^[A-Z]{2}$/.test(v)).length > full.length / 2;
  const isMarker = (v) =>
    markers.has(v.toLowerCase()) && !(codes && v === "NA");
  const real = full.filter((v) => !isMarker(v));
  const marked = full.length - real.length;
  if (marked)
    add("placeholder", "check", {
      column: name,
      count: marked,
      total,
      title: `has ${plural(marked, "stand-in value")} such as N/A or -999`,
      why: "They look filled in but usually mean the value is unknown.",
    });

  if (total >= 5 && full.length === total && full.every((v) => v === full[0]))
    add("constant", "check", {
      column: name,
      count: total,
      total,
      title: "has the same value in every row",
      why: "It can't tell one row from another. Consider removing it.",
    });

  const emails = real.filter((v) => email.test(v)).length;
  if (emails)
    add("email", "fix", {
      column: name,
      count: emails,
      total,
      title: `seems to hold email addresses in ${plural(emails, "row")}`,
      why: "Remove personal details before you share or train on this file.",
    });
  const phones = real.filter(phone).length;
  if (phones)
    add("phone", "check", {
      column: name,
      count: phones,
      total,
      title: `may hold phone numbers in ${plural(phones, "row")}`,
      why: "Remove personal details before you share or train on this file.",
    });

  // Zeros that sit far below every other reading, like a stone that is 0 mm
  // deep among stones of 2 mm and more.
  const numbers = real.map(Number);
  if (!numbers.every((v) => Number.isFinite(v) && v >= 0)) return;
  const above = numbers.filter(Boolean);
  const zeros = numbers.length - above.length;
  if (zeros < 2 || new Set(above).size < 10) return;
  above.sort((a, b) => a - b);
  if (above[0] > 1 && above[0] > above[above.length >> 1] / 10)
    add("zero", "check", {
      column: name,
      count: zeros,
      total,
      title: `is 0 in ${zeros.toLocaleString("en-US")} of ${plural(total, "row")}, far below every other value`,
      why: "These zeros may be missing readings rather than real ones.",
    });
}

// Only for a file `assess` has already scored, so its header is known to be good.
export async function readTable(file) {
  const text = new TextDecoder().decode(await file.arrayBuffer());
  const [header, ...rows] = Papa.parse(text, {
    delimiter: ",",
    skipEmptyLines: true,
  }).data;
  return { names: header.map((x) => x.trim()), repaired: 0, rows };
}

/**
 * Looks for problems in a table from `readTable`.
 * `label` names the column a model should predict; `test` is a second table
 * that should share no rows with this one.
 */
export function check({ names, repaired, rows }, { label, test } = {}) {
  const total = rows.length;
  const findings = [];
  const add = (id, level, finding) => findings.push({ id, level, ...finding });

  const labelAt = label === undefined ? -1 : names.indexOf(label);
  if (label !== undefined && labelAt < 0)
    throw Error("The label column is not in this table.");

  if (repaired)
    add("header", "fix", {
      count: repaired,
      total: names.length,
      title: `${plural(repaired, "column has", "columns have")} no name or a repeated name`,
      why: "Give every column its own name so people know what it holds.",
    });
  const uneven = rows.filter((row) => row.length !== names.length).length;
  if (uneven)
    add("uneven", "fix", {
      count: uneven,
      total,
      title: `${plural(uneven, "row has", "rows have")} too many or too few cells`,
      why: "Values may have moved into the wrong column.",
    });

  names.forEach((name, i) =>
    checkColumn(
      name,
      rows.map((row) => cell(row, i)),
      // Zero is a normal answer in the column being predicted.
      i === labelAt ? (id, ...rest) => id !== "zero" && add(id, ...rest) : add,
    ),
  );

  const numbered = names.map((_, i) => isRowNumber(rows, i));
  const compared = names.flatMap((_, i) => (numbered[i] ? [] : [i]));
  const key = (row, at = compared) =>
    JSON.stringify(at.map((i) => cell(row, i)));
  const seen = new Set(rows.map((row) => key(row)));
  const repeats = total - seen.size;
  if (compared.length && repeats)
    add("duplicate", percent(repeats, total) >= 10 ? "fix" : "check", {
      count: repeats,
      total,
      title: `${plural(repeats, "row repeats", "rows repeat")} an earlier row`,
      why: "Copies make a dataset look bigger than it is.",
    });

  if (labelAt >= 0) {
    const inputs = compared.filter((i) => i !== labelAt);
    const answers = new Map();
    const sizes = new Map();
    for (const row of rows) {
      const answer = cell(row, labelAt);
      if (!answer) continue;
      sizes.set(answer, (sizes.get(answer) ?? 0) + 1);
      const input = key(row, inputs);
      if (!answers.has(input)) answers.set(input, new Set());
      answers.get(input).add(answer);
    }
    const clashes = [...answers.values()].filter((x) => x.size > 1).length;
    if (inputs.length && clashes)
      add("conflict", "fix", {
        column: label,
        count: clashes,
        total,
        title: `gives different answers for ${plural(clashes, "identical input")}`,
        why: "A model can't learn from examples that contradict each other.",
      });
    let smallest = Infinity;
    let labelled = 0;
    for (const size of sizes.values()) {
      smallest = Math.min(smallest, size);
      labelled += size;
    }
    if (sizes.size > 1 && sizes.size <= 20 && smallest / labelled < 0.1)
      add("rare", "check", {
        column: label,
        count: smallest,
        total: labelled,
        title: `has an answer that appears in only ${smallest.toLocaleString("en-US")} of ${plural(labelled, "row")}`,
        why: "A model may see too few of these to learn them.",
      });
  }

  if (test) {
    const at = compared.map((i) => test.names.indexOf(names[i]));
    if (at.includes(-1) || test.names.length !== names.length)
      throw Error(
        "The test file has different columns, so the two can't be compared.",
      );
    const shared = test.rows.filter((row) => seen.has(key(row, at))).length;
    if (compared.length && shared)
      add("leak", "fix", {
        count: shared,
        total: test.rows.length,
        title: `${shared.toLocaleString("en-US")} of ${plural(test.rows.length, "test row")} also appear in this file`,
        why: "The model has already seen them, so its test score will look too good.",
      });
  }

  const rank = { fix: 0, check: 1 };
  findings.sort(
    (a, b) =>
      rank[a.level] - rank[b.level] || b.count / b.total - a.count / a.total,
  );
  return { rows: total, columns: names.length, findings };
}
