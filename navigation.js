/* ============================================
   FIFA 2026 StadiumIQ — Navigation Module
   navigation.js
   ============================================ */

'use strict';

// ─── Host Cities Data ────────────────────────
const HOST_CITIES = [
  {
    country: 'usa', flag: '🇺🇸', city: 'New York / New Jersey', stadium: 'MetLife Stadium',
    capacity: '82,500', matches: 8, lat: 40.8136, lng: -74.0744,
    tags: ['USA', 'Final Host'],
    transport: 'NJ Transit · Express Bus · Park & Ride',
    highlight: 'Hosting the FIFA 2026 Final on July 19!',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'Los Angeles', stadium: 'SoFi Stadium',
    capacity: '70,240', matches: 7, lat: 33.9534, lng: -118.3390,
    tags: ['USA', 'Semi-Final'],
    transport: 'LAX Connector · LA Metro · Shuttle',
    highlight: 'Largest TV market in North America.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'Dallas / Arlington', stadium: 'AT&T Stadium',
    capacity: '80,000', matches: 6, lat: 32.7480, lng: -97.0930,
    tags: ['USA', 'Quarter-Final'],
    transport: 'TRE Commuter Rail · 125 Charter Buses · Shuttles',
    highlight: 'Home of the iconic retractable roof.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'San Francisco Bay Area', stadium: 'Levi\'s Stadium',
    capacity: '68,500', matches: 5, lat: 37.4033, lng: -121.9694,
    tags: ['USA'],
    transport: 'Caltrain · VTA Light Rail · Shuttle',
    highlight: 'Tech capital hosting the beautiful game.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'Seattle', stadium: 'Lumen Field',
    capacity: '68,740', matches: 5, lat: 47.5952, lng: -122.3316,
    tags: ['USA'],
    transport: 'Link Light Rail · Water Taxi · Shuttle',
    highlight: 'The 12th Man tradition meets the World Cup.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'Miami', stadium: 'Hard Rock Stadium',
    capacity: '64,767', matches: 6, lat: 25.9580, lng: -80.2389,
    tags: ['USA', 'Quarter-Final'],
    transport: 'Metrobus · Tri-Rail · Shuttle',
    highlight: 'Vibrant Latino culture meets FIFA 2026.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'Boston', stadium: 'Gillette Stadium',
    capacity: '65,878', matches: 5, lat: 42.0909, lng: -71.2643,
    tags: ['USA'],
    transport: 'Commuter Rail · Bus · Shuttle from South Station',
    highlight: 'Historic venue in the heart of New England.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'Philadelphia', stadium: 'Lincoln Financial Field',
    capacity: '69,596', matches: 5, lat: 39.9008, lng: -75.1675,
    tags: ['USA'],
    transport: 'SEPTA Broad Street Line · Bus · Shuttle',
    highlight: 'City of Brotherly Love welcomes the world.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'Atlanta', stadium: 'Mercedes-Benz Stadium',
    capacity: '71,000', matches: 5, lat: 33.7553, lng: -84.4006,
    tags: ['USA'],
    transport: 'MARTA Rail · Bus · Shuttle',
    highlight: 'State-of-the-art retractable roof stadium.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'usa', flag: '🇺🇸', city: 'Kansas City', stadium: 'Arrowhead Stadium',
    capacity: '76,416', matches: 5, lat: 39.0489, lng: -94.4839,
    tags: ['USA'],
    transport: 'ConnectKC26 Free Shuttle · RideKC Freedom',
    highlight: 'Free shuttles for all ticket holders!',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'mexico', flag: '🇲🇽', city: 'Mexico City', stadium: 'Estadio Azteca',
    capacity: '83,714', matches: 7, lat: 19.3029, lng: -99.1505,
    tags: ['Mexico', 'Opening Match'],
    transport: 'Metro Line 2 · Tren Ligero · Metrobús',
    highlight: '3rd time hosting a FIFA World Cup — historic!',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'mexico', flag: '🇲🇽', city: 'Guadalajara', stadium: 'Estadio Akron',
    capacity: '49,850', matches: 5, lat: 20.6698, lng: -103.4697,
    tags: ['Mexico'],
    transport: 'Tren Ligero · Bus · Shuttle',
    highlight: 'Mexico\'s second city — passionate fútbol culture.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'mexico', flag: '🇲🇽', city: 'Monterrey', stadium: 'Estadio BBVA',
    capacity: '53,500', matches: 5, lat: 25.6695, lng: -100.3100,
    tags: ['Mexico'],
    transport: 'Metrorrey · Bus · Shuttle',
    highlight: 'Industrial heart of Mexico with world-class stadium.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'canada', flag: '🇨🇦', city: 'Toronto', stadium: 'BMO Field',
    capacity: '30,000', matches: 6, lat: 43.6333, lng: -79.4187,
    tags: ['Canada', 'Semi-Final'],
    transport: 'TTC Streetcar · GO Train · Shuttle',
    highlight: 'Canada\'s largest city makes World Cup debut.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'canada', flag: '🇨🇦', city: 'Vancouver', stadium: 'BC Place',
    capacity: '54,500', matches: 6, lat: 49.2768, lng: -123.1116,
    tags: ['Canada', 'Semi-Final'],
    transport: 'SkyTrain (Stadium–Chinatown) · Seabus · Bus',
    highlight: 'Stunning coastal setting — 3 min walk from transit.',
    mapUrl: 'https://maps.fifa.com/',
  },
  {
    country: 'canada', flag: '🇨🇦', city: 'Edmonton', stadium: 'Commonwealth Stadium',
    capacity: '56,302', matches: 5, lat: 53.5612, lng: -113.5140,
    tags: ['Canada'],
    transport: 'LRT · Bus · Shuttle from downtown',
    highlight: 'Canada\'s northernmost host city — unique experience.',
    mapUrl: 'https://maps.fifa.com/',
  },
];

// ─── Render Cities Grid ───────────────────────
function renderCitiesGrid() {
  const grid = document.getElementById('citiesGrid');
  if (!grid) return;

  // Prevent overwriting elements if already rendered (retains browser translations)
  if (grid.children.length > 0) return;

  grid.innerHTML = HOST_CITIES.map(c => `
    <div class="city-card" onclick="openCityInfo('${c.city}')" role="button" tabindex="0" aria-label="View ${c.city} information">
      <div class="city-card-top">
        <div class="city-flag">${c.flag}</div>
        <div class="city-info">
          <h3>${c.city}</h3>
          <p>${c.stadium}</p>
        </div>
      </div>
      <div class="city-card-body">
        <div class="city-meta">
          ${c.tags.map(t => `<span class="city-tag ${c.country}">${t}</span>`).join('')}
          <span class="city-tag">⚽ ${c.matches} Matches</span>
          <span class="city-tag">🏟️ ${c.capacity}</span>
        </div>
        <p style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;">${c.highlight}</p>
        <p style="font-size:11px;color:var(--text-muted);">🚌 ${c.transport}</p>
        <div style="margin-top:12px;display:flex;gap:8px;">
          <a href="${c.mapUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="font-size:11px;" onclick="event.stopPropagation()">🗺️ FIFA Map</a>
          <button class="btn btn-teal btn-sm" style="font-size:11px;" onclick="event.stopPropagation();askAboutCity('${c.city}')">🤖 AI Guide</button>
        </div>
      </div>
    </div>
  `).join('');
}

// ─── City Info Quick Chat ─────────────────────
function openCityInfo(cityName) {
  const city = HOST_CITIES.find(c => c.city === cityName);
  if (!city) return;
  askAboutCity(cityName);
}

function askAboutCity(cityName) {
  const city = HOST_CITIES.find(c => c.city === cityName);
  if (!city) return;

  if (!state.chatOpen) toggleChat();

  const query = `Tell me about ${cityName} for FIFA 2026`;
  setTimeout(() => {
    const input = document.getElementById('chatInput');
    if (input) input.value = query;

    const response = `📍 **${cityName} — FIFA 2026 Guide**\n\n🏟️ **Stadium:** ${city.stadium} (${city.capacity} capacity)\n⚽ **Matches:** ${city.matches} matches hosted\n🌟 **Highlight:** ${city.highlight}\n\n🚌 **Getting There:**\n${city.transport}\n\n🎫 **Tickets:** Available via FIFA.com\n🗺️ **Navigation:** [FIFA Official Maps](${city.mapUrl})\n\n${city.tags.includes('Final Host') ? '🏆 **FINAL VENUE:** This is where the trophy is lifted on July 19, 2026!' : ''}${city.tags.includes('Semi-Final') ? '⭐ **SEMI-FINAL VENUE:** High-profile matches at this stadium!' : ''}${city.tags.includes('Opening Match') ? '🎉 **OPENING MATCH VENUE:** Tournament begins here on June 11, 2026!' : ''}`;

    addChatMessage(query, 'user');
    const typingId = showTyping();
    setTimeout(() => {
      removeTyping(typingId);
      addChatMessage(response, 'ai');
    }, 800);
  }, 300);
}

// ─── Section Init ─────────────────────────────
function initNavigationSection() {
  renderCitiesGrid();
}
