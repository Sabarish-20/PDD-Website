/**
 * Functional correctness tests against the real mock backend
 * (backend/mock-supabase/server.js), run on http://localhost:54321.
 *
 * Unlike the security DAST matrix (which probes for missing auth/injection/etc),
 * these tests assume a well-formed, authorized-shaped request and verify the
 * backend does the CORRECT thing functionally: correct status codes, correct
 * response shape, correct filtering/sorting, correct data round-tripping.
 *
 * Requires the mock server to already be running on port 54321.
 */
import { expect } from 'chai';
import http from 'http';

const HOST = 'localhost';
const PORT = 54321;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (payload) headers['Content-Length'] = Buffer.byteLength(payload);
    const req = http.request({ hostname: HOST, port: PORT, path, method, headers }, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        let parsed = null;
        try { parsed = data ? JSON.parse(data) : null; } catch { parsed = data; }
        resolve({ status: res.statusCode, body: parsed });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

const TABLES = ['profiles', 'memories', 'journal_entries', 'collaborators'];
const MEMORY_TYPES = ['Photo', 'Voice Note', 'Video', 'Written Story'];
const EMOTIONS = ['Happy', 'Funny', 'Proud', 'Bittersweet', 'Peaceful'];
const RELATIONSHIPS = ['Parent', 'Spouse', 'Sibling', 'Child', 'Grandparent', 'Friend', 'Other'];
const GENDERS = ['Female', 'Male', 'Other'];
const MOODS = [0, 1, 2, 3, 4];

describe('Functional — Mock Backend CRUD Correctness', function () {
  this.timeout(15000);

  before(async () => {
    const res = await request('GET', '/');
    expect(res.status, 'mock server must be running on :54321 for functional backend tests').to.equal(200);
  });

  // ==========================================================================
  // GROUP A: health + table existence
  // ==========================================================================
  describe('Health & table availability', () => {
    it('TC-FN-BE-001: root health endpoint reports running status', async () => {
      const res = await request('GET', '/');
      expect(res.status).to.equal(200);
      expect(res.body.status).to.equal('Mock Supabase Server Running');
    });

    let idx = 1;
    for (const table of TABLES) {
      idx++;
      it(`TC-FN-BE-${String(idx).padStart(3, '0')}: GET /rest/v1/${table} returns an array`, async () => {
        const res = await request('GET', `/rest/v1/${table}`);
        expect(res.status).to.equal(200);
        expect(res.body).to.be.an('array');
      });
    }
  });

  // ==========================================================================
  // GROUP B: profile domain-value round-tripping (relationship x gender)
  // ==========================================================================
  describe('Profile creation round-trips every real relationship x gender combination', () => {
    let idx = 0;
    for (const relationship of RELATIONSHIPS) {
      for (const gender of GENDERS) {
        idx++;
        const uid = `func-user-${idx}-${Date.now()}`;
        it(`TC-FN-BE-PROFILE-${String(idx).padStart(3, '0')}: relationship="${relationship}", gender="${gender}" persists and round-trips exactly`, async () => {
          const created = await request('POST', '/rest/v1/profiles', {
            user_id: uid, full_name: `Test ${relationship} ${gender}`, relationship, gender
          });
          expect(created.status).to.equal(201);
          expect(created.body.relationship).to.equal(relationship);
          expect(created.body.gender).to.equal(gender);
          expect(created.body.id).to.be.a('string');
          expect(created.body.created_at).to.be.a('string');

          const fetched = await request('GET', `/rest/v1/profiles?user_id=eq.${uid}`);
          expect(fetched.status).to.equal(200);
          expect(fetched.body).to.have.lengthOf(1);
          expect(fetched.body[0].relationship).to.equal(relationship);
          expect(fetched.body[0].gender).to.equal(gender);
        });
      }
    }
  });

  // ==========================================================================
  // GROUP C: memory domain-value round-tripping (type x emotion)
  // ==========================================================================
  describe('Memory creation round-trips every real type x emotion combination', () => {
    let idx = 0;
    for (const type of MEMORY_TYPES) {
      for (const emotion of EMOTIONS) {
        idx++;
        const uid = `func-mem-user-${idx}-${Date.now()}`;
        it(`TC-FN-BE-MEMORY-${String(idx).padStart(3, '0')}: type="${type}", emotion="${emotion}" persists and round-trips exactly`, async () => {
          const created = await request('POST', '/rest/v1/memories', {
            user_id: uid, title: `${type} memory (${emotion})`, type, emotion,
            memory_date: '2024-01-15T00:00:00.000Z'
          });
          expect(created.status).to.equal(201);
          expect(created.body.type).to.equal(type);
          expect(created.body.emotion).to.equal(emotion);

          const fetched = await request('GET', `/rest/v1/memories?user_id=eq.${uid}`);
          expect(fetched.body).to.have.lengthOf(1);
          expect(fetched.body[0].title).to.equal(`${type} memory (${emotion})`);
        });
      }
    }
  });

  // ==========================================================================
  // GROUP D: journal mood round-tripping (0-4)
  // ==========================================================================
  describe('Journal entry creation round-trips every real mood value', () => {
    let idx = 0;
    for (const mood of MOODS) {
      idx++;
      const uid = `func-journal-user-${idx}-${Date.now()}`;
      it(`TC-FN-BE-JOURNAL-${idx}: mood=${mood} persists and round-trips exactly`, async () => {
        const created = await request('POST', '/rest/v1/journal_entries', {
          user_id: uid, mood, text: `Entry with mood ${mood}`, date: '2024-01-15'
        });
        expect(created.status).to.equal(201);
        expect(created.body.mood).to.equal(mood);

        const fetched = await request('GET', `/rest/v1/journal_entries?user_id=eq.${uid}`);
        expect(fetched.body[0].mood).to.equal(mood);
      });
    }
  });

  // ==========================================================================
  // GROUP E: filtering, sorting, update, delete correctness per table
  // ==========================================================================
  describe('Filter / sort / update / delete correctness per table', () => {
    let idx = 0;
    for (const table of TABLES) {
      idx++;
      const uidBase = `func-crud-${table}-${Date.now()}`;

      it(`TC-FN-BE-FILTER-${idx}-A: eq. filter on ${table} returns only matching records`, async () => {
        const uidA = `${uidBase}-a`;
        const uidB = `${uidBase}-b`;
        await request('POST', `/rest/v1/${table}`, { user_id: uidA, title: 'A', name: 'A', full_name: 'A' });
        await request('POST', `/rest/v1/${table}`, { user_id: uidB, title: 'B', name: 'B', full_name: 'B' });

        const resA = await request('GET', `/rest/v1/${table}?user_id=eq.${uidA}`);
        expect(resA.body).to.have.lengthOf(1);
        expect(resA.body[0].user_id).to.equal(uidA);

        const resB = await request('GET', `/rest/v1/${table}?user_id=eq.${uidB}`);
        expect(resB.body).to.have.lengthOf(1);
        expect(resB.body[0].user_id).to.equal(uidB);
      });

      it(`TC-FN-BE-FILTER-${idx}-B: non-matching eq. filter on ${table} returns an empty array`, async () => {
        const res = await request('GET', `/rest/v1/${table}?user_id=eq.definitely-nonexistent-user-id-xyz`);
        expect(res.status).to.equal(200);
        expect(res.body).to.be.an('array').that.is.empty;
      });

      it(`TC-FN-BE-UPDATE-${idx}: PATCH updates the matching record's field on ${table}`, async () => {
        const uid = `${uidBase}-update`;
        await request('POST', `/rest/v1/${table}`, { user_id: uid, title: 'Before', name: 'Before', full_name: 'Before' });
        const patched = await request('PATCH', `/rest/v1/${table}?user_id=eq.${uid}`, { title: 'After', name: 'After', full_name: 'After' });
        expect(patched.status).to.equal(200);
        expect(patched.body).to.have.lengthOf(1);
        expect(patched.body[0].title).to.equal('After');

        const fetched = await request('GET', `/rest/v1/${table}?user_id=eq.${uid}`);
        expect(fetched.body[0].title).to.equal('After');
      });

      it(`TC-FN-BE-DELETE-${idx}: DELETE removes the matching record from ${table}`, async () => {
        const uid = `${uidBase}-delete`;
        await request('POST', `/rest/v1/${table}`, { user_id: uid, title: 'ToDelete', name: 'ToDelete', full_name: 'ToDelete' });
        const del = await request('DELETE', `/rest/v1/${table}?user_id=eq.${uid}`);
        expect(del.status).to.equal(204);

        const fetched = await request('GET', `/rest/v1/${table}?user_id=eq.${uid}`);
        expect(fetched.body).to.be.an('array').that.is.empty;
      });

      it(`TC-FN-BE-SORT-${idx}-ASC: order=created_at.asc on ${table} sorts oldest first`, async () => {
        const uid = `${uidBase}-sort`;
        await request('POST', `/rest/v1/${table}`, { user_id: uid, title: 'First', name: 'First', full_name: 'First' });
        await new Promise((r) => setTimeout(r, 20));
        await request('POST', `/rest/v1/${table}`, { user_id: uid, title: 'Second', name: 'Second', full_name: 'Second' });

        const res = await request('GET', `/rest/v1/${table}?user_id=eq.${uid}&order=created_at.asc`);
        expect(res.body).to.have.lengthOf(2);
        expect(res.body[0].title).to.equal('First');
        expect(res.body[1].title).to.equal('Second');
      });

      it(`TC-FN-BE-SORT-${idx}-DESC: order=created_at.desc on ${table} sorts newest first`, async () => {
        const uid = `${uidBase}-sort-desc`;
        await request('POST', `/rest/v1/${table}`, { user_id: uid, title: 'Older', name: 'Older', full_name: 'Older' });
        await new Promise((r) => setTimeout(r, 20));
        await request('POST', `/rest/v1/${table}`, { user_id: uid, title: 'Newer', name: 'Newer', full_name: 'Newer' });

        const res = await request('GET', `/rest/v1/${table}?user_id=eq.${uid}&order=created_at.desc`);
        expect(res.body).to.have.lengthOf(2);
        expect(res.body[0].title).to.equal('Newer');
        expect(res.body[1].title).to.equal('Older');
      });
    }
  });

  // ==========================================================================
  // GROUP F: bulk insert correctness
  // ==========================================================================
  describe('Bulk (array-body) insert correctness', () => {
    let idx = 0;
    for (const table of TABLES) {
      idx++;
      it(`TC-FN-BE-BULK-${idx}: inserting an array of 3 records into ${table} inserts all 3`, async () => {
        const uid = `func-bulk-${table}-${Date.now()}`;
        const records = [1, 2, 3].map(n => ({ user_id: uid, title: `Bulk ${n}`, name: `Bulk ${n}`, full_name: `Bulk ${n}` }));
        const res = await request('POST', `/rest/v1/${table}`, records);
        expect(res.status).to.equal(201);
        expect(res.body).to.have.lengthOf(3);

        const fetched = await request('GET', `/rest/v1/${table}?user_id=eq.${uid}`);
        expect(fetched.body).to.have.lengthOf(3);
      });
    }
  });

  // ==========================================================================
  // GROUP G: auth endpoint response-shape correctness
  // ==========================================================================
  describe('Auth endpoint response shape correctness', () => {
    it('TC-FN-BE-AUTH-001: signup returns a well-formed session object', async () => {
      const res = await request('POST', '/auth/v1/signup', { email: 'functional-test@griefbridge.app', password: 'password123' });
      expect(res.status).to.equal(200);
      expect(res.body.access_token).to.be.a('string');
      expect(res.body.token_type).to.equal('bearer');
      expect(res.body.user.email).to.equal('functional-test@griefbridge.app');
      expect(res.body.user.role).to.equal('authenticated');
    });

    it('TC-FN-BE-AUTH-002: signup echoes back the supplied email exactly', async () => {
      const res = await request('POST', '/auth/v1/signup', { email: 'another-user@griefbridge.app', password: 'password123' });
      expect(res.body.user.email).to.equal('another-user@griefbridge.app');
    });

    it('TC-FN-BE-AUTH-003: token (login) returns a well-formed session object', async () => {
      const res = await request('POST', '/auth/v1/token', { email: 'login-test@griefbridge.app', password: 'password123' });
      expect(res.status).to.equal(200);
      expect(res.body.access_token).to.be.a('string');
      expect(res.body.user.id).to.equal('mock-user-uuid-12345');
    });

    it('TC-FN-BE-AUTH-004: logout returns 204 No Content', async () => {
      const res = await request('POST', '/auth/v1/logout');
      expect(res.status).to.equal(204);
    });

    const emails = [
      'user.name@griefbridge.app', 'user+tag@griefbridge.app', 'a@griefbridge.app',
      'very.long.email.address.for.testing@griefbridge.app', 'user123@griefbridge.app'
    ];
    let idx = 4;
    for (const email of emails) {
      idx++;
      it(`TC-FN-BE-AUTH-${String(idx).padStart(3, '0')}: signup handles email format "${email}" correctly`, async () => {
        const res = await request('POST', '/auth/v1/signup', { email, password: 'password123' });
        expect(res.status).to.equal(200);
        expect(res.body.user.email).to.equal(email);
      });
    }
  });

  // ==========================================================================
  // GROUP H: maybeSingle-style single-object response correctness
  // ==========================================================================
  describe('Single-object response (Accept: application/vnd.pgrst.object+json) correctness', () => {
    it('TC-FN-BE-SINGLE-001: returns 406 when no rows match', async () => {
      const res = await new Promise((resolve) => {
        const req = http.request({ hostname: HOST, port: PORT, path: '/rest/v1/profiles?user_id=eq.nonexistent-single-test', method: 'GET', headers: { accept: 'application/vnd.pgrst.object+json' } }, (r) => {
          let data = ''; r.on('data', c => data += c); r.on('end', () => resolve({ status: r.statusCode, body: JSON.parse(data) }));
        });
        req.end();
      });
      expect(res.status).to.equal(406);
      expect(res.body.code).to.equal('PGRST116');
    });

    it('TC-FN-BE-SINGLE-002: returns the single object (not an array) when exactly one row matches', async () => {
      const uid = `func-single-${Date.now()}`;
      await request('POST', '/rest/v1/profiles', { user_id: uid, full_name: 'Single Test' });
      const res = await new Promise((resolve) => {
        const req = http.request({ hostname: HOST, port: PORT, path: `/rest/v1/profiles?user_id=eq.${uid}`, method: 'GET', headers: { accept: 'application/vnd.pgrst.object+json' } }, (r) => {
          let data = ''; r.on('data', c => data += c); r.on('end', () => resolve({ status: r.statusCode, body: JSON.parse(data) }));
        });
        req.end();
      });
      expect(res.status).to.equal(200);
      expect(res.body).to.not.be.an('array');
      expect(res.body.full_name).to.equal('Single Test');
    });
  });
});
