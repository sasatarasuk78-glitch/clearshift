import { escapeHTML as e } from "./core.js";
export function reviewCard(review, city) {
  const initials = review.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
  return `<article class="swiper-slide review"><div class="review-meta"><span class="review-avatar" aria-hidden="true">${e(initials)}</span><div class="review-author"><strong>${e(review.name)}</strong><span>${e(review.period)} · ${e(city)}</span></div><span class="review-rating" aria-label="Оцінка ${review.rating} з 5">${review.rating}<span>/ 5</span></span></div><h3>${e(review.title || "Досвід на цій посаді")}</h3><p><strong>Обіцяли:</strong> ${e(review.promised)}</p><p><strong>На практиці:</strong> ${e(review.actual)}</p></article>`;
}
