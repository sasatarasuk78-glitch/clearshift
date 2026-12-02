import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { filterJobs, matchJobs } from "../js/core.js";
import {
  matchesWorkPreferences,
  validateWorkPreferences,
  liftingLabel,
  nightsLabel,
  workCompleteness,
  workQuestions,
} from "../js/work.js";
import { workGlance, workDetails } from "../js/work-view.js";
const jobs = JSON.parse(
  fs.readFileSync(new URL("../data/jobs.json", import.meta.url)),
);
test("every role has an individual description and work profile", () => {
  assert.equal(new Set(jobs.map((j) => j.duties)).size, 12);
  for (const j of jobs) {
    assert.ok(j.work && j.work.posture && j.work.effortNote);
    assert.ok(j.work.liftKg === null || typeof j.work.liftKg === "number");
    assert.ok([null, true, false].includes(j.work.nights));
    assert.ok([null, "light", "moderate", "high"].includes(j.work.effort));
  }
});
test("unknown effort can be searched explicitly", () => {
  assert.deepEqual(
    filterJobs(jobs, { effort: "unknown" }).map((j) => j.id),
    ["job-6"],
  );
  assert.deepEqual(
    filterJobs(jobs, { country: "de", effort: "moderate" }).map((j) => j.id),
    ["job-1"],
  );
});
test("daytime-only excludes unknown nights and confirmed night shifts", () => {
  const r = filterJobs(jobs, { dayOnly: true });
  assert.equal(r.length, 5);
  assert.ok(r.every((j) => j.work.nights === false));
});
test("comfort matching enforces level and weight, excludes missing values", () => {
  const r = matchJobs(jobs, {
    months: 3,
    experience: 12,
    language: 3,
    maxEffort: "moderate",
    maxLift: 10,
  });
  assert.equal(r.length, 5);
  assert.ok(
    r.every(
      (j) =>
        ["light", "moderate"].includes(j.work.effort) &&
        typeof j.work.liftKg === "number" &&
        j.work.liftKg <= 10,
    ),
  );
  assert.ok(!r.some((j) => j.id === "job-6" || j.id === "job-11"));
});
test("zero lifting and no nights are meaningful values, not missing data", () => {
  const w = {
    effort: "light",
    liftKg: 0,
    posture: "Сидячи",
    shiftHours: 8,
    nights: false,
    pace: "Рівномірний",
    environment: "Офіс",
    breaks: "За графіком",
    trainingPaid: false,
  };
  assert.ok(matchesWorkPreferences({ work: w }, { maxLift: 0, dayOnly: true }));
  assert.equal(workCompleteness(w).known, 8);
  assert.ok(!workQuestions(w).some((q) => q.includes("оплачується навчання")));
  assert.equal(liftingLabel(0), "Без ручного піднімання");
  assert.equal(nightsLabel(false), "Денні зміни");
  assert.equal(liftingLabel(null), "Вага: уточнити");
});
test("invalid comfort input rejected, blanks impose no new constraints", () => {
  for (const maxLift of [-1, 51, "abc", Infinity])
    assert.throws(() => validateWorkPreferences({ maxLift }));
  for (const maxEffort of ["fake", "toString"])
    assert.throws(() => validateWorkPreferences({ maxEffort }));
  assert.doesNotThrow(() =>
    validateWorkPreferences({ maxLift: "", maxEffort: "" }),
  );
  assert.ok(matchesWorkPreferences({}, {}));
  assert.equal(matchesWorkPreferences({}, { maxLift: 0 }), false);
});
test("work descriptions are escaped and invalid levels cannot inject attributes", () => {
  const j = {
    work: {
      effort: '" onmouseover="alert(1)',
      effortNote: "<script>alert(1)</script>",
    },
  };
  assert.ok(!workGlance(j).includes("onmouseover"));
  assert.ok(workDetails(j).includes("&lt;script&gt;"));
  assert.ok(!workDetails(j).includes("<script>"));
});
