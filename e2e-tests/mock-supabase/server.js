import express from 'express';
import cors from 'cors';

const app = express();
const port = 54321;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// In-memory database
const db = {
  profiles: [],
  memories: [],
  journal_entries: [],
  collaborators: []
};

// Logger middleware
app.use((req, res, next) => {
  console.log(`[Mock Supabase] ${req.method} ${req.url}`);
  next();
});

// --- Auth Endpoints ---

// Sign Up / Register
app.post('/auth/v1/signup', (req, res) => {
  const { email, password } = req.body;
  const userId = `mock-user-uuid-${Math.random().toString(36).substring(2, 10)}`;
  
  res.status(200).json({
    access_token: `mock-jwt-token-for-${userId}`,
    token_type: 'bearer',
    expires_in: 3600,
    refresh_token: `mock-refresh-token-${userId}`,
    user: {
      id: userId,
      email: email || 'user@griefbridge.app',
      role: 'authenticated',
      aud: 'authenticated',
      created_at: new Date().toISOString()
    }
  });
});

// Sign In / Token
app.post('/auth/v1/token', (req, res) => {
  const { email, password } = req.body;
  const userId = 'mock-user-uuid-12345'; // Standard mock ID for stable tests
  
  res.status(200).json({
    access_token: `mock-jwt-token-for-${userId}`,
    token_type: 'bearer',
    expires_in: 3600,
    refresh_token: `mock-refresh-token-${userId}`,
    user: {
      id: userId,
      email: email || 'user@griefbridge.app',
      role: 'authenticated',
      aud: 'authenticated',
      created_at: new Date().toISOString()
    }
  });
});

// Sign Out
app.post('/auth/v1/logout', (req, res) => {
  res.status(204).send();
});

// --- Database REST Endpoints ---

// Get items
app.get('/rest/v1/:table', (req, res) => {
  const { table } = req.params;
  const items = db[table] || [];

  // Parse simple filters in query e.g. user_id=eq.uuid
  let filteredItems = [...items];
  
  Object.keys(req.query).forEach(key => {
    if (req.query[key].startsWith('eq.')) {
      const val = req.query[key].replace('eq.', '');
      filteredItems = filteredItems.filter(item => String(item[key]) === val);
    }
  });

  // Handle order by parameter if present (like date.desc)
  if (req.query.order) {
    const parts = req.query.order.split('.');
    const field = parts[0];
    const desc = parts[1] === 'desc';
    filteredItems.sort((a, b) => {
      if (a[field] < b[field]) return desc ? 1 : -1;
      if (a[field] > b[field]) return desc ? -1 : 1;
      return 0;
    });
  }

  // Handle single result requests e.g. maybeSingle() header
  if (req.headers['accept'] === 'application/vnd.pgrst.object+json') {
    if (filteredItems.length === 0) {
      return res.status(406).json({ message: 'No rows found', code: 'PGRST116' });
    }
    return res.status(200).json(filteredItems[0]);
  }

  res.status(200).json(filteredItems);
});

// Insert items
app.post('/rest/v1/:table', (req, res) => {
  const { table } = req.params;
  if (!db[table]) db[table] = [];

  let inputData = req.body;
  const arrayToInsert = Array.isArray(inputData) ? inputData : [inputData];
  const inserted = [];

  arrayToInsert.forEach(item => {
    const newRecord = {
      id: `id-${Math.random().toString(36).substring(2, 10)}`,
      created_at: new Date().toISOString(),
      ...item
    };
    db[table].push(newRecord);
    inserted.push(newRecord);
  });

  // Respond with the appropriate representation based on headers.
  // supabase-js's .single()/.maybeSingle() sends
  // Accept: application/vnd.pgrst.object+json to request a single JSON object
  // back instead of an array, even when the insert body itself was an array
  // of one item (e.g. `.insert([record]).select().single()`, used throughout
  // the app). Without honoring this header, the client receives `[record]`
  // instead of `record`, silently breaking every field read off the result
  // (e.g. `profile.full_name` on an array is undefined).
  if (req.headers['accept'] === 'application/vnd.pgrst.object+json') {
    return res.status(201).json(inserted[0]);
  }
  res.status(201).json(Array.isArray(inputData) ? inserted : inserted[0]);
});

// Update items
app.patch('/rest/v1/:table', (req, res) => {
  const { table } = req.params;
  const items = db[table] || [];

  // Parse filters
  let indexesToUpdate = [];
  items.forEach((item, idx) => {
    let match = true;
    Object.keys(req.query).forEach(key => {
      if (req.query[key].startsWith('eq.')) {
        const val = req.query[key].replace('eq.', '');
        if (String(item[key]) !== val) match = false;
      }
    });
    if (match) indexesToUpdate.push(idx);
  });

  indexesToUpdate.forEach(idx => {
    items[idx] = { ...items[idx], ...req.body };
  });

  const updatedRecords = indexesToUpdate.map(idx => items[idx]);
  res.status(200).json(updatedRecords);
});

// Delete items
app.delete('/rest/v1/:table', (req, res) => {
  const { table } = req.params;
  if (!db[table]) return res.status(204).send();

  const originalLength = db[table].length;

  db[table] = db[table].filter(item => {
    let shouldKeep = false;
    Object.keys(req.query).forEach(key => {
      if (req.query[key].startsWith('eq.')) {
        const val = req.query[key].replace('eq.', '');
        if (String(item[key]) !== val) shouldKeep = true;
      }
    });
    return shouldKeep;
  });

  res.status(204).send();
});

// Root endpoint status check
app.get('/', (req, res) => {
  res.status(200).json({ status: 'Mock Supabase Server Running', port });
});

// Test-only utility endpoint: resets the in-memory database to a clean slate.
// Used by automated test suites (Selenium/Appium) to get isolated state between
// test files without needing to restart the whole server process each time.
// Intentionally NOT part of the Supabase-mimicking /auth or /rest/v1 surface.
app.post('/_test/reset', (req, res) => {
  db.profiles = [];
  db.memories = [];
  db.journal_entries = [];
  db.collaborators = [];
  res.status(200).json({ reset: true });
});

app.listen(port, () => {
  console.log(`🚀 Mock Supabase server is running on http://localhost:${port}`);
});
