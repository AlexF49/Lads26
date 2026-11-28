// Every Lads year the site knows about. One codebase serves them all: vercel.json maps
// /2027/home.html onto the shared home.html, and js/year.js reads the year from the URL.
//
//   ruleset  — which folder under js/rulesets/ scores this year. A year shares an older
//              year's ruleset until its scoring needs to differ; then copy that folder to
//              js/rulesets/<year>/, register it in js/ruleset.js and point the year at it.
//              Older years keep scoring exactly as they did.
//   ready    — false hides the year behind a "Coming soon" tile on the splash page, and
//              sends anyone who types its URL back to the splash page.
//   subtitle — shown under the year on the splash page.
//
// Adding 2028: add a row here, then set up its data (see sql/).
export const YEARS = {
  2026: { ruleset: '2026', ready: true, subtitle: 'Quinta do Lago' },
  2027: { ruleset: '2026', ready: true, subtitle: 'Set up from 2026' },
};
