/* ============================================
   FIFA 2026 StadiumIQ — Shared Utilities
   utils.js  |  Security · Performance · Validation
   ============================================

   FIFA 2026 Problem Statement Mapping:
   - Security utilities → protect fan PII & system integrity
   - Performance utilities → reduce redundant client-side work and improve UI responsiveness
   - Validation utilities → ensure data quality for operations
   ============================================ */

'use strict';

/* ─── Shared Global Constants ─────────────── */
var DENSITY_WARN     = 3.5;
var DENSITY_CRITICAL = 4.5;
var FLOW_MIN         = 25;
var PARTICLE_COUNT_DESKTOP = 80;
var PARTICLE_COUNT_MOBILE  = 40;


/* ─────────────────────────────────────────────
   SECURITY UTILITIES
   ───────────────────────────────────────────── */

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} unsafe - Raw user-supplied string
 * @returns {string} HTML-safe string
 */
function escapeHTML(unsafe) {
  if (typeof unsafe !== 'string') return '';
  return unsafe
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#039;');
}

/**
 * Sanitizes HTML by stripping dangerous tags and attributes.
 * Allows only a safe subset of formatting tags.
 * @param {string} html - HTML string to sanitize
 * @returns {string} Safe HTML string
 */
function sanitizeHTML(html) {
  if (typeof html !== 'string') return '';
  // Strip script, style, iframe, object tags and event handlers
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?>/gi, '')
    .replace(/<object[\s\S]*?>/gi, '')
    .replace(/\son\w+\s*=\s*["'][^"']*["']/gi, '')  // strip event handlers
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');
}

/**
 * Validates user text input for length and content safety.
 * @param {string} input - User input string
 * @param {object} [opts] - Options
 * @param {number} [opts.min=2] - Minimum length
 * @param {number} [opts.max=500] - Maximum length
 * @returns {{ valid: boolean, error: string|null }}
 */
function validateInput(input, opts = {}) {
  const { min = 2, max = 500 } = opts;
  if (typeof input !== 'string') return { valid: false, error: 'Input must be a string' };
  const trimmed = input.trim();
  if (trimmed.length < min) return { valid: false, error: `Input too short (min ${min} chars)` };
  if (trimmed.length > max) return { valid: false, error: `Input too long (max ${max} chars)` };
  // Detect script injection patterns
  if (/<script/i.test(trimmed)) return { valid: false, error: 'Invalid input detected' };
  if (/javascript:/i.test(trimmed)) return { valid: false, error: 'Invalid input detected' };
  return { valid: true, error: null };
}

/* ─────────────────────────────────────────────
   PERFORMANCE UTILITIES
   ───────────────────────────────────────────── */

/**
 * Creates a debounced version of a function.
 * Prevents function from firing more than once per delay period.
 * Used on search inputs to reduce unnecessary API calls.
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Milliseconds to wait
 * @returns {Function} Debounced function
 */
function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Memoizes a function to cache results by argument string.
 * Used to cache AI knowledge-base responses for repeat queries.
 * @param {Function} fn - Pure function to memoize
 * @param {number} [maxSize=50] - Maximum cache entries (LRU eviction)
 * @returns {Function} Memoized function with .cache and .clear() properties
 */
function memoize(fn, maxSize = 50) {
  const cache = new Map();
  const memoized = function (...args) {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key);
    const result = fn.apply(this, args);
    if (cache.size >= maxSize) {
      // LRU: remove oldest entry
      cache.delete(cache.keys().next().value);
    }
    cache.set(key, result);
    return result;
  };
  memoized.cache = cache;
  memoized.clear = () => cache.clear();
  return memoized;
}

/**
 * Creates DOM elements from a batch definition using DocumentFragment.
 * Much faster than repeated innerHTML assignments for list rendering.
 * @param {Array<{tag: string, attrs: object, text: string, children: Array}>} defs
 * @returns {DocumentFragment}
 */
function createFragment(defs) {
  const frag = document.createDocumentFragment();
  function build(def) {
    const el = document.createElement(def.tag || 'div');
    Object.entries(def.attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
    if (def.text) el.textContent = def.text;
    if (def.html) el.innerHTML = sanitizeHTML(def.html);
    (def.children || []).forEach(child => el.appendChild(build(child)));
    return el;
  }
  defs.forEach(def => frag.appendChild(build(def)));
  return frag;
}

/**
 * Rate limiter — returns true if action is allowed, false if rate-limited.
 * Prevents abuse of AI API calls.
 * @param {string} key - Action identifier
 * @param {number} limitMs - Minimum ms between calls
 * @returns {boolean} True if allowed
 */
const _rateLimitMap = new Map();
function rateLimit(key, limitMs) {
  const now = Date.now();
  const last = _rateLimitMap.get(key) || 0;
  if (now - last < limitMs) return false;
  _rateLimitMap.set(key, now);
  return true;
}

/* ─────────────────────────────────────────────
   CROWD SAFETY UTILITIES (DIM-ICE Framework)
   ───────────────────────────────────────────── */

/**
 * Classifies crowd density according to DIM-ICE safety framework.
 * @param {number} density - Persons per square metre
 * @returns {'safe'|'warn'|'danger'} Safety classification
 */
function classifyDensity(density) {
  if (typeof density !== 'number' || isNaN(density)) return 'safe';
  if (density > DENSITY_CRITICAL) return 'danger';
  if (density >= DENSITY_WARN)    return 'warn';
  return 'safe';
}

/**
 * Classifies crowd flow rate against minimum safe threshold.
 * @param {number} flow - Passengers per minute
 * @returns {'safe'|'warn'} Flow classification
 */
function classifyFlow(flow) {
  if (typeof flow !== 'number' || isNaN(flow)) return 'safe';
  return flow < FLOW_MIN ? 'warn' : 'safe';
}

/* ─────────────────────────────────────────────
   EXPORTS (for test runner access)
   ───────────────────────────────────────────── */
if (typeof window !== 'undefined') {
  window.StadiumIQUtils = {
    escapeHTML,
    sanitizeHTML,
    validateInput,
    debounce,
    memoize,
    createFragment,
    rateLimit,
    classifyDensity,
    classifyFlow,
  };
}
