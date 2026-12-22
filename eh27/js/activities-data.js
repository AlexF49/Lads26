// FBS Tours family-day-out activities: one tile on activities.html and one information
// page (activity.html?id=…) each. Summarised in our own words from each activity's website
// (links below), checked December 2026 — prices and times can change, so check before
// booking. GetYourGuide shows prices in £ for UK visitors; other sites in €.
//
// Fields: name, emoji, tagline (tile subtitle), glance (when / ages / duration / price), about,
// goodToKnow (list), places (name, address, map search, optional note), links, phone, email,
// itinerary (lower-case event titles on itinerary.html that link back to this page).
export const CHECKED = 'December 2026';

export const ACTIVITIES = [
  {
    id: 8,
    name: 'Lads Golf',
    emoji: '🏌️',
    tagline: 'Quinta de Cima · Mon 2 Aug, 08:00 tee off',
    glance: { when: 'Mon 2 Aug · tee off 08:00', duration: 'About 4h20 (18 holes)', price: '€105 pp + €50 per buggy' },
    about:
      'A morning round at Quinta de Cima, the championship course at the Quinta da Ria resort near Tavira, about 35 minutes east of the villa. It’s a Rocky Roquemore design (opened 2002) laid out over open, rolling countryside with olive, carob and almond trees: generous fairways, well-placed bunkers and greens that need a careful approach. A creek winds across several fairways, and the closing stretch of 16, 17 and 18 brings in doglegs, sand and water — the par-5 16th is the hole people talk about.',
    goodToKnow: [
      'Timings: leave the villa at 07:00 (about a 35-minute drive) to check in and warm up on the range before the 08:00 tee off.',
      'Green fee €105 per person. Buggies €50 each (two to a buggy). Club hire to be confirmed — Algarve Golf lists sets at about €29.',
      '18 holes, par 72. 6,586 m off the back tees (course rating 74.4, slope 135); the other tees play 6,147 m, 5,552 m and 5,032 m.',
      'The scorecard’s pace of play is 4 hours 20 minutes for the round.',
      'Practice: a 300 m driving range with grass bays, a putting green by each course, and a 9-hole pitch-and-putt academy.',
      'Clubhouse: the Ria Terrace Restaurant (Portuguese dishes, burgers, salads, pizzas) and a pro shop with Titleist, Callaway, Srixon and FootJoy.',
      'Dress code and handicap rules aren’t on the website — go with normal golf wear (collared shirt, no denim) and ask when confirming the booking.',
    ],
    places: [
      { name: 'Quinta de Cima, Quinta da Ria resort', address: 'Quinta da Ria, 8900-057 Vila Nova de Cacela', map: 'Quinta da Ria Golf, 8900-057 Vila Nova de Cacela, Portugal' },
    ],
    links: [
      { label: 'Quinta de Cima course page', url: 'https://www.quintadaria.com/quinta-de-cima/' },
      { label: 'Course scorecard (PDF)', url: 'https://www.quintadaria.com/wp-content/uploads/2024/12/QdC_score_card_web-cima.pdf' },
    ],
    phone: '+351 281 950 580',
    email: 'reservations@quintadaria.com',
    itinerary: ['golf'],
  },
  {
    id: 9,
    name: 'Waterpark',
    emoji: '🌊',
    tagline: 'Aquashow Park, Quarteira · Wed 4 Aug',
    glance: { when: 'Wed 4 Aug · 10:00–16:00', ages: 'All ages', price: 'Adults €40 · juniors €30' },
    about:
      'Dads and kids’ day at Aquashow Park in Quarteira — named Europe’s Leading Water Park 2026 at the World Travel Awards. Around two dozen rides and pools are all in the ticket: big hitters like the Flash Coaster, Watercoaster, Free Fall, Air Race and Top Swing, slides such as the Twin Space Shuttle and Speed Race, plus a wave pool, lazy river, tropical pool and the Aquakids and Aqualandia areas for younger ones.',
    goodToKnow: [
      'Summer (July–August) prices: Standard ages 11–64 €40; Junior (1 m or taller, up to 10) €30; Senior 65+ €30; under 1 m free. Bring ID for junior tickets.',
      'Open every day 10:00–18:00 in season; the ticket office shuts at 17:00.',
      'Online tickets bought by 31 January 2027 are 20% off, though another page says discounts only apply at the park — check the ticket site.',
      'Some rides have minimum heights (1.00 m to 1.40 m) — check the ride pages before promising anything to the smaller ones.',
      'You can bring your own food and drink. There’s also a restaurant (burgers, hot dogs, salads, ice cream).',
      'Sunbeds and inner tubes are free. Lockers are €5 plus a €5 deposit. Towels are sold in the shop rather than hired, so bring your own.',
      'Free car park (unattended). Babies need swim nappies; no jewellery or glasses on the rides.',
      'Children under 12 must be with a paying adult.',
    ],
    places: [
      { name: 'Aquashow Park', address: 'Volta do Park n.º 1, 8125-313 Quarteira', map: 'Aquashow Park, Volta do Park 1, 8125-313 Quarteira, Portugal' },
    ],
    links: [
      { label: 'Buy tickets', url: 'https://tickets.aquashowpark.com/en/' },
      { label: 'Aquashow Park website', url: 'https://aquashowpark.com/en/home/' },
      { label: 'Rides & attractions', url: 'https://aquashowpark.com/en/waterpark-attractions/' },
    ],
    phone: '+351 289 315 129',
    email: 'reservas@aquashowpark.com',
    itinerary: ['waterpark'],
  },
  {
    id: 10,
    name: 'Spa Day – Ladies',
    emoji: '💆‍♀️',
    tagline: '7 Seven Spa, Hilton Vilamoura · Wed 4 Aug',
    glance: { when: 'Wed 4 Aug · 10:00–16:00', ages: '16+', price: 'On request' },
    about:
      'Ladies’ day at 7 Seven Spa in the Hilton Vilamoura As Cascatas Golf Resort — billed as Portugal’s largest spa. There’s an indoor thermal pool, Turkish baths, saunas, an experience shower and a zen garden, with facials, body scrubs and wraps, signature combined treatments and massages, and complimentary refreshments.',
    goodToKnow: [
      'Open to non-hotel guests, but spa entry costs extra and must be booked in advance — prices aren’t online, so ask the spa when booking.',
      'Any treatment includes access to the thermal circuit (pool, baths, saunas).',
      'Swimming caps are compulsory on the thermal circuit — bring one or buy one at reception.',
      'Arrive 15 minutes before your first treatment and mention any health issues at reception.',
      'Cancel at least 12 hours ahead, or there’s a 50% cancellation / no-show fee.',
      'Over-16s only.',
      'Open 9:45–21:00 on weekdays (9:45–20:00 at weekends), so 10:00–16:00 on the Wednesday is fine.',
    ],
    places: [
      { name: '7 Seven Spa, Hilton Vilamoura As Cascatas', address: 'Rua da Torre d’Água Lote 4.11.1B, 8125-615 Vilamoura', map: 'Hilton Vilamoura As Cascatas Golf Resort & Spa, Vilamoura, Portugal' },
    ],
    links: [
      { label: 'Spa page (Hilton)', url: 'https://www.hilton.com/en/hotels/faohihi-hilton-vilamoura-as-cascatas-golf-resort-and-spa/spa/' },
    ],
    phone: '+351 289 320 950',
    email: 'spa.vilamoura@hilton.com',
    itinerary: ['spa day'],
  },
  {
    id: 1,
    name: 'Mega Arena',
    emoji: '🏃',
    tagline: 'Interactive LED-floor challenge, Faro',
    glance: { ages: '7+', duration: '45 minutes', price: 'From £13 per person' },
    about:
      'A reaction game on a light-up floor: run, change direction and hit the right tiles as each level gets faster. There are 41 levels, so you can race your own best or compete as a group — a short, high-energy hour that works well for mixed ages.',
    goodToKnow: [
      'Brief safety talk first, then you play as a private group.',
      'Wear trainers and comfortable clothes; bring a hair tie.',
      'Not suitable for under-7s, pregnancy, or anyone with heart, breathing or mobility problems.',
      'Run in English or Portuguese.',
      'Free cancellation up to 24 hours before; you can reserve now and pay later.',
      'A new listing, so no reviews yet.',
    ],
    places: [
      { name: 'Neofun – Laser Tag & Run Experience', address: 'R. Francisco Barreto 28 R/C, 8000-344 Faro', map: 'R. Francisco Barreto 28, 8000-344 Faro, Portugal' },
    ],
    links: [{ label: 'Book on GetYourGuide', url: 'https://www.getyourguide.com/en-gb/faro-l1238/faro-mega-arena-run-experience-interactive-challenge-t1503129/' }],
  },
  {
    id: 2,
    name: 'Go Karting',
    emoji: '🏎️',
    tagline: 'Karting Algarve family park, Almancil',
    glance: { ages: '3+ (junior track)', duration: '10-minute sessions', price: '€14–€29.50 per session' },
    about:
      'More of a family park than just a track: a 760 m main circuit for teens and adults, a separate junior circuit for little ones, and extras like mini F1 cars, boats, a trampoline, a rodeo ride and off-road buggies.',
    goodToKnow: [
      'Main circuit: 200cc karts for beginners and teens €18.50; 400cc ProSport karts for experienced drivers €29.50 (10 minutes each).',
      'Junior circuit: 120cc karts €14 for ages 3 to about 11–12 (the site says both); two-seater kart for an adult plus a child €21.',
      'Prices for the mini F1, boats, trampoline, rodeo and buggies aren’t on the website — ask at the desk.',
      'Minimum age or height for the main circuit isn’t stated — worth a quick call before going with younger teens.',
      'Open Tue–Fri 10:00–18:00, Sat–Sun 10:00–19:00; Monday is listed as open but without times.',
    ],
    places: [
      { name: 'Kartódromo de Almancil', address: '8135-022 Almancil', map: '37.092616,-8.048040' },
    ],
    links: [{ label: 'Karting Algarve website', url: 'https://www.kartingalgarve.com/' }],
    phone: '+351 289 399 899',
    email: 'info@kartingalgarve.com',
  },
  {
    id: 3,
    name: 'Mini-golf',
    emoji: '⛳',
    tagline: 'The Yard, Vale do Lobo (or Grasshopper)',
    glance: { ages: 'All ages', duration: 'Your pace', price: 'Not listed' },
    about:
      'The Yard is an open-air beer garden and grill with a mini-golf course — easy to combine with a drink and a bite while the kids play, and it stays open into the evening.',
    goodToKnow: [
      'The Yard is open daily 12:00–midnight (the site also shows “12–15 & 16–20” for Fri–Sun, so check if going at the weekend).',
      'Children are welcome; food is burgers, baps, sharing plates and sweets, plus beers, wines and cocktails.',
      'Walk-ins are fine; booking is recommended for weekends, live sport and event nights — it gets louder then.',
      'Live music Tue, Thu, Fri and Sat, 20:00–21:30.',
      'Mini-golf prices aren’t listed on the website.',
      'Grasshopper Mini Golf (the other suggestion) — its website wasn’t loading when checked and we couldn’t confirm where it is, so check before setting off.',
    ],
    places: [
      { name: 'The Yard', address: 'Vale do Lobo', map: 'The Yard Vale do Lobo' },
    ],
    links: [
      { label: 'The Yard website', url: 'https://yardvdl.pt/' },
      { label: 'Grasshopper Mini Golf website', url: 'https://www.grasshopperminigolf.com/' },
    ],
    phone: '+351 913 394 397',
  },
  {
    id: 4,
    name: 'Caves & Dolphins',
    emoji: '🐬',
    tagline: 'Catamaran trip to the Benagil caves',
    glance: { ages: 'All ages', duration: '2.5–3 hours', price: 'From €29; kids half price' },
    about:
      'A boat trip along the coast past the cliffs and rock arches to the Benagil caves (sea permitting), then out to look for dolphins with a marine biologist on board explaining what you’re seeing. There may be a swim stop if conditions allow.',
    goodToKnow: [
      'Leaves from several marinas — Vilamoura is the closest to us (about 3 hours); Albufeira, Lagos and Portimão are 2.5 hours.',
      'Children 3–10 are half price; under-3s are free but must be included in the booking to get a seat.',
      'Check in 30 minutes before departure.',
      'Dolphins aren’t guaranteed — there’s an optional “Money Back” ticket that refunds you if none are spotted.',
      'Free cancellation up to 12 hours before for groups of 9 or fewer, 24 hours for 10 or more (that’s us).',
      'Children’s life jackets and a toilet on board. You can’t swim or get off inside the caves.',
      'The site mentions both catamarans and RIBs for the caves — confirm which boat you’re on when booking.',
    ],
    places: [
      { name: 'Vilamoura Marina (nearest departure)', address: 'Vilamoura', map: 'Vilamoura Marina' },
    ],
    links: [{ label: 'AlgarExperience website', url: 'https://algarexperience.com/en/experiences/dolphins-and-benagil-caves-catamaran/' }],
    phone: '+351 961 372 609',
    email: 'info@algarexperience.com',
  },
  {
    id: 5,
    name: 'Buggy Tour',
    emoji: '🏜️',
    tagline: 'Off-road buggies near Albufeira',
    glance: { ages: 'Passengers 7+; drivers 18+', duration: '1.5 hours', price: 'From £99 per buggy (2 people)' },
    about:
      'A guided off-road drive through the hills and farmland behind Albufeira, with views of the 12th-century Paderne Castle — a very different side of the Algarve from the beaches. Rated 4.6 from 378 reviews.',
    goodToKnow: [
      'Drivers must be 18+ with a full driving licence (no provisional) and a passport or ID card — no documents, no refund.',
      'A €200 security deposit per buggy, in cash or by card.',
      'Up to 2 per buggy, max 240 kg; at least 2 buggies are needed for the tour to run.',
      'Helmets, goggles, water and insurance included.',
      'No sandals or flip-flops. Reviewers suggest a scarf for the dust, and avoiding the hottest days.',
      'If there are fire-risk restrictions, the tour switches to paved roads.',
      'Free cancellation up to 24 hours before.',
    ],
    places: [
      { name: 'Algarve Riders Tours', address: 'Antigo Stand Toyota 815T, 8200-572 Albufeira', map: 'Algarve Riders Tours, 8200-572 Albufeira, Portugal' },
    ],
    links: [{ label: 'Book on GetYourGuide', url: 'https://www.getyourguide.com/en-gb/algarve-l66/albufeira-off-road-buggy-tour-and-visit-to-paderne-castle-t415432/' }],
  },
  {
    id: 6,
    name: 'Surfing',
    emoji: '🏄',
    tagline: 'AMAR Surfing Academia, Praia de Faro',
    glance: { ages: '6+', duration: '1.5–2 hours', price: 'On request' },
    about:
      'Surf lessons on Faro beach, including a theory session before you get in the water. There’s a family pack so parents and kids can learn together, with soft foam boards and small wetsuits for children.',
    goodToKnow: [
      'Lesson types: group (up to 7 per instructor), semi-private (2–3), private, or the family pack.',
      'Board, wetsuit, leash and instructor included. Bring swimwear, a towel, sun cream and water.',
      'Prices aren’t on the website — message them on WhatsApp for a quote.',
      'Runs daily, weather permitting (updates on their Instagram).',
      'Summer parking at the beach is tight — arrive early.',
      'Instructors speak English among other languages.',
    ],
    places: [
      { name: 'Praia de Faro', address: 'Av. Nascente 130, 8005-520 Faro', map: 'Av. Nascente 130, 8005-520 Faro, Portugal' },
    ],
    links: [
      { label: 'AMAR Surfing website', url: 'https://amarsurfingacademia.netlify.app/' },
      { label: 'WhatsApp for prices', url: 'https://wa.me/351936249582' },
    ],
    phone: '+351 936 249 582',
  },
  {
    id: 7,
    name: 'Horse Riding',
    emoji: '🐎',
    tagline: 'Sunrise or sunset beach ride, Vilamoura',
    glance: { ages: '6+', duration: '1.5 hours', price: 'From £75 per person' },
    about:
      'A guided ride through the pine trees and along the beach at sunrise or sunset. No experience needed — the guide sets the pace to suit the group. Rated 5.0 from 23 reviews, with lots of praise for the guide and the photos he takes.',
    goodToKnow: [
      'Small groups of up to 6, or book it as a private ride.',
      'Minimum age 6; younger children ride on the same horse as a parent.',
      'Bring water and wear comfortable clothes.',
      'Listed as “likely to sell out” — book early.',
      'Free cancellation up to 24 hours before.',
    ],
    places: [
      { name: 'Algarve Lusitano Horses', address: 'Caminho das Ferrarias, 8135-999 Almancil', map: '37.065667,-8.063028' },
    ],
    links: [{ label: 'Book on GetYourGuide', url: 'https://www.getyourguide.com/en-gb/vilamoura-l35927/vilamoura-sunrise-or-sunset-beach-horseback-riding-tour-t1455690/' }],
  },
];
