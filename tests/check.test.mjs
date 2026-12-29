import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assess } from "@ipto-ai/dmt-profile";
import { check, readTable } from "../app/check.js";

const csv = (text, name = "synthetic.csv") => new File([text], name);
const ids = async (file) =>
  check(await readTable(file)).findings.map(({ id, column }) => [id, column]);

test("the made-up stones score 100 and still show the 0 mm depths", async () => {
  const file = csv(
    await readFile(new URL("../app/stones.csv", import.meta.url)),
  );
  assert.equal((await assess(file)).score, 100);
  const { findings } = check(await readTable(file));
  assert.deepEqual(
    findings.map(({ id, column, count }) => [id, column, count]),
    [["zero", "depth_mm", 2]],
  );
});

test("counts agree with the score's own", async () => {
  const file = csv("a,b,c\n1,,3\n1,,3\n4,5\n");
  const profile = await assess(file);
  const { findings } = check(await readTable(file));
  const sum = (id) =>
    findings.filter((x) => x.id === id).reduce((n, x) => n + x.count, 0);
  assert.equal(sum("missing"), profile.missing);
  assert.equal(sum("duplicate"), profile.duplicates);
  assert.equal(sum("uneven"), profile.irregular);
});

test("ordinary zeros and clean tables are left alone", async () => {
  const rows = Array.from({ length: 30 }, (_, n) => `r${n},${n % 12}`);
  assert.deepEqual(await ids(csv(`name,sold\n${rows.join("\n")}\n`)), []);
});

test("findings never repeat a cell's contents", async () => {
  const { findings } = check(
    await readTable(
      csv("id,contact\n1,ada@example.invalid\n2,\n3,+1 555 010 9999\n"),
    ),
  );
  assert.deepEqual(findings.map(({ id }) => id).sort(), [
    "email",
    "missing",
    "phone",
  ]);
  assert.doesNotMatch(JSON.stringify(findings), /ada|example|555/);
});
