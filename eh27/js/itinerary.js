// EH27 itinerary: a block per day, each with a list of events. Anyone can edit, and every
// open page updates live. Data: eh27_itinerary_days + eh27_itinerary_events
// (sql/eh27_itinerary.sql).
import { supabase } from './supabaseClient.js';

const statusEl = document.getElementById('status');
const listEl = document.getElementById('itinerary');

const eventBackdrop = document.getElementById('event-backdrop');
const eventTitleEl = document.getElementById('event-title');
const eventForm = document.getElementById('event-form');
const eventNameEl = document.getElementById('event-name');
const eventNotesEl = document.getElementById('event-notes');
const eventErrorEl = document.getElementById('event-error');
const eventDeleteBtn = document.getElementById('event-delete-btn');

const dayBackdrop = document.getElementById('day-backdrop');
const dayTitleEl = document.getElementById('day-title');
const dayForm = document.getElementById('day-form');
const dayDateEl = document.getElementById('day-date');
const dayErrorEl = document.getElementById('day-error');
const dayDeleteBtn = document.getElementById('day-delete-btn');

let days = []; // [{ day, events: [...] }], in date order
let editingEvent = null; // { day, id } — id null when adding
let editingDay = null; // the date being changed, or null when adding a day

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('status--error', isError);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// '2027-05-14' -> 'Friday 14 May'. Built as a local date so it never shifts a day.
function formatDay(dayStr) {
  const [y, m, d] = dayStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function showError(el, message) {
  el.textContent = message;
  el.hidden = false;
}

// Delete buttons take two taps (no browser pop-up): the first arms it, the second acts.
function armOrConfirm(btn, armedLabel) {
  if (btn.classList.contains('itinerary-delete-btn--confirm')) return true;
  btn.textContent = armedLabel;
  btn.classList.add('itinerary-delete-btn--confirm');
  return false;
}

function disarm(btn, label) {
  btn.textContent = label;
  btn.classList.remove('itinerary-delete-btn--confirm');
}

// ---------------- Rendering ----------------

function render() {
  if (!days.length) {
    listEl.innerHTML = `<div class="rules-card"><p class="rules-card__subtitle">No days yet — tap “+ Add day” to start.</p></div>`;
    return;
  }

  listEl.innerHTML = days
    .map(({ day, events }) => `
      <section class="itinerary-day">
        <button type="button" class="itinerary-day__title" data-edit-day="${day}">${formatDay(day)}</button>
        <ul class="itinerary-events">
          ${events.map((ev) => `
            <li>
              <button type="button" class="itinerary-event" data-day="${day}" data-event="${ev.id}">
                <span class="itinerary-event__title">${escapeHtml(ev.title)}</span>
                ${ev.notes ? `<span class="itinerary-event__notes">${escapeHtml(ev.notes)}</span>` : ''}
              </button>
            </li>`).join('')}
        </ul>
        <button type="button" class="itinerary-add-event" data-add-event="${day}">+ Add event</button>
      </section>`)
    .join('');
}

async function load() {
  const [daysRes, eventsRes] = await Promise.all([
    supabase.from('eh27_itinerary_days').select('day').order('day'),
    supabase.from('eh27_itinerary_events').select('id, day, title, notes').order('created_at'),
  ]);
  const error = daysRes.error || eventsRes.error;
  if (error) {
    setStatus(`Could not load the itinerary: ${error.message}`, true);
    return;
  }
  setStatus('');
  days = daysRes.data.map(({ day }) => ({ day, events: eventsRes.data.filter((ev) => ev.day === day) }));
  render();
}

// ---------------- Events ----------------

function openEvent(day, id = null) {
  const ev = id ? days.find((d) => d.day === day)?.events.find((e) => e.id === id) : null;
  editingEvent = { day, id };
  eventTitleEl.textContent = `${ev ? 'Edit event' : 'Add event'} · ${formatDay(day)}`;
  eventNameEl.value = ev?.title ?? '';
  eventNotesEl.value = ev?.notes ?? '';
  eventDeleteBtn.hidden = !ev;
  disarm(eventDeleteBtn, 'Delete');
  eventErrorEl.hidden = true;
  eventBackdrop.hidden = false;
  eventNameEl.focus();
}

eventForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const row = { title: eventNameEl.value.trim(), notes: eventNotesEl.value.trim() || null };
  if (!row.title) return;

  const { day, id } = editingEvent;
  const { error } = id
    ? await supabase.from('eh27_itinerary_events').update({ ...row, updated_at: new Date().toISOString() }).eq('id', id)
    : await supabase.from('eh27_itinerary_events').insert({ ...row, day });
  if (error) {
    showError(eventErrorEl, `Could not save: ${error.message}`);
    return;
  }
  eventBackdrop.hidden = true;
  load();
});

eventDeleteBtn.addEventListener('click', async () => {
  if (!armOrConfirm(eventDeleteBtn, 'Tap again to delete')) return;
  const { error } = await supabase.from('eh27_itinerary_events').delete().eq('id', editingEvent.id);
  if (error) {
    showError(eventErrorEl, `Could not delete: ${error.message}`);
    disarm(eventDeleteBtn, 'Delete');
    return;
  }
  eventBackdrop.hidden = true;
  load();
});

// ---------------- Days ----------------

// New days default to the day after the last one, so building a trip is mostly tapping Save.
function nextDayAfterLast() {
  if (!days.length) return '';
  const [y, m, d] = days[days.length - 1].day.split('-').map(Number);
  const next = new Date(y, m - 1, d + 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
}

function openDay(day = null) {
  editingDay = day;
  dayTitleEl.textContent = day ? 'Change day' : 'Add day';
  dayDateEl.value = day ?? nextDayAfterLast();
  dayDeleteBtn.hidden = !day;
  disarm(dayDeleteBtn, 'Remove day');
  dayErrorEl.hidden = true;
  dayBackdrop.hidden = false;
}

dayForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const newDay = dayDateEl.value;
  if (!newDay || newDay === editingDay) {
    dayBackdrop.hidden = true;
    return;
  }
  if (days.some((d) => d.day === newDay)) {
    showError(dayErrorEl, `${formatDay(newDay)} is already on the itinerary.`);
    return;
  }

  // Changing the date carries the day's events with it (on update cascade).
  const { error } = editingDay
    ? await supabase.from('eh27_itinerary_days').update({ day: newDay }).eq('day', editingDay)
    : await supabase.from('eh27_itinerary_days').insert({ day: newDay });
  if (error) {
    showError(dayErrorEl, `Could not save: ${error.message}`);
    return;
  }
  dayBackdrop.hidden = true;
  load();
});

dayDeleteBtn.addEventListener('click', async () => {
  const count = days.find((d) => d.day === editingDay)?.events.length ?? 0;
  const armedLabel = count ? `Tap again — removes ${count} event${count === 1 ? '' : 's'}` : 'Tap again to remove';
  if (!armOrConfirm(dayDeleteBtn, armedLabel)) return;

  const { error } = await supabase.from('eh27_itinerary_days').delete().eq('day', editingDay);
  if (error) {
    showError(dayErrorEl, `Could not remove: ${error.message}`);
    disarm(dayDeleteBtn, 'Remove day');
    return;
  }
  dayBackdrop.hidden = true;
  load();
});

// ---------------- Wiring ----------------

document.getElementById('add-day-btn').addEventListener('click', () => openDay());

listEl.addEventListener('click', (e) => {
  const eventBtn = e.target.closest('[data-event]');
  if (eventBtn) return openEvent(eventBtn.dataset.day, eventBtn.dataset.event);
  const addBtn = e.target.closest('[data-add-event]');
  if (addBtn) return openEvent(addBtn.dataset.addEvent);
  const dayBtn = e.target.closest('[data-edit-day]');
  if (dayBtn) openDay(dayBtn.dataset.editDay);
});

for (const backdrop of [eventBackdrop, dayBackdrop]) {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-close]')) backdrop.hidden = true;
  });
}

// Live updates: reload when anyone changes a day or an event.
supabase
  .channel('eh27-itinerary')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_itinerary_days' }, load)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_itinerary_events' }, load)
  .subscribe();

setStatus('Loading…');
load();
