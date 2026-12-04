// EH27 music: one Spotify playlist per day of the trip, Saturday to Friday.
// To add a playlist, paste its Spotify link into `spotify` below and redeploy — the tile
// then opens it; until then it shows "Playlist coming soon".
const PLAYLISTS = [
  { day: 'Saturday', date: '31 July', spotify: null },
  { day: 'Sunday', date: '1 August', spotify: null },
  { day: 'Monday', date: '2 August', spotify: null },
  { day: 'Tuesday', date: '3 August', spotify: null },
  { day: 'Wednesday', date: '4 August', spotify: null },
  { day: 'Thursday', date: '5 August', spotify: null },
  { day: 'Friday', date: '6 August', spotify: null },
];

const tilesEl = document.getElementById('music-tiles');

tilesEl.innerHTML = PLAYLISTS.map(({ day, date, spotify }) => {
  const inner = `
    <span class="tile__emoji">🎧</span>
    <span class="tile__label">${day}</span>
    <span class="tile__subtitle">${date}${spotify ? '' : ' · Playlist coming soon'}</span>`;
  return spotify
    ? `<a class="tile tile--large" href="${spotify}" target="_blank" rel="noopener">${inner}</a>`
    : `<div class="tile tile--large tile--disabled">${inner}</div>`;
}).join('');
