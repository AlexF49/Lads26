// FBS Tours food menu: a card per day (lunch, dinner options, sides, kids, chefs, plus an
// optional note such as "Eating out" and a website link). Anyone can edit, and every open
// page updates live. On home-cooked nights the day name links to that night's choices page
// (food-day.html). Data: eh27_food_nights (sql/eh27_food*.sql).
import { supabase } from './supabaseClient.js';

// optional: hidden when empty rather than shown as "TBC" (most nights have one main).
const FIELDS = [
  { key: 'lunch', label: 'Lunch' },
  { key: 'option1', label: 'Option 1' },
  { key: 'option2', label: 'Option 2', optional: true },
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
  option1: document.getElementById('night-option1'),
  option2: document.getElementById('night-option2'),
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
      const rows = FIELDS.filter(({ key, optional }) => (!n.note && !optional) || n[key]);
      // Home-cooked nights: the day name is a link to who's having what. The day link and
      // the website link sit outside the tappable card, so they navigate rather than
      // opening the edit form.
      const title = n.note
        ? `<span class="food-night__title">${formatDay(n.day)}</span>`
        : `<a class="food-night__title food-night__title--link" href="food-day.html?day=${n.day}">${formatDay(n.day)} &rsaquo;</a>`;
      const row = ({ key, label }) => `
        <span class="food-night__row">
          <span class="food-night__label">${label}</span>
          <span class="food-night__value${n[key] ? '' : ' food-night__value--tbc'}">${n[key] ? escapeHtml(n[key]) : 'TBC'}</span>
        </span>`;
      // Lunch comes first, then the note as a "Dinner" row (it's about dinner, e.g. eating
      // out at a restaurant), then the rest of dinner.
      const lunchRows = rows.filter(({ key }) => key === 'lunch');
      const dinnerRows = rows.filter(({ key }) => key !== 'lunch');
      const dinnerNote = n.note
        ? `<span class="food-night__row food-night__row--dinner">
            <span class="food-night__label">Dinner</span>
            <span class="food-night__value">${escapeHtml(n.note)}</span>
          </span>`
        : '';
      return `
        <div class="food-night">
          ${title}
          <button type="button" class="food-night__card" data-day="${n.day}">
            ${lunchRows.map(row).join('')}
            ${dinnerNote}
            ${dinnerRows.map(row).join('')}
          </button>
          ${n.link ? `<a class="food-night__link" href="${escapeHtml(n.link)}" target="_blank" rel="noopener">Restaurant website &rarr;</a>` : ''}
        </div>`;
    })
    .join('');
}

async function load() {
  const { data, error } = await supabase.from('eh27_food_nights').select('day, note, lunch, option1, option2, sides, kids, chefs, link').order('day');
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

// ---------------- Lunch note (editable text at the top) ----------------
// Stored as eh27_settings 'food_lunch_note' (sql/eh27_settings.sql); the HTML holds a
// default that shows until it loads.

const LUNCH_KEY = 'food_lunch_note';
const lunchTextEl = document.getElementById('lunch-note-text');
const lunchBackdrop = document.getElementById('lunch-backdrop');
const lunchForm = document.getElementById('lunch-form');
const lunchInput = document.getElementById('lunch-note-input');
const lunchErrorEl = document.getElementById('lunch-error');

async function loadLunchNote() {
  const { data, error } = await supabase.from('eh27_settings').select('value').eq('key', LUNCH_KEY).maybeSingle();
  if (!error && data) lunchTextEl.textContent = data.value;
}

document.getElementById('lunch-note-card').addEventListener('click', () => {
  lunchInput.value = lunchTextEl.textContent;
  lunchErrorEl.hidden = true;
  lunchBackdrop.hidden = false;
  lunchInput.focus();
});

lunchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const value = lunchInput.value.trim();
  if (!value) return;
  const { error } = await supabase
    .from('eh27_settings')
    .upsert({ key: LUNCH_KEY, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) {
    lunchErrorEl.textContent = `Could not save: ${error.message}`;
    lunchErrorEl.hidden = false;
    return;
  }
  lunchTextEl.textContent = value;
  lunchBackdrop.hidden = true;
});

lunchBackdrop.addEventListener('click', (e) => {
  if (e.target === lunchBackdrop || e.target.closest('[data-close]')) lunchBackdrop.hidden = true;
});

// Live updates: reload when anyone changes a night or the lunch note.
supabase
  .channel('eh27-food')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_food_nights' }, load)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_settings' }, loadLunchNote)
  .subscribe();

setStatus('Loading…');
load();
loadLunchNote();
