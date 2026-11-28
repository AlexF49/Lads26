import { supabase } from './supabaseClient.js';
import {
  aggregateEvent,
  buildPrediction,
  TOTAL_HOLES,
} from './ruleset.js';
import { storageKey } from './year.js';

const STORAGE_KEY = storageKey('player_id');

const statusEl = document.getElementById('status');
const updatedAtEl = document.getElementById('updated-at');
const teamTabEl = document.getElementById('team-tab');
const individualTabEl = document.getElementById('individual-tab');
const predictorTabEl = document.getElementById('predictor-tab');

const FORMAT_LABEL = { greensomes: 'Greensomes', betterball: 'Betterball', singles: 'Singles' };

// Small "most X" badges shown next to a leader's total score on the individual leaderboard.
const BADGE_ICONS = {
  'Net Eagle': { emoji: '🦅', title: 'Most Net Eagles' },
  'Par3 Pin': {
    svg: `<svg viewBox="0 0 20 26" width="14" height="18">
      <path d="M6.5,15 L13.5,15 L10.8,17.5 L9.2,17.5 Z" fill="#c99a5b"/>
      <rect x="9.3" y="17.2" width="1.4" height="8.3" rx="0.5" fill="#c99a5b"/>
      <circle cx="10" cy="8" r="6.5" fill="#FFD400" stroke="#555" stroke-width="1"/>
      <circle cx="7.2" cy="5.6" r="0.7" fill="#d9a600"/>
      <circle cx="12.8" cy="5.6" r="0.7" fill="#d9a600"/>
      <text x="10" y="11" font-size="7.5" font-weight="800" text-anchor="middle" fill="#1D4ED8">3</text>
    </svg>`,
    title: 'Most Par 3 Pins',
  },
  'Long Putt': {
    svg: `<svg viewBox="0 0 24 24" width="17" height="17"><rect x="2" y="13" width="13" height="6" rx="1.5" fill="#444"/><line x1="15" y1="16" x2="22" y2="3" stroke="#444" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    title: 'Most Long Putts',
  },
  'Chip In': { emoji: '🍟', title: 'Most Chip Ins' },
};

function badgeHtml(typeName) {
  const cfg = BADGE_ICONS[typeName];
  return `<span class="lb-badge" title="${cfg.title}">${cfg.emoji ?? cfg.svg}</span>`;
}

function playerBadgesHtml(playerId, badgeLeaders) {
  return Object.keys(BADGE_ICONS)
    .filter((typeName) => badgeLeaders[typeName]?.includes(playerId))
    .map(badgeHtml)
    .join('');
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('status--error', isError);
}

function teamTotalsHtml(teamTotals) {
  return `
    <div class="team-scores lb-team-totals">
      ${teamTotals
        .map(
          (t) => `
        <div class="team-score-card" style="border-color:${t.color_hex}; color:${t.color_hex}">
          <div class="team-score-card__flag">${t.flag_emoji ?? ''}</div>
          <div class="team-score-card__name">${t.name}</div>
          <div class="team-score-card__total">${t.total}</div>
          <div class="team-score-card__breakdown">
            <span>Matchplay ${t.matchplay}</span>
            <span>Bonus +${t.bonus}</span>
          </div>
        </div>`
        )
        .join('')}
    </div>
  `;
}

function teamBlockHtml(s, align) {
  return `
    <div class="lb-match__team lb-match__team--${align}" style="color:${s.color}">
      <div class="lb-match__team-name">${s.flagEmoji ?? ''} ${s.teamName}</div>
      <div class="lb-match__team-players">${s.names.map((n) => `<span>${n}</span>`).join('')}</div>
      ${s.bonus ? `<div class="lb-match__team-bonus">+${s.bonus} bonus</div>` : ''}
    </div>
  `;
}

function matchCardHtml(m) {
  if (!m.setUp) {
    return `<div class="lb-match lb-match--empty">Match ${m.globalNumber} · ${m.teeTime} · Not set up yet</div>`;
  }

  const scoreHtml = m.sides
    .map((s) => `<strong style="color:${s.color}">${s.points}</strong>`)
    .join('<span class="lb-match__dash">–</span>');

  const bodyHtml =
    m.sides.length === 2
      ? `
        ${teamBlockHtml(m.sides[0], 'left')}
        <div class="lb-match__score">${scoreHtml}</div>
        ${teamBlockHtml(m.sides[1], 'right')}
      `
      : `
        <div class="lb-match__score lb-match__score--multi">${scoreHtml}</div>
        <div class="lb-match__teams-row">${m.sides.map((s) => teamBlockHtml(s, 'center')).join('')}</div>
      `;

  return `
    <div class="lb-match">
      <div class="lb-match__row">${bodyHtml}</div>
      <div class="lb-match__footer">
        <span>Match ${m.globalNumber} · ${m.teeTime}</span>
        <span>${m.holesPlayed}/18 holes</span>
      </div>
    </div>
  `;
}

function renderTeamTab(teamTotals, perMatch, courseByDay) {
  const byDay = new Map([1, 2, 3].map((d) => [d, perMatch.filter((m) => m.day === d)]));
  teamTabEl.innerHTML = `
    ${teamTotalsHtml(teamTotals)}
    ${[1, 2, 3]
      .map((day) => {
        const format = byDay.get(day)[0]?.format;
        return `
      <h3 class="lb-day-heading">Day ${day} · ${FORMAT_LABEL[format] ?? format} · ${courseByDay.get(day) ?? ''}</h3>
      <div class="lb-matches">${byDay.get(day).map(matchCardHtml).join('')}</div>
    `;
      })
      .join('')}
  `;
}

function pointsLabel(pts) {
  return `${pts} pt${pts === 1 ? '' : 's'}`;
}

function playerBreakdownHtml(p) {
  const formatItems = p.formatBreakdown
    .map((f) => {
      const roundSuffix = f.roundScore != null ? ` (${f.roundScore > 0 ? '+' : ''}${f.roundScore})` : '';
      return `<span class="lb-player-row__breakdown-item">${FORMAT_LABEL[f.format] ?? f.format}: ${pointsLabel(f.points)}${roundSuffix}</span>`;
    })
    .join('');
  const bonusItems = p.bonusBreakdown
    .map((b) => `<span class="lb-player-row__breakdown-item">${b.name}: ${pointsLabel(b.points)}</span>`)
    .join('');

  if (!formatItems && !bonusItems) {
    return `<div class="lb-player-row__breakdown"><p class="lb-player-row__breakdown-empty">No points yet</p></div>`;
  }

  return `
    <div class="lb-player-row__breakdown">
      <div class="lb-player-row__breakdown-col">
        <h4>Match Points</h4>
        <div class="lb-player-row__breakdown-list">${formatItems}</div>
      </div>
      <div class="lb-player-row__breakdown-col">
        <h4>Bonus</h4>
        <div class="lb-player-row__breakdown-list">${bonusItems}</div>
      </div>
    </div>
  `;
}

// Player ids currently expanded, kept across re-renders (live updates redraw this tab often).
const expandedPlayerIds = new Set();

function renderIndividualTab(playerTotals, badgeLeaders) {
  individualTabEl.innerHTML = `
    <div class="lb-players">
      ${playerTotals
        .map((p, i) => {
          const badges = playerBadgesHtml(p.playerId, badgeLeaders);
          return `
        <div class="lb-player-row${expandedPlayerIds.has(p.playerId) ? ' lb-player-row--expanded' : ''}" data-player-id="${p.playerId}">
          <button type="button" class="lb-player-row__main" data-player-toggle>
            <span class="lb-player-row__rank">${i + 1}</span>
            <span class="lb-player-row__flag">${p.team?.flag_emoji ?? ''}</span>
            <div class="lb-player-row__info">
              <span class="lb-player-row__name" style="color:${p.team?.color_hex ?? 'inherit'}">${p.name}</span>
              <span class="lb-player-row__detail">${p.holePoints} Match Points + ${p.bonusPoints} bonus</span>
            </div>
            ${badges ? `<span class="lb-player-row__badges">${badges}</span>` : ''}
            <strong class="lb-player-row__total">${p.total}</strong>
          </button>
          ${playerBreakdownHtml(p)}
        </div>`;
        })
        .join('')}
    </div>
  `;

  individualTabEl.querySelectorAll('[data-player-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.lb-player-row');
      const playerId = row.dataset.playerId;
      const isExpanded = row.classList.toggle('lb-player-row--expanded');
      if (isExpanded) expandedPlayerIds.add(playerId);
      else expandedPlayerIds.delete(playerId);
    });
  });
}

// Hand-rolled SVG line chart (no charting library) plotting each team's win probability
// against total holes completed across the event — the "worm diagram" of swinging fortunes.
function wormChartSvg(history, teamTotals) {
  const teamsById = new Map(teamTotals.map((t) => [t.id, t]));
  const byTeam = new Map();
  for (const row of history) {
    if (!byTeam.has(row.team_id)) byTeam.set(row.team_id, []);
    byTeam.get(row.team_id).push(row);
  }

  const W = 320;
  const H = 176;
  const PAD = 10;
  const PAD_LEFT = 26; // extra room for the 0-100% y-axis scale
  const AXIS_H = 16; // strip reserved at the bottom for the hole-count scale
  const plotH = H - AXIS_H;
  // Fixed to the whole event (9 matches x 18 holes), not just what's been played so far,
  // so the line's position on the axis actually reflects how much of the tournament is done.
  const x = (h) => PAD_LEFT + (h / TOTAL_HOLES) * (W - PAD_LEFT - PAD);
  const y = (p) => PAD + (1 - p) * (plotH - 2 * PAD);

  const lines = [...byTeam.entries()]
    .map(([teamId, rows]) => {
      const team = teamsById.get(teamId);
      const sorted = [...rows].sort((a, b) => a.holes_completed - b.holes_completed);
      const points = sorted.map((r) => `${x(r.holes_completed).toFixed(1)},${y(r.win_probability).toFixed(1)}`).join(' ');
      return `<polyline points="${points}" fill="none" stroke="${team?.color_hex ?? '#999'}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />`;
    })
    .join('');

  const ticks = [0, TOTAL_HOLES / 3, (TOTAL_HOLES / 3) * 2, TOTAL_HOLES];
  const axisHtml = ticks
    .map((h, i) => {
      const anchor = i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle';
      return `
        <line x1="${x(h).toFixed(1)}" y1="${plotH - PAD}" x2="${x(h).toFixed(1)}" y2="${plotH - PAD + 4}" class="worm-chart__tick" />
        <text x="${x(h).toFixed(1)}" y="${H - 4}" class="worm-chart__tick-label" text-anchor="${anchor}">${h}</text>
      `;
    })
    .join('');

  // Y-axis scale: 0-100% win probability, with light gridlines at 25%/75% either side of
  // the existing dashed 50% midline.
  const yAxisHtml = [0, 0.25, 0.5, 0.75, 1]
    .map((p) => {
      const yPos = y(p).toFixed(1);
      const gridline =
        p === 0.25 || p === 0.75
          ? `<line x1="${PAD_LEFT}" y1="${yPos}" x2="${W - PAD}" y2="${yPos}" class="worm-chart__gridline" />`
          : '';
      return `
        ${gridline}
        <text x="${PAD_LEFT - 5}" y="${yPos}" class="worm-chart__tick-label" text-anchor="end" dominant-baseline="middle">${Math.round(p * 100)}%</text>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${W} ${H}" class="worm-chart">
      ${yAxisHtml}
      <line x1="${PAD_LEFT}" y1="${y(0.5).toFixed(1)}" x2="${W - PAD}" y2="${y(0.5).toFixed(1)}" class="worm-chart__midline" />
      <line x1="${PAD_LEFT}" y1="${plotH - PAD}" x2="${W - PAD}" y2="${plotH - PAD}" class="worm-chart__axis" />
      ${axisHtml}
      ${lines}
    </svg>
  `;
}

function renderPredictorTab(teamTotals, predictions, history) {
  const teamsById = new Map(teamTotals.map((t) => [t.id, t]));
  const ranked = [...predictions].sort((a, b) => b.winProbability - a.winProbability);

  predictorTabEl.innerHTML = `
    <div class="predictor-current">
      ${ranked
        .map((p) => {
          const team = teamsById.get(p.teamId);
          return `
          <div class="predictor-team" style="color:${team?.color_hex}">
            <span class="predictor-team__flag">${team?.flag_emoji ?? ''}</span>
            <span class="predictor-team__name">${team?.name ?? ''}</span>
            <strong class="predictor-team__pct">${Math.round(p.winProbability * 100)}%</strong>
            <span class="predictor-team__proj">proj. ${p.projectedPoints.toFixed(1)} pts</span>
          </div>`;
        })
        .join('')}
    </div>
    <h3 class="lb-day-heading">Win probability over the event</h3>
    ${history.length ? wormChartSvg(history, teamTotals) : '<p class="predictor-empty">No holes scored yet.</p>'}
    <p class="predictor-note">Matchplay points only — bonus points are excluded since they're variable.</p>
  `;
}

async function loadAndRender() {
  const [
    { data: teams },
    { data: players },
    { data: matches },
    { data: matchPlayers },
    { data: scores },
    { data: courses },
    { data: holes },
    { data: competitionTypes },
    { data: competitionResults },
    { data: hammers },
    { data: predictionHistory },
  ] = await Promise.all([
    supabase.from('teams').select('id, name, color_hex, flag_emoji').order('id'),
    supabase.from('players').select('id, name, team_id').order('name'),
    supabase.from('matches').select('id, day, match_number, format'),
    supabase
      .from('match_players')
      .select(
        'match_id, player_id, side, players ( name, handicap, handicap_day1, handicap_day2, handicap_day3, team_id, teams ( name, color_hex, flag_emoji ) )'
      ),
    supabase.from('scores').select('match_id, day, hole, player_id, gross_strokes'),
    supabase.from('courses').select('id, day, name, start_hole'),
    supabase.from('holes').select('course_id, hole_number, par, stroke_index'),
    supabase
      .from('competition_types')
      .select('id, name, points, points_day1, points_day2, points_day3, counts_toward_bonus, is_automated')
      .order('sort_order'),
    supabase.from('competition_results').select('day, winner_id, competition_type_id'),
    supabase.from('hammers').select('match_id, hole, side'),
    supabase.from('prediction_snapshots').select('holes_completed, team_id, win_probability').order('holes_completed'),
  ]);

  if (!teams || !players || !matches) {
    setStatus('Could not load leaderboard data.', true);
    return;
  }

  const courseByDay = new Map((courses ?? []).map((c) => [c.day, c.name]));

  const { perMatch, teamTotals, playerTotals, badgeLeaders } = aggregateEvent({
    teams,
    players,
    matches,
    matchPlayers: matchPlayers ?? [],
    scores: scores ?? [],
    courses: courses ?? [],
    holes: holes ?? [],
    competitionTypes: competitionTypes ?? [],
    competitionResults: competitionResults ?? [],
    hammers: hammers ?? [],
  });

  const predictions = buildPrediction({ teamTotals, perMatch });

  setStatus('');
  renderTeamTab(teamTotals, perMatch, courseByDay);
  renderIndividualTab(playerTotals, badgeLeaders);
  renderPredictorTab(teamTotals, predictions, predictionHistory ?? []);
  updatedAtEl.textContent = `Live · updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function wireTabs() {
  document.querySelectorAll('.lb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lb-tab').forEach((b) => b.classList.remove('lb-tab--active'));
      btn.classList.add('lb-tab--active');
      const tab = btn.dataset.tab;
      teamTabEl.hidden = tab !== 'team';
      individualTabEl.hidden = tab !== 'individual';
      predictorTabEl.hidden = tab !== 'predictor';
    });
  });
}

function watchForChanges() {
  supabase
    .channel('leaderboard-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'scores' }, loadAndRender)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'competition_results' }, loadAndRender)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'match_players' }, loadAndRender)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'hammers' }, loadAndRender)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'prediction_snapshots' }, loadAndRender)
    .subscribe();
}

async function init() {
  if (!localStorage.getItem(STORAGE_KEY)) {
    window.location.href = 'start.html';
    return;
  }
  wireTabs();
  setStatus('Loading leaderboard…');
  await loadAndRender();
  watchForChanges();
}

init();
