/* ============================================
   FIFA 2026 StadiumIQ — Secure Backend Server
   server.js  |  Node.js Native Secure API Proxy & Static Server
   ============================================ */

const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');

// Load environment variables from .env file if it exists
let openRouterApiKey = process.env.OPENROUTER_API_KEY || '';
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const match = envContent.match(/OPENROUTER_API_KEY\s*=\s*(.*)/);
  if (match && match[1]) {
    openRouterApiKey = match[1].trim();
  }
}

const PORT = 3000;
const MAX_BODY_SIZE = 100 * 1024; // 100 KB limit to prevent large payload attacks

// Simple in-memory rate limiter (max 5 requests per 10 seconds per IP)
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 10000;
const RATE_LIMIT_MAX_REQUESTS = 5;

function isRateLimited(ip) {
  const now = Date.now();
  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, []);
  }
  const timestamps = rateLimitMap.get(ip);
  // Filter out timestamps outside the window
  const activeTimestamps = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (activeTimestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }
  activeTimestamps.push(now);
  rateLimitMap.set(ip, activeTimestamps);
  return false;
}

// Security: Periodic rate-limit Map garbage collection to prevent memory leak
setInterval(() => {
  const now = Date.now();
  for (const [ip, timestamps] of rateLimitMap) {
    const active = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
    if (active.length === 0) {
      rateLimitMap.delete(ip);
    } else {
      rateLimitMap.set(ip, active);
    }
  }
}, RATE_LIMIT_WINDOW_MS);

// Security: Updated prompt wording to frame as simulated operations prototype
const SYSTEM_PROMPT = `You are StadiumIQ, a GenAI-powered FIFA World Cup 2026 operations prototype with simulated real-time crowd and venue intelligence. Today is July 14, 2026. The tournament runs June 11 – July 19, 2026.

You serve fans, volunteers, venue staff, and organizers across 16 host cities in USA, Mexico, and Canada.

YOUR ROLE: Provide accurate, friendly, simulated real-time guidance on:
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

SIMULATED DEMO STATUS (Jul 14, 2026):
- DEMO LIVE 74': Morocco 1-2 Portugal at AT&T Stadium, Dallas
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

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webp': 'image/webp'
};

const server = http.createServer((req, res) => {
  // Security: Use socket remoteAddress directly.
  // Avoid trusting X-Forwarded-For header to prevent IP spoofing rate-limit bypass.
  const clientIp = req.socket.remoteAddress || '127.0.0.1';

  // 1. API Route - Chat Proxy (POST /api/chat)
  if (req.url === '/api/chat' && req.method === 'POST') {
    // Backend Rate Limiting
    if (isRateLimited(clientIp)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ error: 'Too many requests. Please wait a moment.' }));
    }

    let body = '';
    req.on('data', chunk => {
      body += chunk;
      // Request Body Size Limit Check (100 KB)
      if (Buffer.byteLength(body) > MAX_BODY_SIZE) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Payload too large. Limit is 100 KB.' }));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        
        // Backend Payload Validation
        if (!payload.message || typeof payload.message !== 'string') {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ error: 'Invalid message. Must be a string.' }));
        }

        if (payload.message.trim().length > 500) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ error: 'Message is too long. Max 500 characters.' }));
        }

        const history = Array.isArray(payload.history) ? payload.history : [];
        const validatedHistory = [];

        // Validate history logs
        for (const item of history) {
          if (item && typeof item === 'object' && typeof item.content === 'string' && ['user', 'assistant'].includes(item.role)) {
            validatedHistory.push({
              role: item.role,
              content: item.content.slice(0, 500)
            });
          }
        }

        if (!openRouterApiKey) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ error: 'OpenRouter API key not configured. Please configure a valid key in .env.' }));
        }

        // Build the request securely on the server-side
        const messages = [
          { role: 'system', content: SYSTEM_PROMPT },
          ...validatedHistory,
          { role: 'user', content: payload.message }
        ];

        const apiPayload = {
          model: 'meta-llama/llama-3.1-8b-instruct',
          messages: messages,
          temperature: 0.6,
          max_tokens: 1024,
          stream: true
        };

        // Prepare request to OpenRouter API
        const options = {
          hostname: 'openrouter.ai',
          port: 443,
          path: '/api/v1/chat/completions',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openRouterApiKey}`,
            'HTTP-Referer': 'http://localhost:3000',
            'X-Title': 'StadiumIQ'
          }
        };

        const proxyReq = https.request(options, (proxyRes) => {
          // Copy headers back to client
          res.writeHead(proxyRes.statusCode, {
            'Content-Type': proxyRes.headers['content-type'] || 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
          });

          // Stream the response directly to the browser
          proxyRes.pipe(res);
        });

        proxyReq.on('error', (err) => {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Failed to connect to the AI provider.', details: err.message }));
        });

        // Send payload and end request
        proxyReq.write(JSON.stringify(apiPayload));
        proxyReq.end();

      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON payload.' }));
      }
    });
    return;
  }

  // 2. Block direct client access to config.js or .env for security (fallback containment check)
  if (req.url.includes('config.js') || req.url.includes('.env')) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('Access Forbidden: Configuration files cannot be accessed by the client.');
  }

  // 3. Static Path Traversal Prevention
  const publicRoot = path.resolve(__dirname);
  let requestPath;
  try {
    requestPath = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    return res.end('400 Bad Request');
  }

  const relativePath = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
  const filePath = path.resolve(publicRoot, relativePath);

  // Containment boundary check
  if (filePath !== publicRoot && !filePath.startsWith(publicRoot + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('403 Forbidden: Requested resource is outside the application root.');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Server Error');
      }
    } else {
      const ext = path.extname(filePath);
      const contentType = MIME_TYPES[ext] || 'text/plain';
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    }
  });
});

server.listen(PORT, () => {
  console.log(`[StadiumIQ Server] Live at http://localhost:${PORT}`);
});
