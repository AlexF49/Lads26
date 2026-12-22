// FBS Tours Traitors: everyone on the trip, coloured by role (Traitor = red, Faithful =
// green), with an Alive / Murdered slider. Tapping a name opens their page
// (traitor.html?name=…) to set their role and read or add notes. Updates live.
// Data: eh27_people + eh27_traitors + eh27_traitor_notes (sql/eh27_traitor*.sql).
// No eh27_traitors row = no role yet, alive.
import { supabase } from './supabaseClient.js';

const statusEl = document.getElementById('status');
const summaryEl = document.getElementById('summary');
const playersEl = document.getElementById('players');

let people = [];
let state = new Map(); // person -> { role, murdered }
let noteCounts = new Map(); // person -> number of notes

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('status--error', isError);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const stateFor = (name) => state.get(name) ?? { role: null, murdered: false };

// ---------------- Rendering ----------------

function renderSummary() {
  const alive = people.map((p) => stateFor(p.name)).filter((s) => !s.murdered);
  const traitors = alive.filter((s) => s.role === 'traitor').length;
  const faithful = alive.filter((s) => s.role === 'faithful').length;
  const murdered = people.length - alive.length;
  summaryEl.innerHTML = `
    <span class="traitors-stat traitors-stat--traitor">🗡️ ${traitors} Traitor${traitors === 1 ? '' : 's'} alive</span>
    <span class="traitors-stat traitors-stat--faithful">🛡️ ${faithful} Faithful alive</span>
    <span class="traitors-stat">💀 ${murdered} murdered</span>`;
  summaryEl.hidden = false;
}

function render() {
  playersEl.innerHTML = people
    .map((p) => {
      const { role, murdered } = stateFor(p.name);
      const name = escapeHtml(p.name);
      const notes = noteCounts.get(p.name) ?? 0;
      return `
        <div class="traitors-row${murdered ? ' traitors-row--murdered' : ''}">
          <a class="traitors-name${role ? ` traitors-name--${role}` : ''}" href="traitor.html?name=${encodeURIComponent(p.name)}">
            <span class="traitors-name__text">${name}${notes ? ` <span class="traitors-name__notes">📝 ${notes}</span>` : ''}</span>
            <span class="traitors-name__role">${role === 'traitor' ? 'Traitor' : role === 'faithful' ? 'Faithful' : 'Tap for role & notes'}</span>
          </a>
          <label class="traitors-switch">
            <input type="checkbox" data-murder="${name}" ${murdered ? 'checked' : ''} aria-label="${name} murdered" />
            <span class="traitors-switch__track"><span class="traitors-switch__thumb"></span></span>
            <span class="traitors-switch__label">${murdered ? 'Murdered' : 'Alive'}</span>
          </label>
        </div>`;
    })
    .join('');
  renderSummary();
}

async function load() {
  const [peopleRes, stateRes, notesRes] = await Promise.all([
    supabase.from('eh27_people').select('name').order('sort_order'),
    supabase.from('eh27_traitors').select('person, role, murdered'),
    supabase.from('eh27_traitor_notes').select('person'),
  ]);
  const error = peopleRes.error || stateRes.error || notesRes.error;
  if (error) {
    setStatus(`Could not load the game: ${error.message}`, true);
    return;
  }
  setStatus('');
  people = peopleRes.data;
  state = new Map(stateRes.data.map((r) => [r.person, { role: r.role, murdered: r.murdered }]));
  noteCounts = new Map();
  for (const { person } of notesRes.data) noteCounts.set(person, (noteCounts.get(person) ?? 0) + 1);
  render();
}

// Alive / Murdered: save the person's full state; on failure, reload so the page matches
// what's actually saved.
playersEl.addEventListener('change', async (e) => {
  const toggle = e.target.closest('[data-murder]');
  if (!toggle) return;
  const person = toggle.dataset.murder;
  const next = { ...stateFor(person), murdered: toggle.checked };
  state.set(person, next);
  render();
  const { error } = await supabase
    .from('eh27_traitors')
    .upsert({ person, role: next.role, murdered: next.murdered, updated_at: new Date().toISOString() }, { onConflict: 'person' });
  if (error) {
    setStatus(`Could not save ${person}: ${error.message}`, true);
    load();
  }
});

// Schedule & rules pop-up: opens from the Schedule box; closes on Close, the backdrop or Esc.
const scheduleBackdrop = document.getElementById('schedule-backdrop');
document.getElementById('schedule-btn').addEventListener('click', () => { scheduleBackdrop.hidden = false; });
scheduleBackdrop.addEventListener('click', (e) => {
  if (e.target === scheduleBackdrop || e.target.closest('[data-close]')) scheduleBackdrop.hidden = true;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') scheduleBackdrop.hidden = true;
});

// Live updates: roles, alive/murdered and note counts.
supabase
  .channel('eh27-traitors')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_traitors' }, load)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_traitor_notes' }, load)
  .subscribe();

setStatus('Loading…');
load();
