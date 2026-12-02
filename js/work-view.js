import { escapeHTML as e } from "./core.js";
import {
  effortLabels,
  liftingLabel,
  nightsLabel,
  workCompleteness,
  workQuestions,
} from "./work.js";
const metric = (name, value) =>
  `<div><dt>${name}</dt><dd>${e(value ?? "Потрібно уточнити")}</dd></div>`;
export function workGlance(j) {
  const w = j.work || {};
  const level = Object.hasOwn(effortLabels, w.effort) ? w.effort : null;
  return `<div class="work-glance" aria-label="Коротко про робочий день"><span class="work-chip" title="Фізичне навантаження"><span class="effort-dot ${level ? "effort-" + level : ""}" aria-hidden="true"></span>${level ? e(effortLabels[level]) + " навантаження" : "Навантаження: уточнити"}</span><span class="work-chip" title="Максимальна вага для ручного піднімання">${e(liftingLabel(w.liftKg))}</span><span class="work-chip work-chip-shift">${nightsLabel(w.nights)}</span></div>`;
}
export function workDetails(j) {
  const w = j.work || {},
    c = workCompleteness(w);
  const training = w.training
    ? w.training +
      (w.trainingPaid === true
        ? " · оплачується"
        : w.trainingPaid === false
          ? " · не оплачується"
          : " · оплату уточнити")
    : null;
  return `<section class="panel work-day"><div class="work-heading"><h2>Як виглядає робочий день</h2><span class="work-count">${c.known}/${c.total} параметрів описано</span></div><p class="work-intro">${e(w.effortNote || "Деталі навантаження потрібно уточнити у роботодавця.")}</p><dl class="work-metrics">${metric("Навантаження", effortLabels[w.effort])}${metric("Ручне піднімання", liftingLabel(w.liftKg))}${metric("Положення тіла", w.posture)}${metric("Одна зміна", w.shiftHours ? w.shiftHours + " год" : null)}${metric("Нічні зміни", w.nights === false ? "Немає" : w.nights === true ? "Є" : "Потрібно уточнити")}${metric("Темп роботи", w.pace)}</dl><dl class="work-context">${metric("Робоче середовище", w.environment)}${metric("Перерви", w.breaks)}</dl><details class="work-more"><summary>Побут, дорога й перші дні</summary><dl class="work-extra">${metric("Людей у кімнаті", w.roomOccupancy)}${metric("Дорога до роботи", w.commuteMinutes === null || w.commuteMinutes === undefined ? null : w.commuteMinutes + " хв в один бік")}${metric("Навчання", training)}${metric("Підтримка", w.coordinator)}${metric("Форма та захист", w.equipment)}${metric("Піднімання вантажів", w.liftFrequency)}</dl></details></section>`;
}
export function extraWorkQuestions(j) {
  const questions = workQuestions(j.work);
  return questions.length
    ? `<details class="work-more work-questions"><summary>Ще ${questions.length} запитань про роботу й побут</summary><ul>${questions.map((q) => `<li>${e(q)}</li>`).join("")}</ul></details>`
    : "";
}
