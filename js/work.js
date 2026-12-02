export const effortLabels = {
  light: "Легке",
  moderate: "Помірне",
  high: "Високе",
};
const effortRank = { light: 1, moderate: 2, high: 3 };
const present = (value) =>
  value !== null && value !== undefined && value !== "";
export function workCompleteness(work = {}) {
  work ||= {};
  const fields = [
    "effort",
    "liftKg",
    "posture",
    "shiftHours",
    "nights",
    "pace",
    "environment",
    "breaks",
  ];
  return {
    known: fields.filter((key) => present(work[key])).length,
    total: fields.length,
  };
}
export function liftingLabel(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    return "Вага: уточнити";
  return Number(value) === 0
    ? "Без ручного піднімання"
    : `До ${Number(value).toLocaleString("uk-UA")} кг`;
}
export const nightsLabel = (value) =>
  value === false
    ? "Денні зміни"
    : value === true
      ? "Є нічні зміни"
      : "Нічні: уточнити";
export function validateWorkPreferences(p) {
  if (p.maxEffort && !Object.hasOwn(effortRank, p.maxEffort))
    throw Error("Оберіть допустимий рівень навантаження.");
  const raw = String(p.maxLift ?? "").trim();
  if (
    raw !== "" &&
    (!Number.isFinite(Number(raw)) || Number(raw) < 0 || Number(raw) > 50)
  )
    throw Error("Вага має бути від 0 до 50 кг або залиште поле порожнім.");
}
export function matchesWorkPreferences(j, p = {}) {
  const w = j.work || {};
  if (p.effort && (w.effort || "unknown") !== p.effort) return false;
  if (
    p.maxEffort &&
    (!effortRank[w.effort] || effortRank[w.effort] > effortRank[p.maxEffort])
  )
    return false;
  if (p.dayOnly && w.nights !== false) return false;
  const raw = String(p.maxLift ?? "").trim();
  if (
    raw !== "" &&
    (typeof w.liftKg !== "number" ||
      !Number.isFinite(w.liftKg) ||
      w.liftKg > Number(raw))
  )
    return false;
  return true;
}
export function workQuestions(w = {}) {
  w ||= {};
  const questions = {
    effort: "Яке фізичне навантаження протягом зміни?",
    liftKg: "Яка максимальна вага для ручного піднімання?",
    liftFrequency:
      "Як часто потрібно піднімати вантажі та чи є допоміжні засоби?",
    posture: "Скільки часу потрібно стояти, ходити або працювати в нахилі?",
    shiftHours: "Скільки годин триває одна зміна?",
    nights: "Чи обов’язкові нічні зміни?",
    pace: "Які виробничі норми та темп роботи?",
    environment: "Які температура, шум та інші умови на робочому місці?",
    breaks: "Коли й скільки тривають перерви; чи оплачуються вони?",
    roomOccupancy: "Скільки людей мешкає в одній кімнаті?",
    commuteMinutes: "Скільки триває дорога від житла до роботи?",
    training: "Як проходить навчання на початку роботи?",
    trainingPaid: "Чи оплачується навчання?",
    coordinator: "Якою мовою та коли доступний координатор?",
    equipment: "Хто видає й оплачує форму та засоби захисту?",
  };
  return Object.entries(questions)
    .filter(([key]) => !present(w[key]))
    .map(([, question]) => question);
}
