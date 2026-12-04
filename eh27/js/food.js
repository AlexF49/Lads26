// EH27 food menu: a card per day (lunch, adults' dinner, sides, kids, chefs, plus an
// optional note such as "Eating out" and a website link). Anyone can edit, and every open
// page updates live. Data: eh27_food_nights (sql/eh27_food.sql, sql/eh27_food_details.sql).
import { supabase } from './supabaseClient.js';

const FIELDS = [
  { key: 'lunch', label: 'Lunch' },
  { key: 'adults', label: 'Adults' },
  { key: 'sides', label: 'Sides' },
  { key: 'kids', label: 'Kids' },
  { key: 'chefs', label: 'Chefs' },
];

const statusEl = document.getElementById('status');
const nightsEl = document.getElementById('nights');
const backdrop = document.getElementById('night-backdrop');
const titleEl = document.getElementById('night-title');
const formEl = document.getElementById('night-form');
const errorEl = document.getElementById('night-error');
const inputs = {
  note: document.getElementById('night-note'),
  lunch: document.getElementById('night-lunch'),
  adults: document.getElementById('night-adults'),
  sides: document.getElementById('night-sides'),
  kids: document.getElementById('night-kids'),
  chefs: document.getElementById('night-chefs'),
  link: document.getElementById('night-link'),
};

let nights = [];
let editingDay = null;

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('status--error', isError);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// '2027-07-31' -> 'Saturday 31 July'. Built as a local date so it never shifts a day.
function formatDay(dayStr) {
  const [y, m, d] = dayStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function render() {
  if (!nights.length) {
    nightsEl.innerHTML = `<div class="rules-card"><p class="rules-card__subtitle">No nights set up yet.</p></div>`;
    return;
  }

  // Nights with a note (eating out, a different plan) only show the rows that are filled
  // in; normal nights show every row, with "TBC" for anything not decided yet.
  nightsEl.innerHTML = nights
    .map((n) => {
      const rows = FIELDS.filter(({ key }) => !n.note || n[key]);
      // The website link sits outside the tappable card, so tapping it opens the site
      // rather than the edit form.
      return `
        <div class="food-night">
          <button type="button" class="food-night__card" data-day="${n.day}">
            <span class="food-night__title">${formatDay(n.day)}</span>
            ${n.note ? `<span class="food-night__note">${escapeHtml(n.note)}</span>` : ''}
            ${rows.map(({ key, label }) => `
              <span class="food-night__row">
                <span class="food-night__label">${label}</span>
                <span class="food-night__value${n[key] ? '' : ' food-night__value--tbc'}">${n[key] ? escapeHtml(n[key]) : 'TBC'}</span>
              </span>`).join('')}
          </button>
          ${n.link ? `<a class="food-night__link" href="${escapeHtml(n.link)}" target="_blank" rel="noopener">Restaurant website &rarr;</a>` : ''}
        </div>`;
    })
    .join('');
}

async function load() {
  const { data, error } = await supabase.from('eh27_food_nights').select('day, note, lunch, adults, sides, kids, chefs, link').order('day');
  if (error) {
    setStatus(`Could not load the food menu: ${error.message}`, true);
    return;
  }
  setStatus('');
  nights = data;
  render();
}

function openNight(day) {
  const n = nights.find((x) => x.day === day);
  editingDay = day;
  titleEl.textContent = formatDay(day);
  for (const [key, input] of Object.entries(inputs)) input.value = n?.[key] ?? '';
  errorEl.hidden = true;
  backdrop.hidden = false;
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const row = Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.value.trim() || null]));
  // Links must be web addresses; "restaurant.com" gets https:// added.
  if (row.link && !/^https?:\/\//i.test(row.link)) row.link = `https://${row.link}`;
  if (row.link && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(row.link)) {
    errorEl.textContent = 'That link doesn’t look like a web address.';
    errorEl.hidden = false;
    return;
  }
  const { error } = await supabase
    .from('eh27_food_nights')
    .update({ ...row, updated_at: new Date().toISOString() })
    .eq('day', editingDay);
  if (error) {
    errorEl.textContent = `Could not save: ${error.message}`;
    errorEl.hidden = false;
    return;
  }
  backdrop.hidden = true;
  load();
});

nightsEl.addEventListener('click', (e) => {
  const card = e.target.closest('[data-day]');
  if (card) openNight(card.dataset.day);
});

backdrop.addEventListener('click', (e) => {
  if (e.target === backdrop || e.target.closest('[data-close]')) backdrop.hidden = true;
});

// Live updates: reload when anyone changes a night.
supabase
  .channel('eh27-food')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_food_nights' }, load)
  .subscribe();

setStatus('Loading…');
load();
