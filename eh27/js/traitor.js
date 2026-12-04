// FBS Tours Traitors — one player's page (traitor.html?name=Karen), opened by tapping
// their name on traitors.html: set their role (Traitor / Faithful) and read or add notes
// about them. Anyone can add or delete notes; everything updates live.
// Data: eh27_traitors (role), eh27_traitor_notes (sql/eh27_traitor_notes.sql).
import { supabase } from './supabaseClient.js';

const AUTHOR_KEY = 'fsb_traitors_note_author'; // remembers "Your name" on this phone

const name = new URLSearchParams(window.location.search).get('name');

const statusEl = document.getElementById('status');
const titleEl = document.getElementById('person-title');
const roleCard = document.getElementById('role-card');
const bannerEl = document.getElementById('role-banner');
const notesCard = document.getElementById('notes-card');
const notesEl = document.getElementById('notes');
const formEl = document.getElementById('note-form');
const textEl = document.getElementById('note-text');
const authorEl = document.getElementById('note-author');

let current = { role: null, murdered: false };
let notes = [];

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('status--error', isError);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// '2027-08-01T21:14:…' -> 'Sun 1 Aug, 21:14'
function formatWhen(iso) {
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

try { authorEl.value = localStorage.getItem(AUTHOR_KEY) ?? ''; } catch { /* storage unavailable */ }

// ---------------- Rendering ----------------

function renderRole() {
  const { role, murdered } = current;
  bannerEl.className = `traitors-person-banner${role ? ` traitors-name--${role}` : ''}${murdered ? ' traitors-person-banner--murdered' : ''}`;
  bannerEl.innerHTML = `
    <span class="traitors-name__text">${escapeHtml(name)}</span>
    <span class="traitors-name__role">${role === 'traitor' ? 'Traitor' : role === 'faithful' ? 'Faithful' : 'No role set'}${murdered ? ' · 💀 Murdered' : ''}</span>`;
  roleCard.hidden = false;
}

function renderNotes() {
  notesEl.innerHTML = notes.length
    ? notes.map((n) => `
        <div class="traitors-note">
          <p class="traitors-note__text">${escapeHtml(n.note)}</p>
          <div class="traitors-note__meta">
            <span>${n.author ? `${escapeHtml(n.author)} · ` : ''}${formatWhen(n.created_at)}</span>
            <button type="button" class="traitors-note__delete" data-delete="${n.id}">Delete</button>
          </div>
        </div>`).join('')
    : '<p class="requests-empty">No notes yet.</p>';
  notesCard.hidden = false;
}

// ---------------- Data ----------------

async function load() {
  const [personRes, stateRes, notesRes] = await Promise.all([
    supabase.from('eh27_people').select('name').eq('name', name).maybeSingle(),
    supabase.from('eh27_traitors').select('role, murdered').eq('person', name).maybeSingle(),
    supabase.from('eh27_traitor_notes').select('id, note, author, created_at').eq('person', name).order('created_at', { ascending: false }),
  ]);
  const error = personRes.error || stateRes.error || notesRes.error;
  if (error) {
    setStatus(`Could not load: ${error.message}`, true);
    return;
  }
  if (!personRes.data) {
    setStatus('That person isn’t on the trip list.', true);
    return;
  }
  setStatus('');
  current = stateRes.data ?? { role: null, murdered: false };
  notes = notesRes.data;
  renderRole();
  renderNotes();
}

// ---------------- Role ----------------

roleCard.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-role]');
  if (!btn) return;
  const role = btn.dataset.role || null;
  current = { ...current, role };
  renderRole();
  const { error } = await supabase
    .from('eh27_traitors')
    .upsert({ person: name, role, murdered: current.murdered, updated_at: new Date().toISOString() }, { onConflict: 'person' });
  if (error) {
    setStatus(`Could not save the role: ${error.message}`, true);
    load();
  }
});

// ---------------- Notes ----------------

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  const note = textEl.value.trim();
  if (!note) return;
  const author = authorEl.value.trim() || null;
  try { localStorage.setItem(AUTHOR_KEY, author ?? ''); } catch { /* storage unavailable */ }

  const { error } = await supabase.from('eh27_traitor_notes').insert({ person: name, note, author });
  if (error) {
    setStatus(`Could not add the note: ${error.message}`, true);
    return;
  }
  setStatus('');
  textEl.value = '';
  load();
});

// Delete takes two taps (no browser pop-up): the first arms it.
notesEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-delete]');
  if (!btn) return;
  if (!btn.dataset.armed) {
    btn.dataset.armed = '1';
    btn.textContent = 'Tap again to delete';
    btn.classList.add('requests-btn--armed');
    return;
  }
  const { error } = await supabase.from('eh27_traitor_notes').delete().eq('id', btn.dataset.delete);
  if (error) setStatus(`Could not delete: ${error.message}`, true);
  load();
});

// ---------------- Start ----------------

if (!name) {
  setStatus('No one chosen — go back to the Traitors page and tap a name.', true);
} else {
  titleEl.textContent = `🗡️ ${name}`;
  document.title = `FBS Tours · ${name}`;

  // Live updates: role / murdered changes and new or deleted notes. Not filtered by person
  // — Realtime doesn't reliably filter deletes, and these tables are tiny.
  supabase
    .channel(`eh27-traitor-${name}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_traitors' }, load)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'eh27_traitor_notes' }, load)
    .subscribe();

  setStatus('Loading…');
  load();
}
