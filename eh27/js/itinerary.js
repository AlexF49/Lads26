// FBS Tours itinerary: a block per day, each with a list of events. Anyone can edit, and every
// open page updates live. Events can be dragged by their ⠿ handle to reorder them within a
// day or move them to another day (SortableJS, loaded in itinerary.html), or moved with the
// Day picker in the edit form. Data: eh27_itinerary_days + eh27_itinerary_events
// (sql/eh27_itinerary.sql, sql/eh27_itinerary_order.sql).
import { supabase } from './supabaseClient.js';
import { ACTIVITIES } from './activities-data.js';

// An event whose title contains one of an activity's `itinerary` names as whole words
// ("Golf", "Dads’ Golf", "Golf - Lads"…) links to that activity's page. Hyphens count as
// part of a word, so "Mini-golf" doesn't match "golf".
function activityFor(title) {
  const words = ` ${String(title ?? '').toLowerCase().replace(/[^a-z0-9-]+/g, ' ').trim()} `;
  return ACTIVITIES.find((a) => (a.itinerary ?? []).some((n) => words.includes(` ${n} `)));
}

const statusEl = document.getElementById('status');
const listEl = document.getElementById('itinerary');

const eventBackdrop = document.getElementById('event-backdrop');
const eventTitleEl = document.getElementById('event-title');
const eventForm = document.getElementById('event-form');
const eventNameEl = document.getElementById('event-name');
const eventNotesEl = document.getElementById('event-notes');
const eventDayEl = document.getElementById('event-day');
const eventErrorEl = document.getElementById('event-error');
const eventDeleteBtn = document.getElementById('event-delete-btn');

const dayBackdrop = document.getElementById('day-backdrop');
const dayTitleEl = document.getElementById('day-title');
const dayForm = document.getElementById('day-form');
const dayDateEl = document.getElementById('day-date');
const dayErrorEl = document.getElementById('day-error');
const dayDeleteBtn = document.getElementById('day-delete-btn');

let days = []; // [{ day, events: [...] }], in date order, events in sort_order
let editingEvent = null; // { day, id } — id null when adding
let editingDay = null; // the date being changed, or null when adding a day
let sortables = []; // one SortableJS instance per day's event list
let busy = false; // mid-drag or saving a drag: hold live reloads until it's done
let reloadWhenFree = false;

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
        <ul class="itinerary-events" data-list-day="${day}">
          ${events.map((ev) => {
            const act = activityFor(ev.title);
            return `
            <li class="itinerary-events__item" data-id="${ev.id}">
              <span class="itinerary-event__handle" aria-label="Drag to move">⠿</span>
              <button type="button" class="itinerary-event" data-day="${day}" data-event="${ev.id}">
                <span class="itinerary-event__title">${escapeHtml(ev.title)}</span>
                ${ev.notes ? `<span class="itinerary-event__notes">${escapeHtml(ev.notes)}</span>` : ''}
              </button>
              ${act ? `<a class="itinerary-event__link" href="activity.html?id=${act.id}">${act.emoji} Details &rarr;</a>` : ''}
            </li>`;
          }).join('')}
        </ul>
        <button type="button" class="itinerary-add-event" data-add-event="${day}">+ Add event</button>
      </section>`)
    .join('');

  enableDragging();
}

// ---------------- Drag to reorder / move ----------------

function enableDragging() {
  sortables.forEach((s) => s.destroy());
  sortables = [];
  if (!window.Sortable) return; // library didn't load — the Day picker still works

  sortables = [...listEl.querySelectorAll('[data-list-day]')].map((ul) =>
    window.Sortable.create(ul, {
      group: 'itinerary-events', // shared group = events can move between days
      handle: '.itinerary-event__handle',
      animation: 150,
      ghostClass: 'itinerary-events__item--ghost',
      // While dragging, every day's list shows a drop zone (so empty days can take events).
      onStart: () => { busy = true; listEl.classList.add('itinerary--dragging'); },
      onEnd: (e) => { listEl.classList.remove('itinerary--dragging'); saveOrder([e.from, e.to]); },
    })
  );
}

// After a drag, write the new position (and day, if it moved) of every event in the
// affected lists. Only rows that actually changed are updated.
async function saveOrder(lists) {
  const byId = new Map(days.flatMap((d) => d.events.map((ev) => [ev.id, ev])));
  const updates = [];
  for (const ul of new Set(lists)) {
    const day = ul.dataset.listDay;
    [...ul.children].forEach((li, index) => {
      const ev = byId.get(li.dataset.id);
      if (ev && (ev.day !== day || ev.sort_order !== index)) {
        updates.push(
          supabase.from('eh27_itinerary_events')
            .update({ day, sort_order: index, updated_at: new Date().toISOString() })
            .eq('id', ev.id)
        );
      }
    });
  }

  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed) setStatus(`Could not save the new order: ${failed.error.message}`, true);
  busy = false;
  reloadWhenFree = false;
  load();
}

function liveReload() {
  if (busy) reloadWhenFree = true;
  else load();
}

async function load() {
  const [daysRes, eventsRes] = await Promise.all([
    supabase.from('eh27_itinerary_days').select('day').order('day'),
    supabase.from('eh27_itinerary_events').select('id, day, title, notes, sort_order').order('sort_order').order('created_at'),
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
  eventDayEl.innerHTML = days.map((d) => `<option value="${d.day}">${formatDay(d.day)}</option>`).join('');
  eventDayEl.value = day;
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

  // New events, and events moved to another day, go to the end of that day's list.
  const { day, id } = editingEvent;
  const targetDay = eventDayEl.value || day;
  const endOf = (d) => {
    const events = days.find((x) => x.day === d)?.events ?? [];
    return events.length ? Math.max(...events.map((ev) => ev.sort_order)) + 1 : 0;
  };
  if (targetDay !== day || !id) Object.assign(row, { day: targetDay, sort_order: endOf(targetDay) });

  const { error } = id
    ? await supabase.from('eh27_itinerary_events').update({ ...row, updated_at: new Date().toISOString() }).eq('id', id)
    : await supabase.from('eh27_itinerary_events').insert(row);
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
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_itinerary_days' }, liveReload)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_itinerary_events' }, liveReload)
  .subscribe();

setStatus('Loading…');
load();
