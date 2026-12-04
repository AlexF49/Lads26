// FSB Tours Traitors: everyone on the trip with their role (tap the name: Traitor = red,
// Faithful = green) and an Alive / Murdered slider. Saves on tap and updates live.
// Data: eh27_people + eh27_traitors (sql/eh27_traitors.sql). No row = no role, alive.
import { supabase } from './supabaseClient.js';

const statusEl = document.getElementById('status');
const summaryEl = document.getElementById('summary');
const playersEl = document.getElementById('players');
const backdrop = document.getElementById('role-backdrop');
const roleTitleEl = document.getElementById('role-title');
const roleErrorEl = document.getElementById('role-error');

let people = [];
let state = new Map(); // person -> { role, murdered }
let choosingFor = null;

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
      return `
        <div class="traitors-row${murdered ? ' traitors-row--murdered' : ''}">
          <button type="button" class="traitors-name${role ? ` traitors-name--${role}` : ''}" data-person="${name}">
            <span class="traitors-name__text">${name}</span>
            <span class="traitors-name__role">${role === 'traitor' ? 'Traitor' : role === 'faithful' ? 'Faithful' : 'Tap to set role'}</span>
          </button>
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
  const [peopleRes, stateRes] = await Promise.all([
    supabase.from('eh27_people').select('name').order('sort_order'),
    supabase.from('eh27_traitors').select('person, role, murdered'),
  ]);
  const error = peopleRes.error || stateRes.error;
  if (error) {
    setStatus(`Could not load the game: ${error.message}`, true);
    return;
  }
  setStatus('');
  people = peopleRes.data;
  state = new Map(stateRes.data.map((r) => [r.person, { role: r.role, murdered: r.murdered }]));
  render();
}

// Saves one person's full state (role + murdered) and redraws; on failure, reloads so the
// page matches what's actually saved.
async function save(person, changes) {
  const next = { ...stateFor(person), ...changes };
  state.set(person, next);
  render();
  const { error } = await supabase
    .from('eh27_traitors')
    .upsert({ person, role: next.role, murdered: next.murdered, updated_at: new Date().toISOString() }, { onConflict: 'person' });
  if (error) {
    setStatus(`Could not save ${person}: ${error.message}`, true);
    load();
    return false;
  }
  return true;
}

// ---------------- Interactions ----------------

playersEl.addEventListener('click', (e) => {
  const nameBtn = e.target.closest('[data-person]');
  if (!nameBtn) return;
  choosingFor = nameBtn.dataset.person;
  roleTitleEl.textContent = `${choosingFor} is a…`;
  roleErrorEl.hidden = true;
  backdrop.hidden = false;
});

playersEl.addEventListener('change', (e) => {
  const toggle = e.target.closest('[data-murder]');
  if (toggle) save(toggle.dataset.murder, { murdered: toggle.checked });
});

backdrop.addEventListener('click', async (e) => {
  if (e.target === backdrop || e.target.closest('[data-close]')) {
    backdrop.hidden = true;
    return;
  }
  const roleBtn = e.target.closest('[data-role]');
  if (!roleBtn) return;
  const saved = await save(choosingFor, { role: roleBtn.dataset.role || null });
  if (saved) backdrop.hidden = true;
});

// Live updates: reload when anyone changes a role or alive/murdered.
supabase
  .channel('eh27-traitors')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_traitors' }, load)
  .subscribe();

setStatus('Loading…');
load();
