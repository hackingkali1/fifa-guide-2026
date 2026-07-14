/* ============================================
   FIFA 2026 StadiumIQ — Secure Backend HTTP Test Suite
   server.test.js  |  Node.js Native Backend Integration Tests
   ============================================ */

const http = require('http');
const assert = require('assert');

const BASE_URL = 'http://localhost:3000';

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

// Helper to make request
function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}${path}`;
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    const req = http.request(url, options, (res) => {
      let responseBody = '';
      res.on('data', chunk => { responseBody += chunk; });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: responseBody
        });
      });
    });
    req.on('error', err => reject(err));
    if (body !== null) {
      req.write(body);
    }
    req.end();
  });
}

// ─── 1. Static Security Tests ─────────────────

test('GET /index.html returns 200', async () => {
  const res = await request('GET', '/index.html');
  assert.strictEqual(res.statusCode, 200);
});

test('GET /.env returns 403 Forbidden', async () => {
  const res = await request('GET', '/.env');
  assert.strictEqual(res.statusCode, 403);
});

test('GET /config.js returns 403 Forbidden', async () => {
  const res = await request('GET', '/config.js');
  assert.strictEqual(res.statusCode, 403);
});

test('GET Path Traversal outside root returns 403 Forbidden', () => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/../server.js', // Send literal raw path segment
      method: 'GET'
    };
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        try {
          assert.strictEqual(res.statusCode, 403);
          resolve();
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', err => reject(err));
    req.end();
  });
});

test('GET encoded path traversal returns 403', async () => {
  const res = await request(
    'GET',
    '/%2e%2e/%2e%2e/etc/passwd'
  );
  assert.strictEqual(res.statusCode, 403);
});

test('GET double encoded traversal cannot expose files', async () => {
  const res = await request(
    'GET',
    '/%252e%252e%252f.env'
  );
  assert.notStrictEqual(res.statusCode, 200);
});

// ─── 2. API Proxy Payload Validation Tests ─────

test('POST /api/chat with empty body returns 400 Bad Request', async () => {
  const res = await request('POST', '/api/chat', JSON.stringify({}));
  assert.strictEqual(res.statusCode, 400);
  assert.ok(res.body.includes('Invalid message'));
});

test('POST /api/chat with non-string message returns 400', async () => {
  const res = await request('POST', '/api/chat', JSON.stringify({ message: 123 }));
  assert.strictEqual(res.statusCode, 400);
  assert.ok(res.body.includes('Invalid message'));
});

test('POST /api/chat with message > 500 chars returns 400', async () => {
  const longMsg = 'a'.repeat(501);
  const res = await request('POST', '/api/chat', JSON.stringify({ message: longMsg }));
  assert.strictEqual(res.statusCode, 400);
  assert.ok(res.body.includes('too long'));
});

test('POST /api/chat with payload > 100 KB returns 413 Payload Too Large', async () => {
  const hugeMsg = 'a'.repeat(101 * 1024); // 101 KB
  const res = await request('POST', '/api/chat', JSON.stringify({ message: hugeMsg }));
  assert.strictEqual(res.statusCode, 413);
  assert.ok(res.body.includes('Payload too large'));
});

// ─── 3. Rate Limit Test ───────────────────────

test('POST /api/chat rate limit triggers 429 after limit exceeded', async () => {
  let trigger429 = false;
  // Send 7 rapid requests (rate limit is max 5 requests per 10s per IP)
  for (let i = 0; i < 7; i++) {
    try {
      const res = await request('POST', '/api/chat', JSON.stringify({ message: 'test' }));
      if (res.statusCode === 429) {
        trigger429 = true;
        break;
      }
    } catch (e) {
      // Ignore network socket close errors that happen if proxy rejects
    }
  }
  assert.ok(trigger429, 'Rate limiting (429 status code) should be triggered');
});

// ─── Run All Tests ────────────────────────────

async function runBackendTests() {
  console.log('🏃 Starting Backend Proxy integration tests...');
  let passed = 0;
  let failed = 0;

  for (const t of tests) {
    try {
      await t.fn();
      console.log(`✅ Passed: ${t.name}`);
      passed++;
    } catch (e) {
      console.error(`❌ Failed: ${t.name}`);
      console.error(e);
      failed++;
    }
  }

  console.log('\n======================================');
  console.log(`📊 Backend Test Summary: ${passed} passed · ${failed} failed · ${tests.length} total`);
  console.log('======================================');
  process.exit(failed > 0 ? 1 : 0);
}

runBackendTests();
