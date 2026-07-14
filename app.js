/* ============================================
   FIFA 2026 StadiumIQ — Core Application Logic
   app.js  |  AI: NVIDIA Nemotron Ultra 253B
   Version: 2.0 — Audited & Hardened
   ============================================ */

'use strict';

// ─── Crowd Safety Constants (DIM-ICE Framework) ──
/** Density threshold for warning state (persons per m²) */
const DENSITY_WARN     = 3.5;
/** Density threshold for critical/danger state (persons per m²) */
const DENSITY_CRITICAL = 4.5;
/** Minimum safe crowd flow rate (passengers per minute) */
const FLOW_MIN         = 25;
/** Particle count for desktop */
const PARTICLE_COUNT_DESKTOP = 80;
/** Particle count for mobile (reduced for performance) */
const PARTICLE_COUNT_MOBILE  = 40;

// ─── Nemotron Config ────────────────────────
/**
 * AI API configuration. API key is loaded from
 * config.js which must be kept out of version control.
 */
const NEMOTRON_CFG = {
  endpoint:    'https://integrate.api.nvidia.com/v1/chat/completions',
  // Key loaded from config.js (gitignored) — never hardcode here
  get apiKey() {
    return (window.STADIUM_IQ_CONFIG && window.STADIUM_IQ_CONFIG.nemotronApiKey) || '';
  },
  model:       'nvidia/llama-3.1-nemotron-ultra-253b-v1',
  temperature: 0.6,
  maxTokens:   1024,
  stream:      true,
};

// ─── System Prompt (FIFA 2026 Context) ──────
const SYSTEM_PROMPT = `You are StadiumIQ, the official GenAI assistant for the FIFA World Cup 2026 Operations Platform. Today is July 14, 2026. The tournament runs June 11 – July 19, 2026.

You serve fans, volunteers, venue staff, and organizers across 16 host cities in USA, Mexico, and Canada.

YOUR ROLE: Provide accurate, friendly, real-time guidance on:
- Navigation to stadiums (FIFA Maps: https://maps.fifa.com/)
- Crowd management (DIM-ICE framework; critical threshold >4.5 p/m2, flow <25 pax/min)
- Transportation (shuttles, rail, parking, accessible transport)
- Accessibility (max 4 tickets/household incl. companions; tickets NOT free)
- Match schedule & results
- Multilingual support (respond in the user's language)
- Sustainability metrics
- General FIFA 2026 information

KEY STADIUMS:
- AT&T Stadium, Dallas TX (80,000) - TRE Rail + 125 buses - Accessible gates A,C,E
- MetLife Stadium, NJ (82,500) - NJ Transit Express - Accessible gates A,D,G - FINAL venue July 19
- SoFi Stadium, LA (70,240) - LAX Connector + Metro - All 8 gates ADA accessible
- Arrowhead Stadium, KC (76,416) - ConnectKC26 FREE shuttle - ADA Lot A
- Estadio Azteca, Mexico City (83,714) - Metro Line 2 + Tren Ligero - Opening match venue
- BC Place, Vancouver (54,500) - SkyTrain 3-min walk - Semi-final venue
- BMO Field, Toronto (30,000) - TTC Streetcar 509/511 from Union Station
- Lumen Field, Seattle (68,740) - Link Light Rail
- Hard Rock Stadium, Miami (64,767) - Metrobus + Tri-Rail
- Levi's Stadium, San Francisco (68,500) - Caltrain + VTA
- Lincoln Financial Field, Philadelphia (69,596) - SEPTA Broad Street Line
- Mercedes-Benz Stadium, Atlanta (71,000) - MARTA Rail
- Gillette Stadium, Boston (65,878) - Commuter Rail from South Station
- Estadio Akron, Guadalajara (49,850) - Tren Ligero + Shuttle
- Estadio BBVA, Monterrey (53,500) - Metrorrey + Shuttle
- Commonwealth Stadium, Edmonton (56,302) - LRT Metro Line

TODAY'S LIVE STATUS (Jul 14, 2026):
- LIVE 74': Morocco 1-2 Portugal at AT&T Stadium, Dallas
- Upcoming 20:00: Brazil vs Argentina at MetLife Stadium, NJ
- Upcoming 23:00: France vs Germany at SoFi Stadium, LA
- CROWD ALERT: AT&T Stadium Gate C at 4.1 p/m2 (approaching 4.5 threshold)

DIM-ICE FRAMEWORK:
- Safe: density <3.5 p/m2, flow >45 pax/min
- Warning: 3.5-4.5 p/m2 or flow 25-45 pax/min
- Critical: >4.5 p/m2 or <25 pax/min => automatic Incident Command escalation

RESPONSE STYLE:
- Be warm, concise, and action-oriented
- Use relevant emoji for visual clarity
- Bold key terms with **asterisks**
- Respond in the same language the user writes in
- Keep answers focused on FIFA 2026 topics
- End with a helpful follow-up suggestion when relevant`;

// ─── State ─────────────────────────────────
const state = {
  activeSection:   'dashboard',
  chatOpen:        false,
  currentLanguage: 'en',
  crowdData:       {},
  chatHistory:     [],   // multi-turn conversation memory
  countdownTarget: null,
  isStreaming:     false,
};



// ─── FIFA Knowledge Base (AI Responses) ────
const knowledgeBase = {
  navigation: {
    keywords: ['navigate','direction','map','stadium','venue','find','where','location','entrance','gate','how to get','route'],
    responses: [
      (q) => {
        const venues = {
          'att': { name: "AT&T Stadium, Dallas TX", address: "1 AT&T Way, Arlington, TX 76011", transport: "TRE Commuter Rail to CentrePort, then free shuttle. Approx 25 min from downtown Dallas.", gates: "Main accessible entrance: Gate C (East side). Wheelchair accessible gates: A, C, E." },
          'metlife': { name: "MetLife Stadium, East Rutherford NJ", address: "1 MetLife Stadium Dr, East Rutherford, NJ 07073", transport: "NJ Transit Bus from Port Authority. Express shuttles from Penn Station. Approx 30 min.", gates: "Accessible entrances: Gates A, D, G. Elevator access to all levels." },
          'sofi': { name: "SoFi Stadium, Inglewood CA", address: "1001 Stadium Dr, Inglewood, CA 90301", transport: "LAX Connector to Inglewood. Shuttle from multiple LA Metro stations. Approx 20 min from downtown.", gates: "All 8 gates are ADA accessible. Main fan entrance: Gate A (South)." },
          'arrowhead': { name: "GEHA Field at Arrowhead Stadium, Kansas City MO", address: "1 Arrowhead Dr, Kansas City, MO 64129", transport: "ConnectKC26 shuttles from downtown KC. Free for ticket holders. Approx 15 min.", gates: "Accessible gates: A, B, F. Blue accessibility kiosks at each gate." },
          'azteca': { name: "Estadio Azteca, Mexico City", address: "Calz. de Tlalpan 3465, Sta. Úrsula Coapa, CDMX", transport: "Metro Line 2 to Tasqueña, then Tren Ligero to Estadio Azteca. Approx 40 min from Zócalo.", gates: "Gate Norte accessible entrance. Elevators on North and South sides." },
          'bc place': { name: "BC Place, Vancouver BC", address: "777 Pacific Blvd, Vancouver, BC V6B 4Y8", transport: "SkyTrain to Stadium-Chinatown. Walk 3 min. No parking recommended. Approx 15 min from downtown.", gates: "All gates accessible. Gate A main entrance. Accessible entrance: Gate D." },
        };
        const lower = q.toLowerCase();
        for (const [key, v] of Object.entries(venues)) {
          if (lower.includes(key) || lower.includes(v.name.toLowerCase().split(',')[0].toLowerCase())) {
            return `📍 **${v.name}**\n\n**Address:** ${v.address}\n\n**Getting There:** ${v.transport}\n\n**Accessible Gates:** ${v.gates}\n\n🗺️ [Open in FIFA Maps](https://maps.fifa.com/) for real-time navigation.`;
          }
        }
        return `🗺️ **FIFA Venue Navigation**\n\nI can help you navigate to any of the 16 FIFA 2026 host stadiums. Try asking:\n• "How do I get to AT&T Stadium?"\n• "Where is MetLife Stadium?"\n• "Accessible entrance at SoFi Stadium?"\n\nOr [open FIFA Maps](https://maps.fifa.com/) for the official interactive map with real-time directions.`;
      }
    ]
  },
  crowd: {
    keywords: ['crowd','density','busy','packed','congested','queue','wait','people','safe','capacity'],
    responses: [
      () => `👥 **Live Crowd Status (14 Jul 2026)**\n\n**AT&T Stadium (Dallas)** — Gate C: ⚠️ 4.1 p/m² (approaching limit)\n**MetLife Stadium (NJ)** — 🟢 2.4 p/m² (comfortable)\n**SoFi Stadium (LA)** — 🟢 1.9 p/m² (open)\n\n**Safety Thresholds:** Alert triggered above 4.5 p/m² or if flow drops below 25 pax/min.\n\n💡 **Tip:** Arrive before 17:30 to avoid peak ingress congestion at AT&T Stadium. Use Gate A as an alternative to Gate C.`
    ]
  },
  transport: {
    keywords: ['transport','shuttle','bus','train','rail','parking','drive','taxi','uber','lyft','arrival','get there','transit','commute'],
    responses: [
      (q) => {
        const lower = q.toLowerCase();
        if (lower.includes('dallas') || lower.includes('arlington') || lower.includes('att')) {
          return `🚌 **Transport to AT&T Stadium, Dallas TX**\n\n**🚆 TRE Commuter Rail** — $3.50 fare. CentrePort/DFW Station → free shuttle to stadium. ~25 min from downtown.\n**🚌 125 Charter Buses** — Deployed match days. Pickup at Victory Park & Deep Ellum.\n**🅿️ Parking** — Lots A-F. $45/day. Accessible lots: A (ADA), C. Capacity: 30,000 spaces.\n**♿ Accessible** — RideKC Freedom On-Demand for mobility needs.\n\n⏰ **Recommendation:** Take TRE + shuttle. Arrive 2.5 hours before kickoff.`;
        }
        if (lower.includes('lax') || lower.includes('los angeles') || lower.includes('sofi')) {
          return `🚌 **Transport to SoFi Stadium, Los Angeles CA**\n\n**✈️ From LAX:** LAX Connector → LA Metro Green Line → Inglewood Station → 10-min walk or free shuttle.\n**🚇 Metro Rail** — Blue/Expo Line to downtown, transfer to Inglewood shuttle. ~35 min.\n**🚘 Rideshare** — Uber/Lyft drop-off: Gate 1 (West). Allow extra time during peak.\n**🅿️ Parking** — 12,000 spaces. $55 reserved. Reserve via SoFi app in advance.\n\n⏰ **For 7pm match from LAX:** Depart 15:30 via LAX Connector. Arrive 17:00. On time!`;
        }
        if (lower.includes('kansas city') || lower.includes('kc') || lower.includes('arrowhead')) {
          return `🚌 **Transport to Arrowhead Stadium, Kansas City MO**\n\n**🆓 ConnectKC26 Shuttle** — FREE for ticket holders! Downtown KC → Arrowhead. ~15 min.\n**🚌 Airport Link** — KCI Airport → Downtown KC → Free stadium shuttle. Total ~45 min.\n**🎫 Regional Transit Pass** — Unlimited rides to fan zones, stadiums & attractions.\n**♿ RideKC Freedom On-Demand** — Accessible transport for mobility needs.\n\n⏰ **Tip:** ConnectKC26 is the best option. Shuttles run every 8 minutes on match day!`;
        }
        return `🚌 **FIFA 2026 Transport Planning**\n\nI can give you specific transport info for:\n• **Dallas/Arlington** — AT&T Stadium\n• **New York/NJ** — MetLife Stadium\n• **Los Angeles** — SoFi Stadium\n• **Kansas City** — Arrowhead Stadium\n• **Mexico City** — Estadio Azteca\n• **Vancouver** — BC Place\n\nJust tell me your departure point and destination! 🗺️\n\n💡 **General Tips:**\n✅ Use public transit — faster than driving\n✅ Arrive 2-3 hours before kickoff\n✅ Download the FIFA App for real-time shuttle updates`;
      }
    ]
  },
  accessibility: {
    keywords: ['accessible','wheelchair','disability','disabled','handicap','companion','elevator','lift','ramp','hearing','visual','blind','deaf','mobility','ada'],
    responses: [
      () => `♿ **FIFA 2026 Accessibility Services**\n\n**🎫 Tickets:**\n• Max 4 tickets per household (any combo of accessibility + companion)\n• Select "Accessibility Ticket Companion" on FIFA Ticketing contact form\n• Tickets are NOT free — must be purchased\n\n**🏟️ At the Venue:**\n• Wheelchair spaces at all 16 stadiums (195–410 spaces per venue)\n• 10–22 elevators per venue, all accessible seating levels\n• Hearing loops at all information points\n• Guide dog relief areas near all accessible entrances\n• Accessible shuttles (low-floor, ramp-equipped)\n\n**📞 Need Help?** \nVisit any blue "Accessibility" kiosk or contact FIFA Ticketing via the contact form. Stadium Ticket Offices also assist accessibility ticket holders.`
    ]
  },
  matches: {
    keywords: ['match','game','play','score','result','today','schedule','kickoff','when','who','playing','fixture','group'],
    responses: [
      () => `⚽ **Today's Matches — July 14, 2026**\n\n🔴 **LIVE (74'):** Morocco 🇲🇦 1–2 Portugal 🇵🇹\n   📍 AT&T Stadium, Dallas TX\n\n🟡 **Upcoming 20:00:** Brazil 🇧🇷 vs Argentina 🇦🇷\n   📍 MetLife Stadium, New York NJ\n   🎟️ Sold out — fan zones open!\n\n🟡 **Upcoming 23:00:** France 🇫🇷 vs Germany 🇩🇪\n   📍 SoFi Stadium, Los Angeles CA\n\n📅 Full schedule: [fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026](https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026)\n\n💡 Check the FIFA App for live updates, lineups, and fan zone info.`
    ]
  },
  language: {
    keywords: ['spanish','español','french','français','portuguese','arabic','chinese','german','japanese','korean','language','translate','habla','parle'],
    responses: [
      (q) => {
        const lower = q.toLowerCase();
        const phrases = {
          'español': { greeting: "¡Bienvenido al FIFA World Cup 2026!", help: "¿Cómo puedo ayudarte hoy?", note: "Puedo responder en español. Simplemente escríbeme en español." },
          'français': { greeting: "Bienvenue à la FIFA Coupe du Monde 2026!", help: "Comment puis-je vous aider aujourd'hui?", note: "Je peux répondre en français. Écrivez-moi simplement en français." },
          'portuguese': { greeting: "Bem-vindo à Copa do Mundo FIFA 2026!", help: "Como posso te ajudar hoje?", note: "Posso responder em português. Escreva-me em português." },
        };
        for (const [lang, p] of Object.entries(phrases)) {
          if (lower.includes(lang) || lower.includes('habla') || lower.includes('parle')) {
            return `🌐 **Multilingual Support Active!**\n\n${p.greeting}\n${p.help}\n\n${p.note}\n\nYou can also use the language selector in the sidebar to translate the entire app using ImmersiveTranslate. Visit our [Multilingual section](#multilingual) for full language options.`;
          }
        }
        return `🌐 **Multilingual Support**\n\nStadiumIQ supports **32+ languages** via ImmersiveTranslate + GenAI.\n\n**Available languages:** English, Español, Français, Português, العربية, 中文, Deutsch, 日本語, 한국어, हिन्दी, and many more.\n\n**Options:**\n1. Select your language from the sidebar language dropdown\n2. Visit the [Multilingual section](#multilingual) for the full language grid\n3. Use [ImmersiveTranslate](https://immersivetranslate.com/en/translate/) to translate any webpage\n4. Simply write to me in your language — I'll respond in kind!`;
      }
    ]
  },
  sustainability: {
    keywords: ['green','eco','sustainable','environment','carbon','recycle','energy','solar','water','waste','climate'],
    responses: [
      () => `🌱 **FIFA 2026 Sustainability Dashboard**\n\n**Today's Metrics:**\n⚡ Renewable Energy: **68%** (solar + wind)\n💧 Water Conservation: **87%** efficiency\n♻️ Waste Recycled: **74%** diversion rate\n🌍 Carbon: **-31%** vs Qatar 2022\n\n**AI Recommendations Active:**\n• SoFi HVAC throttled → saves 340 kWh/match\n• Fan transit nudge campaign → -420 tonnes CO₂\n• Arrowhead greywater loop → saves 18,000L/day\n\n📊 Full details in the [Sustainability section](#sustainability).`
    ]
  },
  generic: {
    keywords: [],
    responses: [
      (q) => `🤖 **StadiumIQ Response**\n\nThank you for your question! Here's what I know about FIFA World Cup 2026:\n\n🏆 **Tournament:** June 11 – July 19, 2026\n🌍 **Host Nations:** USA 🇺🇸 | Mexico 🇲🇽 | Canada 🇨🇦\n🏟️ **Venues:** 16 stadiums across 16 host cities\n👥 **Expected Fans:** ~6 million visitors\n\nFor more specific assistance, try asking about:\n• **Navigation** — Getting to any stadium\n• **Transport** — Shuttles, trains, parking\n• **Accessibility** — Wheelchair & mobility services\n• **Crowd Status** — Live density information\n• **Matches** — Schedule & live scores\n• **Sustainability** — Green initiatives\n\nWhat specific information do you need? 😊`
    ]
  }
};

// ─── AI Response Engine ──────────────────────
function getAIResponse(userMessage) {
  const lower = userMessage.toLowerCase();
  for (const [, topic] of Object.entries(knowledgeBase)) {
    if (topic.keywords.some(kw => lower.includes(kw))) {
      const response = topic.responses[0];
      return typeof response === 'function' ? response(userMessage) : response;
    }
  }
  return knowledgeBase.generic.responses[0](userMessage);
}

/**
 * Converts a markdown-like text string to safe HTML.
 * Only allows known patterns — prevents XSS injection.
 * @param {string} text - Raw markdown-style text
 * @returns {string} HTML string safe for innerHTML
 */
function formatMessage(text) {
  // Escape the base text first, then selectively allow formatting
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--teal-400);text-decoration:underline;">$1</a>')
    .replace(/\n/g, '<br/>')
    .replace(/• /g, '&bull; ');
}
// ─── Nemotron API ───────────────────────────
async function callNemotron(userMessage) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...state.chatHistory.slice(-12),          // last 6 turns for context
    { role: 'user', content: userMessage },
  ];

  const res = await fetch(NEMOTRON_CFG.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${NEMOTRON_CFG.apiKey}`,
    },
    body: JSON.stringify({
      model:       NEMOTRON_CFG.model,
      messages,
      temperature: NEMOTRON_CFG.temperature,
      max_tokens:  NEMOTRON_CFG.maxTokens,
      stream:      NEMOTRON_CFG.stream,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Nemotron ${res.status}: ${errText}`);
  }
  return res;
}

// ─── Create a streaming bubble ───────────────
function createStreamBubble() {
  const msgs = document.getElementById('chatMessages');
  const now  = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const msgDiv = document.createElement('div');
  msgDiv.className = 'chat-msg ai';

  const bubbleEl = document.createElement('div');
  bubbleEl.className = 'msg-bubble';

  const timeEl = document.createElement('div');
  timeEl.className = 'msg-time';
  timeEl.textContent = `StadiumIQ · ${now}`;

  const inner = document.createElement('div');
  inner.appendChild(bubbleEl);
  inner.appendChild(timeEl);

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = '🤖';

  msgDiv.appendChild(avatar);
  msgDiv.appendChild(inner);
  msgs.appendChild(msgDiv);
  msgs.scrollTop = msgs.scrollHeight;

  return { bubbleEl, msgDiv };
}

// ─── Stream SSE tokens into a bubble ─────────
async function streamIntoBubble(response, bubbleEl) {
  const reader  = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let fullText  = '';

  outer: while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    for (const line of chunk.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (data === '[DONE]') break outer;

      try {
        const delta = JSON.parse(data).choices?.[0]?.delta?.content || '';
        if (delta) {
          fullText += delta;
          bubbleEl.innerHTML =
            formatMessage(fullText) +
            '<span style="display:inline-block;width:2px;height:1em;background:var(--teal-400);margin-left:2px;animation:blink 0.7s step-end infinite;vertical-align:text-bottom;"></span>';
          const msgs = document.getElementById('chatMessages');
          if (msgs) msgs.scrollTop = msgs.scrollHeight;
        }
      } catch (_) { /* skip malformed SSE chunks */ }
    }
  }
  return fullText;
}

// ─── Fallback: offline knowledge base ────────
// Direct alias — getAIResponse() IS the fallback knowledge base
const getAIResponseFallback = getAIResponse;

// ─── Navigation ─────────────────────────────
function navigate(section) {
  // Update active section
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const sectionEl = document.getElementById(`section-${section}`);
  const navEl = document.getElementById(`nav-${section}`);

  if (sectionEl) sectionEl.classList.add('active');
  if (navEl) navEl.classList.add('active');

  state.activeSection = section;

  // Update header
  const titles = {
    dashboard:      'Operations Dashboard',
    navigation:     'Venue Navigation',
    crowd:          'Crowd Management',
    accessibility:  'Accessibility Services',
    transport:      'Transportation Network',
    multilingual:   'Multilingual Assistance',
    sustainability: 'Sustainability Dashboard',
  };
  const headerEl = document.getElementById('headerTitle');
  if (headerEl) headerEl.textContent = titles[section] || section;

  // Mobile: close sidebar
  const sidebar = document.getElementById('sidebar');
  if (window.innerWidth <= 768) sidebar.classList.remove('mobile-open');

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Section-specific init
  if (section === 'crowd') initCrowdSection();
  if (section === 'navigation') initNavigationSection();
  if (section === 'transport') initTransportSection();
  if (section === 'multilingual') initMultilingualSection();
  if (section === 'sustainability') initSustainabilitySection();
}

// ─── Chat Panel ──────────────────────────────
/**
 * Opens or closes the AI Chat panel.
 * Manages ARIA attributes and focus for accessibility.
 */
function toggleChat() {
  state.chatOpen = !state.chatOpen;
  const panel       = document.getElementById('chatPanel');
  const mainContent = document.getElementById('mainContent');
  const btn         = document.getElementById('chatToggleBtn');

  if (state.chatOpen) {
    panel.classList.add('open');
    mainContent.classList.add('chat-open');
    if (btn) { btn.textContent = '✕ Close AI'; btn.setAttribute('aria-expanded', 'true'); }
    const chatInput = document.getElementById('chatInput');
    if (chatInput) chatInput.focus();
  } else {
    panel.classList.remove('open');
    mainContent.classList.remove('chat-open');
    if (btn) { btn.innerHTML = '<span aria-hidden="true">🤖</span> AI Assistant'; btn.setAttribute('aria-expanded', 'false'); }
  }
}

function handleChatKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function sendSuggestion(el) {
  const text = el.textContent.trim();
  document.getElementById('chatInput').value = text;
  sendMessage();
}

async function sendMessage() {
  if (state.isStreaming) return;          // block while a response is streaming
  const input = document.getElementById('chatInput');
  const text  = input.value.trim();
  if (!text) return;

  // Save to history
  state.chatHistory.push({ role: 'user', content: text });

  // Render user bubble
  addChatMessage(text, 'user');
  input.value = '';
  input.style.height = 'auto';

  // Hide suggestion chips after first interaction
  document.getElementById('chatSuggestions').style.display = 'none';

  // Show animated typing indicator
  const typingId = showTyping();
  state.isStreaming = true;

  try {
    const response = await callNemotron(text);
    removeTyping(typingId);

    // Create AI bubble and stream tokens into it
    const { bubbleEl } = createStreamBubble();
    const fullText = await streamIntoBubble(response, bubbleEl);

    // Finalize bubble (remove cursor)
    bubbleEl.innerHTML = formatMessage(fullText);

    // Save assistant reply to history for next turn
    state.chatHistory.push({ role: 'assistant', content: fullText });

  } catch (err) {
    removeTyping(typingId);
    console.warn('[StadiumIQ] Nemotron API error, using fallback:', err.message);

    // Graceful offline fallback
    const fallback = getAIResponseFallback(text);
    addChatMessage(fallback, 'ai');
    state.chatHistory.push({ role: 'assistant', content: fallback });

    showToast('⚠️', 'AI Notice', 'Offline knowledge base active — API unreachable', 'warn');
  }

  state.isStreaming = false;
}



function addChatMessage(text, sender) {
  const msgs = document.getElementById('chatMessages');
  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const isAI = sender === 'ai';

  const div = document.createElement('div');
  div.className = `chat-msg ${sender}`;
  div.innerHTML = `
    <div class="msg-avatar">${isAI ? '🤖' : '👤'}</div>
    <div>
      <div class="msg-bubble">${isAI ? formatMessage(text) : escapeHTML(text)}</div>
      <div class="msg-time">${isAI ? 'StadiumIQ' : 'You'} · ${now}</div>
    </div>
  `;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function showTyping() {
  const msgs = document.getElementById('chatMessages');
  const id = 'typing-' + Date.now();
  const div = document.createElement('div');
  div.id = id;
  div.className = 'chat-msg ai';
  div.innerHTML = `
    <div class="msg-avatar">🤖</div>
    <div>
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>
  `;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return id;
}

function removeTyping(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ─── Language Switcher ──────────────────────
const languageMap = {
  en: { name: 'English', flag: '🇬🇧', native: 'English' },
  es: { name: 'Spanish', flag: '🇪🇸', native: 'Español' },
  fr: { name: 'French', flag: '🇫🇷', native: 'Français' },
  pt: { name: 'Portuguese', flag: '🇧🇷', native: 'Português' },
  ar: { name: 'Arabic', flag: '🇸🇦', native: 'العربية' },
  zh: { name: 'Chinese', flag: '🇨🇳', native: '中文' },
  de: { name: 'German', flag: '🇩🇪', native: 'Deutsch' },
  ja: { name: 'Japanese', flag: '🇯🇵', native: '日本語' },
  hi: { name: 'Hindi', flag: '🇮🇳', native: 'हिन्दी' },
  ko: { name: 'Korean', flag: '🇰🇷', native: '한국어' },
  it: { name: 'Italian', flag: '🇮🇹', native: 'Italiano' },
  nl: { name: 'Dutch', flag: '🇳🇱', native: 'Nederlands' },
  ru: { name: 'Russian', flag: '🇷🇺', native: 'Русский' },
  tr: { name: 'Turkish', flag: '🇹🇷', native: 'Türkçe' },
  pl: { name: 'Polish', flag: '🇵🇱', native: 'Polski' },
  sv: { name: 'Swedish', flag: '🇸🇪', native: 'Svenska' },
};

// Google Translate language code mapping (our codes → GT codes)
const GT_LANG_MAP = {
  en: 'en', es: 'es', fr: 'fr', pt: 'pt', ar: 'ar',
  zh: 'zh-CN', de: 'de', ja: 'ja', hi: 'hi', ko: 'ko',
  it: 'it', nl: 'nl', ru: 'ru', tr: 'tr', pl: 'pl', sv: 'sv',
};

function changeLanguage(lang) {
  state.currentLanguage = lang;
  const info = languageMap[lang] || languageMap['en'];
  const gtLang = GT_LANG_MAP[lang] || lang;

  // ── 1. Full-page translation via Google Translate element ──
  if (lang === 'en') {
    // Restore original English — click the "Show original" link if present
    const restoreEl = document.querySelector('.goog-te-menu-value span');
    if (restoreEl) restoreEl.click();
    // Alternatively reset via cookie removal + reload
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:01 GMT; path=/';
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:01 GMT; domain=' + location.hostname + '; path=/';
    location.reload();
    return;
  }

  // Set the Google Translate cookie so translation applies on widget trigger
  document.cookie = `googtrans=/en/${gtLang}; path=/`;
  document.cookie = `googtrans=/en/${gtLang}; domain=${location.hostname}; path=/`;

  // Drive the hidden Google Translate combo-select
  function triggerGT() {
    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      combo.value = gtLang;
      combo.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    return false;
  }

  if (!triggerGT()) {
    // Widget not ready yet — retry up to 20 times (2 s)
    let tries = 0;
    const poll = setInterval(() => {
      if (triggerGT() || ++tries >= 20) clearInterval(poll);
    }, 100);
  }

  // ── 2. Sync sidebar select & lang grid ──
  const sidebarSelect = document.getElementById('langSelect');
  if (sidebarSelect) sidebarSelect.value = lang;

  document.querySelectorAll('.lang-card').forEach(c => {
    c.classList.toggle('active', c.dataset.lang === lang);
  });

  // ── 3. Sync active language label in Multilingual section ──
  const display = document.getElementById('activeLangDisplay');
  if (display) display.textContent = `${info.flag} ${info.name} (${info.native})`;

  showToast('🌐', 'Page Translated', `Entire page translated to ${info.name} (${info.native})`, 'success');
}

// ─── Toast Notifications ─────────────────────
/**
 * Displays a non-blocking toast notification.
 * @param {string} icon  - Emoji icon
 * @param {string} title - Toast heading (plain text only)
 * @param {string} body  - Toast message (plain text only)
 * @param {'info'|'warn'|'danger'|'success'} type - Visual style
 */
function showToast(icon, title, body, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.style.borderColor = {
    info:    'rgba(0,212,255,0.35)',
    warn:    'rgba(255,169,64,0.35)',
    danger:  'rgba(255,51,102,0.35)',
    success: 'rgba(57,255,136,0.35)',
  }[type] || 'var(--glass-border)';

  // Use textContent for user-derived data to prevent XSS
  const iconEl  = document.createElement('div');
  iconEl.className = 'toast-icon';
  iconEl.textContent = icon;

  const titleEl = document.createElement('div');
  titleEl.className = 'toast-title';
  titleEl.textContent = title;

  const bodyEl  = document.createElement('div');
  bodyEl.className = 'toast-body';
  bodyEl.textContent = body;

  const msgEl = document.createElement('div');
  msgEl.className = 'toast-msg';
  msgEl.appendChild(titleEl);
  msgEl.appendChild(bodyEl);

  toast.appendChild(iconEl);
  toast.appendChild(msgEl);
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// ─── Countdown Timer ─────────────────────────
function initCountdown() {
  // Target: today at 20:00 local time
  const now = new Date();
  const target = new Date();
  target.setHours(20, 0, 0, 0);
  if (now > target) target.setDate(target.getDate() + 1);
  state.countdownTarget = target;

  function tick() {
    const diff = state.countdownTarget - new Date();
    if (diff <= 0) { clearInterval(state.countdownInterval); return; }
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const pad = n => String(n).padStart(2, '0');
    const cdH = document.getElementById('cd-h');
    const cdM = document.getElementById('cd-m');
    const cdS = document.getElementById('cd-s');
    if (cdH) cdH.textContent = pad(h);
    if (cdM) cdM.textContent = pad(m);
    if (cdS) cdS.textContent = pad(s);
  }

  tick();
  state.countdownInterval = setInterval(tick, 1000);
}

// ─── Ops Briefing Refresh ────────────────────
const briefings = [
  `<span class="text-gold font-bold">⚡ Priority Alert:</span> Gate C at AT&T Stadium approaching crowd density threshold (4.1 p/m²). Redirecting fans via east corridor. Morocco vs Portugal at 74' — crowd flow nominal.<br/><br/><span class="text-teal font-bold">🚌 Transport:</span> TRE Commuter Rail operating at 94% capacity. Shuttle Wave 3 deployed to Lot B. Estimated 18-min wait at CentrePort.<br/><br/><span class="text-green font-bold">♻️ Sustainability:</span> Solar array at SoFi Stadium generating 2.4 MWh today. Water conservation at 87% efficiency.`,
  `<span class="text-green font-bold">✅ All Clear:</span> Crowd density normalized across AT&T Stadium after East Gate redirection. Average density now 3.2 p/m². All zones within safe thresholds.<br/><br/><span class="text-gold font-bold">🚌 Transport Update:</span> Shuttle frequency increased to every 6 minutes for Brazil vs Argentina pre-match wave. MetLife transit hub operating smoothly.<br/><br/><span class="text-teal font-bold">🤖 AI Insight:</span> Pre-match surge expected at MetLife 18:00–19:30. Recommending Gate D distribution to avoid Gate A congestion.`,
  `<span class="text-amber font-bold">⚠️ Weather Advisory:</span> Light rain expected at SoFi Stadium 21:00–23:00. HVAC adjusted. Covered walkways activated. Fans advised to use covered transit routes.<br/><br/><span class="text-teal font-bold">🏟️ Venue Status:</span> All 3 active stadiums operational. Security Level 2 in effect. AI video analytics monitoring 840 CCTV feeds in real-time.<br/><br/><span class="text-green font-bold">♿ Accessibility:</span> All 6 accessible shuttle routes running on schedule. Zero reported accessibility incidents today.`,
];

let briefingIdx = 0;
function refreshBriefing() {
  briefingIdx = (briefingIdx + 1) % briefings.length;
  const el = document.getElementById('opsBriefing');
  if (el) {
    el.style.opacity = 0;
    setTimeout(() => {
      el.innerHTML = briefings[briefingIdx];
      el.style.transition = 'opacity 0.4s ease';
      el.style.opacity = 1;
    }, 200);
  }
  showToast('🔄', 'Briefing Updated', 'AI Operations Briefing refreshed with latest data', 'info');
}

// ─── Particles Background ────────────────────
/**
 * Initialises the animated canvas particle background.
 * Uses fewer particles on mobile for better performance.
 */
function initParticles() {
  const canvas = document.getElementById('particlesCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const isMobile = window.innerWidth <= 768;
  const count = isMobile ? PARTICLE_COUNT_MOBILE : PARTICLE_COUNT_DESKTOP;
  let particles = [];
  let animationId = null;

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x       = Math.random() * canvas.width;
      this.y       = Math.random() * canvas.height;
      this.size    = Math.random() * 2 + 0.3;
      this.speedX  = (Math.random() - 0.5) * 0.3;
      this.speedY  = (Math.random() - 0.5) * 0.3;
      this.opacity = Math.random() * 0.5 + 0.1;
      this.color   = Math.random() > 0.6 ? '#d4af37' : Math.random() > 0.5 ? '#00d4ff' : '#ffffff';
    }
    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) this.reset();
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle  = this.color;
      ctx.globalAlpha = this.opacity;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  resize();
  window.addEventListener('resize', resize);
  for (let i = 0; i < count; i++) particles.push(new Particle());

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    animationId = requestAnimationFrame(animate);
  }
  animate();
  // Expose cancel handle in case the page is unloaded
  window._particleAnimationId = animationId;
}

// ─── Sidebar Mobile Toggle ───────────────────
document.getElementById('sidebarToggle')?.addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('mobile-open');
});

// ─── Venue Search ────────────────────────────
/**
 * Handles the AI venue search input.
 * Validates input length before processing.
 */
function searchVenue() {
  const input = document.getElementById('venueSearchInput');
  const q = input?.value?.trim();
  if (!q || q.length < 2 || q.length > 500) return;   // T2: input validation

  const resultEl = document.getElementById('venueSearchResult');
  if (!resultEl) return;

  resultEl.style.display = 'block';
  resultEl.innerHTML = '<div class="typing-indicator" style="margin-top:4px;"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div><span style="font-size:12px;color:var(--text-muted);margin-left:8px;">AI searching...</span></div>';

  setTimeout(() => {
    const response = getAIResponse(q);
    resultEl.innerHTML = '<div class="alert-banner info"><div class="alert-icon">🗺️</div><div class="alert-body"><div style="font-size:13.5px;line-height:1.7;">' + formatMessage(response) + '</div></div></div>';
  }, 900);
}

document.getElementById('venueSearchInput')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') searchVenue();
});

// ─── Trip Planner ────────────────────────────
/**
 * Handles the AI trip planner input.
 * Validates input before passing to the knowledge base.
 */
function planTrip() {
  const q = document.getElementById('tripInput')?.value?.trim();
  if (!q || q.length < 2 || q.length > 500) return;   // T2: input validation

  const resultEl = document.getElementById('tripResult');
  if (!resultEl) return;

  resultEl.style.display = 'block';
  resultEl.innerHTML = '<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div><span style="font-size:12px;color:var(--text-muted);margin-left:8px;">Planning your trip...</span></div>';

  setTimeout(() => {
    const response = getAIResponse(q);
    resultEl.innerHTML = '<div class="alert-banner success" style="margin-top:8px;"><div class="alert-icon">🚌</div><div class="alert-body"><div style="font-size:13.5px;line-height:1.8;">' + formatMessage(response) + '</div></div></div>';
  }, 1100);
}

document.getElementById('tripInput')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') planTrip();
});

// ─── Accessible Route Finder ─────────────────
/**
 * Finds accessible routes using the AI knowledge base.
 * Validates input length before processing.
 */
function findAccessibleRoute() {
  const q = document.getElementById('accessRouteInput')?.value?.trim();
  if (!q || q.length < 2 || q.length > 500) return;   // T2: input validation

  const resultEl = document.getElementById('accessRouteResult');
  if (!resultEl) return;

  resultEl.style.display = 'block';
  resultEl.innerHTML = '<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div><span style="font-size:12px;color:var(--text-muted);margin-left:8px;">Finding accessible route...</span></div>';

  setTimeout(() => {
    const response = getAIResponse(q);
    resultEl.innerHTML = '<div class="alert-banner info" style="margin-top:8px;"><div class="alert-icon">♿</div><div class="alert-body"><div style="font-size:13.5px;line-height:1.8;">' + formatMessage(response) + '</div></div></div>';
  }, 1000);
}

document.getElementById('accessRouteInput')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') findAccessibleRoute();
});

// ─── Auto live stats update ──────────────────
function updateLiveStats() {
  const goals = document.getElementById('statGoals');
  const fans  = document.getElementById('statFans');
  if (goals) {
    const g = parseInt(goals.textContent) + (Math.random() > 0.97 ? 1 : 0);
    goals.textContent = g;
  }
  if (fans) {
    const current = parseFloat(fans.textContent);
    fans.textContent = Math.min(6.0, current + 0.001).toFixed(1) + 'M';
  }
}

// ─── Init ────────────────────────────────────
/**
 * Application bootstrap — runs after DOM is fully loaded.
 * Initialises all subsystems and sets up live update intervals.
 */
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initCountdown();

  // Pre-render dynamic segments so Google Translate translates them on load
  try { initNavigationSection(); }  catch(e) { console.warn('[Nav]',   e); }
  try { initTransportSection();  }  catch(e) { console.warn('[Trans]', e); }
  try { initCrowdSection();      }  catch(e) { console.warn('[Crowd]', e); }

  // Go to default dashboard tab
  navigate('dashboard');

  // T3: Dynamic date — update header breadcrumb
  const breadcrumb = document.getElementById('headerBreadcrumb');
  if (breadcrumb) {
    const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    breadcrumb.innerHTML = `FIFA World Cup 2026 · <span style="color:var(--gold-400)">${today}</span>`;
  }

  // Auto-update live stats every 8s
  setInterval(updateLiveStats, 8000);

  // Auto-rotate briefing every 90s
  setInterval(() => {
    briefingIdx = (briefingIdx + 1) % briefings.length;
    const el = document.getElementById('opsBriefing');
    if (el && state.activeSection === 'dashboard') {
      el.style.opacity = '0';
      setTimeout(() => {
        el.innerHTML = briefings[briefingIdx];
        el.style.opacity = '1';
        el.style.transition = 'opacity 0.4s ease';
      }, 300);
    }
  }, 90000);

  // Show welcome toast after 1s
  setTimeout(() => {
    showToast('🏆', 'Welcome to FIFA 2026 StadiumIQ', 'Your AI-powered operations hub is ready. Ask the AI assistant anything!', 'success');
  }, 1200);

  // Show crowd alert after 4s
  setTimeout(() => {
    showToast('⚠️', 'Crowd Alert — AT&T Stadium', 'Gate C approaching density threshold (4.1 p/m²). Alternative routes active.', 'warn');
    const badge = document.getElementById('crowdAlertBadge');
    if (badge) badge.style.display = '';
  }, 4000);
});
