/* ============================================
   FIFA 2026 StadiumIQ — Transportation Module
   transport.js
   ============================================ */

'use strict';

// ─── Transport Data ──────────────────────────
const TRANSPORT_DATA = {
  usa: [
    {
      city: 'Dallas / Arlington, TX',
      stadium: 'AT&T Stadium',
      modes: [
        { type: 'rail', icon: '🚆', name: 'TRE Commuter Rail', detail: '$3.50 fare. CentrePort/DFW Station → free shuttle. ~25 min from downtown Dallas. Runs every 15 min on match days.', status: 'running' },
        { type: 'bus', icon: '🚌', name: '125 Charter Buses', detail: 'Deployed from Victory Park, Deep Ellum, and Fair Park. Run continuously 3 hours before and 2 hours after match.', status: 'running' },
        { type: 'bus', icon: '🔄', name: 'Stadium Shuttle', detail: 'Free shuttle from CentrePort to stadium gates. Also connects Lots A-F. Overflow "bus bridges" available if rail capacity exceeded.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '30,000 spaces. $45/day. Lots A (ADA), B, C, D, E, F. Pre-book via AT&T Stadium app. Accessible Lot A nearest to Gate C.', status: 'running' },
        { type: 'access', icon: '♿', name: 'Accessible Transport', detail: 'RideKC Freedom On-Demand. Low-floor buses with ramps. Pre-book via FIFA App or call accessibility hotline.', status: 'running' },
      ]
    },
    {
      city: 'New York / New Jersey',
      stadium: 'MetLife Stadium',
      modes: [
        { type: 'rail', icon: '🚆', name: 'NJ Transit Express', detail: 'Direct service from Penn Station to MetLife Stop. 35 min. Service every 10 min from 2 hours pre-match.', status: 'running' },
        { type: 'bus', icon: '🚌', name: 'Express Bus', detail: 'Multiple express routes from Manhattan, Hoboken, and Newark. Route details on NJ Transit FIFA 2026 portal.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '28,000 spaces across 6 lots. $55/day. Accessible Lots P2 and P5. Park-and-ride available from multiple NJ locations.', status: 'running' },
        { type: 'walk', icon: '🚶', name: 'Walk from Transit', detail: 'NJ Transit MetLife Stadium stop is a direct walkway to Gate A. No shuttle needed. ADA pathway maintained.', status: 'running' },
        { type: 'access', icon: '♿', name: 'Accessible Services', detail: 'ADA shuttles from Lot P2. Drop-off at Gate D. Manual wheelchair assistance available at all gates.', status: 'running' },
      ]
    },
    {
      city: 'Los Angeles, CA',
      stadium: 'SoFi Stadium',
      modes: [
        { type: 'rail', icon: '🚇', name: 'LA Metro + Connector', detail: 'LAX Connector → Metro Green Line → Inglewood Station → free shuttle to stadium. ~35 min total from LAX.', status: 'running' },
        { type: 'bus', icon: '🚌', name: 'Fan Shuttle', detail: 'Free shuttles from 6 LA Metro stations on match days. Runs every 8-12 min. Check FIFA App for real-time schedule.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '12,000 spaces. $55/day. Reserve in advance via SoFi App. Accessible Zone H: 410 ADA spaces near Gate 1.', status: 'running' },
        { type: 'walk', icon: '🚗', name: 'Rideshare', detail: 'Uber/Lyft designated drop-off at Gate 1 (West). Expect surge pricing. Allow 45 min from downtown LA.', status: 'running' },
        { type: 'access', icon: '♿', name: 'Accessible Services', detail: 'All 8 gates accessible. ADA spaces Zone H. Disability services center at Gate 4. Call SoFi ADA hotline to pre-arrange.', status: 'running' },
      ]
    },
    {
      city: 'Kansas City, MO',
      stadium: 'Arrowhead Stadium',
      modes: [
        { type: 'bus', icon: '🆓', name: 'ConnectKC26 (FREE!)', detail: 'FREE shuttle for all ticket holders! Downtown KC → Arrowhead. Every 8 min on match days. ~15 min ride.', status: 'running' },
        { type: 'rail', icon: '✈️', name: 'Airport Link', detail: 'KCI Airport → Kansas City Streetcar → Downtown → ConnectKC26 shuttle. Total ~45 min. Regional passes available.', status: 'running' },
        { type: 'bus', icon: '🎫', name: 'Regional Transit Pass', detail: 'Unlimited rides to fan zones, stadiums, and attractions. Available at KCI, Union Station, and online.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '25,000 spaces. $35-$50/day. Gate A (Blue Lot): ADA accessible. Pre-book required for accessible spaces.', status: 'running' },
        { type: 'access', icon: '♿', name: 'RideKC Freedom On-Demand', detail: 'Accessible door-to-door transport. Pre-book 24h in advance via RideKC app or phone. Serves entire metro area.', status: 'running' },
      ]
    },
    {
      city: 'Miami, FL',
      stadium: 'Hard Rock Stadium',
      modes: [
        { type: 'bus', icon: '🚌', name: 'Metrobus Express', detail: 'Express routes from Brickell, Downtown Miami, and Wynwood. Route 7 direct to stadium. ~45 min from downtown.', status: 'running' },
        { type: 'rail', icon: '🚆', name: 'Tri-Rail', detail: 'Regional rail to Hialeah Market Station, then shuttle. Runs from West Palm Beach, Fort Lauderdale, Miami.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '30,000 spaces. $40/day. Accessible Yellow Lot: ADA spaces adjacent to Gate H. First-come basis day-of.', status: 'delayed' },
        { type: 'walk', icon: '🚗', name: 'Rideshare', detail: 'Uber/Lyft: Zone 4 designated drop-off. Expect 25+ min waits post-match. Split ride recommended for groups.', status: 'running' },
        { type: 'access', icon: '♿', name: 'Accessible Shuttle', detail: 'Free accessible shuttle from Dolphin Mall and Miami Gardens Park & Ride. Ramp-equipped. No pre-booking needed.', status: 'running' },
      ]
    },
  ],
  mexico: [
    {
      city: 'Mexico City',
      stadium: 'Estadio Azteca',
      modes: [
        { type: 'rail', icon: '🚇', name: 'Metro + Tren Ligero', detail: 'Metro Line 2 (Taxqueña) → Tren Ligero → Estadio Azteca station. Direct. ~40 min from Zócalo. Highly recommended.', status: 'running' },
        { type: 'bus', icon: '🚌', name: 'Metrobús Line 1', detail: 'Several Metrobús routes connect to nearby Estadio Azteca area. Check CDMX transport app for FIFA schedule.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '15,000 spaces. MXN 180-250/day. Accessible North Lot. High congestion expected — public transit strongly recommended.', status: 'running' },
        { type: 'access', icon: '♿', name: 'Accessible Services', detail: 'Gate Norte accessible entrance with ramps. Elevator access to all levels. Complimentary golf cart transport within stadium.',  status: 'running' },
      ]
    },
    {
      city: 'Guadalajara',
      stadium: 'Estadio Akron',
      modes: [
        { type: 'rail', icon: '🚇', name: 'Tren Ligero', detail: 'Tren Ligero Line 1 to Estadio Jalisco, then shuttle. ~35 min from historic center.', status: 'running' },
        { type: 'bus', icon: '🚌', name: 'FIFA Shuttle', detail: 'Dedicated shuttles from Guadalajara city center and main hotels. Free for ticket holders on match days.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '10,000 spaces. MXN 150/day. ADA spaces available at Gate Sur. Traffic control active 4 hours pre-match.', status: 'running' },
        { type: 'access', icon: '♿', name: 'Accessible Services', detail: 'Modern stadium with full ADA compliance. All gates accessible. Accessible viewing platform with premium sightlines.', status: 'running' },
      ]
    },
    {
      city: 'Monterrey',
      stadium: 'Estadio BBVA',
      modes: [
        { type: 'rail', icon: '🚇', name: 'Metrorrey', detail: 'Metro Line 1 + 2. Transfer at Cuauhtémoc → shuttle to stadium. ~30 min from downtown Monterrey.', status: 'running' },
        { type: 'bus', icon: '🚌', name: 'FIFA Express Bus', detail: 'From Macroplaza and main city hubs. Free for ticket holders. Runs every 10 min pre/post match.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '12,000 spaces. MXN 200/day. Accessible Lot East near Gate Oriente. Advance booking recommended.', status: 'running' },
      ]
    },
  ],
  canada: [
    {
      city: 'Toronto, ON',
      stadium: 'BMO Field',
      modes: [
        { type: 'rail', icon: '🚋', name: 'TTC Streetcar 509/511', detail: 'Streetcar from Union Station to Exhibition Place. 10 min ride. Runs every 4 min on match days.', status: 'running' },
        { type: 'rail', icon: '🚆', name: 'GO Train', detail: 'Exhibition GO Station adjacent to BMO Field. Service from Mississauga, Hamilton, Oakville, and beyond.', status: 'running' },
        { type: 'bus', icon: '🚌', name: 'Fan Shuttle', detail: 'Shuttles from major downtown hotels and Union Station. Free for ticket holders. Check FIFA App for pickup points.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: 'Exhibition Place parking: 7,000 spaces. CAD $35-$50/day. Accessible spaces Zone P1 near South entrance.', status: 'running' },
        { type: 'access', icon: '♿', name: 'Wheel-Trans', detail: 'Toronto Wheel-Trans accessible service. Book 1 day in advance. Complements TTC accessible Streetcar services.', status: 'running' },
      ]
    },
    {
      city: 'Vancouver, BC',
      stadium: 'BC Place',
      modes: [
        { type: 'rail', icon: '🚇', name: 'SkyTrain (Expo/Mill)', detail: 'Stadium–Chinatown Station, 3-min walk to BC Place. Expo + Millennium lines. Best option — no parking needed.', status: 'running' },
        { type: 'bus', icon: '🚢', name: 'SeaBus + Transit', detail: 'SeaBus from North Vancouver to Waterfront, then SkyTrain. Scenic option. ~30 min total.', status: 'running' },
        { type: 'bus', icon: '🚌', name: 'TransLink Bus', detail: 'Multiple routes serve Stadium–Chinatown area. Day passes available. Free Zone 1 fares for ticket holders (FIFA special).', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: 'Limited: 1,200 spaces nearby. CAD $40/day. Accessible Level 1 spaces. Public transit STRONGLY recommended.', status: 'delayed' },
        { type: 'access', icon: '♿', name: 'Accessible Services', detail: 'All BC Place entrances accessible. Custom Lift service to all levels. Accessible viewing areas in each section.', status: 'running' },
      ]
    },
    {
      city: 'Edmonton, AB',
      stadium: 'Commonwealth Stadium',
      modes: [
        { type: 'rail', icon: '🚇', name: 'LRT (Metro Line)', detail: 'Government/Stadium LRT stop adjacent to Commonwealth Stadium. ~20 min from downtown Edmonton.', status: 'running' },
        { type: 'bus', icon: '🚌', name: 'ETS Match Day Bus', detail: 'Extended routes on match days. Free service from select Park & Ride locations for FIFA ticket holders.', status: 'running' },
        { type: 'car', icon: '🅿️', name: 'Parking', detail: '15,000 spaces. CAD $30/day. Accessible Gate 3 parking area. Traffic marshals guide flow pre and post match.', status: 'running' },
        { type: 'access', icon: '♿', name: 'DATS (Disabled Transit)', detail: 'Disabled Adult Transit Service. Pre-book 24–72h ahead. Serves all of Edmonton. Integration with stadium accessible entry.', status: 'running' },
      ]
    },
  ],
};

let activeTransportTab = 'usa';

// ─── Render Transport Cards ───────────────────
function renderTransportCards() {
  const container = document.getElementById('transportCards');
  if (!container) return;

  // Prevent overwriting if already rendered (retains browser translations)
  if (container.children.length > 0) return;

  let html = '';
  const countries = ['usa', 'mexico', 'canada'];

  countries.forEach(country => {
    const cities = TRANSPORT_DATA[country] || [];
    const countryFlag = country === 'usa' ? '🇺🇸' : country === 'mexico' ? '🇲🇽' : '🇨🇦';
    const isDefault = country === activeTransportTab;

    html += `
      <div class="country-transport-wrap" id="transport-wrap-${country}" style="display: ${isDefault ? 'block' : 'none'};">
        ${cities.map(city => `
          <div style="margin-bottom:24px;">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
              <div style="font-size:24px;">${countryFlag}</div>
              <div>
                <div style="font-family:'Outfit',sans-serif;font-size:17px;font-weight:800;color:var(--text-primary);">${city.city}</div>
                <div style="font-size:13px;color:var(--text-secondary);">🏟️ ${city.stadium}</div>
              </div>
            </div>
            <div class="grid-3">
              ${city.modes.map(m => `
                <div class="transport-card">
                  <div class="transport-type">
                    <div class="transport-icon ${m.type}">${m.icon}</div>
                    <div class="transport-name">${m.name}</div>
                  </div>
                  <p class="transport-detail">${m.detail}</p>
                  <div class="transport-status ${m.status}">
                    ${m.status === 'running' ? '🟢 Operational' : m.status === 'delayed' ? '🟡 Minor Delays' : '🔴 Closed'}
                  </div>
                </div>
              `).join('')}
            </div>
            ${cities.indexOf(city) < cities.length - 1 ? '<div class="divider"></div>' : ''}
          </div>
        `).join('')}
      </div>
    `;
  });

  container.innerHTML = html;
}

// ─── Tab Switch ───────────────────────────────
function switchTransportTab(country) {
  activeTransportTab = country;
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById(`tab-${country}`)?.classList.add('active');

  // Toggle visibility of the wrappers (keeps translations intact!)
  document.querySelectorAll('.country-transport-wrap').forEach(el => {
    el.style.display = el.id === `transport-wrap-${country}` ? 'block' : 'none';
  });
}

// ─── Section Init ─────────────────────────────
function initTransportSection() {
  renderTransportCards();
}

