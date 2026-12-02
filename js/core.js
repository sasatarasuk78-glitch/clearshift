import { matchesWorkPreferences, validateWorkPreferences } from "./work.js";
export const countries = {
  de: "Німеччина",
  nl: "Нідерланди",
  be: "Бельгія",
  at: "Австрія",
};
export const sectors = {
  warehouse: "Склад і логістика",
  production: "Виробництво",
  hotel: "Готельна справа",
  season: "Сезонні роботи",
};
export const escapeHTML = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function completeness(j) {
  const fields = [
    "rate",
    "hours",
    "housing",
    "transport",
    "deposit",
    "fee",
    "language",
    "experience",
    "contract",
    "duties",
  ];
  return {
    known: fields.filter(
      (k) => j[k] !== null && j[k] !== undefined && j[k] !== "",
    ).length,
    total: fields.length,
    missing: fields.filter(
      (k) => j[k] === null || j[k] === undefined || j[k] === "",
    ),
  };
}
export function filterJobs(jobs, f = {}) {
  return jobs.filter(
    (j) =>
      (!f.country || j.country === f.country) &&
      (!f.sector || j.sector === f.sector) &&
      (!f.q ||
        `${j.title} ${j.city} ${j.company}`
          .toLocaleLowerCase("uk")
          .includes(f.q.toLocaleLowerCase("uk"))) &&
      (!f.duration ||
        (j.minMonths <= Number(f.duration) &&
          j.maxMonths >= Number(f.duration))) &&
      (!f.noExperience || j.experience === 0) &&
      (!f.housing || j.housing !== null) &&
      (!f.complete || completeness(j).known === 10) &&
      matchesWorkPreferences(j, f),
  );
}
export function matchJobs(jobs, p) {
  validateWorkPreferences(p);
  const months = Number(p.months),
    experience = Number(p.experience),
    language = Number(p.language);
  if (
    [p.months, p.experience, p.language].some(
      (v) => String(v ?? "").trim() === "",
    ) ||
    !Number.isInteger(months) ||
    months < 1 ||
    months > 12 ||
    !Number.isInteger(experience) ||
    experience < 0 ||
    experience > 120 ||
    !Number.isInteger(language) ||
    language < 0 ||
    language > 3
  )
    throw Error("Перевірте тривалість, досвід і рівень мови.");
  return jobs
    .filter(
      (j) =>
        (!p.country || j.country === p.country) &&
        j.minMonths <= months &&
        j.maxMonths >= months &&
        j.experience <= experience &&
        j.language <= language &&
        (j.language === 0 ||
          !p.languageName ||
          j.languageName === p.languageName) &&
        (!p.housing || j.housing !== null) &&
        matchesWorkPreferences(j, p),
    )
    .map((j) => ({
      ...j,
      matchReasons: [
        `Термін ${months} міс. відповідає умовам`,
        j.experience === 0 ? "Досвід не потрібен" : "Досвіду достатньо",
        "Рівень мови відповідає вимозі",
        ...(p.maxEffort || String(p.maxLift ?? "").trim() !== "" || p.dayOnly
          ? ["Побажання до робочого дня враховано"]
          : []),
      ],
      matchScore: completeness(j).known + (j.housing !== null ? 2 : 0),
    }))
    .sort((a, b) => b.matchScore - a.matchScore);
}
export function estimate(p) {
  const keys = ["net", "housing", "transport", "living", "travel", "months"];
  const n = Object.fromEntries(keys.map((k) => [k, Number(p[k])]));
  if (
    keys.some(
      (k) =>
        String(p[k] ?? "").trim() === "" || !Number.isFinite(n[k]) || n[k] < 0,
    ) ||
    !Number.isInteger(n.months) ||
    n.months < 1 ||
    n.months > 12 ||
    Object.values(n).some((x) => x > 100000)
  )
    throw Error(
      "Заповніть усі поля невід’ємними числами; термін — 1–12 цілих місяців.",
    );
  return {
    monthly: n.net - n.housing - n.transport - n.living,
    total: (n.net - n.housing - n.transport - n.living) * n.months - n.travel,
  };
}
