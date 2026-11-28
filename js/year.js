// The Lads year this page belongs to, from the URL: /2027/home.html -> 2027. Pages
// opened without a year prefix (only possible locally — vercel.json redirects them on
// the live site) are treated as 2026.
import { YEARS } from './years.js';

const fromPath = window.location.pathname.match(/^\/(\d{4})(?=\/|$)/);
export const YEAR = fromPath ? Number(fromPath[1]) : 2026;
export const YEAR_CONFIG = YEARS[YEAR];

if (!YEAR_CONFIG?.ready) window.location.replace('/');

// Browser storage is kept per year (who you're playing as, the offline score queue, the
// admin unlock), so picking a player in 2027 doesn't carry over into 2026. 2026 keeps its
// original lads26_* keys, so nobody has to pick themselves again.
export function storageKey(name) {
  return `lads${String(YEAR).slice(2)}_${name}`;
}

// The HTML says "Lads 2026" in each page title and on the home/start headers.
document.title = document.title.replace('Lads 2026', `Lads ${YEAR}`);
document.querySelectorAll('.header__title').forEach((el) => {
  el.textContent = el.textContent.replace('Lads 2026', `Lads ${YEAR}`);
});
