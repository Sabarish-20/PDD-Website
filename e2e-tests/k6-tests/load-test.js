import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 20 },
    { duration: '30s', target: 50 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = 'http://localhost:54321';

export default function () {
  // 1. Health Check
  const healthRes = http.get(`${BASE_URL}/`);
  check(healthRes, {
    'health check status is 200': (r) => r.status === 200,
  });

  // 2. Auth token check
  const authPayload = JSON.stringify({
    email: `user_${__VU}_${__ITER}@griefbridge.app`,
    password: 'Password123!',
  });
  const authHeaders = { 'Content-Type': 'application/json' };
  const authRes = http.post(`${BASE_URL}/auth/v1/token`, authPayload, { headers: authHeaders });

  check(authRes, {
    'auth status is 200': (r) => r.status === 200,
    'has access token': (r) => JSON.parse(r.body).access_token !== undefined,
  });

  // 3. Fetch Profiles
  const profileRes = http.get(`${BASE_URL}/rest/v1/profiles?user_id=eq.mock-user-uuid-12345`);
  check(profileRes, {
    'fetch profiles status is 200': (r) => r.status === 200,
  });

  // 4. Create Memory Entry
  const memoryPayload = JSON.stringify({
    title: `Memory VU ${__VU} Iter ${__ITER}`,
    emotion: 'Hopeful',
    content: 'Shared memory test entry',
    user_id: 'mock-user-uuid-12345',
  });
  const memoryRes = http.post(`${BASE_URL}/rest/v1/memories`, memoryPayload, { headers: authHeaders });
  check(memoryRes, {
    'create memory status is 201': (r) => r.status === 201,
  });

  sleep(0.5);
}
