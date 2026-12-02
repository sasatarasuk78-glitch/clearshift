import { workGlance, workDetails, extraWorkQuestions } from "./work-view.js";
import { effortLabels, liftingLabel, nightsLabel } from "./work.js";
import {
  countries,
  sectors,
  escapeHTML as e,
  completeness,
  filterJobs,
  matchJobs,
  estimate,
} from "./core.js";
const $ = (s) => document.querySelector(s),
  page = document.body.dataset.page,
  eur = (n) =>
    n === null || n === undefined
      ? "Потрібно уточнити"
      : new Intl.NumberFormat("uk-UA", {
          style: "currency",
          currency: "EUR",
          currencyDisplay: "narrowSymbol",
          maximumFractionDigits: 2,
        }).format(n);
const read = (k, f) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? f;
  } catch {
    return f;
  }
};
let saved = read("nazmin-saved", {}),
  compare = read("nazmin-compare", []),
  drafts = read("nazmin-drafts", []),
  jobs = [];
if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
if (!Array.isArray(compare)) compare = [];
if (!Array.isArray(drafts)) drafts = [];
function toast(t) {
  const el = $("#toast");
  el.textContent = t;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.hidden = true), 4000);
}
function persist() {
  try {
    localStorage.setItem("nazmin-saved", JSON.stringify(saved));
    localStorage.setItem("nazmin-compare", JSON.stringify(compare));
    localStorage.setItem("nazmin-drafts", JSON.stringify(drafts));
    return true;
  } catch {
    toast(
      "Браузер не дозволив зберегти дані. Зміни доступні лише до закриття сторінки.",
    );
    return false;
  }
}
$("#menu-button").onclick = () => {
  const open = $("#menu-button").getAttribute("aria-expanded") !== "true";
  $("#navigation").classList.toggle("open", open);
  $("#menu-button").setAttribute("aria-expanded", String(open));
};
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    $("#navigation").classList.remove("open");
    $("#menu-button").setAttribute("aria-expanded", "false");
  }
});
function syncThemeButton() {
  const dark = document.documentElement.classList.contains("dark");
  const label = dark ? "Увімкнути світлу тему" : "Увімкнути темну тему";
  const control = $("#theme-button");
  control.setAttribute("aria-pressed", String(dark));
  control.setAttribute("aria-label", label);
  control.title = label;
  control.innerHTML = dark
    ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></svg>'
    : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20.7 14.1A8.7 8.7 0 0 1 9.9 3.3a8.8 8.8 0 1 0 10.8 10.8Z"/></svg>';
  document.querySelector('meta[name="theme-color"]').content = dark
    ? "#0c1220"
    : "#f6f8fc";
}
$("#theme-button").onclick = () => {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("nazmin-theme", dark ? "dark" : "light");
  } catch {}
  syncThemeButton();
};
syncThemeButton();
const languages = ["Без мови / A0", "Базовий / A1", "A2", "B1+"];
const names = {
  rate: "Ставка",
  hours: "Години",
  housing: "Житло",
  transport: "Транспорт",
  deposit: "Депозит",
  fee: "Комісія",
  language: "Мова",
  experience: "Досвід",
  contract: "Договір",
  duties: "Обов’язки",
};
function card(j) {
  const c = completeness(j);
  return `<article class="job-card"><div class="card-top"><span class="tag">${countries[j.country]} · ${e(j.city)}</span></div><p class="muted">${sectors[j.sector]}</p><h3><a href="job.html?id=${j.id}">${e(j.title)}</a></h3><span class="muted">${e(j.company.replace(/ Demo$/, ""))}</span><p class="price">${eur(j.rate)} <small>брутто / год</small></p>${workGlance(j)}<div class="facts"><span>Години на тиждень <strong>${j.hours ?? "Уточнити"}</strong></span><span>Житло / місяць <strong>${eur(j.housing)}</strong></span><span>Досвід <strong>${j.experience === 0 ? "Не потрібен" : j.experience + " міс."}</strong></span><span>Термін <strong>${j.minMonths}–${j.maxMonths} міс.</strong></span></div>${j.matchReasons ? `<p class="success muted">${j.matchReasons.map(e).join("<br>")}</p>` : ""}<div class="completeness">Базові умови: ${c.known}/${c.total} <div class="meter"><i style="width:${c.known * 10}%"></i></div></div><a class="button secondary" href="job.html?id=${j.id}">Розібрати умови ↗</a><div class="card-buttons"><button data-save="${j.id}" aria-pressed="${!!saved[j.id]}">${saved[j.id] ? "✓ Збережено" : "＋ Зберегти"}</button><button data-compare="${j.id}" aria-pressed="${compare.includes(j.id)}">${compare.includes(j.id) ? "✓ У порівнянні" : "⇄ Порівняти"}</button></div>${page === "saved" ? `<div class="saved-meta"><label>Етап<select data-status="${j.id}">${["Розглядаю", "Уточнюю умови", "Зв’язався", "Відмовився"].map((x) => `<option ${saved[j.id]?.status === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Мої нотатки<textarea maxlength="1000" data-note="${j.id}">${e(saved[j.id]?.note || "")}</textarea></label></div>` : ""}</article>`;
}
function render(list) {
  $("#job-list").innerHTML = list.length
    ? list.map(card).join("")
    : '<div class="empty"><h3>Відповідних варіантів немає</h3><p>Спробуй іншу країну або зміни параметри. Вимоги вакансій не приховуються.</p><a class="text-link" href="jobs.html">Повернутися до каталогу ↗</a></div>';
  if ($("#results-count"))
    $("#results-count").textContent = `Знайдено вакансій: ${list.length}`;
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-save],[data-compare]");
  if (!b) return;
  const id = b.dataset.save || b.dataset.compare;
  if (b.dataset.save) {
    if (saved[id]) delete saved[id];
    else saved[id] = { status: "Розглядаю", note: "" };
    persist();
    toast(
      saved[id]
        ? "Вакансію збережено в цьому браузері"
        : "Вакансію видалено зі списку",
    );
    if (page === "saved") render(jobs.filter((j) => saved[j.id]));
    else {
      b.setAttribute("aria-pressed", String(!!saved[id]));
      b.textContent = saved[id] ? "✓ Збережено" : "＋ Зберегти";
    }
  } else {
    if (compare.includes(id)) compare = compare.filter((x) => x !== id);
    else if (compare.length < 3) compare.push(id);
    else
      return toast(
        "Можна порівнювати до трьох вакансій. Видали одну з порівняння.",
      );
    persist();
    b.setAttribute("aria-pressed", String(compare.includes(id)));
    b.textContent = compare.includes(id) ? "✓ У порівнянні" : "⇄ Порівняти";
    toast(`У порівнянні: ${compare.length} з 3`);
  }
});
function saveMeta(ev) {
  const id = ev.target.dataset.status || ev.target.dataset.note;
  if (id && saved[id]) {
    saved[id][ev.target.dataset.status ? "status" : "note"] = ev.target.value;
    persist();
  }
}
document.addEventListener("change", saveMeta);
document.addEventListener("input", saveMeta);
const sources = {
  de: [
    "DE",
    "Німеччина",
    "Germany4Ukraine",
    "https://www.germany4ukraine.de/EN/arbeit-und-soziales/suche-nach-arbeit-fuer-ukrainer/seite_node.html",
    "Перевір документ, який дає право на роботу, та письмові умови договору.",
  ],
  nl: [
    "NL",
    "Нідерланди",
    "UWV",
    "https://www.uwv.nl/en/individuals/working-in-the-netherlands/ukrainian-refugee",
    "Уточни застосовність тимчасового захисту й необхідні документи. Окремо перевір утримання за житло.",
  ],
  be: [
    "BE",
    "Бельгія",
    "Vlaanderen",
    "https://www.vlaanderen.be/vlaanderen-helpt-oekraine/werk-mensen-op-de-vlucht-uit-oekraine",
    "Умови й процедури залежать від статусу та регіону. Уточни мову й гарантовані години.",
  ],
  at: [
    "AT",
    "Австрія",
    "AMS",
    "https://www.ams.at/unternehmen/service-zur-personalsuche/gefluechtete-personen-aus-der-ukraine-einstellen",
    "Перевір право на роботу відповідно до свого документа. Запитай про сезонність і витрати на проживання.",
  ],
};
if ($("#country-grid"))
  $("#country-grid").innerHTML = Object.entries(sources)
    .map(
      ([k, [code, n]]) =>
        `<a class="country-card" href="jobs.html?country=${k}"><span class="small-tag">РОБОТА ДО РОКУ</span><span class="country-mark" aria-hidden="true"><img src="assets/countries/${k}.svg" width="64" height="72" alt=""><span class="country-link-arrow">↗</span></span><h3>${n}</h3><p>Умови, витрати й питання до роботодавця</p></a>`,
    )
    .join("");
if ($("#country-guides"))
  $("#country-guides").innerHTML = Object.entries(sources)
    .map(
      ([k, [code, n, s, url, t]]) =>
        `<article class="panel country-guide"><img class="guide-emblem" src="assets/countries/${k}.svg" width="42" height="48" alt=""><h2>${n}</h2><p>${t}</p><p class="muted">Інформаційне джерело перевірено 02.12.2026. Актуальні правила дивись за посиланням; це не індивідуальна юридична консультація.</p><div class="actions"><a class="button primary" href="jobs.html?country=${k}">Вакансії ↗</a><a class="text-link" href="${url}" target="_blank" rel="noopener noreferrer">Офіційне джерело: ${s} ↗</a></div></article>`,
    )
    .join("");
function detail(j) {
  const c = completeness(j);
  document.title = `${j.title} — ClearShift`;
  $("#job-detail").innerHTML =
    `<header class="page-heading"><a class="text-link" href="jobs.html">← До каталогу</a><p class="eyebrow">${countries[j.country]} · ${e(j.city)}</p><h1>${e(j.title)}</h1><p>${e(j.company.replace(/ Demo$/, ""))} · Оновлено ${j.updated}. Компанія та відгуки вигадані.</p></header><div class="detail-layout"><div><section class="panel"><h2>Умови без дрібного шрифту</h2><dl class="terms">${[
      ["Ставка", eur(j.rate) + " брутто / год"],
      ["Години на тиждень", j.hours ?? "Потрібно уточнити"],
      ["Житло на місяць", eur(j.housing)],
      ["Транспорт на місяць", eur(j.transport)],
      ["Разовий депозит", eur(j.deposit)],
      ["Комісія", eur(j.fee)],
      ["Термін", `${j.minMonths}–${j.maxMonths} міс.`],
      [
        "Мова",
        j.language === 0
          ? "Не потрібна"
          : (j.languageName === "de" ? "Німецька · " : "Англійська · ") +
            languages[j.language],
      ],
      ["Досвід", j.experience ? j.experience + " міс." : "Не потрібен"],
      ["Договір", j.contract ?? "Потрібно уточнити"],
    ]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${e(v)}</dd></div>`)
      .join(
        "",
      )}</dl><p class="muted">Ставка брутто — до податків. Години та витрати в цьому прикладі не є гарантією реального доходу.</p><h3>Обов’язки</h3><p>${e(j.duties)}</p><p>${e(j.shift)}</p></section>${workDetails(j)}<section class="panel"><h2>Що потрібно уточнити</h2><p>${c.missing.length ? "Немає даних: " + c.missing.map((x) => names[x]).join(", ") + "." : "Основні поля заповнено. Це не означає перевірку їх правдивості."}</p><ul><li>Яка адреса житла та чи є фото кімнат?</li><li>Коли виплачується зарплата та які є доплати й утримання?</li><li>Чи гарантовані години та як повертається депозит?</li></ul>${extraWorkQuestions(j)}<button class="button secondary" data-review="report">Повідомити про розбіжність</button></section><section class="panel"><p class="eyebrow">Обіцяли / було насправді</p><h2>Приклади досвіду працівників</h2><p class="warning">Обидва відгуки вигадані для демонстрації. Реальні працівники їх не залишали.</p><div class="swiper" id="reviews"><div class="swiper-wrapper">${j.reviews.map((r) => `<article class="swiper-slide review"><span class="small-tag">${e(r.period)}</span><h3>${e(r.name)} · ${r.rating}/5</h3><p><strong>Обіцяли:</strong> ${e(r.promised)}</p><p><strong>Насправді:</strong> ${e(r.actual)}</p></article>`).join("")}</div></div><div class="review-controls"><button id="review-prev" aria-label="Попередній приклад відгуку">←</button><button id="review-next" aria-label="Наступний приклад відгуку">→</button></div><button class="button secondary" data-review="review">Додати свою чернетку</button><div id="local-drafts"></div></section></div><aside><section class="panel"><p class="eyebrow">Основні умови</p><h2>${eur(j.rate)}<small class="muted"> / год брутто</small></h2><p>Заповнено ${c.known}/10 полів. Роботодавець не перевірявся.</p><div class="card-buttons"><button data-save="${j.id}" aria-pressed="${!!saved[j.id]}">${saved[j.id] ? "✓ Збережено" : "＋ Зберегти"}</button><button data-compare="${j.id}" aria-pressed="${compare.includes(j.id)}">⇄ Порівняти</button></div><p class="muted">Контакти компанії відсутні: це демонстраційна вакансія, подати заявку неможливо.</p></section><section class="panel"><h2>Що залишиться після витрат?</h2><p class="muted">Введи підтверджений дохід нетто. Брутто автоматично не конвертуємо. Депозит, якщо він не повертається, додай до разових витрат.</p><form id="estimate-form">${[
      ["net", "Дохід нетто на місяць, €", ""],
      ["housing", "Житло на місяць, €", j.housing],
      ["transport", "Транспорт на місяць, €", j.transport],
      ["living", "Інші щомісячні витрати, €", ""],
      ["travel", "Разові витрати, €", ""],
      ["months", "Термін, місяців", j.minMonths],
    ]
      .map(
        ([name, label, v]) =>
          `<label>${label}<input type="number" name="${name}" min="${name === "months" ? 1 : 0}" max="${name === "months" ? 12 : 100000}" step="${name === "months" ? 1 : ".01"}" value="${v ?? ""}" required></label>`,
      )
      .join(
        "",
      )}<button class="button primary" style="margin-top:20px">Розрахувати залишок</button><div id="estimate-result" role="status"></div></form></section></aside></div>`;
  $("#estimate-form").onsubmit = (ev) => {
    ev.preventDefault();
    try {
      const r = estimate(Object.fromEntries(new FormData(ev.target)));
      $("#estimate-result").innerHTML =
        `<p class="estimate-output">${eur(r.monthly)} / місяць</p><p>За весь термін після разових витрат: <strong>${eur(r.total)}</strong>.</p><p class="muted">Оцінка за твоїми даними, не обіцянка доходу.${r.total < 0 ? " Витрати перевищують дохід." : ""}</p>`;
    } catch (err) {
      $("#estimate-result").textContent = err.message;
    }
  };
  let swiper;
  const init = () => {
    if (window.Swiper) {
      swiper = new window.Swiper("#reviews", {
        loop: false,
        navigation: { prevEl: "#review-prev", nextEl: "#review-next" },
        a11y: { enabled: true },
      });
    } else {
      let i = 0;
      const slides = [...document.querySelectorAll(".swiper-slide")];
      const show = () => slides.forEach((el, n) => (el.hidden = n !== i));
      show();
      $("#review-prev").onclick = () => {
        i = Math.max(0, i - 1);
        show();
      };
      $("#review-next").onclick = () => {
        i = Math.min(slides.length - 1, i + 1);
        show();
      };
    }
  };
  if (document.readyState === "complete") init();
  else window.addEventListener("load", init, { once: true });
  const showDrafts = () => {
    $("#local-drafts").innerHTML = drafts
      .filter((d) => d.job === j.id)
      .map(
        (d) =>
          `<div class="success" style="margin-top:18px"><strong>Твоя локальна чернетка · ${d.kind === "report" ? "розбіжність" : "відгук"}</strong><p>Обіцяли: ${e(d.promised)}</p><p>Насправді: ${e(d.actual)}</p><button class="button secondary small" data-delete-draft="${e(d.id)}">Видалити чернетку</button></div>`,
      )
      .join("");
  };
  showDrafts();
  document.querySelectorAll("[data-review]").forEach(
    (b) =>
      (b.onclick = () => {
        $("#review-form").dataset.kind = b.dataset.review;
        $("#review-dialog").showModal();
      }),
  );
  $("#review-form").onsubmit = (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    drafts.push({
      id: crypto.randomUUID(),
      job: j.id,
      kind: ev.target.dataset.kind,
      promised: f.get("promised").trim(),
      actual: f.get("actual").trim(),
    });
    persist();
    ev.target.reset();
    $("#review-dialog").close();
    showDrafts();
    toast("Чернетку збережено локально. Вона не опублікована.");
  };
  $("#local-drafts").onclick = (ev) => {
    const b = ev.target.closest("[data-delete-draft]");
    if (b) {
      drafts = drafts.filter((d) => d.id !== b.dataset.deleteDraft);
      persist();
      showDrafts();
    }
  };
}
$(".dialog-close").onclick = () => $("#review-dialog").close();
function renderCompare() {
  const list = compare
    .map((id) => jobs.find((j) => j.id === id))
    .filter(Boolean);
  $("#comparison").innerHTML = list.length
    ? `<div class="table-scroll"><table><caption class="muted">Порівняння умов · усі ставки брутто</caption><thead><tr><th scope="col">Умова</th>${list.map((j) => `<th scope="col"><a href="job.html?id=${j.id}">${e(j.title)}</a><p>${e(j.city)}</p><button class="button secondary small" data-remove="${j.id}">Прибрати</button></th>`).join("")}</tr></thead><tbody>${[
        ["Країна", (j) => countries[j.country]],
        ["Ставка брутто / год", (j) => eur(j.rate)],
        ["Години на тиждень", (j) => j.hours ?? "Потрібно уточнити"],
        [
          "Фізичне навантаження",
          (j) => effortLabels[j.work?.effort] || "Потрібно уточнити",
        ],
        ["Піднімання вантажів", (j) => liftingLabel(j.work?.liftKg)],
        ["Нічні зміни", (j) => nightsLabel(j.work?.nights)],
        [
          "Людей у кімнаті",
          (j) => j.work?.roomOccupancy ?? "Потрібно уточнити",
        ],
        ["Житло / місяць", (j) => eur(j.housing)],
        ["Транспорт / місяць", (j) => eur(j.transport)],
        ["Депозит", (j) => eur(j.deposit)],
        ["Комісія", (j) => eur(j.fee)],
        ["Досвід", (j) => j.experience + " міс."],
        ["Термін", (j) => j.minMonths + "–" + j.maxMonths + " міс."],
        ["Повнота умов", (j) => completeness(j).known + "/10 (не перевірка)"],
      ]
        .map(
          ([n, f]) =>
            `<tr><th scope="row">${n}</th>${list.map((j) => `<td>${e(f(j))}</td>`).join("")}</tr>`,
        )
        .join("")}</tbody></table></div>`
    : '<div class="empty"><h2>Поки немає вакансій для порівняння</h2><a class="button primary" href="jobs.html">Обрати вакансії ↗</a></div>';
  $("#comparison").onclick = (ev) => {
    const b = ev.target.closest("[data-remove]");
    if (b) {
      compare = compare.filter((id) => id !== b.dataset.remove);
      persist();
      renderCompare();
    }
  };
}
async function load() {
  try {
    const res = await fetch("data/jobs.json");
    if (!res.ok) throw Error();
    const data = await res.json();
    jobs = data.jobs ?? data;
    if (!Array.isArray(jobs)) throw Error();
    if (page === "index") render(jobs.slice(0, 3));
    if (page === "jobs") {
      const f = $("#filters"),
        params = new URLSearchParams(location.search);
      for (const el of f.elements) {
        if (el.name && params.has(el.name)) {
          if (el.type === "checkbox") el.checked = params.get(el.name) === "1";
          else el.value = params.get(el.name);
        }
      }
      const update = () => {
        const v = Object.fromEntries(new FormData(f));
        let list = filterJobs(jobs, v);
        if ($("#sort").value === "complete")
          list.sort((a, b) => completeness(b).known - completeness(a).known);
        else list.sort((a, b) => b.updated.localeCompare(a.updated));
        render(list);
        const qs = new URLSearchParams();
        for (const [k, value] of Object.entries(v))
          if (value) qs.set(k, value === "on" ? "1" : value);
        history.replaceState(
          null,
          "",
          location.pathname + (qs.size ? "?" + qs : ""),
        );
      };
      f.oninput = update;
      f.onchange = update;
      f.onsubmit = (ev) => ev.preventDefault();
      f.onreset = () => setTimeout(update, 0);
      $("#sort").onchange = update;
      update();
    }
    if (page === "match") {
      render([]);
      $("#match-form").onsubmit = (ev) => {
        ev.preventDefault();
        try {
          const list = matchJobs(
            jobs,
            Object.fromEntries(new FormData(ev.target)),
          );
          render(list);
          $("#match-status").textContent =
            `Відповідають вимогам: ${list.length}. Сортування за повнотою даних, не за шансами найму.`;
        } catch (err) {
          $("#match-status").textContent = err.message;
        }
      };
    }
    if (page === "saved") render(jobs.filter((j) => saved[j.id]));
    if (page === "compare") renderCompare();
    if (page === "job") {
      const j = jobs.find(
        (j) => j.id === new URLSearchParams(location.search).get("id"),
      );
      if (j) detail(j);
      else
        $("#job-detail").innerHTML =
          '<div class="empty"><h1>Вакансію не знайдено</h1><a class="button primary" href="jobs.html">До каталогу</a></div>';
    }
  } catch {
    const target = $("#job-list") || $("#job-detail") || $("#comparison");
    if (target) {
      target.innerHTML =
        '<div class="empty" role="alert"><h2>Каталог не завантажився</h2><p>Перевір з’єднання. Локально відкривай сайт через Live Server або npm start.</p><button class="button primary" id="retry">Спробувати ще раз</button></div>';
      $("#retry").onclick = load;
    }
  }
}
if (["index", "jobs", "match", "saved", "compare", "job"].includes(page))
  load();
if ($("#export-data"))
  $("#export-data").onclick = () => {
    const blob = new Blob(
        [JSON.stringify({ saved, compare, drafts }, null, 2)],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "nazmin-my-list.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
if ($("#contact-form"))
  $("#contact-form").onsubmit = (ev) => {
    ev.preventDefault();
    const f = ev.target,
      v = Object.fromEntries(new FormData(f)),
      errors = {};
    if (!/^[\p{L}][\p{L}\s’'ʼ-]{1,79}$/u.test((v.name || "").trim()))
      errors.name = "Вкажи ім’я: 2–80 літер.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((v.email || "").trim()))
      errors.email = "Вкажи коректний email.";
    if (!/^\+[1-9]\d{7,14}$/.test((v.phone || "").trim()))
      errors.phone = "Формат: + та 8–15 цифр.";
    if ((v.message || "").trim().length < 10 || v.message.length > 2000)
      errors.message = "Повідомлення: 10–2000 символів.";
    if (!v.consent) errors.consent = "Підтвердь демонстраційний режим.";
    for (const name of ["name", "email", "phone", "message", "consent"]) {
      const err = $(`[data-error="${name}"]`);
      err.textContent = errors[name] || "";
      err.id = "error-" + name;
      f.elements[name].setAttribute("aria-invalid", String(!!errors[name]));
      f.elements[name].setAttribute("aria-describedby", err.id);
    }
    $("#contact-status").textContent = Object.keys(errors).length
      ? "Виправ позначені поля."
      : "Формат даних правильний. Це демонстрація: повідомлення не надіслано.";
    if (Object.keys(errors).length) f.elements[Object.keys(errors)[0]].focus();
  };
