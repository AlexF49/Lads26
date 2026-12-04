// FSB Tours special food requests: a block per day (the trip's days, Saturday to Friday)
// listing what people want added to that day's shop. Anyone can add or remove items, or
// move a whole day's list on to the next day if there's no shop. Updates live.
// Data: eh27_shop_requests (sql/eh27_shop_requests.sql); days come from eh27_food_nights.
import { supabase } from './supabaseClient.js';

const statusEl = document.getElementById('status');
const daysEl = document.getElementById('days');
const backdrop = document.getElementById('item-backdrop');
const titleEl = document.getElementById('item-title');
const formEl = document.getElementById('item-form');
const textEl = document.getElementById('item-text');
const errorEl = document.getElementById('item-error');

let days = []; // ['2027-07-31', …] in order
let items = [];
let addingTo = null;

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

const weekday = (dayStr) => formatDay(dayStr).split(' ')[0];

// Buttons that do something you can't simply undo take two taps: the first arms them.
function armed(btn, armedLabel) {
  if (btn.dataset.armed) return true;
  for (const other of daysEl.querySelectorAll('[data-armed]')) disarm(other);
  btn.dataset.label = btn.textContent;
  btn.dataset.armed = '1';
  btn.textContent = armedLabel;
  btn.classList.add('requests-btn--armed');
  return false;
}

function disarm(btn) {
  if (!btn.dataset.armed) return;
  btn.textContent = btn.dataset.label;
  delete btn.dataset.armed;
  btn.classList.remove('requests-btn--armed');
}

// ---------------- Rendering ----------------

function render() {
  daysEl.innerHTML = days
    .map((day, i) => {
      const dayItems = items.filter((it) => it.day === day);
      const prev = days[i - 1];
      const next = days[i + 1];
      return `
        <section class="itinerary-day requests-day">
          <h2 class="requests-day__title">${formatDay(day)}${dayItems.length ? ` <span class="requests-day__count">${dayItems.length}</span>` : ''}</h2>
          ${dayItems.length
            ? `<ul class="requests-items">
                ${dayItems.map((it) => `
                  <li class="requests-item">
                    <span class="requests-item__text">${escapeHtml(it.item)}</span>
                    ${prev ? `<button type="button" class="requests-item__move" data-move-item="${it.id}" data-to="${prev}" aria-label="Move ${escapeHtml(it.item)} to ${weekday(prev)}" title="Move to ${weekday(prev)}">↑</button>` : ''}
                    ${next ? `<button type="button" class="requests-item__move" data-move-item="${it.id}" data-to="${next}" aria-label="Move ${escapeHtml(it.item)} to ${weekday(next)}" title="Move to ${weekday(next)}">↓</button>` : ''}
                    <button type="button" class="requests-item__remove" data-remove="${it.id}" aria-label="Remove ${escapeHtml(it.item)}">✕</button>
                  </li>`).join('')}
              </ul>`
            : '<p class="requests-empty">Nothing yet.</p>'}
          <div class="requests-actions">
            <button type="button" class="itinerary-add-event" data-add="${day}">+ Add item</button>
            ${next && dayItems.length ? `<button type="button" class="requests-move" data-move="${day}" data-next="${next}">Move all items to ${weekday(next)} &rarr;</button>` : ''}
          </div>
        </section>`;
    })
    .join('');
}

async function load() {
  const [daysRes, itemsRes] = await Promise.all([
    supabase.from('eh27_food_nights').select('day').order('day'),
    supabase.from('eh27_shop_requests').select('id, day, item').order('created_at'),
  ]);
  const error = daysRes.error || itemsRes.error;
  if (error) {
    setStatus(`Could not load the requests: ${error.message}`, true);
    return;
  }
  setStatus('');
  days = daysRes.data.map((d) => d.day);
  items = itemsRes.data;
  render();
}

// ---------------- Adding ----------------

function openAdd(day) {
  addingTo = day;
  titleEl.textContent = `Add item · ${formatDay(day)}`;
  textEl.value = '';
  errorEl.hidden = true;
  backdrop.hidden = false;
  textEl.focus();
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const item = textEl.value.trim();
  if (!item) return;
  const { error } = await supabase.from('eh27_shop_requests').insert({ day: addingTo, item });
  if (error) {
    errorEl.textContent = `Could not add: ${error.message}`;
    errorEl.hidden = false;
    return;
  }
  backdrop.hidden = true;
  load();
});

backdrop.addEventListener('click', (e) => {
  if (e.target === backdrop || e.target.closest('[data-close]')) backdrop.hidden = true;
});

// ---------------- Removing / moving ----------------

daysEl.addEventListener('click', async (e) => {
  const addBtn = e.target.closest('[data-add]');
  if (addBtn) return openAdd(addBtn.dataset.add);

  // ↑ / ↓ on an item: move just that item to the day before / after (one tap — it's easy
  // to move back).
  const itemMoveBtn = e.target.closest('[data-move-item]');
  if (itemMoveBtn) {
    const { error } = await supabase
      .from('eh27_shop_requests')
      .update({ day: itemMoveBtn.dataset.to, updated_at: new Date().toISOString() })
      .eq('id', itemMoveBtn.dataset.moveItem);
    if (error) setStatus(`Could not move the item: ${error.message}`, true);
    return load();
  }

  const removeBtn = e.target.closest('[data-remove]');
  if (removeBtn) {
    if (!armed(removeBtn, 'Remove?')) return;
    const { error } = await supabase.from('eh27_shop_requests').delete().eq('id', removeBtn.dataset.remove);
    if (error) setStatus(`Could not remove: ${error.message}`, true);
    return load();
  }

  const moveBtn = e.target.closest('[data-move]');
  if (moveBtn) {
    const { move, next } = moveBtn.dataset;
    const count = items.filter((it) => it.day === move).length;
    if (!armed(moveBtn, `Tap again — moves ${count} item${count === 1 ? '' : 's'} to ${weekday(next)}`)) return;
    const { error } = await supabase
      .from('eh27_shop_requests')
      .update({ day: next, updated_at: new Date().toISOString() })
      .eq('day', move);
    if (error) setStatus(`Could not move the items: ${error.message}`, true);
    return load();
  }

  // Tapping anywhere else cancels a half-armed button.
  for (const btn of daysEl.querySelectorAll('[data-armed]')) disarm(btn);
});

// Live updates: reload when anyone adds, moves or removes an item.
supabase
  .channel('eh27-shop-requests')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_shop_requests' }, load)
  .subscribe();

setStatus('Loading…');
load();
