// The scoring rules for the current page's year. Pages import scoring functions from
// here rather than from a ruleset folder directly, so each year scores by its own rules
// (see the ruleset field in js/years.js).
//
// To give a year its own scoring: copy js/rulesets/<old year>/ to js/rulesets/<year>/,
// import it below, add it to RULESETS, and set that year's ruleset in js/years.js.
import { YEAR_CONFIG } from './year.js';
import * as rules2026 from './rulesets/2026/index.js';

const RULESETS = {
  2026: rules2026,
};

const rules = RULESETS[YEAR_CONFIG?.ruleset] ?? rules2026;

export const {
  // Match structure & points
  handicapForDay,
  pointsForDay,
  teeTimeForMatch,
  buildSides,
  computeMatchMinHandicap,
  relativeHandicap,
  holePoolSize,
  lastHoleForCourse,
  betterballNets,
  betterballHammerSuccess,
  computeHolePoints,
  netEagleAwards,
  aggregateEvent,
  // Handicap maths
  strokesReceived,
  netScore,
  pairHandicap,
  splitPoints,
  twoWayPoints,
  threeWayPoints,
  // Win predictor
  TOTAL_HOLES,
  buildPrediction,
  totalHolesCompleted,
} = rules;
