// FSB Tours dinner choices for one night (food-day.html?day=2027-08-01): everyone on the trip
// with tick boxes for Option 1 / Option 2 / Kids (any number, including none), and a count
// for the chefs. Saves on tap and updates live. Adults default to Option 1 and children to
// the kids' meal; only changes from that default are stored. Data: eh27_people,
// eh27_food_choices (choices list), eh27_food_nights (sql/eh27_food_choices*.sql).
import { supabase } from './supabaseClient.js';

const CHOICES = [
  { key: 'option1', label: 'Option 1' },
  { key: 'option2', label: 'Option 2' },
  { key: 'kids', label: 'Kids' },
];

const day = new URLSearchParams(window.location.search).get('day');

const statusEl = document.getElementById('status');
const titleEl = document.getElementById('day-title');
const lunchEl = document.getElementById('lunch');
const summaryEl = document.getElementById('summary');
const wrapEl = document.getElementById('choices-wrap');
const headEl = document.getElementById('choices-head');
const bodyEl = document.getElementById('choices-body');

let night = null;
let people = [];
let saved = new Map(); // person -> list of choices, for people who changed from their default

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('status--error', isError);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// '2027-08-01' -> 'Sunday 1 August'. Built as a local date so it never shifts a day.
function formatDay(dayStr) {
  const [y, m, d] = dayStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

const defaultChoices = (person) => [person.is_child ? 'kids' : 'option1'];
const choicesFor = (person) => saved.get(person.name) ?? defaultChoices(person);

// ---------------- Rendering ----------------

function renderSummary() {
  // Someone who ticks two dishes is counted for both.
  const counts = Object.fromEntries(CHOICES.map(({ key }) => [key, []]));
  const nothing = [];
  for (const p of people) {
    const picks = choicesFor(p);
    if (!picks.length) nothing.push(p.name);
    for (const key of picks) counts[key]?.push(p.name);
  }

  summaryEl.innerHTML = `
    <h2 class="rules-card__title">Dinner</h2>
    <p class="rules-card__subtitle choices-subtitle">For the chefs</p>
    ${CHOICES.filter(({ key }) => night[key] || counts[key].length).map(({ key, label }) => `
      <div class="choices-count">
        <span class="choices-count__n">${counts[key].length}</span>
        <span class="choices-count__dish">
          <strong>${escapeHtml(night[key] ?? label)}</strong>
          <span class="choices-count__who">${counts[key].length ? escapeHtml(counts[key].join(', ')) : 'Nobody'}</span>
        </span>
      </div>`).join('')}
    ${nothing.length ? `
      <div class="choices-count">
        <span class="choices-count__n choices-count__n--none">${nothing.length}</span>
        <span class="choices-count__dish">
          <strong>Nothing ticked</strong>
          <span class="choices-count__who">${escapeHtml(nothing.join(', '))}</span>
        </span>
      </div>` : ''}
    <div class="choices-count">
      <span class="choices-count__n choices-count__n--sides" aria-hidden="true">🥗</span>
      <span class="choices-count__dish">
        <strong>Sides</strong>
        <span class="choices-count__who">${night.sides ? escapeHtml(night.sides) : 'TBC'}</span>
      </span>
    </div>`;
}

// Lunch is shared (no choices): the day's main on top of the usual spread.
function renderLunch() {
  lunchEl.innerHTML = `
    <h2 class="rules-card__title">Lunch</h2>
    <p class="choices-lunch">${night.lunch ? escapeHtml(night.lunch) : '<span class="food-night__value--tbc">TBC</span>'}</p>
    <p class="choices-lunch-note">With the usual spread of salad, bread, cheese and cured meats.</p>`;
  lunchEl.hidden = false;
}

function renderTable() {
  headEl.innerHTML = `
    <tr>
      <th></th>
      ${CHOICES.map(({ key, label }) => `
        <th>${label}<span class="choices-table__dish">${night[key] ? escapeHtml(night[key]) : '—'}</span></th>`).join('')}
    </tr>`;

  // A choice with no dish set (e.g. no Option 2 tonight) can't be ticked, unless someone
  // already ticked it before the dish was removed — then it stays visible so they notice.
  bodyEl.innerHTML = people
    .map((p) => {
      const picks = choicesFor(p);
      return `
        <tr data-row="${escapeHtml(p.name)}">
          <th scope="row">${escapeHtml(p.name)}${p.is_child ? '<span class="choices-table__child">child</span>' : ''}</th>
          ${CHOICES.map(({ key, label }) => `
            <td>
              <input type="checkbox" value="${key}"
                aria-label="${escapeHtml(p.name)}: ${label}" data-person="${escapeHtml(p.name)}"
                ${picks.includes(key) ? 'checked' : ''} ${!night[key] && !picks.includes(key) ? 'disabled' : ''} />
            </td>`).join('')}
        </tr>`;
    })
    .join('');
}

function render() {
  renderSummary();
  renderTable();
  summaryEl.hidden = false;
  wrapEl.hidden = false;
}

// ---------------- Data ----------------

async function load() {
  const [nightRes, peopleRes, choicesRes] = await Promise.all([
    supabase.from('eh27_food_nights').select('day, note, lunch, option1, option2, sides, kids').eq('day', day).maybeSingle(),
    supabase.from('eh27_people').select('name, is_child').order('sort_order'),
    supabase.from('eh27_food_choices').select('person, choices').eq('day', day),
  ]);
  const error = nightRes.error || peopleRes.error || choicesRes.error;
  if (error) {
    setStatus(`Could not load the choices: ${error.message}`, true);
    return;
  }
  if (!nightRes.data) {
    setStatus('That night isn’t on the food menu.', true);
    return;
  }

  night = nightRes.data;
  titleEl.textContent = `🍽️ ${formatDay(day)}`;
  document.title = `FSB Tours · ${formatDay(day)}`;
  renderLunch();

  if (night.note && !night.option1) {
    setStatus(`${night.note} — no dinner choices to make.`);
    return;
  }

  setStatus('');
  people = peopleRes.data;
  saved = new Map(choicesRes.data.map((c) => [c.person, c.choices]));
  render();
}

bodyEl.addEventListener('change', async (e) => {
  const input = e.target.closest('input[type="checkbox"]');
  if (!input) return;
  const person = input.dataset.person;
  // Everything ticked in this person's row, in column order.
  const row = input.closest('[data-row]');
  const choices = [...row.querySelectorAll('input[type="checkbox"]:checked')].map((cb) => cb.value);

  const previous = saved.get(person);
  saved.set(person, choices);
  renderSummary();

  const { error } = await supabase
    .from('eh27_food_choices')
    .upsert({ day, person, choices, updated_at: new Date().toISOString() }, { onConflict: 'day,person' });
  if (error) {
    // Put the previous choice back so the page matches what's actually saved.
    if (previous) saved.set(person, previous);
    else saved.delete(person);
    render();
    setStatus(`Could not save ${person}'s choice: ${error.message}`, true);
    return;
  }
  setStatus('');
});

if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
  setStatus('No night chosen — go back to the Food Menu and tap a day.', true);
} else {
  // Live updates: reload when anyone changes a choice for this night, or its menu.
  supabase
    .channel(`eh27-food-day-${day}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_food_choices', filter: `day=eq.${day}` }, load)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_food_nights', filter: `day=eq.${day}` }, load)
    .subscribe();

  setStatus('Loading…');
  load();
}
