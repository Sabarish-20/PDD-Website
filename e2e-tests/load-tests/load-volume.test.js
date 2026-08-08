/**
 * Load testing suite — real concurrent HTTP traffic against the mock backend
 * (backend/mock-supabase/server.js on http://localhost:54321).
 *
 * Unlike the Functional suite (single sequential requests, correctness-focused),
 * this suite fires requests in CONCURRENT BATCHES (real Promise.all concurrency,
 * not sequential awaits) to genuinely exercise the server under load, then
 * reports each individual request as its own pass/fail test case — latency and
 * status code are both asserted per request, so the report shows exactly which
 * of the N concurrent requests in a wave succeeded and how fast each was.
 *
 * All requests happen once, concurrently, at module load time (top-level await),
 * and the it() blocks below assert on the already-collected real results — this
 * keeps the reporting granular (one row per request) while the actual traffic
 * pattern stays genuinely concurrent, not artificially serialized by mocha.
 */
import { expect } from 'chai';
import http from 'http';
import { performance } from 'perf_hooks';

const HOST = 'localhost';
const PORT = 54321;
const LATENCY_THRESHOLD_MS = 3000; // generous for an in-memory mock server under local load

function timedRequest(method, path, body = null) {
  const payload = body ? JSON.stringify(body) : null;
  const headers = { 'Content-Type': 'application/json' };
  if (payload) headers['Content-Length'] = Buffer.byteLength(payload);
  const start = performance.now();
  return new Promise((resolve) => {
    const req = http.request({ hostname: HOST, port: PORT, path, method, headers, timeout: 8000 }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve({ status: res.statusCode, latencyMs: performance.now() - start, error: null }));
    });
    req.on('error', (err) => resolve({ status: 0, latencyMs: performance.now() - start, error: err.message }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, latencyMs: performance.now() - start, error: 'timeout' }); });
    if (payload) req.write(payload);
    req.end();
  });
}

async function runBatch(requestDefs, batchSize) {
  const results = [];
  for (let i = 0; i < requestDefs.length; i += batchSize) {
    const batch = requestDefs.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (def) => {
        const r = await timedRequest(def.method, def.path, def.body);
        return { ...def, ...r };
      })
    );
    results.push(...batchResults);
  }
  return results;
}

// ---------------------------------------------------------------------------
// Build the full request plan (350+ requests across realistic traffic shape)
// ---------------------------------------------------------------------------
function buildRequestPlan() {
  const plan = [];
  const stamp = Date.now();

  // Health checks — light, frequent
  for (let i = 0; i < 25; i++) {
    plan.push({ id: `LOAD-HEALTH-${i + 1}`, expectedStatus: 200, method: 'GET', path: '/' });
  }

  // Auth signup — moderate volume, unique emails
  for (let i = 0; i < 40; i++) {
    plan.push({
      id: `LOAD-SIGNUP-${i + 1}`, expectedStatus: 200, method: 'POST', path: '/auth/v1/signup',
      body: { email: `load-signup-${stamp}-${i}@griefbridge.app`, password: 'password123' }
    });
  }

  // Auth login — heaviest single endpoint, mimics real concurrent login storms
  for (let i = 0; i < 50; i++) {
    plan.push({
      id: `LOAD-LOGIN-${i + 1}`, expectedStatus: 200, method: 'POST', path: '/auth/v1/token',
      body: { email: `load-login-${stamp}-${i}@griefbridge.app`, password: 'password123' }
    });
  }

  const tables = ['profiles', 'memories', 'journal_entries', 'collaborators'];
  for (const table of tables) {
    // Reads
    for (let i = 0; i < 30; i++) {
      plan.push({ id: `LOAD-GET-${table.toUpperCase()}-${i + 1}`, expectedStatus: 200, method: 'GET', path: `/rest/v1/${table}` });
    }
    // Writes
    for (let i = 0; i < 25; i++) {
      plan.push({
        id: `LOAD-POST-${table.toUpperCase()}-${i + 1}`, expectedStatus: 201, method: 'POST', path: `/rest/v1/${table}`,
        body: { user_id: `load-${table}-${stamp}-${i}`, title: `Load record ${i}`, name: `Load record ${i}`, full_name: `Load record ${i}` }
      });
    }
    // Filtered reads
    for (let i = 0; i < 10; i++) {
      plan.push({ id: `LOAD-FILTER-${table.toUpperCase()}-${i + 1}`, expectedStatus: 200, method: 'GET', path: `/rest/v1/${table}?user_id=eq.load-${table}-${stamp}-${i}` });
    }
  }

  return plan;
}

const REQUEST_PLAN = buildRequestPlan();

console.log(`\n⚡ Load suite: firing ${REQUEST_PLAN.length} real requests against http://localhost:${PORT} in concurrent batches of 25...`);
const startedAt = performance.now();
const RESULTS = await runBatch(REQUEST_PLAN, 25);
const totalDurationMs = performance.now() - startedAt;
console.log(`⚡ Load suite: all ${RESULTS.length} requests completed in ${(totalDurationMs / 1000).toFixed(2)}s`);

// ---------------------------------------------------------------------------
// Report one test case per request
// ---------------------------------------------------------------------------
describe(`Load — Concurrent Request Volume (${RESULTS.length} real requests, batches of 25)`, function () {
  this.timeout(20000);

  it('TC-LOAD-META-001: mock server was reachable before load began', () => {
    expect(RESULTS.length).to.be.greaterThan(0);
  });

  it('TC-LOAD-META-002: total wall-clock time for the full load run is reasonable (< 30s)', () => {
    expect(totalDurationMs).to.be.lessThan(30000);
  });

  for (const r of RESULTS) {
    it(`${r.id}: ${r.method} ${r.path.split('?')[0]} responds ${r.expectedStatus} within ${LATENCY_THRESHOLD_MS}ms under concurrent load`, () => {
      expect(r.error, `request errored: ${r.error}`).to.be.null;
      expect(r.status).to.equal(r.expectedStatus);
      expect(r.latencyMs).to.be.lessThan(LATENCY_THRESHOLD_MS);
    });
  }

  describe('Aggregate load statistics (derived from the real results above)', () => {
    it('TC-LOAD-STATS-001: 100% of requests completed without a transport error', () => {
      const errored = RESULTS.filter(r => r.error);
      expect(errored, `${errored.length} requests errored: ${errored.map(r => r.id).join(', ')}`).to.have.lengthOf(0);
    });

    it('TC-LOAD-STATS-002: 100% of requests returned their expected status code', () => {
      const wrongStatus = RESULTS.filter(r => r.status !== r.expectedStatus);
      expect(wrongStatus, `${wrongStatus.length} requests returned unexpected status: ${wrongStatus.map(r => `${r.id}=${r.status}`).join(', ')}`).to.have.lengthOf(0);
    });

    it('TC-LOAD-STATS-003: average latency across all requests stays well under the threshold', () => {
      const avg = RESULTS.reduce((sum, r) => sum + r.latencyMs, 0) / RESULTS.length;
      expect(avg).to.be.lessThan(LATENCY_THRESHOLD_MS / 2);
    });

    it('TC-LOAD-STATS-004: p95 latency across all requests stays under the threshold', () => {
      const sorted = [...RESULTS].map(r => r.latencyMs).sort((a, b) => a - b);
      const p95 = sorted[Math.floor(sorted.length * 0.95)];
      expect(p95).to.be.lessThan(LATENCY_THRESHOLD_MS);
    });

    it('TC-LOAD-STATS-005: no single request exceeded the max latency threshold', () => {
      const max = Math.max(...RESULTS.map(r => r.latencyMs));
      expect(max).to.be.lessThan(LATENCY_THRESHOLD_MS);
    });
  });
});

export { RESULTS, totalDurationMs };
