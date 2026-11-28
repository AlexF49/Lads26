import { supabase } from './supabaseClient.js';
import { pointsForDay } from './ruleset.js';
import { storageKey } from './year.js';

const STORAGE_KEY = storageKey('player_id');

const formatRowEl = document.getElementById('format-row');
const contentEl = document.getElementById('rules-content');
const rulesModalBackdropEl = document.getElementById('rules-modal-backdrop');
const rulesFormEl = document.getElementById('rules-form');
const rulesModalFormatNameEl = document.getElementById('rules-modal-format-name');
const rulesExplanationTextareaEl = document.getElementById('rules-explanation-textarea');
const rulesScoringTextareaEl = document.getElementById('rules-scoring-textarea');
const rulesModalErrorEl = document.getElementById('rules-modal-error');
const rulesCancelBtnEl = document.getElementById('rules-cancel-btn');

// Sourced from https://sites.google.com/view/lads-lads-lads/rules
const FORMATS = [
  {
    title: 'Greensomes',
    day: 1,
    rules: [
      `Handicap is average of player's handicap`,
      'Two players playing one ball - Alternate shots.',
      'All Players Drive and then select one ball to play',
      'Each player must have at least 6 Drives',
      `2 Gruesome per team; Force other team to take the worse drive. Counts towards the player's 6 drives.`,
    ],
    scoring: [
      'Two Points per hole for a win; One for a draw',
      'Double Points on last hole',
      "76 points available per team across the day's 2 matches (114 points total across all 3 matches).",
    ],
  },
  {
    title: 'Betterball',
    day: 2,
    rules: [
      'Each player plays their own ball',
      `Play to 100% of Handicap (following captain's allocation)`,
      'Best Net Score wins across the 3 players wins the hole.',
    ],
    scoring: [
      'Two Points per hole for a win; One for a draw',
      'Double Points on last hole',
      "76 points available per team across the day's 2 matches (114 points total across all 3 matches).",
    ],
    extraBonus: [
      'Hammer Clause - One team member must win the hole and the other at least tie. Double points if successful.',
      'The single player must beat both scores',
      '2 Hammers per round. Retain if successful',
    ],
  },
  {
    title: 'Singles',
    day: 3,
    rules: [
      'Singles Matchplay against your own seeded opponents.',
      'Each player plays their own ball',
      'Play to 100% of Handicap',
      'Best Net Score wins against their opposing player.',
    ],
    scoring: [
      '3 points on the hole with 2 for a win and 1 for a second place. Shared holes will split the points at that level.',
      'Double Points on last hole',
      "114 points available per team across the day's 3 matches (171 points total across all 3 matches).",
    ],
  },
];

function list(items) {
  return `<ul class="rules-list">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
}

// Bonus point values come live from the admin page (competition_types.points_dayN) so the
// Rules page never drifts out of sync with what's actually configured.
function bonusLines(ctByName, day) {
  const pts = (name) => {
    const ct = ctByName.get(name);
    return ct ? pointsForDay(ct, day) : null;
  };
  const pt = (n) => `${n} point${n === 1 ? '' : 's'}`;

  const lines = [];
  const nearest = pts('Par3 Pin');
  if (nearest != null) lines.push(`Closest to the Pin on all Par 3's across both groups: ${pt(nearest)}`);
  const eagle = pts('Net Eagle');
  if (eagle != null) lines.push(`Net Eagle: ${pt(eagle)} (${day === 1 ? 'Adjusted' : 'Original'} HC)`);
  const longPutt = pts('Long Putt');
  if (longPutt != null) lines.push(`Long Putt (20ft): ${pt(longPutt)}`);
  const chipIn = pts('Chip In');
  if (chipIn != null) lines.push(`Chip In: ${pt(chipIn)}`);
  const driveGreen = pts('Par4 Green');
  if (driveGreen != null) lines.push(`Par4 Green: ${pt(driveGreen)}`);
  const clutch = pts('Clutch');
  if (clutch != null) lines.push(`Clutch: ${pt(clutch)} (individual leaderboard only)`);
  if (day === 3) {
    const ballbag = pts('Ballbag');
    if (ballbag != null) lines.push(`Ballbag: ${pt(ballbag)}`);
  }
  return lines;
}

let currentFormat = null;
let currentCtByName = new Map();

function renderFormatCard(f, ctByName) {
  currentFormat = f;
  contentEl.hidden = false;
  contentEl.innerHTML = `
    <div class="rules-card">
      <h2 class="rules-card__title">${f.title}</h2>
      ${list(f.rules)}
      <h3 class="rules-card__subtitle">Scoring</h3>
      ${list(f.scoring)}
      <h3 class="rules-card__subtitle">Bonus Points</h3>
      ${list([...(f.extraBonus ?? []), ...bonusLines(ctByName, f.day)])}
      <button type="button" class="rules-card__edit-btn" id="rules-edit-btn">✏️ Edit Explanation / Scoring</button>
    </div>`;
  contentEl.querySelector('#rules-edit-btn').addEventListener('click', openRulesModal);
  contentEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openRulesModal() {
  if (!currentFormat) return;
  rulesModalErrorEl.hidden = true;
  rulesModalFormatNameEl.textContent = currentFormat.title;
  rulesExplanationTextareaEl.value = currentFormat.rules.join('\n');
  rulesScoringTextareaEl.value = currentFormat.scoring.join('\n');
  rulesModalBackdropEl.hidden = false;
  rulesExplanationTextareaEl.focus();
}

function closeRulesModal() {
  rulesModalBackdropEl.hidden = true;
}

rulesCancelBtnEl.addEventListener('click', closeRulesModal);
rulesModalBackdropEl.addEventListener('click', (e) => {
  if (e.target === rulesModalBackdropEl) closeRulesModal();
});

function linesFrom(textareaValue) {
  return textareaValue
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

rulesFormEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentFormat) return;

  const rules = linesFrom(rulesExplanationTextareaEl.value);
  const scoring = linesFrom(rulesScoringTextareaEl.value);
  if (rules.length === 0 || scoring.length === 0) {
    rulesModalErrorEl.textContent = 'Explanation and Scoring each need at least one line.';
    rulesModalErrorEl.hidden = false;
    return;
  }

  const { error } = await supabase
    .from('settings')
    .upsert({ key: `rules_day${currentFormat.day}`, value: JSON.stringify({ rules, scoring }) });

  if (error) {
    rulesModalErrorEl.textContent = `Could not save: ${error.message}`;
    rulesModalErrorEl.hidden = false;
    return;
  }

  currentFormat.rules = rules;
  currentFormat.scoring = scoring;
  closeRulesModal();
  renderFormatCard(currentFormat, currentCtByName);
});

// A white golf ball (with a dimple pattern) reads poorly on the button's own white
// background, so it's drawn on a dark green circle for contrast — same green as the
// hole-scoring page — with "Day N" printed on the ball itself.
function golfBallSvg(label) {
  const dimples = [
    [20, 17], [32, 13], [44, 17], [13, 29], [51, 29], [19, 47], [45, 47], [32, 51],
  ];
  return `
    <svg viewBox="0 0 64 64" class="golf-ball" role="img" aria-label="${label}">
      <circle cx="32" cy="32" r="32" fill="#0b3d1e" />
      <circle cx="32" cy="32" r="27" fill="#f7f7f2" stroke="#dcdcd3" stroke-width="1" />
      ${dimples.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#dcdcd3" />`).join('')}
      <text x="32" y="36" text-anchor="middle" font-size="11" font-weight="800" fill="#0b3d1e" font-family="Arial, sans-serif">${label}</text>
    </svg>`;
}

function render(competitionTypes) {
  currentCtByName = new Map(competitionTypes.map((ct) => [ct.name, ct]));

  function selectFormat(f) {
    formatRowEl.querySelectorAll('.bio-player').forEach((b) => b.classList.remove('bio-player--active'));
    formatRowEl.querySelector(`[data-format="${f.title}"]`).classList.add('bio-player--active');
    renderFormatCard(f, currentCtByName);
  }

  formatRowEl.innerHTML = FORMATS.map(
    (f) => `
    <button type="button" class="bio-player" data-format="${f.title}">
      <span class="bio-avatar">${golfBallSvg(`Day ${f.day}`)}</span>
      <span class="bio-player__name">${f.title}</span>
    </button>`
  ).join('');

  formatRowEl.querySelectorAll('[data-format]').forEach((btn) => {
    btn.addEventListener('click', () => selectFormat(FORMATS.find((f) => f.title === btn.dataset.format)));
  });
}

async function init() {
  if (!localStorage.getItem(STORAGE_KEY)) {
    window.location.href = 'start.html';
    return;
  }

  const [{ data: competitionTypes, error }, { data: settingsRows }] = await Promise.all([
    supabase
      .from('competition_types')
      .select('id, name, points, points_day1, points_day2, points_day3, sort_order')
      .order('sort_order'),
    supabase.from('settings').select('key, value').like('key', 'rules_day%'),
  ]);

  if (error) {
    contentEl.hidden = false;
    contentEl.innerHTML = `<p class="status status--error">Could not load bonus points: ${error.message}</p>`;
    return;
  }

  // Apply any saved edits (from the Rules page's own Edit button) on top of the
  // hardcoded defaults above, keyed by day.
  (settingsRows ?? []).forEach((row) => {
    const day = Number(row.key.replace('rules_day', ''));
    const format = FORMATS.find((f) => f.day === day);
    if (!format) return;
    try {
      const override = JSON.parse(row.value);
      if (Array.isArray(override.rules)) format.rules = override.rules;
      if (Array.isArray(override.scoring)) format.scoring = override.scoring;
    } catch {
      // Ignore a malformed stored value and keep the hardcoded default.
    }
  });

  render(competitionTypes ?? []);
}

init();
