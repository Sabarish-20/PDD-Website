import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { fileURLToPath } from 'url';
import { generateLoadReport } from './utils/load-excel-reporter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONCURRENCY = 300;
const DURATION_SECONDS = 60;

// High-performance keep-alive agent to reuse TCP sockets across concurrent requests
const agent = new http.Agent({
  keepAlive: true,
  maxSockets: CONCURRENCY,
  maxFreeSockets: CONCURRENCY,
  timeout: 5000
});

// State
let running = true;
let startTime = 0;
const requestHistory = []; // list of { elapsedSecond, status, latency }

function sendRequest(method, pathUrl, body = null) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : '';
    const options = {
      hostname: 'localhost',
      port: 54321,
      path: pathUrl,
      method: method,
      agent: agent, // Use keep-alive agent
      headers: {
        'Content-Type': 'application/json',
        'accept': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      // Consume response body to free up the socket
      res.resume();
      res.on('end', () => resolve({ statusCode: res.statusCode }));
    });

    req.on('error', (err) => reject(err));
    if (body) req.write(postData);
    req.end();
  });
}

async function runVirtualUser(vuId) {
  const payloads = [
    { method: 'POST', path: '/auth/v1/token', body: { email: `vu-${vuId}@griefbridge.app`, password: 'password123' } },
    { method: 'GET', path: '/rest/v1/profiles?user_id=eq.mock-user-uuid-12345', body: null },
    { method: 'POST', path: '/rest/v1/memories', body: { type: 'Written Story', title: 'Vacation Day', emotion: 'Happy', user_id: 'mock-user-uuid-12345' } }
  ];

  while (running) {
    const reqStart = Date.now();
    const elapsed = Math.floor((reqStart - startTime) / 1000);
    if (elapsed >= DURATION_SECONDS) break;

    // Pick a random payload scenario to simulate dynamic requests
    const payload = payloads[Math.floor(Math.random() * payloads.length)];

    try {
      const res = await sendRequest(payload.method, payload.path, payload.body);
      const latency = Date.now() - reqStart;
      
      requestHistory.push({
        elapsedSecond: elapsed,
        status: res.statusCode,
        latency: latency
      });
    } catch (err) {
      const latency = Date.now() - reqStart;
      requestHistory.push({
        elapsedSecond: elapsed,
        status: 500,
        latency: latency,
        error: true
      });
    }

    // Small think-time delay (0-15ms) to simulate realistic user concurrency pacing
    await new Promise(resolve => setTimeout(resolve, Math.floor(Math.random() * 15)));
  }
}

async function main() {
  console.log('🏁 Initializing GriefBridge Baseline Load Test...');
  console.log(`⚡ Parameters: Concurrency = ${CONCURRENCY} VUs, Duration = ${DURATION_SECONDS}s\n`);

  // 1. Start Mock Supabase Server
  console.log('🔌 Spawning Mock Supabase Server...');
  const mockServerPath = fs.existsSync(path.join(__dirname, '..', 'backend', 'mock-supabase', 'server.js'))
    ? path.join(__dirname, '..', 'backend', 'mock-supabase', 'server.js')
    : path.join(__dirname, 'mock-supabase', 'server.js');
  const mockServer = spawn('node', [mockServerPath], {
    stdio: 'ignore',
    detached: true
  });
  mockServer.unref();

  // Wait for server to boot up
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Verify connection
  try {
    const check = await new Promise((resolve, reject) => {
      http.get('http://localhost:54321/', (res) => resolve(res.statusCode)).on('error', reject);
    });
    if (check !== 200) throw new Error(`Status ${check}`);
    console.log('✅ Connection to Mock Server verified.');
  } catch (err) {
    console.error('❌ Could not connect to mock server. Exiting.');
    process.kill(-mockServer.pid, 'SIGKILL');
    process.exit(1);
  }

  // 2. Start workers
  console.log(`🚀 Spawning ${CONCURRENCY} Virtual Users in parallel loops...`);
  startTime = Date.now();

  const workers = [];
  for (let i = 1; i <= CONCURRENCY; i++) {
    workers.push(runVirtualUser(i));
  }

  // Live timer countdown prints in console
  const interval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const remaining = DURATION_SECONDS - elapsed;
    if (remaining > 0) {
      process.stdout.write(`⏱️  Load test running... ${remaining}s remaining (${requestHistory.length} reqs completed)\r`);
    }
  }, 1000);

  // Wait for duration to complete
  await new Promise(resolve => setTimeout(resolve, DURATION_SECONDS * 1000));
  running = false;
  clearInterval(interval);
  console.log('\n\n✅ Load test duration completed. Awaiting final worker cycles...');
  await Promise.all(workers);

  // 3. Tear down Mock Server
  console.log('🛑 Tearing down Mock Server...');
  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', mockServer.pid, '/f', '/t']);
    } else {
      process.kill(-mockServer.pid, 'SIGKILL');
    }
  } catch (e) {
    // ignore
  }

  // 4. Compile statistics
  console.log('\n📈 Compiling baseline stats...');
  const totalRequests = requestHistory.length;
  if (totalRequests === 0) {
    console.error('⚠️ No requests completed. Excel report will not be generated.');
    process.exit(1);
  }

  const successRequests = requestHistory.filter(r => r.status >= 200 && r.status < 300).length;
  const failedRequests = totalRequests - successRequests;
  const successRate = (successRequests / totalRequests) * 100;
  
  let minLatency = Infinity;
  let maxLatency = -Infinity;
  let sumLatency = 0;
  for (let i = 0; i < requestHistory.length; i++) {
    const lat = requestHistory[i].latency;
    if (lat < minLatency) minLatency = lat;
    if (lat > maxLatency) maxLatency = lat;
    sumLatency += lat;
  }
  const avgLatency = sumLatency / totalRequests;
  const avgRps = totalRequests / DURATION_SECONDS;

  // Print console summary
  console.log('----------------------------------------------------');
  console.log(`📊 Baseline Concurrency Run Summary:`);
  console.log(`- Concurrency Target  : ${CONCURRENCY} VUs`);
  console.log(`- Duration            : ${DURATION_SECONDS} seconds`);
  console.log(`- Total Requests Sent : ${totalRequests}`);
  console.log(`- Success Rate        : ${successRate.toFixed(2)}%`);
  console.log(`- Requests / Sec (RPS): ${avgRps.toFixed(1)} req/sec`);
  console.log(`- Latency Average     : ${avgLatency.toFixed(1)} ms`);
  console.log(`- Latency Minimum     : ${minLatency} ms`);
  console.log(`- Latency Maximum     : ${maxLatency} ms`);
  console.log('----------------------------------------------------');

  // Compile second-by-second timeline details
  const timeline = [];
  for (let sec = 0; sec < DURATION_SECONDS; sec++) {
    const secReqs = requestHistory.filter(r => r.elapsedSecond === sec);
    const reqCount = secReqs.length;
    const secLatencies = secReqs.map(r => r.latency);
    const secAvgLatency = reqCount > 0 ? (secLatencies.reduce((acc, curr) => acc + curr, 0) / reqCount) : 0;
    const secSuccess = secReqs.filter(r => r.status >= 200 && r.status < 300).length;
    const secFail = reqCount - secSuccess;

    timeline.push({
      second: sec + 1,
      requests: reqCount,
      rps: reqCount, // since interval is 1s, count = rps
      avgLatency: Math.round(secAvgLatency),
      successCount: secSuccess,
      failCount: secFail
    });
  }

  // 5. Generate Excel Report
  const stats = {
    totalRequests,
    avgRps,
    avgLatency,
    minLatency,
    maxLatency,
    successRate,
    failedRequests,
    concurrency: CONCURRENCY,
    duration: DURATION_SECONDS
  };

  const reportPath = await generateLoadReport(stats, timeline);
  console.log(`\n🎉 Load Test verification finished! report saved to:`);
  console.log(`📂 ${reportPath}`);
  
  process.exit(0);
}

main();
