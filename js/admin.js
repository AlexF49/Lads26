import { supabase } from './supabaseClient.js';
import { storageKey } from './year.js';

const STORAGE_KEY = storageKey('player_id');
const ADMIN_UNLOCK_KEY = storageKey('admin_unlocked');
const ADMIN_PASSWORD = 'SNBB';

const statusEl = document.getElementById('status');
const playersBodyEl = document.getElementById('players-body');
const coursesBodyEl = document.getElementById('courses-body');
const holesSectionsEl = document.getElementById('holes-sections');
const bonusBodyEl = document.getElementById('bonus-body');
const adminGateEl = document.getElementById('admin-gate');
const adminContentEl = document.getElementById('admin-content');
const adminGateFormEl = document.getElementById('admin-gate-form');
const adminPasswordEl = document.getElementById('admin-password');
const adminGateErrorEl = document.getElementById('admin-gate-error');

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('status--error', isError);
}

function renderPlayers(players, teams) {
  playersBodyEl.innerHTML = players
    .map(
      (p) => `
    <tr data-player-id="${p.id}">
      <td>${p.name}</td>
      <td><input class="admin-input" type="text" data-field="nickname" value="${p.nickname ?? ''}" /></td>
      <td>
        <select class="admin-select" data-field="team_id">
          ${teams.map((t) => `<option value="${t.id}" ${t.id === p.team_id ? 'selected' : ''}>${t.name}</option>`).join('')}
        </select>
      </td>
      <td><input class="admin-input" type="number" data-field="seed" value="${p.seed ?? ''}" /></td>
      <td><input class="admin-input" type="number" data-field="handicap" value="${p.handicap ?? ''}" /></td>
      <td><input class="admin-input" type="number" data-field="handicap_day1" value="${p.handicap_day1 ?? ''}" /></td>
      <td><input class="admin-input" type="number" data-field="handicap_day2" value="${p.handicap_day2 ?? ''}" /></td>
      <td><input class="admin-input" type="number" data-field="handicap_day3" value="${p.handicap_day3 ?? ''}" /></td>
    </tr>`
    )
    .join('');

  playersBodyEl.querySelectorAll('[data-field]').forEach((el) => {
    el.addEventListener('change', async () => {
      const row = el.closest('[data-player-id]');
      const playerId = row.dataset.playerId;
      const field = el.dataset.field;
      const value = el.type === 'number' ? (el.value === '' ? null : parseInt(el.value, 10)) : el.value;

      const { error } = await supabase.from('players').update({ [field]: value }).eq('id', playerId);
      if (error) {
        setStatus(`Could not save: ${error.message}`, true);
        return;
      }
      setStatus('Saved ✓');
    });
  });
}

function renderCourses(courses) {
  coursesBodyEl.innerHTML = courses
    .map(
      (c) => `
    <tr data-course-id="${c.id}" data-day="${c.day}">
      <td>${c.name}</td>
      <td>
        <select class="admin-select" data-field="day">
          ${[1, 2, 3].map((d) => `<option value="${d}" ${c.day === d ? 'selected' : ''}>Day ${d}</option>`).join('')}
        </select>
      </td>
      <td>
        <select class="admin-select" data-field="start_hole">
          <option value="1" ${c.start_hole === 1 ? 'selected' : ''}>Started on #1</option>
          <option value="10" ${c.start_hole === 10 ? 'selected' : ''}>Started on #10</option>
        </select>
      </td>
    </tr>`
    )
    .join('');

  coursesBodyEl.querySelectorAll('[data-field="start_hole"]').forEach((el) => {
    el.addEventListener('change', async () => {
      const row = el.closest('[data-course-id]');
      const courseId = row.dataset.courseId;
      const value = parseInt(el.value, 10);

      const { error } = await supabase.from('courses').update({ start_hole: value }).eq('id', courseId);
      if (error) {
        setStatus(`Could not save: ${error.message}`, true);
        return;
      }
      setStatus('Saved ✓');
    });
  });

  // Swapping which day a course is played on: courses.day is unique, so two courses can
  // never share a day. Park the course currently on the target day at an unused temp day
  // first, then move this course in, then give the parked one this course's old day.
  coursesBodyEl.querySelectorAll('[data-field="day"]').forEach((el) => {
    el.addEventListener('change', async () => {
      const row = el.closest('[data-course-id]');
      const courseId = row.dataset.courseId;
      const oldDay = parseInt(row.dataset.day, 10);
      const newDay = parseInt(el.value, 10);
      if (newDay === oldDay) return;

      const otherCourse = courses.find((c) => c.day === newDay);
      if (!otherCourse) {
        setStatus('Could not find a course currently on that day.', true);
        el.value = String(oldDay);
        return;
      }

      const TEMP_DAY = 0;
      let { error } = await supabase.from('courses').update({ day: TEMP_DAY }).eq('id', otherCourse.id);
      if (!error) ({ error } = await supabase.from('courses').update({ day: newDay }).eq('id', courseId));
      if (!error) ({ error } = await supabase.from('courses').update({ day: oldDay }).eq('id', otherCourse.id));

      if (error) {
        setStatus(`Could not save: ${error.message}`, true);
        el.value = String(oldDay);
        return;
      }
      setStatus('Saved ✓');
      init();
    });
  });
}

function renderHoles(courses, holes) {
  const holesByCourse = new Map(courses.map((c) => [c.id, holes.filter((h) => h.course_id === c.id).sort((a, b) => a.hole_number - b.hole_number)]));

  holesSectionsEl.innerHTML = courses
    .map(
      (c) => `
    <h3 class="admin-subsection-title">${c.name}</h3>
    <div class="expenses-table-wrap">
      <table class="expenses-table" data-course-id="${c.id}">
        <thead>
          <tr>
            <th>Hole</th>
            <th>Par</th>
            <th>Hcp</th>
            <th>Yds White</th>
            <th>Yds Yellow</th>
            <th>Yds Red</th>
          </tr>
        </thead>
        <tbody>
          ${(holesByCourse.get(c.id) ?? [])
            .map(
              (h) => `
          <tr data-hole-id="${h.id}">
            <td>${h.hole_number}</td>
            <td><input class="admin-input" type="number" data-field="par" value="${h.par ?? ''}" /></td>
            <td><input class="admin-input" type="number" data-field="stroke_index" value="${h.stroke_index ?? ''}" /></td>
            <td><input class="admin-input" type="number" data-field="yardage_white" value="${h.yardage_white ?? ''}" /></td>
            <td><input class="admin-input" type="number" data-field="yardage_yellow" value="${h.yardage_yellow ?? ''}" /></td>
            <td><input class="admin-input" type="number" data-field="yardage_red" value="${h.yardage_red ?? ''}" /></td>
          </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`
    )
    .join('');

  holesSectionsEl.querySelectorAll('[data-field]').forEach((el) => {
    el.addEventListener('change', async () => {
      const row = el.closest('[data-hole-id]');
      const holeId = row.dataset.holeId;
      const field = el.dataset.field;
      const value = el.value === '' ? null : parseInt(el.value, 10);

      const { error } = await supabase.from('holes').update({ [field]: value }).eq('id', holeId);
      if (error) {
        setStatus(`Could not save: ${error.message}`, true);
        return;
      }
      setStatus('Saved ✓');
    });
  });
}

function renderBonusTypes(types) {
  bonusBodyEl.innerHTML = types
    .map(
      (ct) => `
    <tr data-type-id="${ct.id}">
      <td>${ct.name}</td>
      <td><input class="admin-input" type="number" data-field="points_day1" value="${ct.points_day1 ?? ct.points}" /></td>
      <td><input class="admin-input" type="number" data-field="points_day2" value="${ct.points_day2 ?? ct.points}" /></td>
      <td><input class="admin-input" type="number" data-field="points_day3" value="${ct.points_day3 ?? ct.points}" /></td>
    </tr>`
    )
    .join('');

  bonusBodyEl.querySelectorAll('[data-field]').forEach((el) => {
    el.addEventListener('change', async () => {
      const row = el.closest('[data-type-id]');
      const typeId = row.dataset.typeId;
      const field = el.dataset.field;
      const value = el.value === '' ? null : parseInt(el.value, 10);

      const { error } = await supabase.from('competition_types').update({ [field]: value }).eq('id', typeId);
      if (error) {
        setStatus(`Could not save: ${error.message}`, true);
        return;
      }
      setStatus('Saved ✓');
    });
  });
}

async function init() {
  setStatus('Loading…');

  const [
    { data: teams, error: teamsError },
    { data: players, error: playersError },
    { data: courses, error: coursesError },
    { data: holes, error: holesError },
    { data: types, error: typesError },
  ] = await Promise.all([
    supabase.from('teams').select('id, name').order('id'),
    supabase.from('players').select('id, name, nickname, team_id, seed, handicap, handicap_day1, handicap_day2, handicap_day3').order('name'),
    supabase.from('courses').select('id, name, day, start_hole').order('day'),
    supabase.from('holes').select('id, course_id, hole_number, par, stroke_index, yardage_white, yardage_yellow, yardage_red'),
    supabase
      .from('competition_types')
      .select('id, name, points, points_day1, points_day2, points_day3, sort_order')
      .order('sort_order'),
  ]);

  if (teamsError || playersError || coursesError || holesError || typesError) {
    setStatus(`Could not load admin data: ${(teamsError || playersError || coursesError || holesError || typesError).message}`, true);
    return;
  }

  setStatus('');
  renderPlayers(players ?? [], teams ?? []);
  renderCourses(courses ?? []);
  renderHoles(courses ?? [], holes ?? []);
  renderBonusTypes(types ?? []);
}

function unlockAdmin() {
  localStorage.setItem(ADMIN_UNLOCK_KEY, '1');
  adminGateEl.hidden = true;
  adminContentEl.hidden = false;
  init();
}

adminGateFormEl.addEventListener('submit', (e) => {
  e.preventDefault();
  if (adminPasswordEl.value === ADMIN_PASSWORD) {
    adminGateErrorEl.hidden = true;
    unlockAdmin();
  } else {
    adminGateErrorEl.hidden = false;
    adminPasswordEl.value = '';
    adminPasswordEl.focus();
  }
});

if (!localStorage.getItem(STORAGE_KEY)) {
  window.location.href = 'start.html';
} else if (localStorage.getItem(ADMIN_UNLOCK_KEY)) {
  adminGateEl.hidden = true;
  adminContentEl.hidden = false;
  init();
}
