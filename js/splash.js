// Splash page (site root): one tile per Lads year from js/years.js, plus FBS Tours.
import { YEARS } from './years.js';

const tilesEl = document.getElementById('splash-tiles');

function tile({ href, label, subtitle }) {
  const el = document.createElement(href ? 'a' : 'div');
  el.className = 'splash-tile' + (href ? '' : ' splash-tile--disabled');
  if (href) el.href = href;
  el.innerHTML = `
    <span class="splash-tile__label">${label}</span>
    <span class="splash-tile__subtitle">${subtitle}</span>`;
  return el;
}

for (const [year, { ready, subtitle }] of Object.entries(YEARS)) {
  tilesEl.appendChild(tile({ href: ready ? `/${year}/` : null, label: year, subtitle }));
}
tilesEl.appendChild(tile({ href: '/eh27/', label: 'FBS Tours', subtitle: 'Holiday' }));
