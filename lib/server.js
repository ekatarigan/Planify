const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');
const { pool, ensureSchema } = require('./db');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(__dirname, '..');
const MAX_BODY_BYTES = 1024 * 1024;
const SESSION_COOKIE = 'planify_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 25;

const ALLOWED_PRIORITIES = new Set(['High', 'Medium', 'Low']);
const ALLOWED_STATUSES = new Set(['To Do', 'In Progress', 'Completed']);
const ALLOWED_EXAM_TYPES = new Set(['UTS', 'UAS', 'Kuis', 'Praktikum']);

const authAttempts = new Map();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

const BLOCKED_STATIC_PATHS = new Set([
  '/server.js',
  '/db.js',
  '/package.json',
  '/package-lock.json',
  '/test_planify.js',
  '/skills-lock.json',
  '/AGENTS.md',
  '/DESIGN.md',
  '/readme.md'
]);

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders
  });
  res.end(body);
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function buildSessionCookie(rawToken, req, maxAgeSeconds) {
  const isSecure = req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted;
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

function checkAuthRateLimit(req) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return true;
  }
  if (entry.count >= AUTH_MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

async function createSession(userId, req) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await pool.query(
    'INSERT INTO planify_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
    [tokenHash, userId, expiresAt.toISOString()]
  );

  return buildSessionCookie(rawToken, req, Math.floor(SESSION_TTL_MS / 1000));
}

async function getAuthenticatedUser(req) {
  const cookies = parseCookies(req.headers.cookie);
  const rawToken = cookies[SESSION_COOKIE];
  if (!rawToken || !/^[a-f0-9]{64}$/.test(rawToken)) return null;

  const tokenHash = hashToken(rawToken);
  const { rows } = await pool.query(
    `SELECT u.id, u.username, u.display_name
     FROM planify_sessions s
     JOIN planify_users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
    [tokenHash]
  );

  if (!rows.length) return null;
  return {
    id: rows[0].id,
    username: rows[0].username,
    displayName: rows[0].display_name,
    tokenHash
  };
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      const parsed = JSON.parse(req.body);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return Promise.resolve(parsed);
      }
    } catch {
      return Promise.reject(Object.assign(new Error('Format JSON tidak valid.'), { statusCode: 400 }));
    }
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload terlalu besar.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(Object.assign(new Error('Body harus berupa JSON object.'), { statusCode: 400 }));
        }
        resolve(parsed);
      } catch {
        reject(Object.assign(new Error('Format JSON tidak valid.'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function formatDateKey(val) {
  if (!val) return new Date().toISOString().slice(0, 10);
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const str = String(val).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : new Date().toISOString().slice(0, 10);
}

function sanitizeSubtasks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const text = String(item.text || '').trim().slice(0, 200);
      if (!text) return null;
      return { text, done: Boolean(item.done) };
    })
    .filter(Boolean)
    .slice(0, 50);
}

function validateTaskInput(body) {
  const name = String(body.name || '').trim().slice(0, 120);
  const course = String(body.course || '').trim().slice(0, 80);
  const deadline = new Date(body.deadline);
  const priority = ALLOWED_PRIORITIES.has(body.priority) ? body.priority : 'Medium';
  const status = ALLOWED_STATUSES.has(body.status) ? body.status : 'To Do';
  const subtasks = sanitizeSubtasks(body.subtasks);
  const notes = String(body.notes || '').trim().slice(0, 500);

  if (!name) return { error: 'Nama tugas wajib diisi.' };
  if (!course) return { error: 'Mata kuliah wajib diisi.' };
  if (Number.isNaN(deadline.getTime())) return { error: 'Format deadline tidak valid.' };

  return {
    data: {
      name,
      course,
      deadline: deadline.toISOString(),
      priority,
      status,
      subtasks,
      notes
    }
  };
}

function mapTaskRow(row) {
  return {
    id: row.id,
    name: row.name,
    course: row.course,
    deadline: new Date(row.deadline).toISOString(),
    priority: row.priority,
    status: row.status,
    subtasks: Array.isArray(row.subtasks) ? row.subtasks : [],
    notes: row.notes || ''
  };
}

function mapExamRow(row) {
  return {
    id: row.id,
    course: row.course,
    type: row.type,
    date: formatDateKey(row.exam_date)
  };
}

function mapProfileRow(row) {
  return {
    userName: row.user_name,
    theme: 'light',
    pomoSettings: {
      focusDuration: row.focus_duration,
      shortBreakDuration: row.short_break_duration,
      longBreakDuration: row.long_break_duration
    },
    notifEnabled: Boolean(row.notif_enabled)
  };
}

async function ensureProfile(userId, defaultName = '') {
  const { rows } = await pool.query(
    `INSERT INTO planify_profiles (client_id, user_name)
     VALUES ($1, $2)
     ON CONFLICT (client_id) DO UPDATE SET client_id = EXCLUDED.client_id
     RETURNING *`,
    [userId, defaultName]
  );
  return rows[0];
}

function clampInt(value, min, max, fallback) {
  const num = Number.parseInt(value, 10);
  if (Number.isNaN(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function normalizeUsername(raw) {
  return String(raw || '').trim().toLowerCase();
}

async function handleAuthApi(req, res, pathname) {
  const method = req.method;

  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = await getAuthenticatedUser(req);
    if (!user) return sendJson(res, 200, { authenticated: false, user: null });
    return sendJson(res, 200, {
      authenticated: true,
      user: { id: user.id, username: user.username, displayName: user.displayName }
    });
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    if (!checkAuthRateLimit(req)) {
      return sendJson(res, 429, { error: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' });
    }

    const body = await readJsonBody(req);
    const username = normalizeUsername(body.user ?? body.username);
    const password = String(body.password || '');
    const displayName = String(body.displayName || '').trim().slice(0, 50) || username;

    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
      return sendJson(res, 400, {
        error: 'Username harus 3-32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung).'
      });
    }
    if (password.length < 6 || password.length > 128) {
      return sendJson(res, 400, { error: 'Password minimal 6 karakter.' });
    }

    const existing = await pool.query('SELECT id FROM planify_users WHERE username = $1', [username]);
    if (existing.rows.length) {
      return sendJson(res, 409, { error: 'Username sudah terdaftar. Gunakan username lain atau masuk.' });
    }

    const userId = 'usr_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    const passwordHash = hashPassword(password);

    await pool.query(
      'INSERT INTO planify_users (id, username, password_hash, display_name) VALUES ($1, $2, $3, $4)',
      [userId, username, passwordHash, displayName]
    );
    await ensureProfile(userId, displayName);

    const cookie = await createSession(userId, req);
    return sendJson(
      res,
      201,
      {
        authenticated: true,
        user: { id: userId, username, displayName }
      },
      { 'Set-Cookie': cookie }
    );
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    if (!checkAuthRateLimit(req)) {
      return sendJson(res, 429, { error: 'Terlalu banyak percobaan login. Coba lagi nanti.' });
    }

    const body = await readJsonBody(req);
    const username = normalizeUsername(body.user ?? body.username);
    const password = String(body.password || '');

    if (!username || !password) {
      return sendJson(res, 400, { error: 'Username dan password wajib diisi.' });
    }

    const { rows } = await pool.query(
      'SELECT id, username, password_hash, display_name FROM planify_users WHERE username = $1',
      [username]
    );

    const userRow = rows[0];
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return sendJson(res, 401, { error: 'Username atau password salah.' });
    }

    await ensureProfile(userRow.id, userRow.display_name);
    const cookie = await createSession(userRow.id, req);

    return sendJson(
      res,
      200,
      {
        authenticated: true,
        user: { id: userRow.id, username: userRow.username, displayName: userRow.display_name }
      },
      { 'Set-Cookie': cookie }
    );
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const user = await getAuthenticatedUser(req);
    if (user) {
      await pool.query('DELETE FROM planify_sessions WHERE token_hash = $1', [user.tokenHash]);
    }
    return sendJson(
      res,
      200,
      { authenticated: false },
      { 'Set-Cookie': buildSessionCookie('', req, 0) }
    );
  }

  return sendJson(res, 404, { error: 'Endpoint autentikasi tidak ditemukan.' });
}

async function handleApi(req, res, parsedUrl) {
  const { pathname, searchParams } = parsedUrl;
  const method = req.method;

  if (pathname === '/api/health' && method === 'GET') {
    const { rows } = await pool.query('SELECT current_database() AS database');
    return sendJson(res, 200, { ok: true, database: rows[0].database });
  }

  if (pathname.startsWith('/api/auth/')) {
    return handleAuthApi(req, res, pathname);
  }

  const user = await getAuthenticatedUser(req);
  if (!user) {
    return sendJson(res, 401, { error: 'Silakan login terlebih dahulu.' });
  }

  const userId = user.id;

  if (pathname === '/api/state' && method === 'GET') {
    const profileRow = await ensureProfile(userId, user.displayName);
    const todayKey = formatDateKey(searchParams.get('date'));

    const [tasksRes, examsRes, statsRes] = await Promise.all([
      pool.query(
        'SELECT * FROM planify_tasks WHERE client_id = $1 ORDER BY deadline ASC, created_at ASC',
        [userId]
      ),
      pool.query(
        'SELECT * FROM planify_exams WHERE client_id = $1 ORDER BY exam_date ASC, created_at ASC',
        [userId]
      ),
      pool.query(
        'SELECT * FROM planify_pomo_stats WHERE client_id = $1 AND stat_date = $2',
        [userId, todayKey]
      )
    ]);

    const statRow = statsRes.rows[0];
    return sendJson(res, 200, {
      user: { id: user.id, username: user.username, displayName: user.displayName },
      profile: mapProfileRow(profileRow),
      tasks: tasksRes.rows.map(mapTaskRow),
      exams: examsRes.rows.map(mapExamRow),
      pomoStats: {
        date: todayKey,
        completedSessions: statRow ? statRow.completed_sessions : 0,
        totalFocusMinutes: statRow ? statRow.total_focus_minutes : 0
      }
    });
  }

  if (pathname === '/api/profile' && method === 'PATCH') {
    const current = await ensureProfile(userId, user.displayName);
    const body = await readJsonBody(req);

    const userName =
      typeof body.userName === 'string'
        ? body.userName.trim().slice(0, 50)
        : current.user_name;
    const pomo = body.pomoSettings && typeof body.pomoSettings === 'object' ? body.pomoSettings : {};
    const focusDuration = clampInt(pomo.focusDuration, 1, 90, current.focus_duration);
    const shortBreakDuration = clampInt(pomo.shortBreakDuration, 1, 30, current.short_break_duration);
    const longBreakDuration = clampInt(pomo.longBreakDuration, 1, 60, current.long_break_duration);
    const notifEnabled =
      typeof body.notifEnabled === 'boolean' ? body.notifEnabled : current.notif_enabled;

    const { rows } = await pool.query(
      `UPDATE planify_profiles
       SET user_name = $2,
           theme = 'light',
           focus_duration = $3,
           short_break_duration = $4,
           long_break_duration = $5,
           notif_enabled = $6,
           updated_at = NOW()
       WHERE client_id = $1
       RETURNING *`,
      [userId, userName, focusDuration, shortBreakDuration, longBreakDuration, notifEnabled]
    );

    if (userName) {
      await pool.query('UPDATE planify_users SET display_name = $2 WHERE id = $1', [userId, userName]);
    }

    return sendJson(res, 200, { profile: mapProfileRow(rows[0]) });
  }

  if (pathname === '/api/tasks' && method === 'POST') {
    await ensureProfile(userId, user.displayName);
    const body = await readJsonBody(req);
    const { data, error } = validateTaskInput(body);
    if (error) return sendJson(res, 400, { error });

    const id = 'task_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    const { rows } = await pool.query(
      `INSERT INTO planify_tasks (id, client_id, name, course, deadline, priority, status, subtasks, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
       RETURNING *`,
      [
        id,
        userId,
        data.name,
        data.course,
        data.deadline,
        data.priority,
        data.status,
        JSON.stringify(data.subtasks),
        data.notes
      ]
    );
    return sendJson(res, 201, { task: mapTaskRow(rows[0]) });
  }

  const taskMatch = pathname.match(/^\/api\/tasks\/([a-zA-Z0-9_-]{1,64})$/);
  if (taskMatch && method === 'PUT') {
    const taskId = taskMatch[1];
    const body = await readJsonBody(req);
    const { data, error } = validateTaskInput(body);
    if (error) return sendJson(res, 400, { error });

    const { rows } = await pool.query(
      `UPDATE planify_tasks
       SET name = $3,
           course = $4,
           deadline = $5,
           priority = $6,
           status = $7,
           subtasks = $8::jsonb,
           notes = $9,
           updated_at = NOW()
       WHERE id = $1 AND client_id = $2
       RETURNING *`,
      [
        taskId,
        userId,
        data.name,
        data.course,
        data.deadline,
        data.priority,
        data.status,
        JSON.stringify(data.subtasks),
        data.notes
      ]
    );
    if (!rows.length) return sendJson(res, 404, { error: 'Tugas tidak ditemukan.' });
    return sendJson(res, 200, { task: mapTaskRow(rows[0]) });
  }

  if (taskMatch && method === 'DELETE') {
    const taskId = taskMatch[1];
    const { rowCount } = await pool.query(
      'DELETE FROM planify_tasks WHERE id = $1 AND client_id = $2',
      [taskId, userId]
    );
    if (!rowCount) return sendJson(res, 404, { error: 'Tugas tidak ditemukan.' });
    return sendJson(res, 200, { deleted: true, id: taskId });
  }

  if (pathname === '/api/exams' && method === 'POST') {
    await ensureProfile(userId, user.displayName);
    const body = await readJsonBody(req);
    const course = String(body.course || '').trim().slice(0, 80);
    const type = ALLOWED_EXAM_TYPES.has(body.type) ? body.type : 'UAS';
    const date = String(body.date || '').slice(0, 10);

    if (!course) return sendJson(res, 400, { error: 'Mata kuliah ujian wajib diisi.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return sendJson(res, 400, { error: 'Tanggal ujian tidak valid.' });
    }

    const id = 'exam_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    const { rows } = await pool.query(
      `INSERT INTO planify_exams (id, client_id, course, type, exam_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [id, userId, course, type, date]
    );
    return sendJson(res, 201, { exam: mapExamRow(rows[0]) });
  }

  const examMatch = pathname.match(/^\/api\/exams\/([a-zA-Z0-9_-]{1,64})$/);
  if (examMatch && method === 'DELETE') {
    const examId = examMatch[1];
    const { rowCount } = await pool.query(
      'DELETE FROM planify_exams WHERE id = $1 AND client_id = $2',
      [examId, userId]
    );
    if (!rowCount) return sendJson(res, 404, { error: 'Jadwal ujian tidak ditemukan.' });
    return sendJson(res, 200, { deleted: true, id: examId });
  }

  if (pathname === '/api/pomo/stats' && method === 'PUT') {
    await ensureProfile(userId, user.displayName);
    const body = await readJsonBody(req);
    const statDate = formatDateKey(body.date);
    const completedSessions = clampInt(body.completedSessions, 0, 500, 0);
    const totalFocusMinutes = clampInt(body.totalFocusMinutes, 0, 1440, 0);

    const { rows } = await pool.query(
      `INSERT INTO planify_pomo_stats (client_id, stat_date, completed_sessions, total_focus_minutes)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (client_id, stat_date)
       DO UPDATE SET completed_sessions = EXCLUDED.completed_sessions,
                     total_focus_minutes = EXCLUDED.total_focus_minutes
       RETURNING *`,
      [userId, statDate, completedSessions, totalFocusMinutes]
    );
    return sendJson(res, 200, {
      pomoStats: {
        date: formatDateKey(rows[0].stat_date),
        completedSessions: rows[0].completed_sessions,
        totalFocusMinutes: rows[0].total_focus_minutes
      }
    });
  }

  if (pathname === '/api/import' && method === 'POST') {
    await ensureProfile(userId, user.displayName);
    const body = await readJsonBody(req);
    if (!Array.isArray(body.tasks)) {
      return sendJson(res, 400, { error: 'File cadangan harus memuat array tasks.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      await client.query('DELETE FROM planify_tasks WHERE client_id = $1', [userId]);
      await client.query('DELETE FROM planify_exams WHERE client_id = $1', [userId]);

      for (const rawTask of body.tasks.slice(0, 500)) {
        const { data, error } = validateTaskInput(rawTask || {});
        if (error) continue;
        const id = 'task_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
        await client.query(
          `INSERT INTO planify_tasks (id, client_id, name, course, deadline, priority, status, subtasks, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)`,
          [
            id,
            userId,
            data.name,
            data.course,
            data.deadline,
            data.priority,
            data.status,
            JSON.stringify(data.subtasks),
            data.notes
          ]
        );
      }

      if (Array.isArray(body.exams)) {
        for (const rawExam of body.exams.slice(0, 100)) {
          if (!rawExam || !rawExam.course || !/^\d{4}-\d{2}-\d{2}$/.test(String(rawExam.date || ''))) {
            continue;
          }
          const id = 'exam_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
          const type = ALLOWED_EXAM_TYPES.has(rawExam.type) ? rawExam.type : 'UAS';
          await client.query(
            `INSERT INTO planify_exams (id, client_id, course, type, exam_date)
             VALUES ($1, $2, $3, $4, $5)`,
            [id, userId, String(rawExam.course).trim().slice(0, 80), type, String(rawExam.date).slice(0, 10)]
          );
        }
      }

      const pomo = body.pomoSettings && typeof body.pomoSettings === 'object' ? body.pomoSettings : {};
      await client.query(
        `UPDATE planify_profiles
         SET user_name = COALESCE(NULLIF($2, ''), user_name),
             focus_duration = $3,
             short_break_duration = $4,
             long_break_duration = $5,
             updated_at = NOW()
         WHERE client_id = $1`,
        [
          userId,
          typeof body.userName === 'string' ? body.userName.trim().slice(0, 50) : '',
          clampInt(pomo.focusDuration, 1, 90, 25),
          clampInt(pomo.shortBreakDuration, 1, 30, 5),
          clampInt(pomo.longBreakDuration, 1, 60, 15)
        ]
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return sendJson(res, 200, { imported: true });
  }

  if (pathname === '/api/data' && method === 'DELETE') {
    await pool.query('DELETE FROM planify_tasks WHERE client_id = $1', [userId]);
    await pool.query('DELETE FROM planify_exams WHERE client_id = $1', [userId]);
    await pool.query('DELETE FROM planify_pomo_stats WHERE client_id = $1', [userId]);
    await pool.query(
      `UPDATE planify_profiles
       SET focus_duration = 25, short_break_duration = 5, long_break_duration = 15, notif_enabled = FALSE, updated_at = NOW()
       WHERE client_id = $1`,
      [userId]
    );
    return sendJson(res, 200, { cleared: true });
  }

  return sendJson(res, 404, { error: 'Endpoint tidak ditemukan.' });
}

function serveStatic(req, res, pathname) {
  const relPath = pathname === '/' ? '/index.html' : pathname;

  if (
    relPath.includes('..') ||
    relPath.startsWith('/.') ||
    relPath.startsWith('/node_modules') ||
    relPath.startsWith('/lib') ||
    relPath.startsWith('/api') ||
    BLOCKED_STATIC_PATHS.has(relPath)
  ) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }

  const filePath = path.resolve(ROOT_DIR, '.' + relPath);
  if (!filePath.startsWith(ROOT_DIR + path.sep) && filePath !== path.join(ROOT_DIR, 'index.html')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

async function requestHandler(req, res) {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (parsedUrl.pathname.startsWith('/api/')) {
      await ensureSchema();
      await handleApi(req, res, parsedUrl);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }
    serveStatic(req, res, parsedUrl.pathname);
  } catch (err) {
    const status = err.statusCode || 500;
    const message = status >= 500 ? 'Terjadi kesalahan pada server.' : err.message;
    if (status >= 500) {
      console.error('Server error:', err.message);
    }
    if (!res.headersSent) {
      sendJson(res, status, { error: message });
    }
  }
}

if (require.main === module) {
  const server = http.createServer(requestHandler);
  ensureSchema()
    .then(() => {
      server.listen(PORT, () => {
        console.log(`Planify server running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize database schema:', err.message);
      process.exit(1);
    });
}

module.exports = requestHandler;
