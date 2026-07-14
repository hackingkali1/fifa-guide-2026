# FIFA 2026 StadiumIQ — GenAI Operations Platform

## Problem Statement Alignment

This platform directly aligns with the **FIFA World Cup 2026 GenAI Hackathon** problem statement:
> "Build an AI-powered platform to enhance fan experience and streamline operations across 16 host cities in the USA, Mexico, and Canada for the 2026 FIFA World Cup."

*Note: For this prototype, the platform acts as a GenAI-powered FIFA 2026 operations prototype with simulated real-time crowd and venue intelligence. The simulated operational data layer uses DIM-ICE crowd-density and passenger-flow thresholds, designed so the simulated feed can easily be replaced with actual CCTV analytics, IoT sensors, and live ticketing APIs in production.*

---

## Feature → Problem Requirement Mapping

| Requirement | Implementation | File |
|-------------|---------------|------|
| **AI-powered fan guidance** | NVIDIA Nemotron Ultra 253B via OpenRouter-compatible streaming API | `app.js`, `server.js` |
| **Real-time crowd management** | DIM-ICE framework with density/flow classification | `crowd.js`, `utils.js:classifyDensity()` |
| **Multi-venue navigation** | FIFA Maps embed + AI venue search for all 16 cities | `navigation.js`, `index.html` |
| **Transportation planning** | City-specific transit data for USA/Mexico/Canada | `transport.js:TRANSPORT_DATA` |
| **Accessibility services** | ADA compliance info, accessible routes, companion tickets | `accessibility.js`, `index.html` |
| **Multilingual support** | Google Translate + 16 language grid + AI responds in user language | `accessibility.js:LANG_GRID_ITEMS` |
| **Sustainability metrics** | Simulated energy/water/carbon dashboard with Chart.js | `accessibility.js:initEnergyChart()` |
| **Operations dashboard** | Simulated KPIs, live match status, crowd alerts, AI briefings | `app.js`, `index.html` |

---

## Architecture

The project is structured with a clear frontend/backend boundary:

```text
index.html            — Single-page application shell
├── utils.js          — Security, performance, and validation utilities
├── app.js            — Core logic: AI client, navigation, state
├── crowd.js          — DIM-ICE crowd management module
├── navigation.js     — 16-city venue navigation data + grid renderer
├── transport.js      — Per-city transportation data + tab switching
├── accessibility.js  — Multilingual, language grid, sustainability charts
├── style.css         — Premium dark design system
├── tests.js          — Unit, integration, and alignment tests
└── server.js         — Secure Node.js AI proxy using OpenRouter to access NVIDIA Nemotron

.env                  — OPENROUTER_API_KEY (local only, never commit)
```

---

## Security

* **Server-Side API Containment**: OpenRouter API credentials are stored server-side using the `OPENROUTER_API_KEY` environment variable. The backend uses OpenRouter to access the configured NVIDIA Nemotron model.
* **API Proxy**: The browser communicates only with the local `/api/chat` endpoint. `server.js` adds the NVIDIA Authorization header before forwarding requests to the Nemotron API.
* **Backend Controls**: `server.js` implements request rate limiting (max 5 requests per 10 seconds per IP), payload validation (validates types, structure, and text bounds), and request body limits (max 100 KB) to prevent DoS attacks.
* **Access Restricting**: Access to `.env` and `config.js` is blocked directly on the server (403 status).
* **Git Isolation**: `.env` and `config.js` are excluded via `.gitignore`.
* **XSS Protection**: All user input is escaped via `escapeHTML()` and sanitized via `sanitizeHTML()`.
* **CSP Header**: Content Security Policy (CSP) restricts script/frame/connection origins.

---

## Performance & Efficiency

* **Debouncing**: `debounce()` (300ms) on search inputs prevents excessive server loads.
* **LRU Caching**: `memoize()` caches repeat AI responses (max 50 entries) on the frontend.
* **Visual Optimizations**: Particle background reduces count from 80 (desktop) to 40 (mobile).
* **Asset Loading**: `loading="lazy"` on hero images and preconnect link hints to speed up DNS lookup.
* **Streaming Responses**: Backend streams response chunks directly to client to minimize perceived response time.

---

## Testing

* **65 tests** in `tests.js` covering:
  - Security: XSS prevention, input validation, sanitization, rate limiting, and API mock error handling (200 success, 401, 429, 500 fallback).
  - Performance: debounce, memoize.
  - Crowd safety: DIM-ICE classification boundary tests.
  - AI response: all 7 knowledge-base categories.
  - Problem alignment: data integrity, constants, and host city data validation.
* **Async Test Runner**: The mini framework fully awaits asynchronous test assertions. Run by loading `test.html` in browser.

---

## Accessibility (Designed with WCAG 2.1 AA practices)

* **Skip-to-Content**: Focusable skip link for keyboard/screen reader navigation.
* **Semantics**: Clear landmark tags (`role="main"`, `role="banner"`, `role="status"`).
* **Reduced Motion**: Full CSS support for `@media (prefers-reduced-motion: reduce)` to disable animated canvases, background movement, and transition delays.
* **Text Descriptions**: `role="img"` and descriptive `aria-label` labels on all dynamic `<canvas>` elements.
* **Contrast & Keyboard Focus**: High-contrast text values and gold-rimmed `:focus-visible` outlines. Emojis hidden via `aria-hidden="true"`.

---

## Running Locally

1. Set up your OpenRouter API key inside a `.env` file in the root directory:
   ```env
   OPENROUTER_API_KEY=your_openrouter_api_key_here
   ```

2. Start the secure backend server using Node.js:
   ```bash
   node server.js
   ```

3. Open your browser to:
   * Main App: **http://localhost:3000**
   * Test Suite: **http://localhost:3000/test.html**

---

## .gitignore (Required)

```text
.env
config.js
node_modules/
```
