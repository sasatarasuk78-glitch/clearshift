import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  completeness,
  filterJobs,
  matchJobs,
  estimate,
  escapeHTML,
} from "../js/core.js";
const jobs = JSON.parse(
  fs.readFileSync(new URL("../data/jobs.json", import.meta.url)),
);
test("12 fictional jobs across exactly four countries", () => {
  assert.equal(jobs.length, 12);
  assert.equal(new Set(jobs.map((j) => j.country)).size, 4);
  assert.ok(jobs.every((j) => j.demo && j.reviews.every((r) => r.demo)));
});
test("zero fee is known, null housing is missing", () => {
  assert.equal(completeness(jobs[0]).known, 10);
  assert.ok(completeness(jobs[4]).missing.includes("housing"));
  assert.ok(!completeness(jobs[0]).missing.includes("fee"));
});
test("filters combine country, duration and experience", () => {
  const r = filterJobs(jobs, {
    country: "de",
    duration: 12,
    noExperience: true,
  });
  assert.equal(r.length, 2);
  assert.ok(
    r.every(
      (j) => j.country === "de" && j.maxMonths >= 12 && j.experience === 0,
    ),
  );
});
test("search ignores case; unknown housing is excluded", () => {
  assert.equal(filterJobs(jobs, { q: "ЛЕЙПЦИГ" }).length, 1);
  assert.ok(
    filterJobs(jobs, { housing: true }).every((j) => j.housing !== null),
  );
});
test("matching respects every hard constraint", () => {
  const r = matchJobs(jobs, {
    country: "de",
    months: 3,
    experience: 0,
    language: 0,
  });
  assert.equal(r.length, 2);
  assert.ok(
    r.every(
      (j) => j.language === 0 && j.experience === 0 && j.country === "de",
    ),
  );
});
test("unmet constraints produce no invented matches", () => {
  assert.equal(
    matchJobs(jobs, { country: "at", months: 12, experience: 0, language: 0 })
      .length,
    0,
  );
});
test("match invalid inputs rejected", () => {
  for (const months of [0, 13, 1.5, "abc"])
    assert.throws(() =>
      matchJobs(jobs, { months, experience: 0, language: 0 }),
    );
  assert.throws(() =>
    matchJobs(jobs, { months: 3, experience: -1, language: 0 }),
  );
});
test("knowing English does not satisfy a German language requirement", () => {
  const r = matchJobs(jobs, {
    country: "de",
    months: 3,
    experience: 0,
    language: 2,
    languageName: "en",
  });
  assert.ok(r.every((j) => j.language === 0));
  assert.ok(!r.some((j) => j.id === "job-5"));
});
test("empty and fractional experience are rejected", () => {
  for (const experience of ["", null, 1.5])
    assert.throws(() =>
      matchJobs(jobs, { months: 3, experience, language: 0 }),
    );
});
test("net savings include one-off expense only once", () => {
  assert.deepEqual(
    estimate({
      net: 1800,
      housing: 300,
      transport: 50,
      living: 350,
      travel: 200,
      months: 3,
    }),
    { monthly: 1100, total: 3100 },
  );
});
test("negative result is retained", () => {
  assert.equal(
    estimate({
      net: 300,
      housing: 400,
      transport: 0,
      living: 100,
      travel: 20,
      months: 2,
    }).total,
    -420,
  );
});
test("blank, nonfinite and invalid durations rejected", () => {
  const p = {
    net: 1800,
    housing: 300,
    transport: 0,
    living: 200,
    travel: 0,
    months: 3,
  };
  for (const x of ["", null, Infinity, -1])
    assert.throws(() => estimate({ ...p, net: x }));
  assert.throws(() => estimate({ ...p, months: 1.2 }));
});
test("user content cannot insert HTML", () => {
  assert.equal(
    escapeHTML('<img onerror="x">'),
    "&lt;img onerror=&quot;x&quot;&gt;",
  );
});
