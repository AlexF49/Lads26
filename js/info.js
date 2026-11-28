import { storageKey } from './year.js';
const STORAGE_KEY = storageKey('player_id');

const transfersTabEl = document.getElementById('transfers-tab');
const restaurantsTabEl = document.getElementById('restaurants-tab');
const hotelTabEl = document.getElementById('hotel-tab');

function card(title, items) {
  return `
    <div class="rules-card">
      <h2 class="rules-card__title">${title}</h2>
      <ul class="rules-list">${items.map((i) => `<li>${i}</li>`).join('')}</ul>
    </div>`;
}

function render() {
  transfersTabEl.innerHTML = card('Airport Transfers', [
    '<strong>10 Sep 2026 &middot; 14:25 pickup</strong><br />2 people &middot; Flight BA512 &middot; transfer to the Magnolia Hotel',
    '<strong>11 Sep 2026 &middot; 11:10am pickup</strong><br />7 people &middot; Flights BA8481 &amp; BA2660 &middot; transfer to Quinta do Lago North',
    '<strong>13 Sep 2026 &middot; 16:15 pickup</strong><br />9 people &middot; Flight BA2663 &middot; at Laranjal for the 18:55pm flight',
  ]);

  restaurantsTabEl.innerHTML = `
    <div class="rules-card">
      <h2 class="rules-card__title">Itinerary</h2>
      <h3 class="rules-card__subtitle">Friday 11th September</h3>
      <ul class="rules-list">
        <li>8:00pm &mdash; Transfer from Quinta Golf back to the hotel</li>
        <li>8:30pm &mdash; Dinner at <a href="https://www.cabanasass.com/" target="_blank" rel="noopener">Cabana Sass</a></li>
      </ul>
      <h3 class="rules-card__subtitle">Saturday 12th September</h3>
      <ul class="rules-list">
        <li>8:30am &mdash; Pick-up at Hotel for Quinta South</li>
        <li>2:50pm &mdash; Transfer from Quinta Golf back to the hotel</li>
        <li>3:00pm &mdash; Pool time or Shack time depending on vote</li>
        <li>5:30pm &mdash; Dinner at <a href="https://restaurante2passos.com/" target="_blank" rel="noopener">2 Passos</a></li>
        <li>8:00pm &mdash; Saturday Night Ballbag, <a href="https://restaurante2passos.com/" target="_blank" rel="noopener">2 Passos</a> Bar Area</li>
      </ul>
      <h3 class="rules-card__subtitle">Sunday 13th September</h3>
      <ul class="rules-list">
        <li>7:55am &mdash; Pick-up at hotel for Laranjal</li>
      </ul>
    </div>`;

  hotelTabEl.innerHTML = `
    <div class="rules-card">
      <h2 class="rules-card__title">The Magnolia Hotel &ndash; Quinta do Lago</h2>
      <ul class="rules-list">
        <li>Estr. da Quinta do Lago, 8135-106 Almancil, Portugal</li>
        <li><a href="tel:+351289005300">+351 289 005 300</a></li>
      </ul>
      <h3 class="rules-card__subtitle">Room Listing</h3>
      <ul class="rules-list">
        <li>Alex Forrest &amp; Alex Robinson</li>
        <li>James Kibbey &amp; Nick Bourne</li>
        <li>Andrew Conway &amp; Ben Brown</li>
        <li>Jamie March &amp; James Pilling</li>
        <li>Paul Cooper</li>
      </ul>
    </div>`;
}

function init() {
  if (!localStorage.getItem(STORAGE_KEY)) {
    window.location.href = 'start.html';
    return;
  }

  render();

  document.querySelectorAll('.lb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.lb-tab').forEach((b) => b.classList.remove('lb-tab--active'));
      btn.classList.add('lb-tab--active');
      const tab = btn.dataset.tab;
      transfersTabEl.hidden = tab !== 'transfers';
      restaurantsTabEl.hidden = tab !== 'restaurants';
      hotelTabEl.hidden = tab !== 'hotel';
    });
  });
}

init();
