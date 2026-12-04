// FSB Tours music: one Spotify playlist per day of the trip, Saturday to Friday.
// To add a playlist, paste its Spotify link into `spotify` below and redeploy — the tile
// then opens it; until then it shows "Playlist coming soon".
const PLAYLISTS = [
  { day: 'Saturday', date: '31 July', spotify: 'https://open.spotify.com/playlist/3JYIL8KqpL6Bagt8I6Zx6I' },
  { day: 'Sunday', date: '1 August', spotify: 'https://open.spotify.com/playlist/29qdaQlSLvIqg9uskg0RAj' },
  { day: 'Monday', date: '2 August', spotify: 'https://open.spotify.com/playlist/0tWxUWOOJwcKRxkrb99ZR8' },
  { day: 'Tuesday', date: '3 August', spotify: 'https://open.spotify.com/playlist/3GoAG3MsVyOvTySrE7pOZW' },
  { day: 'Wednesday', date: '4 August', spotify: 'https://open.spotify.com/playlist/4GPyxsMk86vZCB4nLb0fsg' },
  { day: 'Thursday', date: '5 August', spotify: 'https://open.spotify.com/playlist/1BZLGDV4IZy40wvd26QVkr' },
  { day: 'Friday', date: '6 August', spotify: 'https://open.spotify.com/playlist/5VBEa2RePVJoXwh2b84z4E' },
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
