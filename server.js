const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { Server } = require('socket.io');
const { PLAYERS, SET_NAMES } = require('./data/players');
const Captaincy = require('./public/captaincy');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingTimeout: 10000,
  pingInterval: 5000
});

const PORT = process.env.PORT || 3000;
const MIN_BASE_PRICE_LAKHS = 30;
const DISCONNECT_GRACE_MS = 60000;
const TRANSITION_DELAY_MS = 2500;

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// =========================================================
// USER AUTHENTICATION & PERSISTENT POSTGRESQL STORAGE (v7.1)
// =========================================================
let Pool = null;
try {
  ({ Pool } = require('pg'));
} catch {
  Pool = null;
}

const AUTH_SECRET = process.env.AUTH_SECRET || 'ipl-mega-auction-secret-2026';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const DATABASE_URL = String(process.env.DATABASE_URL || '').trim();
const USERS_FILE = path.join(__dirname, 'data', 'users.json');
const ROOMS_FILE = path.join(__dirname, 'data', 'rooms.json');
const ROOM_RETENTION_DAYS = 14;
const PLAYER_BY_ID = new Map(PLAYERS.map(p => [p.id, p]));

const usersByEmail = new Map();
const usersById = new Map();

let dbPool = null;
let dbInitPromise = null;
let dbReady = false;

if (DATABASE_URL && Pool) {
  const isLocalDb = /localhost|127\.0\.0\.1/i.test(DATABASE_URL);
  dbPool = new Pool({
    connectionString: DATABASE_URL,
    ssl: isLocalDb ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });
  dbPool.on('error', (err) => {
    console.error('[DB] Idle PostgreSQL client error:', err.message);
  });
}

function rowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    provider: row.provider || 'email',
    passwordHash: row.password_hash || null,
    picture: row.picture || null,
    tagline: row.tagline || '',
    favoriteTeam: row.favorite_team || '',
    profileCompleted: Boolean(row.profile_completed),
    termsAcceptedAt: row.terms_accepted_at || null
  };
}

function cacheUser(user) {
  if (!user) return;
  usersByEmail.set(user.email, user);
  usersById.set(user.id, user);
}

function loadLocalUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const arr = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
      arr.forEach(cacheUser);
    }
  } catch {}
}

function saveLocalUsers() {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(Array.from(usersById.values()), null, 2));
  } catch {}
}

async function ensureDbReady() {
  if (!dbPool) return false;
  if (dbReady) return true;
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS auction_users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          provider TEXT NOT NULL DEFAULT 'email',
          password_hash TEXT,
          picture TEXT,
          tagline TEXT,
          favorite_team TEXT,
          profile_completed BOOLEAN NOT NULL DEFAULT FALSE,
          terms_accepted_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await dbPool.query(`ALTER TABLE auction_users ADD COLUMN IF NOT EXISTS tagline TEXT`);
      await dbPool.query(`ALTER TABLE auction_users ADD COLUMN IF NOT EXISTS favorite_team TEXT`);
      await dbPool.query(`ALTER TABLE auction_users ADD COLUMN IF NOT EXISTS profile_completed BOOLEAN NOT NULL DEFAULT FALSE`);
      await dbPool.query(`ALTER TABLE auction_users ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ`);
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS auction_rooms (
          code TEXT PRIMARY KEY,
          state JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await dbPool.query(
        `DELETE FROM auction_rooms WHERE updated_at < NOW() - INTERVAL '${ROOM_RETENTION_DAYS} days'`
      ).catch(() => {});
      const { rows } = await dbPool.query(
        'SELECT id, name, email, provider, password_hash, picture, tagline, favorite_team, profile_completed, terms_accepted_at FROM auction_users'
      );
      rows.forEach(r => cacheUser(rowToUser(r)));
      dbReady = true;
      console.log(`[DB] PostgreSQL connected & ready (${rows.length} persisted accounts loaded)`);
      return true;
    })().catch((err) => {
      dbInitPromise = null;
      dbReady = false;
      console.error('[DB] PostgreSQL initialization failed:', err.message);
      throw err;
    });
  }
  return dbInitPromise;
}

if (dbPool) {
  ensureDbReady().catch(() => {});
} else {
  loadLocalUsers();
  console.warn('[DB] DATABASE_URL not set — using local data/users.json (ephemeral on Render free tier).');
}

async function findUserByEmail(email) {
  if (dbPool) {
    await ensureDbReady();
    const { rows } = await dbPool.query(
      'SELECT id, name, email, provider, password_hash, picture, tagline, favorite_team, profile_completed, terms_accepted_at FROM auction_users WHERE email = $1 LIMIT 1',
      [email]
    );
    const user = rowToUser(rows[0]);
    if (user) cacheUser(user);
    return user;
  }
  return usersByEmail.get(email) || null;
}

async function findUserById(id) {
  if (dbPool) {
    await ensureDbReady();
    const { rows } = await dbPool.query(
      'SELECT id, name, email, provider, password_hash, picture, tagline, favorite_team, profile_completed, terms_accepted_at FROM auction_users WHERE id = $1 LIMIT 1',
      [id]
    );
    const user = rowToUser(rows[0]);
    if (user) cacheUser(user);
    return user;
  }
  return usersById.get(id) || null;
}

async function persistUser(user, { allowClearPicture = false } = {}) {
  cacheUser(user);
  if (dbPool) {
    await ensureDbReady();
    const picExpr = allowClearPicture
      ? 'EXCLUDED.picture'
      : 'COALESCE(EXCLUDED.picture, auction_users.picture)';
    await dbPool.query(
      `INSERT INTO auction_users (id, name, email, provider, password_hash, picture, tagline, favorite_team, profile_completed, terms_accepted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (email) DO UPDATE SET
         name = EXCLUDED.name,
         picture = ${picExpr},
         tagline = EXCLUDED.tagline,
         favorite_team = EXCLUDED.favorite_team,
         profile_completed = EXCLUDED.profile_completed,
         terms_accepted_at = COALESCE(EXCLUDED.terms_accepted_at, auction_users.terms_accepted_at),
         password_hash = COALESCE(EXCLUDED.password_hash, auction_users.password_hash),
         updated_at = NOW()`,
      [
        user.id,
        user.name,
        user.email,
        user.provider || 'email',
        user.passwordHash || null,
        user.picture || null,
        user.tagline || '',
        user.favoriteTeam || '',
        Boolean(user.profileCompleted),
        user.termsAcceptedAt || null
      ]
    );
  } else {
    saveLocalUsers();
  }
}

// =========================================================
// PERSISTENT AUCTION ROOMS (MULTI-DAY RESUME, DEMO EXCLUDED)
// =========================================================
const roomSaveTimers = new Map();

function loadLocalRoomsMap() {
  try {
    if (fs.existsSync(ROOMS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8'));
      return parsed && typeof parsed === 'object' ? parsed : {};
    }
  } catch {}
  return {};
}

function saveLocalRoomsMap(mapObj) {
  try {
    fs.writeFileSync(ROOMS_FILE, JSON.stringify(mapObj));
  } catch {}
}

function snapshotRoomForStorage(room) {
  if (!room || room.isDemoMode) return null;

  const participants = {};
  Object.values(room.participants || {}).forEach(p => {
    participants[p.sessionId] = {
      sessionId: p.sessionId,
      name: p.name,
      picture: p.picture || null,
      tagline: p.tagline || '',
      teamId: p.teamId || null
    };
  });

  const teams = {};
  Object.values(room.teams || {}).forEach(t => {
    teams[t.id] = {
      id: t.id,
      ownerSessionId: t.ownerSessionId || null,
      ownerName: t.ownerName || null,
      ownerPicture: t.ownerPicture || null,
      ownerTagline: t.ownerTagline || '',
      isBot: Boolean(t.isBot),
      purseLakhs: t.purseLakhs,
      startingPurseLakhs: t.startingPurseLakhs,
      squad: (t.squad || []).map(p => ({ id: p.id, soldPrice: p.soldPrice, soldTo: p.soldTo, isRetained: Boolean(p.isRetained), bids: p.bids || 0, rivals: p.rivals || 0 })),
      selectedXIIds: (t.selectedXI || []).map(p => p.id),
      selectedImpactSubIds: (t.selectedImpactSubs || []).map(p => p.id),
      bowlingPlan: t.bowlingPlan || { powerplay: [], middle: [], death: [] },
      captain: t.captain || null,
      viceCaptain: t.viceCaptain || null,
      xiLocked: Boolean(t.xiLocked)
    };
  });

  const preAccel = room.preAccelSnapshot ? {
    status: room.preAccelSnapshot.status === 'LIVE' ? 'PAUSED' : room.preAccelSnapshot.status,
    phase: room.preAccelSnapshot.phase,
    queueIds: (room.preAccelSnapshot.queue || []).map(p => p.id),
    currentIndex: room.preAccelSnapshot.currentIndex,
    currentPlayerId: room.preAccelSnapshot.currentPlayer ? room.preAccelSnapshot.currentPlayer.id : null,
    currentBid: room.preAccelSnapshot.currentBid,
    highestBidder: room.preAccelSnapshot.highestBidder,
    bidHistory: (room.preAccelSnapshot.bidHistory || []).slice(-20),
    timeLeft: room.preAccelSnapshot.timeLeft,
    unsoldIds: (room.preAccelSnapshot.unsold || []).map(p => p.id),
    isAccelerated: Boolean(room.preAccelSnapshot.isAccelerated),
    withdrawnTeams: (room.preAccelSnapshot.withdrawnTeams || []).slice(),
    tempWithdrawnTeams: (room.preAccelSnapshot.tempWithdrawnTeams || []).slice()
  } : null;

  // Store LIVE rooms as PAUSED when restored later so timer never runs unattended overnight
  const storedStatus = room.status === 'LIVE' ? 'PAUSED' : room.status;
  const storedPhase = (room.currentPlayer && (storedStatus === 'PAUSED' || storedStatus === 'LIVE'))
    ? 'BIDDING'
    : (room.phase === 'TRANSITION' ? 'IDLE' : room.phase);

  return {
    code: room.code,
    hostSessionId: room.hostSessionId,
    status: storedStatus,
    phase: storedPhase,
    settings: room.settings,
    participants,
    accounts: room.accounts || {},
    teams,
    queueIds: (room.queue || []).map(p => p.id),
    currentIndex: room.currentIndex,
    currentPlayerId: room.currentPlayer ? room.currentPlayer.id : null,
    currentBid: room.currentBid,
    highestBidder: room.highestBidder,
    bidHistory: (room.bidHistory || []).slice(-20),
    timeLeft: room.timeLeft || room.settings?.timerSec || 15,
    unsoldIds: (room.unsold || []).map(p => p.id),
    soldHistory: (room.soldHistory || []).map(p => ({ id: p.id, soldPrice: p.soldPrice, soldTo: p.soldTo, bids: p.bids || 0, rivals: p.rivals || 0 })),
    teamBidCounts: room.teamBidCounts || {},
    isAccelerated: Boolean(room.isAccelerated),
    setBreak: room.phase === 'SET_BREAK' && room.setBreak ? { completedSet: room.setBreak.completedSet } : null,
    chat: (room.chat || []).slice(-60),
    trades: (room.trades || []).slice(-30),
    withdrawnTeams: (room.withdrawnTeams || []).slice(),
    tempWithdrawnTeams: (room.tempWithdrawnTeams || []).slice(),
    accelNominations: room.accelNominations || {},
    accelSubmitted: room.accelSubmitted || {},
    preAccelSnapshot: preAccel,
    ratingsPublished: Boolean(room.ratingsPublished),
    ratings: room.ratings || null,
    savedAt: Date.now()
  };
}

function hydrateRoomFromSnapshot(snap) {
  if (!snap || !snap.code) return null;
  const hydratePlayer = (id) => PLAYER_BY_ID.get(Number(id)) || null;
  const hydrateSold = (entry) => {
    const base = hydratePlayer(entry?.id);
    if (!base) return null;
    return { ...base, soldPrice: entry.soldPrice, soldTo: entry.soldTo, isRetained: Boolean(entry.isRetained), bids: entry.bids || 0, rivals: entry.rivals || 0 };
  };

  const teams = {};
  franchisesFor(snap.settings).forEach(f => {
    const st = snap.teams?.[f.id];
    const squad = (st?.squad || []).map(hydrateSold).filter(Boolean);
    const bySquadId = new Map(squad.map(p => [p.id, p]));
    teams[f.id] = {
      ...f,
      ownerSessionId: st?.ownerSessionId || null,
      ownerName: st?.ownerName || null,
      ownerPicture: st?.ownerPicture || null,
      ownerTagline: st?.ownerTagline || '',
      online: Boolean(st?.isBot),
      isBot: Boolean(st?.isBot),
      purseLakhs: st?.purseLakhs ?? ((snap.settings?.purseCr || 120) * 100),
      startingPurseLakhs: st?.startingPurseLakhs ?? ((snap.settings?.purseCr || 120) * 100),
      squad,
      selectedXI: (st?.selectedXIIds || []).map(id => bySquadId.get(Number(id))).filter(Boolean),
      selectedImpactSubs: (st?.selectedImpactSubIds || []).map(id => bySquadId.get(Number(id))).filter(Boolean),
      bowlingPlan: st?.bowlingPlan || { powerplay: [], middle: [], death: [] },
      captain: st?.captain || null,
      viceCaptain: st?.viceCaptain || null,
      xiLocked: Boolean(st?.xiLocked)
    };
  });

  const participants = {};
  Object.values(snap.participants || {}).forEach(p => {
    participants[p.sessionId] = {
      sessionId: p.sessionId,
      socketId: null,
      name: p.name,
      picture: p.picture || null,
      tagline: p.tagline || '',
      teamId: p.teamId || null,
      online: false,
      disconnectTimer: null
    };
  });

  const preAccel = snap.preAccelSnapshot ? {
    status: snap.preAccelSnapshot.status,
    phase: snap.preAccelSnapshot.phase,
    queue: (snap.preAccelSnapshot.queueIds || []).map(hydratePlayer).filter(Boolean),
    currentIndex: snap.preAccelSnapshot.currentIndex,
    currentPlayer: snap.preAccelSnapshot.currentPlayerId ? hydratePlayer(snap.preAccelSnapshot.currentPlayerId) : null,
    currentBid: snap.preAccelSnapshot.currentBid,
    highestBidder: snap.preAccelSnapshot.highestBidder,
    bidHistory: snap.preAccelSnapshot.bidHistory || [],
    timeLeft: snap.preAccelSnapshot.timeLeft,
    unsold: (snap.preAccelSnapshot.unsoldIds || []).map(hydratePlayer).filter(Boolean),
    isAccelerated: Boolean(snap.preAccelSnapshot.isAccelerated),
    withdrawnTeams: snap.preAccelSnapshot.withdrawnTeams || [],
    tempWithdrawnTeams: snap.preAccelSnapshot.tempWithdrawnTeams || []
  } : null;

  const status = snap.status === 'LIVE' ? 'PAUSED' : (snap.status || 'LOBBY');
  const currentPlayer = snap.currentPlayerId ? hydratePlayer(snap.currentPlayerId) : null;

  const room = {
    code: snap.code,
    hostSessionId: snap.hostSessionId,
    status,
    phase: currentPlayer ? 'BIDDING' : (snap.phase || 'IDLE'),
    settings: snap.settings,
    participants,
    accounts: snap.accounts || {},
    teams,
    queue: (snap.queueIds || []).map(hydratePlayer).filter(Boolean),
    currentIndex: snap.currentIndex ?? -1,
    currentPlayer,
    currentBid: snap.currentBid || 0,
    highestBidder: snap.highestBidder || null,
    bidHistory: snap.bidHistory || [],
    timeLeft: snap.timeLeft || snap.settings?.timerSec || 15,
    unsold: (snap.unsoldIds || []).map(hydratePlayer).filter(Boolean),
    soldHistory: (snap.soldHistory || []).map(hydrateSold).filter(Boolean),
    teamBidCounts: snap.teamBidCounts || {},
    isAccelerated: Boolean(snap.isAccelerated),
    setBreak: snap.phase === 'SET_BREAK' && snap.setBreak ? { completedSet: snap.setBreak.completedSet, deadline: null } : null,
    chat: snap.chat || [],
    trades: snap.trades || [],
    withdrawnTeams: snap.withdrawnTeams || [],
    tempWithdrawnTeams: snap.tempWithdrawnTeams || [],
    accelNominations: snap.accelNominations || {},
    accelSubmitted: snap.accelSubmitted || {},
    preAccelSnapshot: preAccel,
    isDemoMode: false,
    ratingsPublished: Boolean(snap.ratingsPublished),
    ratings: snap.ratings || null,
    interval: null,
    botTimeout: null,
    transitionTimeout: null,
    cleanupTimeout: null,
    bidLock: false
  };

  if (room.status === 'PAUSED' || room.status === 'LIVE') {
    startTimer(room);
  }
  return room;
}

async function persistRoomNow(room) {
  if (!room || !room.code) return;
  // Never persist Demo Preview rooms
  if (room.isDemoMode) return;
  const snap = snapshotRoomForStorage(room);
  if (!snap) return;

  if (dbPool) {
    try {
      await ensureDbReady();
      await dbPool.query(
        `INSERT INTO auction_rooms (code, state, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (code) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()`,
        [room.code, JSON.stringify(snap)]
      );
    } catch (err) {
      console.error(`[DB] Failed to save room ${room.code}:`, err.message);
    }
  } else {
    const all = loadLocalRoomsMap();
    all[room.code] = snap;
    saveLocalRoomsMap(all);
  }
}

function scheduleSaveRoom(room) {
  if (!room || !room.code) return;
  if (room.isDemoMode) {
    if (roomSaveTimers.has(room.code)) {
      clearTimeout(roomSaveTimers.get(room.code));
      roomSaveTimers.delete(room.code);
    }
    return;
  }
  if (roomSaveTimers.has(room.code)) clearTimeout(roomSaveTimers.get(room.code));
  const t = setTimeout(() => {
    roomSaveTimers.delete(room.code);
    if (!room.isDemoMode) persistRoomNow(room).catch(() => {});
  }, 450);
  roomSaveTimers.set(room.code, t);
}

async function deletePersistedRoom(code) {
  if (!code) return;
  if (roomSaveTimers.has(code)) {
    clearTimeout(roomSaveTimers.get(code));
    roomSaveTimers.delete(code);
  }
  if (dbPool) {
    try {
      await ensureDbReady();
      await dbPool.query('DELETE FROM auction_rooms WHERE code = $1', [code]);
    } catch (err) {
      console.error(`[DB] Failed to delete room ${code}:`, err.message);
    }
  } else {
    const all = loadLocalRoomsMap();
    if (all[code]) {
      delete all[code];
      saveLocalRoomsMap(all);
    }
  }
}

async function loadRoomFromStorage(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return null;
  if (rooms.has(clean)) return rooms.get(clean);

  let snap = null;
  if (dbPool) {
    try {
      await ensureDbReady();
      const { rows } = await dbPool.query('SELECT state FROM auction_rooms WHERE code = $1 LIMIT 1', [clean]);
      if (rows[0]?.state) snap = rows[0].state;
    } catch (err) {
      console.error(`[DB] Failed to load room ${clean}:`, err.message);
      return null;
    }
  } else {
    const all = loadLocalRoomsMap();
    snap = all[clean] || null;
  }

  if (!snap) return null;
  const restored = hydrateRoomFromSnapshot(snap);
  if (!restored) return null;

  // If the previous live auction was interrupted during a player transition, advance cleanly when resumed
  if (restored.phase === 'SET_BREAK' && !restored.setBreak) restored.phase = 'IDLE';
  if (restored.status === 'PAUSED' && restored.phase !== 'SET_BREAK' && !restored.currentPlayer && restored.queue.length > 0 && restored.currentIndex + 1 < restored.queue.length) {
    restored.currentIndex += 1;
    restored.currentPlayer = restored.queue[restored.currentIndex];
    restored.currentBid = 0;
    restored.highestBidder = null;
    restored.bidHistory = [];
    restored.timeLeft = restored.settings.timerSec;
    restored.phase = 'BIDDING';
  }

  pushSystemMsg(restored, restored.status === 'PAUSED'
    ? 'Saved auction room restored! Auction is PAUSED — Host can click Resume when managers are ready.'
    : 'Saved auction room restored! Welcome back.');
  rooms.set(restored.code, restored);
  return restored;
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    return payload;
  } catch {
    return null;
  }
}

function getLightweightAvatarUrl(u) {
  if (!u || !u.picture) return null;
  if (/^https?:\/\//i.test(u.picture)) return u.picture;
  if (/^data:image\//i.test(u.picture)) {
    const tag = crypto.createHash('md5').update(u.picture.slice(0, 128) + u.picture.length).digest('hex').slice(0, 8);
    return `/api/avatar/${encodeURIComponent(u.id)}?v=${tag}`;
  }
  return u.picture;
}

function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    provider: u.provider || 'email',
    picture: getLightweightAvatarUrl(u),
    tagline: u.tagline || '',
    favoriteTeam: u.favoriteTeam || '',
    profileCompleted: Boolean(u.profileCompleted),
    termsAccepted: Boolean(u.termsAcceptedAt)
  };
}

function tokenPayload(u) {
  return { id: u.id, name: u.name, email: u.email, provider: u.provider || 'email' };
}

function sanitizeAvatar(raw) {
  if (raw === null || raw === '') return null;
  const s = String(raw).trim();
  if (/^https?:\/\//i.test(s) && s.length <= 600) return s;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length <= 420000) return s;
  return undefined;
}

function syncUserProfileIntoActiveRooms(user) {
  for (const room of rooms.values()) {
    let changed = false;
    const part = room.participants[user.id];
    if (part) {
      part.name = user.name;
      part.picture = getLightweightAvatarUrl(user);
      part.tagline = user.tagline || '';
      changed = true;
    }
    Object.values(room.teams).forEach(t => {
      if (t.ownerSessionId === user.id && !t.isBot) {
        t.ownerName = user.name;
        t.ownerPicture = getLightweightAvatarUrl(user);
        t.ownerTagline = user.tagline || '';
        changed = true;
      }
    });
    if (room.ratings?.rankings) {
      room.ratings.rankings.forEach(rt => {
        const team = room.teams[rt.teamId];
        if (team && team.ownerSessionId === user.id && !team.isBot) {
          rt.ownerName = user.name;
          rt.ownerPicture = getLightweightAvatarUrl(user);
          rt.ownerTagline = user.tagline || '';
          changed = true;
        }
      });
    }
    if (changed) broadcastRoom(room);
  }
}

app.get('/api/auth/config', (req, res) => {
  res.json({ googleClientId: GOOGLE_CLIENT_ID, persistentAuth: Boolean(dbPool) });
});

app.get('/api/avatar/:userId', async (req, res) => {
  const uid = String(req.params.userId || '').trim();
  if (!uid) return res.status(404).end();
  try {
    const user = usersById.get(uid) || await findUserById(uid);
    const pic = user?.picture;
    if (!pic) return res.status(404).end();
    if (/^https?:\/\//i.test(pic)) return res.redirect(pic);
    const m = pic.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!m) return res.status(404).end();
    const buf = Buffer.from(m[2], 'base64');
    res.set('Content-Type', m[1]);
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(buf);
  } catch {
    return res.status(404).end();
  }
});

app.post('/api/auth/guest', (req, res) => {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const guest = {
    id: 'gst_' + crypto.randomBytes(6).toString('hex'),
    name: cleanName(req.body?.name, `Guest ${suffix.slice(0, 3)}`),
    email: `guest_${suffix.toLowerCase()}@iplstudio.local`,
    provider: 'guest',
    passwordHash: null,
    picture: null,
    tagline: 'Instant Live Demo Manager',
    favoriteTeam: 'RCB',
    profileCompleted: true,
    termsAcceptedAt: new Date().toISOString()
  };
  usersById.set(guest.id, guest);
  const token = signToken(tokenPayload(guest));
  res.json({ ok: true, token, user: publicUser(guest) });
});

app.get('/api/auth/me', async (req, res) => {
  const hdr = String(req.headers.authorization || '');
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
  const payload = verifyToken(token);
  if (!payload || !payload.id) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  if (payload.provider === 'guest') {
    const g = usersById.get(payload.id);
    if (g) return res.json({ ok: true, user: publicUser(g) });
    const restoredGuest = {
      id: payload.id,
      name: payload.name || 'Guest Manager',
      email: payload.email || 'guest@iplstudio.local',
      provider: 'guest',
      picture: null,
      tagline: 'Instant Live Demo Manager',
      favoriteTeam: 'RCB',
      profileCompleted: true,
      termsAcceptedAt: new Date().toISOString()
    };
    usersById.set(restoredGuest.id, restoredGuest);
    return res.json({ ok: true, user: publicUser(restoredGuest) });
  }
  try {
    const dbUser = await findUserById(payload.id);
    if (!dbUser) return res.status(401).json({ ok: false, error: 'Account not found. Please sign in again.' });
    res.json({ ok: true, user: publicUser(dbUser) });
  } catch {
    const u = usersById.get(payload.id);
    if (!u) return res.status(401).json({ ok: false, error: 'Not authenticated' });
    res.json({ ok: true, user: publicUser(u) });
  }
});

app.post('/api/auth/signup', async (req, res) => {
  const name = cleanName(req.body?.name, '');
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '').trim();
  const acceptedTerms = Boolean(req.body?.acceptedTerms);

  if (!name) return res.status(400).json({ ok: false, error: 'Please enter your name.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  if (password.length < 6) return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters.' });
  if (!acceptedTerms) return res.status(400).json({ ok: false, error: 'Please accept the Terms & Conditions to create an account.' });

  try {
    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please sign in.' });
    }

    const user = {
      id: 'usr_' + crypto.randomBytes(8).toString('hex'),
      name,
      email,
      provider: 'email',
      passwordHash: hashPassword(password),
      picture: null,
      tagline: '',
      favoriteTeam: '',
      profileCompleted: false,
      termsAcceptedAt: new Date().toISOString()
    };
    await persistUser(user);

    const token = signToken(tokenPayload(user));
    res.json({ ok: true, token, user: publicUser(user), isNewUser: true });
  } catch (err) {
    if (err && err.code === '23505') {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please sign in.' });
    }
    console.error('[Auth] Signup error:', err.message);
    res.status(500).json({ ok: false, error: 'Could not create account right now. Please try again.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '').trim();
  try {
    const user = await findUserByEmail(email);
    if (!user) return res.status(401).json({ ok: false, error: 'No account found with this email.' });
    if (user.provider === 'google' && !user.passwordHash) {
      return res.status(400).json({ ok: false, error: 'This email uses Google Sign-In. Please click Continue with Google.' });
    }
    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Incorrect password. Please try again.' });
    }
    const token = signToken(tokenPayload(user));
    res.json({ ok: true, token, user: publicUser(user) });
  } catch (err) {
    console.error('[Auth] Login error:', err.message);
    res.status(500).json({ ok: false, error: 'Could not sign in right now. Please try again.' });
  }
});

app.post('/api/auth/google', async (req, res) => {
  const credential = String(req.body?.credential || '').trim();
  const acceptedTerms = Boolean(req.body?.acceptedTerms);
  if (!credential) return res.status(400).json({ ok: false, error: 'Missing Google credential.' });
  if (!GOOGLE_CLIENT_ID) return res.status(503).json({ ok: false, error: 'Google Sign-In is not configured on this server yet.' });

  try {
    const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!r.ok) return res.status(401).json({ ok: false, error: 'Invalid Google token.' });
    const info = await r.json();
    if (info.aud !== GOOGLE_CLIENT_ID) return res.status(401).json({ ok: false, error: 'Google token audience mismatch.' });

    const email = String(info.email || '').toLowerCase();
    let user = await findUserByEmail(email);
    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      user = {
        id: 'g_' + info.sub,
        name: cleanName(info.name || email.split('@')[0], 'Manager'),
        email,
        provider: 'google',
        passwordHash: null,
        picture: info.picture || null,
        tagline: '',
        favoriteTeam: '',
        profileCompleted: false,
        termsAcceptedAt: acceptedTerms ? new Date().toISOString() : null
      };
      await persistUser(user);
    } else if (info.picture && !user.picture) {
      user.picture = info.picture;
      await persistUser(user);
    }
    const token = signToken(tokenPayload(user));
    res.json({ ok: true, token, user: publicUser(user), isNewUser });
  } catch (err) {
    console.error('[Auth] Google Sign-In error:', err.message);
    res.status(500).json({ ok: false, error: 'Failed to verify Google Sign-In.' });
  }
});

app.post('/api/auth/accept-terms', async (req, res) => {
  const hdr = String(req.headers.authorization || '');
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
  const payload = verifyToken(token);
  if (!payload || !payload.id) return res.status(401).json({ ok: false, error: 'Not authenticated.' });
  try {
    const user = await findUserById(payload.id);
    if (!user) return res.status(404).json({ ok: false, error: 'Account not found.' });
    user.termsAcceptedAt = new Date().toISOString();
    await persistUser(user);
    res.json({ ok: true, user: publicUser(user) });
  } catch (err) {
    console.error('[Auth] Accept terms error:', err.message);
    res.status(500).json({ ok: false, error: 'Could not save acceptance right now.' });
  }
});

app.post('/api/auth/profile', async (req, res) => {
  const hdr = String(req.headers.authorization || '');
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
  const payload = verifyToken(token);
  if (!payload || !payload.id) return res.status(401).json({ ok: false, error: 'Not authenticated.' });
  try {
    const user = await findUserById(payload.id);
    if (!user) return res.status(404).json({ ok: false, error: 'Account not found.' });

    const nextName = cleanName(req.body?.name, user.name);
    const nextTagline = String(req.body?.tagline || '').replace(/[<>]/g, '').trim().slice(0, 80);
    const validTeamIds = new Set(FRANCHISES.map(f => f.id));
    const favRaw = String(req.body?.favoriteTeam || '').trim().toUpperCase();
    const nextFav = validTeamIds.has(favRaw) ? favRaw : '';

    let allowClearPicture = false;
    if (req.body && Object.prototype.hasOwnProperty.call(req.body, 'picture')) {
      const pic = sanitizeAvatar(req.body.picture);
      if (pic === undefined) {
        return res.status(400).json({ ok: false, error: 'Invalid profile picture format or file too large.' });
      }
      user.picture = pic;
      allowClearPicture = true;
    }

    user.name = nextName;
    user.tagline = nextTagline;
    user.favoriteTeam = nextFav;
    user.profileCompleted = true;
    if (!user.termsAcceptedAt && req.body?.acceptedTerms) {
      user.termsAcceptedAt = new Date().toISOString();
    }

    await persistUser(user, { allowClearPicture });
    syncUserProfileIntoActiveRooms(user);
    const refreshedToken = signToken(tokenPayload(user));
    res.json({ ok: true, token: refreshedToken, user: publicUser(user) });
  } catch (err) {
    console.error('[Auth] Profile update error:', err.message);
    res.status(500).json({ ok: false, error: 'Could not save profile right now.' });
  }
});

// Health check for Render / Cloud Run (verify storage === "postgres")
app.get('/api/auth/past-games', async (req, res) => {
  const hdr = String(req.headers.authorization || '');
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
  const payload = verifyToken(token);
  if (!payload || !payload.id) return res.status(401).json({ ok: false, error: 'Not authenticated.' });

  const uid = payload.id;
  const byCode = new Map();

  // 1) Collect persisted rooms (PostgreSQL or local data/rooms.json)
  try {
    if (dbPool) {
      await ensureDbReady();
      const { rows } = await dbPool.query(
        'SELECT code, state, EXTRACT(EPOCH FROM updated_at) * 1000 AS updated_ms FROM auction_rooms ORDER BY updated_at DESC LIMIT 60'
      );
      rows.forEach(r => {
        if (r.state) byCode.set(r.code, { ...r.state, savedAt: r.state.savedAt || Number(r.updated_ms) || Date.now() });
      });
    } else {
      const localMap = loadLocalRoomsMap();
      Object.values(localMap).forEach(snap => {
        if (snap && snap.code) byCode.set(snap.code, snap);
      });
    }
  } catch (err) {
    console.error('[PastGames] Storage read error:', err.message);
  }

  // 2) Overlay live in-memory rooms (exclude Demo Preview rooms)
  for (const room of rooms.values()) {
    if (room.isDemoMode) continue;
    const snap = snapshotRoomForStorage(room);
    if (snap) byCode.set(room.code, snap);
  }

  const franchiseById = new Map(FRANCHISES.map(f => [f.id, f]));
  const games = [];

  for (const snap of byCode.values()) {
    const part = snap.participants?.[uid];
    if (!part && snap.hostSessionId !== uid) continue;

    const teamId = part?.teamId || null;
    const team = teamId ? snap.teams?.[teamId] : null;
    const fMeta = teamId ? franchiseById.get(teamId) : null;
    const isHost = snap.hostSessionId === uid;

    let rank = null;
    let overall = null;
    let grade = null;
    if (snap.status === 'ENDED' && snap.ratings?.rankings && (snap.ratingsPublished || isHost) && teamId) {
      const rEntry = snap.ratings.rankings.find(x => x.teamId === teamId);
      if (rEntry) {
        rank = rEntry.rank;
        overall = rEntry.overall;
        grade = rEntry.grade;
      }
    }

    games.push({
      code: snap.code,
      status: snap.status || 'LOBBY',
      isHost,
      teamId,
      teamName: fMeta?.name || (teamId || 'Spectator'),
      teamColor: fMeta?.color || '#334155',
      teamText: fMeta?.text || '#ffffff',
      squadCount: Array.isArray(team?.squad) ? team.squad.length : 0,
      purseLakhs: team?.purseLakhs ?? 0,
      rank,
      overall,
      grade,
      savedAt: snap.savedAt || Date.now()
    });
  }

  games.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  res.json({ ok: true, games: games.slice(0, 20) });
});

app.get('/health', async (req, res) => {
  let storage = 'local-json';
  if (dbPool) {
    try {
      await ensureDbReady();
      storage = 'postgres';
    } catch {
      storage = 'postgres-error';
    }
  }
  let persistedRooms = 0;
  if (storage === 'postgres') {
    try {
      const r = await dbPool.query('SELECT COUNT(*)::int AS cnt FROM auction_rooms');
      persistedRooms = r.rows[0]?.cnt || 0;
    } catch {}
  }
  res.json({ status: 'ok', storage, roomsInMemory: rooms.size, persistedRooms, players: PLAYERS.length });
});

// REST API: Live Public Auction Rooms Directory (v10.6)
app.get('/api/public-rooms', (req, res) => {
  const list = [];
  for (const room of rooms.values()) {
    if (room.isDemoMode) continue;
    if (!room.settings?.isPublic) continue;
    if (!['LOBBY', 'LIVE', 'PAUSED'].includes(room.status)) continue;

    const onlineHumans = Object.values(room.participants || {}).filter(p => p.online).length;
    const claimedTeams = Object.values(room.teams || {}).filter(t => t.ownerSessionId && !t.isBot).length;
    const openTeams = Object.values(room.teams || {}).filter(t => !t.ownerSessionId || t.isBot).length;
    const hostName = room.participants?.[room.hostSessionId]?.name || 'Host';

    list.push({
      code: room.code,
      status: room.status,
      hostName,
      onlineHumans,
      claimedTeams,
      openTeams,
      purseCr: room.settings.purseCr || 120,
      timerSec: room.settings.timerSec || 15,
      poolMode: room.settings.poolMode || 'full333',
      teamCount: Object.keys(room.teams || {}).length,
      currentPlayer: room.currentPlayer ? room.currentPlayer.name : null,
      soldCount: (room.soldHistory || []).length
    });
  }
  // Sort: LOBBY & LIVE with most online players first
  list.sort((a, b) => (b.onlineHumans - a.onlineHumans) || (a.status === 'LOBBY' ? -1 : 1));
  res.json({ ok: true, rooms: list });
});

// REST API: Full 333-player register
app.get('/api/players', (req, res) => {
  res.json({ total: PLAYERS.length, setNames: SET_NAMES, players: PLAYERS });
});

// REST API: Live Wikipedia bio & portrait photo proxy with in-memory cache
const bioCache = new Map();
app.get('/api/player-bio', async (req, res) => {
  const name = String(req.query.name || '').trim().slice(0, 80);
  if (!name) return res.status(400).json({ error: 'Missing name' });
  if (bioCache.has(name)) return res.json(bioCache.get(name));

  try {
    const fetchSummary = async (title) => {
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4500);
      try {
        const r = await fetch(url, {
          headers: { 'User-Agent': 'IPLMegaAuctionPro/3.0' },
          signal: ctrl.signal
        });
        if (!r.ok) return null;
        const d = await r.json();
        if (d.type === 'disambiguation') return null;
        return d;
      } finally {
        clearTimeout(t);
      }
    };

    let data = await fetchSummary(`${name} (cricketer)`);
    if (!data) data = await fetchSummary(name);
    if (!data) {
      const sUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(name + ' cricketer')}&limit=1&format=json`;
      const sr = await fetch(sUrl, { headers: { 'User-Agent': 'IPLMegaAuctionPro/3.0' } });
      if (sr.ok) {
        const sd = await sr.json();
        if (sd[1] && sd[1][0]) data = await fetchSummary(sd[1][0]);
      }
    }

    const result = {
      name,
      extract: data?.extract || 'Registered IPL Mega Auction cricketer.',
      thumbnail: data?.thumbnail?.source || null,
      wikiUrl: data?.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name + ' cricketer')}`,
      cricinfoUrl: `https://www.google.com/search?q=${encodeURIComponent(name + ' ESPNcricinfo IPL stats')}`,
      iplUrl: `https://www.iplt20.com/search?q=${encodeURIComponent(name)}`
    };
    if (bioCache.size > 500) bioCache.clear();
    bioCache.set(name, result);
    res.json(result);
  } catch {
    res.json({
      name,
      extract: 'Live web profile temporarily unavailable. Use ESPNcricinfo or IPLT20 links below.',
      thumbnail: null,
      wikiUrl: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name + ' cricketer')}`,
      cricinfoUrl: `https://www.google.com/search?q=${encodeURIComponent(name + ' ESPNcricinfo IPL stats')}`,
      iplUrl: `https://www.iplt20.com/search?q=${encodeURIComponent(name)}`
    });
  }
});


// REST API: Fast Batch Player Portrait Photos Proxy (Wikipedia PageImages + In-Memory Cache)
const photoUrlCache = new Map();
const WIKI_PHOTO_OVERRIDES = {
  'KL Rahul': 'KL Rahul',
  'MS Dhoni': 'MS Dhoni',
  'AB de Villiers': 'AB de Villiers',
  'Shubman Gill': 'Shubman Gill',
  'Sai Sudharsan': 'Sai Sudharsan',
  'Vaibhav Sooryavanshi': 'Vaibhav Suryavanshi',
  'Suryakumar Yadav': 'Suryakumar Yadav',
  'Yuzvendra Chahal': 'Yuzvendra Chahal',
  'Bhuvneshwar Kumar': 'Bhuvneshwar Kumar',
  'Sunil Narine': 'Sunil Narine',
  'Jasprit Bumrah': 'Jasprit Bumrah',
  'Ravindra Jadeja': 'Ravindra Jadeja',
  'Rashid Khan': 'Rashid Khan (cricketer)',
  'Kagiso Rabada': 'Kagiso Rabada',
  'Jofra Archer': 'Jofra Archer',
  'Virat Kohli': 'Virat Kohli',
  'Rohit Sharma': 'Rohit Sharma',
  'Shikhar Dhawan': 'Shikhar Dhawan',
  'David Warner': 'David Warner (cricketer)',
  'Suresh Raina': 'Suresh Raina',
  'Ajinkya Rahane': 'Ajinkya Rahane',
  'Sanju Samson': 'Sanju Samson',
  'Jos Buttler': 'Jos Buttler',
  'Heinrich Klaasen': 'Heinrich Klaasen',
  'Ishan Kishan': 'Ishan Kishan',
  'Abhishek Sharma': 'Abhishek Sharma (cricketer)',
  'Chris Gayle': 'Chris Gayle',
  'Piyush Chawla': 'Piyush Chawla',
  'Ravichandran Ashwin': 'Ravichandran Ashwin',
  'Dwayne Bravo': 'Dwayne Bravo',
  'Lasith Malinga': 'Lasith Malinga',
  'Mohammed Siraj': 'Mohammed Siraj',
  'Anshul Kamboj': 'Anshul Kamboj',
  'Eshan Malinga': 'Eshan Malinga',
  'Rasikh Dar': 'Rasikh Salam'
};

app.get('/api/player-photos', async (req, res) => {
  const raw = String(req.query.names || '').trim();
  if (!raw) return res.json({ photos: {} });
  const names = Array.from(new Set(raw.split(',').map(s => s.trim()).filter(Boolean))).slice(0, 30);
  const photos = {};
  const missing = [];

  names.forEach(name => {
    const key = name.toLowerCase();
    if (photoUrlCache.has(key)) {
      photos[name] = photoUrlCache.get(key);
    } else if (bioCache.has(name) && bioCache.get(name)?.thumbnail) {
      photos[name] = bioCache.get(name).thumbnail;
      photoUrlCache.set(key, photos[name]);
    } else if (fullStatsCache.has(key) && fullStatsCache.get(key)?.data?.bio?.thumbnail) {
      photos[name] = fullStatsCache.get(key).data.bio.thumbnail;
      photoUrlCache.set(key, photos[name]);
    } else {
      missing.push(name);
    }
  });

  if (missing.length > 0) {
    try {
      const titleToOriginal = new Map();
      const titles = missing.map(n => {
        const t = WIKI_PHOTO_OVERRIDES[n] || n;
        titleToOriginal.set(t.toLowerCase(), n);
        return t;
      });
      const url = `https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&pithumbsize=320&redirects=1&format=json&formatversion=2&titles=${encodeURIComponent(titles.join('|'))}`;
      const data = await fetchJsonWithTimeout(url, { 'User-Agent': 'IPLMegaAuctionPro/10.1' }, 5000);
      if (data?.query) {
        const redirectMap = new Map();
        (data.query.normalized || []).forEach(n => redirectMap.set(n.to.toLowerCase(), n.from.toLowerCase()));
        (data.query.redirects || []).forEach(r => {
          const orig = redirectMap.get(r.from.toLowerCase()) || r.from.toLowerCase();
          redirectMap.set(r.to.toLowerCase(), orig);
        });
        (data.query.pages || []).forEach(pg => {
          const thumb = pg?.thumbnail?.source || null;
          if (!thumb || !pg.title) return;
          const tLow = pg.title.toLowerCase();
          const mappedFrom = redirectMap.get(tLow) || tLow;
          const origName = titleToOriginal.get(mappedFrom) || titleToOriginal.get(tLow);
          if (origName) {
            photos[origName] = thumb;
            photoUrlCache.set(origName.toLowerCase(), thumb);
          }
        });
      }
      // Second pass for any cricketer not resolved by plain title -> try "(cricketer)"
      const stillMissing = missing.filter(n => !photos[n] && !WIKI_PHOTO_OVERRIDES[n]);
      if (stillMissing.length > 0) {
        const altTitles = stillMissing.map(n => `${n} (cricketer)`);
        const altUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&pithumbsize=320&redirects=1&format=json&formatversion=2&titles=${encodeURIComponent(altTitles.join('|'))}`;
        const altData = await fetchJsonWithTimeout(altUrl, { 'User-Agent': 'IPLMegaAuctionPro/10.1' }, 4500);
        if (altData?.query?.pages) {
          altData.query.pages.forEach(pg => {
            const thumb = pg?.thumbnail?.source || null;
            if (!thumb || !pg.title) return;
            const base = pg.title.replace(/\s*\(cricketer\)\s*$/i, '').toLowerCase();
            const match = stillMissing.find(n => n.toLowerCase() === base);
            if (match) {
              photos[match] = thumb;
              photoUrlCache.set(match.toLowerCase(), thumb);
            }
          });
        }
      }
    } catch {}
  }

  res.json({ photos });
});

// REST API: Live Cricbuzz + ESPNcricinfo + Wikipedia Career Stats Engine (v5.16)
const fullStatsCache = new Map();
const STATS_TTL_MS = 12 * 60 * 60 * 1000;
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function fetchTextWithTimeout(url, headers = {}, timeoutMs = 5500) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9', ...headers },
      signal: ctrl.signal
    });
    if (!r.ok) return null;
    return await r.text();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function fetchJsonWithTimeout(url, headers = {}, timeoutMs = 5500) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA, 'Accept': 'application/json', 'Accept-Language': 'en-US,en;q=0.9', ...headers },
      signal: ctrl.signal
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function stripHtmlTags(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function normFormatKey(fmt) {
  const f = String(fmt || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (f === 'IPL' || f.includes('INDIANPREMIER')) return 'IPL';
  if (f === 'T20I' || f === 'T20IS' || f === 'T20INTL') return 'T20I';
  if (f === 'T20' || f === 'T20S') return 'T20';
  if (f === 'ODI' || f === 'ODIS') return 'ODI';
  if (f === 'TEST' || f === 'TESTS') return 'Test';
  if (f === 'FC' || f === 'FIRSTCLASS') return 'FC';
  if (f === 'LISTA') return 'List A';
  return String(fmt || '').trim();
}

function buildQuickSummary(battingRows, bowlingRows) {
  const map = {};
  const ensure = (k) => {
    if (!map[k]) {
      map[k] = {
        format: k, matches: '—', innings: '—', runs: '—', hs: '—',
        avg: '—', sr: '—', fifties: '—', hundreds: '—', fours: '—', sixes: '—',
        wkts: '—', econ: '—', bowlAvg: '—', bbi: '—', fiveW: '—'
      };
    }
    return map[k];
  };
  (battingRows || []).forEach(r => {
    const k = normFormatKey(r.format);
    if (!k) return;
    const o = ensure(k);
    if (r.matches && r.matches !== '—') o.matches = r.matches;
    if (r.innings && r.innings !== '—') o.innings = r.innings;
    if (r.runs && r.runs !== '—') o.runs = r.runs;
    if (r.hs && r.hs !== '—') o.hs = r.hs;
    if (r.avg && r.avg !== '—') o.avg = r.avg;
    if (r.sr && r.sr !== '—') o.sr = r.sr;
    if (r.fifties && r.fifties !== '—') o.fifties = r.fifties;
    if (r.hundreds && r.hundreds !== '—') o.hundreds = r.hundreds;
    if (r.fours && r.fours !== '—') o.fours = r.fours;
    if (r.sixes && r.sixes !== '—') o.sixes = r.sixes;
  });
  (bowlingRows || []).forEach(r => {
    const k = normFormatKey(r.format);
    if (!k) return;
    const o = ensure(k);
    if (o.matches === '—' && r.matches && r.matches !== '—') o.matches = r.matches;
    if (r.wickets && r.wickets !== '—') o.wkts = r.wickets;
    if (r.econ && r.econ !== '—') o.econ = r.econ;
    if (r.avg && r.avg !== '—') o.bowlAvg = r.avg;
    if (r.bbi && r.bbi !== '—') o.bbi = r.bbi;
    if (r.fiveW && r.fiveW !== '—') o.fiveW = r.fiveW;
  });
  return {
    ipl: map['IPL'] || null,
    t20i: map['T20I'] || null,
    t20: map['T20'] || null,
    odi: map['ODI'] || null,
    test: map['Test'] || null
  };
}

// --- SOURCE 1: CRICBUZZ LIVE PROFILE SCRAPER ---
async function findCricbuzzProfileUrl(name) {
  const q = encodeURIComponent(`site:cricbuzz.com/profiles ${name}`);
  const html = await fetchTextWithTimeout(`https://html.duckduckgo.com/html/?q=${q}`, {}, 5000);
  if (!html) return null;
  const decoded = html.replace(/%2F/gi, '/').replace(/%3A/gi, ':');
  const m = decoded.match(/https?:\/\/(?:www\.)?cricbuzz\.com\/profiles\/(\d+)\/([a-z0-9-]+)/i);
  if (m) return `https://www.cricbuzz.com/profiles/${m[1]}/${m[2]}`;
  const m2 = decoded.match(/https?:\/\/(?:www\.)?cricbuzz\.com\/profiles\/(\d+)/i);
  if (m2) return `https://www.cricbuzz.com/profiles/${m2[1]}`;
  return null;
}

function parseCricbuzzTables(html) {
  const batting = [];
  const bowling = [];
  const tableMatches = html.match(/<table[\s\S]*?<\/table>/gi) || [];

  for (const tbl of tableMatches) {
    const rows = tbl.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    if (rows.length < 2) continue;

    const headerCells = (rows[0].match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || []).map(stripHtmlTags);
    const hdrUpper = headerCells.map(h => h.toUpperCase());

    const isBatting = hdrUpper.includes('RUNS') && (hdrUpper.includes('HS') || hdrUpper.includes('BF') || hdrUpper.includes('100') || hdrUpper.includes('50'));
    const isBowling = hdrUpper.includes('WKTS') && (hdrUpper.includes('ECON') || hdrUpper.includes('BBI') || hdrUpper.includes('BBM'));
    if (!isBatting && !isBowling) continue;

    const idxOf = (...keys) => {
      for (const k of keys) {
        const i = hdrUpper.indexOf(k);
        if (i !== -1) return i;
      }
      return -1;
    };

    for (let r = 1; r < rows.length; r++) {
      const cells = (rows[r].match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || []).map(stripHtmlTags);
      if (cells.length < 4) continue;
      const fmt = normFormatKey(cells[0]);
      if (!['Test', 'ODI', 'T20I', 'IPL', 'T20'].includes(fmt)) continue;

      if (isBatting) {
        const get = (...keys) => { const i = idxOf(...keys); return (i !== -1 && cells[i]) ? cells[i] : '—'; };
        batting.push({
          format: fmt,
          matches: get('M', 'MAT', 'MATCHES'),
          innings: get('INN', 'INNS'),
          runs: get('RUNS'),
          hs: get('HS'),
          avg: get('AVG'),
          sr: get('SR'),
          hundreds: get('100', '100S'),
          fifties: get('50', '50S'),
          fours: get('4S'),
          sixes: get('6S')
        });
      } else if (isBowling) {
        const get = (...keys) => { const i = idxOf(...keys); return (i !== -1 && cells[i]) ? cells[i] : '—'; };
        bowling.push({
          format: fmt,
          matches: get('M', 'MAT', 'MATCHES'),
          innings: get('INN', 'INNS'),
          balls: get('B', 'BALLS'),
          runs: get('RUNS'),
          wickets: get('WKTS'),
          bbi: get('BBI'),
          econ: get('ECON'),
          avg: get('AVG'),
          sr: get('SR'),
          fiveW: get('5W', '5I')
        });
      }
    }
  }
  return { batting, bowling };
}

async function fetchCricbuzzStats(name) {
  const profileUrl = await findCricbuzzProfileUrl(name);
  if (!profileUrl) return null;
  const html = await fetchTextWithTimeout(profileUrl, { Referer: 'https://www.cricbuzz.com/' }, 6000);
  if (!html) return null;

  const { batting, bowling } = parseCricbuzzTables(html);
  if (batting.length === 0 && bowling.length === 0) return null;

  const imgMatch = html.match(/https:\/\/static\.cricbuzz\.com\/a\/img\/v1\/[^\s"']+\.jpg/i);
  return {
    source: 'Cricbuzz',
    profileUrl,
    thumbnail: imgMatch ? imgMatch[0] : null,
    batting,
    bowling,
    quick: buildQuickSummary(batting, bowling)
  };
}

// --- SOURCE 2: ESPNCRICINFO LIVE STATS ENGINE ---
const ESPN_CLASS_MAP = { 1: 'Test', 2: 'ODI', 3: 'T20I', 4: 'FC', 5: 'List A', 6: 'T20' };

async function findEspnPlayerId(name, wikiTitle) {
  if (wikiTitle) {
    try {
      const pp = await fetchJsonWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item&format=json&formatversion=2&titles=${encodeURIComponent(wikiTitle)}`,
        { 'User-Agent': 'IPLMegaAuctionPro/5.16' },
        4000
      );
      const qid = pp?.query?.pages?.[0]?.pageprops?.wikibase_item;
      if (qid) {
        const wd = await fetchJsonWithTimeout(
          `https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`,
          { 'User-Agent': 'IPLMegaAuctionPro/5.16' },
          4000
        );
        const espnId = wd?.entities?.[qid]?.claims?.P2697?.[0]?.mainsnak?.datavalue?.value;
        if (espnId && /^\d+$/.test(String(espnId))) return String(espnId);
      }
    } catch {}
  }

  const q = encodeURIComponent(`site:espncricinfo.com/cricketers ${name}`);
  const html = await fetchTextWithTimeout(`https://html.duckduckgo.com/html/?q=${q}`, {}, 4500);
  if (html) {
    const decoded = html.replace(/%2F/gi, '/').replace(/%3A/gi, ':');
    const m = decoded.match(/espncricinfo\.com\/cricketers\/[a-z0-9-]+-(\d{4,8})/i);
    if (m) return m[1];
  }
  return null;
}

function parseEspnCareerStats(data, playerId) {
  const statsArr = data?.content?.careerAverages?.stats || data?.careerAverages?.stats || [];
  if (!Array.isArray(statsArr) || statsArr.length === 0) return null;

  const batting = [];
  const bowling = [];

  for (const s of statsArr) {
    const fmt = ESPN_CLASS_MAP[s.cl] || normFormatKey(s.format || s.className);
    if (!fmt) continue;
    const type = String(s.type || '').toUpperCase();
    const v = (x) => (x === null || x === undefined || x === '') ? '—' : String(x);

    if (type === 'BATTING') {
      batting.push({
        format: fmt,
        matches: v(s.mt),
        innings: v(s.in),
        runs: v(s.rn),
        hs: v(s.hs),
        avg: v(s.avg),
        sr: v(s.sr),
        hundreds: v(s.hn),
        fifties: v(s.ft),
        fours: v(s.fo),
        sixes: v(s.si)
      });
    } else if (type === 'BOWLING') {
      bowling.push({
        format: fmt,
        matches: v(s.mt),
        innings: v(s.in),
        balls: v(s.bl),
        runs: v(s.rn),
        wickets: v(s.wk),
        bbi: v(s.bbi),
        econ: v(s.bwe),
        avg: v(s.bwa),
        sr: v(s.bwsr),
        fiveW: v(s.fwk)
      });
    }
  }

  if (batting.length === 0 && bowling.length === 0) return null;
  const imgObj = data?.player?.headshotImage || data?.player?.image;
  const thumb = imgObj?.url ? `https://img1.hscicdn.com/image/upload/f_auto,t_ds_square_w_320${imgObj.url}` : null;
  const slug = data?.player?.slug || 'player';

  return {
    source: 'ESPNcricinfo',
    profileUrl: `https://www.espncricinfo.com/cricketers/${slug}-${playerId}`,
    thumbnail: thumb,
    batting,
    bowling,
    quick: buildQuickSummary(batting, bowling)
  };
}

async function fetchEspnCricinfoStats(name, wikiTitle) {
  const playerId = await findEspnPlayerId(name, wikiTitle);
  if (!playerId) return null;

  const json = await fetchJsonWithTimeout(
    `https://hs-consumer-api.espncricinfo.com/v1/pages/player/home?playerId=${playerId}`,
    { Referer: 'https://www.espncricinfo.com/' },
    5500
  );
  const parsed = parseEspnCareerStats(json, playerId);
  if (parsed) return parsed;

  const html = await fetchTextWithTimeout(`https://www.espncricinfo.com/cricketers/player-${playerId}`, {}, 5500);
  if (html) {
    const m = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i);
    if (m) {
      try {
        const nextData = JSON.parse(m[1]);
        const appData = nextData?.props?.appPageProps?.data;
        const parsed2 = parseEspnCareerStats(appData, playerId);
        if (parsed2) return parsed2;
      } catch {}
    }
  }
  return null;
}

// --- SOURCE 3: WIKIPEDIA INFOBOX FALLBACK ---
function cleanWikiVal(raw) {
  if (!raw) return '';
  let s = String(raw);
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
  s = s.replace(/<ref[^>]*\/>/gi, '');
  s = s.replace(/<br\s*\/?>/gi, ' ');
  s = s.replace(/\{\{(?:nowrap|small|big|cricinfo|nb)\|([^{}]+)\}\}/gi, '$1');
  s = s.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
  s = s.replace(/\[\[([^\]]+)\]\]/g, '$1');
  s = s.replace(/\{\{[^{}]*\}\}/g, '');
  s = s.replace(/'''?/g, '');
  s = s.replace(/<[^>]+>/g, '');
  s = s.replace(/&nbsp;/gi, ' ').replace(/&ndash;/gi, '–').replace(/&mdash;/gi, '—');
  return s.replace(/\s+/g, ' ').trim();
}

function parseCricketerInfobox(wikitext) {
  if (!wikitext) return null;
  const startMatch = wikitext.match(/\{\{\s*Infobox\s+cricketer/i);
  if (!startMatch) return null;

  let idx = startMatch.index;
  let depth = 0;
  let endIdx = wikitext.length;
  for (let i = idx; i < wikitext.length - 1; i++) {
    if (wikitext[i] === '{' && wikitext[i + 1] === '{') { depth++; i++; }
    else if (wikitext[i] === '}' && wikitext[i + 1] === '}') {
      depth--; i++;
      if (depth === 0) { endIdx = i + 1; break; }
    }
  }
  const box = wikitext.slice(idx, endIdx);
  const fields = {};
  let curKey = null, curVal = '', dBrace = 0, dBrack = 0;
  const body = box.replace(/^\{\{\s*Infobox\s+cricketer/i, '').replace(/\}\}$/, '');
  const flush = () => { if (curKey) fields[curKey.toLowerCase().trim()] = curVal.trim(); };

  for (let i = 0; i < body.length; i++) {
    const ch = body[i], nxt = body[i + 1];
    if (ch === '{' && nxt === '{') { dBrace++; curVal += '{{'; i++; continue; }
    if (ch === '}' && nxt === '}') { dBrace = Math.max(0, dBrace - 1); curVal += '}}'; i++; continue; }
    if (ch === '[' && nxt === '[') { dBrack++; curVal += '[['; i++; continue; }
    if (ch === ']' && nxt === ']') { dBrack = Math.max(0, dBrack - 1); curVal += ']]'; i++; continue; }
    if (ch === '|' && dBrace === 0 && dBrack === 0) {
      flush();
      const eq = body.indexOf('=', i + 1);
      const nextPipe = body.indexOf('|', i + 1);
      if (eq !== -1 && (nextPipe === -1 || eq < nextPipe)) {
        curKey = body.slice(i + 1, eq); curVal = ''; i = eq;
      } else { curKey = null; curVal = ''; }
      continue;
    }
    if (curKey !== null) curVal += ch;
  }
  flush();

  const columns = [];
  for (let c = 1; c <= 4; c++) {
    const fmt = cleanWikiVal(fields[`column${c}`]);
    if (!fmt) continue;
    columns.push({
      format: normFormatKey(fmt),
      matches: cleanWikiVal(fields[`matches${c}`]) || '—',
      runs: cleanWikiVal(fields[`runs${c}`]) || '—',
      batAvg: cleanWikiVal(fields[`bat avg${c}`]) || '—',
      hundredsFifties: cleanWikiVal(fields[`100s/50s${c}`]) || '—',
      topScore: cleanWikiVal(fields[`top score${c}`]) || '—',
      deliveries: cleanWikiVal(fields[`deliveries${c}`]) || '—',
      wickets: cleanWikiVal(fields[`wickets${c}`]) || '—',
      bowlAvg: cleanWikiVal(fields[`bowl avg${c}`]) || '—',
      fivefor: cleanWikiVal(fields[`fivefor${c}`]) || '—',
      bestBowling: cleanWikiVal(fields[`best bowling${c}`]) || '—',
      catchesStumpings: cleanWikiVal(fields[`catches/stumpings${c}`]) || '—'
    });
  }
  return {
    fullName: cleanWikiVal(fields['fullname'] || fields['name']),
    batting: cleanWikiVal(fields['batting']),
    bowling: cleanWikiVal(fields['bowling']),
    role: cleanWikiVal(fields['role']),
    country: cleanWikiVal(fields['country']),
    intlSpan: cleanWikiVal(fields['internationalspan']),
    sourceDate: cleanWikiVal(fields['date'] || fields['year']),
    columns
  };
}

async function resolveLivePlayerStats(name) {
  const cached = fullStatsCache.get(name.toLowerCase());
  if (cached && (Date.now() - cached.fetchedAt) < STATS_TTL_MS) return cached.data;

  const localPlayer = PLAYERS.find(p => p.name.toLowerCase() === name.toLowerCase()) || null;

  const fetchSummary = async (title) => {
    const d = await fetchJsonWithTimeout(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      { 'User-Agent': 'IPLMegaAuctionPro/5.16' },
      4000
    );
    return (d && d.type !== 'disambiguation') ? d : null;
  };

  let summary = await fetchSummary(`${name} (cricketer)`);
  if (!summary) summary = await fetchSummary(name);
  if (!summary) {
    const sd = await fetchJsonWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(name + ' cricketer')}&limit=1&format=json`,
      { 'User-Agent': 'IPLMegaAuctionPro/5.16' },
      3500
    );
    if (sd?.[1]?.[0]) summary = await fetchSummary(sd[1][0]);
  }
  const resolvedTitle = summary?.title || null;

  const [cbRes, espnRes, wikiRes] = await Promise.allSettled([
    fetchCricbuzzStats(name),
    fetchEspnCricinfoStats(name, resolvedTitle),
    (async () => {
      if (!resolvedTitle) return null;
      const wd = await fetchJsonWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvsection=0&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(resolvedTitle)}`,
        { 'User-Agent': 'IPLMegaAuctionPro/5.16' },
        4500
      );
      const wikitext = wd?.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content || '';
      return parseCricketerInfobox(wikitext);
    })()
  ]);

  const cbStats = cbRes.status === 'fulfilled' ? cbRes.value : null;
  const espnStats = espnRes.status === 'fulfilled' ? espnRes.value : null;
  const wikiInfobox = wikiRes.status === 'fulfilled' ? wikiRes.value : null;

  let liveStats = null;
  if (cbStats && espnStats) {
    const cbBatFmts = new Set(cbStats.batting.map(r => r.format));
    const cbBowlFmts = new Set(cbStats.bowling.map(r => r.format));
    const mergedBat = [...cbStats.batting, ...espnStats.batting.filter(r => !cbBatFmts.has(r.format))];
    const mergedBowl = [...cbStats.bowling, ...espnStats.bowling.filter(r => !cbBowlFmts.has(r.format))];
    liveStats = {
      source: 'Cricbuzz + ESPNcricinfo',
      batting: mergedBat,
      bowling: mergedBowl,
      quick: buildQuickSummary(mergedBat, mergedBowl)
    };
  } else if (cbStats) {
    liveStats = cbStats;
  } else if (espnStats) {
    liveStats = espnStats;
  } else if (wikiInfobox && wikiInfobox.columns && wikiInfobox.columns.length > 0) {
    const bat = wikiInfobox.columns.map(c => {
      const [h, f] = String(c.hundredsFifties || '—/—').split('/');
      return {
        format: c.format, matches: c.matches, innings: '—', runs: c.runs,
        hs: c.topScore, avg: c.batAvg, sr: '—',
        hundreds: (h || '—').trim(), fifties: (f || '—').trim(), fours: '—', sixes: '—'
      };
    });
    const bowl = wikiInfobox.columns.map(c => ({
      format: c.format, matches: c.matches, innings: '—', balls: c.deliveries,
      runs: '—', wickets: c.wickets, bbi: c.bestBowling, econ: '—',
      avg: c.bowlAvg, sr: '—', fiveW: c.fivefor
    }));
    liveStats = {
      source: 'Wikipedia',
      batting: bat,
      bowling: bowl,
      quick: buildQuickSummary(bat, bowl)
    };
  }

  const result = {
    name,
    local: localPlayer,
    bio: {
      extract: summary?.extract || 'Registered IPL Mega Auction cricketer.',
      thumbnail: espnStats?.thumbnail || summary?.thumbnail?.source || cbStats?.thumbnail || null,
      wikiUrl: summary?.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name + ' cricketer')}`,
      cricinfoUrl: espnStats?.profileUrl || `https://www.google.com/search?q=${encodeURIComponent(name + ' ESPNcricinfo IPL stats')}`,
      cricbuzzUrl: cbStats?.profileUrl || `https://www.google.com/search?q=${encodeURIComponent(name + ' Cricbuzz stats')}`,
      iplUrl: `https://www.iplt20.com/search?q=${encodeURIComponent(name)}`
    },
    liveStats,
    webStats: wikiInfobox
  };

  if (fullStatsCache.size > 500) fullStatsCache.clear();
  fullStatsCache.set(name.toLowerCase(), { data: result, fetchedAt: Date.now() });
  return result;
}

app.get('/api/player-full-stats', async (req, res) => {
  const name = String(req.query.name || '').trim().slice(0, 80);
  if (!name) return res.status(400).json({ error: 'Missing name' });
  try {
    const result = await resolveLivePlayerStats(name);
    res.json(result);
  } catch {
    const localPlayer = PLAYERS.find(p => p.name.toLowerCase() === name.toLowerCase()) || null;
    res.json({
      name,
      local: localPlayer,
      bio: { extract: 'Live stats temporarily unavailable.', thumbnail: null },
      liveStats: null,
      webStats: null
    });
  }
});

// JSON 404 for unknown API paths
app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found' }));

// SPA fallback for /, /room, /room/:code, and any mistyped paths (prevents "Cannot GET /...")
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ========================
// FRANCHISE DEFINITIONS
// ========================
const FRANCHISES = [
  { id: 'CSK',  name: 'Chennai Super Kings',          color: '#F9CD05', accent: '#F9CD05', text: '#111111' },
  { id: 'MI',   name: 'Mumbai Indians',               color: '#004BA0', accent: '#3B82F6', text: '#FFFFFF' },
  { id: 'RCB',  name: 'Royal Challengers Bengaluru',  color: '#D81B2A', accent: '#F43F5E', text: '#FFFFFF' },
  { id: 'KKR',  name: 'Kolkata Knight Riders',        color: '#3A225D', accent: '#C084FC', text: '#F9CD05' },
  { id: 'SRH',  name: 'Sunrisers Hyderabad',          color: '#F26522', accent: '#FB923C', text: '#111111' },
  { id: 'RR',   name: 'Rajasthan Royals',             color: '#EA1A85', accent: '#F472B6', text: '#FFFFFF' },
  { id: 'DC',   name: 'Delhi Capitals',               color: '#0078BC', accent: '#38BDF8', text: '#FFFFFF' },
  { id: 'PBKS', name: 'Punjab Kings',                 color: '#DD1F2D', accent: '#FB7185', text: '#FFFFFF' },
  { id: 'GT',   name: 'Gujarat Titans',               color: '#1B2133', accent: '#D4AF37', text: '#D4AF37' },
  { id: 'LSG',  name: 'Lucknow Super Giants',         color: '#0057E2', accent: '#60A5FA', text: '#FFFFFF' }
];

// A room plays with all ten franchises, or the classic eight (2008-2021, no GT or LSG).
const normTeamCount = (n) => (Number(n) === 8 ? 8 : 10);
const franchisesFor = (settings) => normTeamCount(settings?.teamCount) === 8 ? FRANCHISES.slice(0, 8) : FRANCHISES;

const rooms = new Map();

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? genRoomCode() : code;
}

function cleanName(raw, fallback = 'Manager') {
  const s = String(raw || '').replace(/[<>]/g, '').trim().slice(0, 20);
  return s || fallback;
}

function hashPassword(password, salt = crypto.randomBytes(8).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
  } catch {
    return false;
  }
}

function nextIncrement(currentBidLakhs) {
  if (currentBidLakhs < 100) return 5;   // < 1 Cr -> +5L
  if (currentBidLakhs < 200) return 10;  // 1-2 Cr -> +10L
  if (currentBidLakhs < 500) return 20;  // 2-5 Cr -> +20L
  return 25;                             // 5 Cr+  -> +25L
}

function shuffleArray(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildQueue(poolMode) {
  let list = PLAYERS.slice();
  if (poolMode === 'blitz60') {
    list = list.sort((a, b) => b.ovr - a.ovr).slice(0, 60);
  } else if (poolMode === 'top120') {
    list = list.sort((a, b) => b.ovr - a.ovr).slice(0, 120);
  }
  // Group by Set (1..8) and randomly shuffle players within each Set every auction
  const bySet = new Map();
  list.forEach(p => {
    if (!bySet.has(p.set)) bySet.set(p.set, []);
    bySet.get(p.set).push(p);
  });
  const result = [];
  Array.from(bySet.keys()).sort((a, b) => a - b).forEach(setNum => {
    result.push(...shuffleArray(bySet.get(setNum)));
  });
  return result;
}

function getMaxAllowedBid(room, team) {
  const minSquad = room.settings.minSquad || 18;
  const remainingRequired = Math.max(0, minSquad - team.squad.length - 1);
  const reserveLakhs = remainingRequired * MIN_BASE_PRICE_LAKHS;
  return Math.max(0, team.purseLakhs - reserveLakhs);
}

function createRoomState(hostSessionId, hostSocketId, hostName, hostPassword, settings) {
  const code = genRoomCode();
  const purseCr = Math.min(200, Math.max(60, Number(settings?.purseCr) || 120));
  const timerSec = Math.min(30, Math.max(8, Number(settings?.timerSec) || 15));
  const minSquad = Math.min(20, Math.max(18, Number(settings?.minSquad) || 18));
  const maxSquad = 25;
  const maxOverseas = 8;
  const aiBots = Boolean(settings?.aiBots ?? true);
  const poolMode = ['full333', 'top120', 'blitz60'].includes(settings?.poolMode) ? settings.poolMode : 'full333';
  const isPublic = Boolean(settings?.isPublic ?? true);
  const teamCount = normTeamCount(settings?.teamCount);

  const teams = {};
  franchisesFor({ teamCount }).forEach(f => {
    teams[f.id] = {
      ...f,
      ownerSessionId: null,
      ownerName: null,
      ownerPicture: null,
      ownerTagline: '',
      online: false,
      isBot: false,
      purseLakhs: purseCr * 100,
      startingPurseLakhs: purseCr * 100,
      squad: [],
      selectedXI: [],
      selectedImpactSubs: [],
      bowlingPlan: { powerplay: [], middle: [], death: [] },
      captain: null,
      xiLocked: false
    };
  });

  const room = {
    code,
    hostSessionId,
    status: 'LOBBY',       // LOBBY | LIVE | PAUSED | ACCEL_NOMINATE | TRADE_WINDOW | SELECT_XI | ENDED
    phase: 'IDLE',         // IDLE | BIDDING | TRANSITION
    settings: { purseCr, timerSec, minSquad, maxSquad, maxOverseas, aiBots, poolMode, isPublic, teamCount },
    participants: {},      // sessionId -> { sessionId, socketId, name, teamId, online, disconnectTimer }
    accounts: {},          // nameLower -> { sessionId, name, passwordHash }
    teams,
    queue: [],
    currentIndex: -1,
    currentPlayer: null,
    currentBid: 0,
    highestBidder: null,
    bidHistory: [],        // [{ teamId, teamName, amount, time, isBot }]
    timeLeft: timerSec,
    unsold: [],
    soldHistory: [],
    teamBidCounts: {},
    isAccelerated: false,
    chat: [],
    trades: [],            // [{ id, fromTeam, toTeam, offerPlayerId, requestPlayerId, cashLakhs, status, createdAt }]
    withdrawnTeams: [],    // [teamId] permanently withdrawn from current player
    tempWithdrawnTeams: [],// [teamId] temporarily withdrawn from current player
    accelNominations: {},  // teamId -> [playerId] (max 10 per team)
    accelSubmitted: {},    // teamId -> boolean
    preAccelSnapshot: null,// saved state before entering Accelerated Round
    isDemoMode: false,
    ratingsPublished: false,
    ratings: null,
    interval: null,
    botTimeout: null,
    transitionTimeout: null,
    cleanupTimeout: null,
    bidLock: false
  };

  const safeHostName = cleanName(hostName, 'Host');
  room.participants[hostSessionId] = {
    sessionId: hostSessionId,
    socketId: hostSocketId,
    name: safeHostName,
    teamId: null,
    online: true,
    disconnectTimer: null
  };
  if (hostPassword) {
    room.accounts[safeHostName.toLowerCase()] = {
      sessionId: hostSessionId,
      name: safeHostName,
      passwordHash: hashPassword(hostPassword)
    };
  }

  rooms.set(code, room);
  return room;
}

function serializeRoom(room) {
  const safeParticipants = {};
  Object.values(room.participants).forEach(p => {
    safeParticipants[p.sessionId] = {
      name: p.name,
      picture: (p.picture && /^data:image\//i.test(p.picture)) ? `/api/avatar/${encodeURIComponent(p.sessionId)}` : (p.picture || null),
      tagline: p.tagline || '',
      teamId: p.teamId,
      online: p.online
    };
  });

  const safeTeams = {};
  const minReq = Math.max(18, room.settings.minSquad || 18);
  Object.values(room.teams).forEach(t => {
    const slotsToMin = Math.max(0, minReq - t.squad.length);
    const reservedLakhs = Math.max(0, slotsToMin - 1) * MIN_BASE_PRICE_LAKHS;
    const lightOwnerPic = (t.ownerPicture && /^data:image\//i.test(t.ownerPicture) && t.ownerSessionId)
      ? `/api/avatar/${encodeURIComponent(t.ownerSessionId)}`
      : (t.ownerPicture || null);
    safeTeams[t.id] = {
      ...t,
      ownerPicture: lightOwnerPic,
      maxAllowedBid: getMaxAllowedBid(room, t),
      reservedLakhs,
      slotsToMin,
      overseasCount: t.squad.filter(p => p.overseas).length
    };
  });

  const nextBid = room.currentPlayer
    ? (room.highestBidder ? room.currentBid + nextIncrement(room.currentBid) : room.currentPlayer.basePrice)
    : 0;

  return {
    code: room.code,
    hostSessionId: room.hostSessionId,
    status: room.status,
    phase: room.phase,
    settings: room.settings,
    participants: safeParticipants,
    teams: safeTeams,
    currentIndex: room.currentIndex,
    totalInQueue: room.queue.length,
    currentPlayer: room.currentPlayer,
    currentBid: room.currentBid,
    nextBid,
    highestBidder: room.highestBidder,
    bidHistory: room.bidHistory.slice(-8),
    timeLeft: room.timeLeft,
    unsoldCount: room.unsold.length,
    soldCount: room.soldHistory.length,
    latestBuys: room.soldHistory.slice(-25).reverse().map(p => ({
      id: p.id,
      name: p.name,
      role: p.role,
      ovr: p.ovr,
      soldTo: p.soldTo,
      soldPrice: p.soldPrice,
      country: p.country
    })),
    setBreak: room.phase === 'SET_BREAK' && room.setBreak ? {
      completedSet: room.setBreak.completedSet,
      completedName: SET_NAMES[room.setBreak.completedSet] || `Set ${room.setBreak.completedSet}`,
      summary: setSummary(room, room.setBreak.completedSet),
      options: remainingSets(room),
      secondsLeft: room.setBreak.deadline ? Math.max(0, Math.round((room.setBreak.deadline - Date.now()) / 1000)) : null,
      fallbackSec: SET_BREAK_SEC
    } : null,
    upcomingInSet: (() => {
      if (!room.queue.length || room.phase === 'SET_BREAK') return [];
      const remaining = room.queue.slice(room.currentIndex + 1);
      const activeSet = room.currentPlayer ? room.currentPlayer.set : (remaining[0]?.set ?? null);
      const inSet = room.isAccelerated
        ? remaining
        : remaining.filter(p => p.set === activeSet);
      // Sort alphabetically in the preview strip so the exact random draw order stays a surprise
      return inSet.slice().sort((a, b) => a.name.localeCompare(b.name)).map(p => ({
        id: p.id,
        name: p.name,
        role: p.role,
        ovr: p.ovr,
        basePrice: p.basePrice,
        country: p.country,
        overseas: p.overseas,
        retainedBy: p.retainedBy
      }));
    })(),
    isAccelerated: room.isAccelerated,
    setNames: SET_NAMES,
    chat: room.chat.slice(-60),
    trades: room.trades.slice(-30),
    withdrawnTeams: room.withdrawnTeams || [],
    tempWithdrawnTeams: room.tempWithdrawnTeams || [],
    accelNominations: room.accelNominations || {},
    accelSubmitted: room.accelSubmitted || {},
    hasPreAccelSnapshot: Boolean(room.preAccelSnapshot),
    isDemoMode: Boolean(room.isDemoMode),
    unsoldIds: room.unsold.map(p => p.id),
    teamBidCounts: room.teamBidCounts || {},
    ratingsPublished: Boolean(room.ratingsPublished),
    unsoldPlayers: room.status === 'ACCEL_NOMINATE' ? room.unsold.map(p => ({
      id: p.id, name: p.name, role: p.role, ovr: p.ovr, basePrice: p.basePrice,
      country: p.country, overseas: p.overseas, set: p.set, form: p.form
    })) : [],
    ratings: publicRatings(room.ratings)
  };
}

function broadcastRoom(room) {
  io.to(room.code).emit('room:update', serializeRoom(room));
  scheduleSaveRoom(room);
}

function pushSystemMsg(room, text) {
  room.chat.push({
    system: true,
    sender: 'AUCTIONEER',
    teamId: 'SYS',
    text,
    time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  });
}

function canTeamBid(room, teamId, amountLakhs) {
  const team = room.teams[teamId];
  const player = room.currentPlayer;
  if (!team || !player) return { ok: false, reason: 'No active player on the block' };
  if (room.status !== 'LIVE' || room.phase !== 'BIDDING') return { ok: false, reason: 'Bidding is currently paused or transitioning' };
  if (room.highestBidder === teamId) return { ok: false, reason: 'You already hold the highest bid' };
  if (room.withdrawnTeams && room.withdrawnTeams.includes(teamId)) return { ok: false, reason: 'You withdrew from bidding on this player' };
  if (team.squad.length >= room.settings.maxSquad) return { ok: false, reason: `Squad full (${room.settings.maxSquad} max)` };

  const overseasCount = team.squad.filter(p => p.overseas).length;
  if (player.overseas && overseasCount >= room.settings.maxOverseas) {
    return { ok: false, reason: `Overseas limit reached (${room.settings.maxOverseas} max)` };
  }

  if (team.purseLakhs < amountLakhs) {
    return { ok: false, reason: 'Insufficient purse remaining' };
  }

  const maxAllowed = getMaxAllowedBid(room, team);
  if (amountLakhs > maxAllowed) {
    const slotsLeft = Math.max(0, room.settings.minSquad - team.squad.length - 1);
    const reserveCr = ((slotsLeft * MIN_BASE_PRICE_LAKHS) / 100).toFixed(2);
    return {
      ok: false,
      reason: `Reserve guard: must keep ₹${reserveCr} Cr for ${slotsLeft} remaining min-squad slots`
    };
  }
  return { ok: true };
}

function placeBid(room, teamId, expectedBid = null, isBot = false) {
  if (room.bidLock) return { ok: false, reason: 'Bid processing — tap again' };
  room.bidLock = true;
  try {
    const player = room.currentPlayer;
    if (!player || room.status !== 'LIVE' || room.phase !== 'BIDDING') {
      return { ok: false, reason: 'Bidding is not active' };
    }
    const amount = room.highestBidder ? room.currentBid + nextIncrement(room.currentBid) : player.basePrice;

    // Race-condition protection for human clicks
    if (!isBot && expectedBid !== null && Number(expectedBid) !== amount) {
      return {
        ok: false,
        reason: `Bid moved to ₹${(amount / 100).toFixed(2)} Cr — click again to confirm`
      };
    }

    const check = canTeamBid(room, teamId, amount);
    if (!check.ok) return check;

    room.currentBid = amount;
    room.highestBidder = teamId;
    room.timeLeft = room.settings.timerSec;
    if (room.tempWithdrawnTeams) {
      room.tempWithdrawnTeams = room.tempWithdrawnTeams.filter(id => id !== teamId);
    }
    room.teamBidCounts = room.teamBidCounts || {};
    room.teamBidCounts[teamId] = (room.teamBidCounts[teamId] || 0) + 1;
    room.bidHistory.push({
      teamId,
      teamName: room.teams[teamId].name,
      amount,
      isBot,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    });

    io.to(room.code).emit('auction:bid', {
      teamId,
      teamName: room.teams[teamId].name,
      amount,
      playerName: player.name
    });
    broadcastRoom(room);
    scheduleBotBid(room);
    return { ok: true, amount };
  } finally {
    room.bidLock = false;
  }
}

function getEligibleBots(room) {
  if (!room.currentPlayer || !room.settings.aiBots) return [];
  const player = room.currentPlayer;
  const nextAmount = room.highestBidder ? room.currentBid + nextIncrement(room.currentBid) : player.basePrice;

  let fairValue = player.basePrice;
  if (player.ovr >= 94) fairValue = 1650 + (player.id % 5) * 150;
  else if (player.ovr >= 91) fairValue = 1150 + (player.id % 5) * 120;
  else if (player.ovr >= 88) fairValue = 750 + (player.id % 4) * 100;
  else if (player.ovr >= 85) fairValue = 420 + (player.id % 4) * 60;
  else if (player.ovr >= 82) fairValue = 220 + (player.id % 4) * 40;
  else fairValue = Math.max(player.basePrice, 90 + (player.id % 3) * 30);

  if (player.form === 'HOT') fairValue = Math.round(fairValue * 1.15);

  return Object.values(room.teams).filter(t => {
    if (!t.isBot) return false;
    if (!canTeamBid(room, t.id, nextAmount).ok) return false;
    const roleCount = t.squad.filter(p => p.role === player.role).length;
    let roleMult = 1.0;
    if (player.role === 'WK' && roleCount === 0) roleMult = 1.25;
    else if (player.role === 'WK' && roleCount >= 2) roleMult = 0.5;
    else if (roleCount >= 6) roleMult = 0.65;
    return nextAmount <= Math.min(fairValue * roleMult, getMaxAllowedBid(room, t));
  });
}

function checkAllManagersWithdrawn(room) {
  if (room.status !== 'LIVE' || room.phase !== 'BIDDING' || !room.currentPlayer) return false;
  const humanTeams = Object.values(room.teams).filter(t => t.ownerSessionId && !t.isBot);
  if (humanTeams.length === 0) return false;

  const withdrawnSet = new Set([...(room.withdrawnTeams || []), ...(room.tempWithdrawnTeams || [])]);
  const botsWantBid = getEligibleBots(room).length > 0;
  if (botsWantBid) return false;

  if (!room.highestBidder) {
    // If every human manager has withdrawn (temp or permanent), immediately mark player UNSOLD
    const allOut = humanTeams.every(t => withdrawnSet.has(t.id));
    if (allOut) {
      pushSystemMsg(room, `All managers withdrew — ${room.currentPlayer.name} marked UNSOLD.`);
      finalizeCurrentPlayer(room);
      return true;
    }
  } else {
    // If every OTHER human manager has withdrawn, immediately hammer SOLD to the highest bidder
    const others = humanTeams.filter(t => t.id !== room.highestBidder);
    if (others.length > 0 && others.every(t => withdrawnSet.has(t.id))) {
      pushSystemMsg(room, `All other managers withdrew — ${room.currentPlayer.name} SOLD to ${room.highestBidder}!`);
      finalizeCurrentPlayer(room);
      return true;
    }
  }
  return false;
}

function scheduleBotBid(room) {
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.status !== 'LIVE' || room.phase !== 'BIDDING' || !room.currentPlayer || !room.settings.aiBots) return;

  const player = room.currentPlayer;
  const eligibleBots = getEligibleBots(room);
  if (eligibleBots.length === 0) return;

  const delay = 1300 + Math.floor(Math.random() * 1900);
  room.botTimeout = setTimeout(() => {
    if (room.status !== 'LIVE' || room.phase !== 'BIDDING' || !room.currentPlayer || room.currentPlayer.id !== player.id) return;
    const bot = eligibleBots[Math.floor(Math.random() * eligibleBots.length)];
    placeBid(room, bot.id, null, true);
  }, delay);
}

function finalizeCurrentPlayer(room) {
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
  const player = room.currentPlayer;
  if (!player || room.phase === 'TRANSITION') return;

  room.phase = 'TRANSITION';

  if (room.highestBidder) {
    const team = room.teams[room.highestBidder];
    team.purseLakhs -= room.currentBid;
    const bidCount = (room.bidHistory || []).length;
    const rivalCount = new Set((room.bidHistory || []).map(b => b.teamId)).size;
    const bought = { ...player, soldPrice: room.currentBid, soldTo: team.id, bids: bidCount, rivals: rivalCount };
    team.squad.push(bought);
    room.soldHistory.push(bought);
    pushSystemMsg(room, `SOLD: ${player.name} joins ${team.id} for ₹${(room.currentBid / 100).toFixed(2)} Cr`);
    io.to(room.code).emit('auction:result', {
      status: 'SOLD',
      player: bought,
      teamId: team.id,
      teamName: team.name,
      price: room.currentBid,
      bids: bidCount,
      rivals: rivalCount
    });
  } else {
    room.unsold.push(player);
    pushSystemMsg(room, `UNSOLD: ${player.name} moves to Accelerated pool`);
    io.to(room.code).emit('auction:result', {
      status: 'UNSOLD',
      player
    });
  }

  room.currentPlayer = null;
  room.highestBidder = null;
  room.currentBid = 0;
  room.bidHistory = [];
  room.withdrawnTeams = [];
  room.tempWithdrawnTeams = [];
  broadcastRoom(room);

  room.transitionTimeout = setTimeout(() => {
    if (room.status === 'LIVE') loadNextPlayer(room);
  }, TRANSITION_DELAY_MS);
}

function getShortTeams(room) {
  const minReq = Math.max(18, room.settings.minSquad || 18);
  return Object.values(room.teams).filter(t => (t.ownerSessionId || t.isBot) && t.squad.length < minReq);
}

function openAcceleratedNominations(room) {
  if (!room.preAccelSnapshot && (room.status === 'LIVE' || room.status === 'PAUSED')) {
    room.preAccelSnapshot = {
      status: room.status,
      phase: room.currentPlayer ? 'BIDDING' : 'IDLE',
      queue: room.queue.slice(),
      currentIndex: room.currentIndex,
      currentPlayer: room.currentPlayer,
      currentBid: room.currentBid,
      highestBidder: room.highestBidder,
      bidHistory: room.bidHistory.slice(),
      timeLeft: room.timeLeft || room.settings.timerSec,
      unsold: room.unsold.slice(),
      isAccelerated: room.isAccelerated,
      withdrawnTeams: (room.withdrawnTeams || []).slice(),
      tempWithdrawnTeams: (room.tempWithdrawnTeams || []).slice()
    };
  }
  if (room.interval) clearInterval(room.interval);
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
  clearSetBreak(room);
  room.currentPlayer = null;
  room.highestBidder = null;
  room.currentBid = 0;
  room.bidHistory = [];
  room.withdrawnTeams = [];
  room.tempWithdrawnTeams = [];
  room.phase = 'IDLE';
  room.status = 'ACCEL_NOMINATE';
  room.accelNominations = {};
  room.accelSubmitted = {};
  pushSystemMsg(room, `Accelerated Round Nominations OPEN! Each franchise may nominate up to 10 unsold players (${room.unsold.length} available).`);
  broadcastRoom(room);
}

// ---------- Host picks the next set ----------
// When a set finishes, the auction pauses on a set break and the host chooses which remaining set
// comes next. If the host has not picked within SET_BREAK_SEC, the next set in order starts.
const SET_BREAK_SEC = Number(process.env.SET_BREAK_SEC) || 90;
const SET_BREAK_OFFER_SEC = Math.min(30, SET_BREAK_SEC); // a new trade offer leaves at least this long to answer it

function remainingSets(room) {
  const rest = (room.queue || []).slice(room.currentIndex + 1);
  const order = [];
  const bySet = new Map();
  rest.forEach(p => {
    if (!bySet.has(p.set)) { bySet.set(p.set, []); order.push(p.set); }
    bySet.get(p.set).push(p);
  });
  return order.map(set => {
    const ps = bySet.get(set);
    const roles = { BAT: 0, WK: 0, AR: 0, BOWL: 0 };
    ps.forEach(p => { roles[p.role] = (roles[p.role] || 0) + 1; });
    return {
      set,
      name: SET_NAMES[set] || `Set ${set}`,
      count: ps.length,
      overseas: ps.filter(p => p.overseas).length,
      avgOvr: Math.round(ps.reduce((a, p) => a + (p.ovr || 0), 0) / ps.length),
      stars: ps.filter(p => p.ovr >= 90).length,
      roles,
      top: [...ps].sort((a, b) => b.ovr - a.ovr).slice(0, 3).map(p => ({ id: p.id, name: p.name, role: p.role, ovr: p.ovr, overseas: p.overseas }))
    };
  });
}

function setSummary(room, setNum) {
  const sold = (room.soldHistory || []).filter(p => p.set === setNum);
  const unsold = (room.unsold || []).filter(p => p.set === setNum);
  const spend = sold.reduce((a, p) => a + (p.soldPrice || 0), 0);
  const top = [...sold].sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0))[0] || null;
  return {
    sold: sold.length,
    unsold: unsold.length,
    spend,
    topBuy: top ? { name: top.name, teamId: top.soldTo, price: top.soldPrice } : null
  };
}

function shouldBreakForSet(room) {
  if (room.isAccelerated || room.settings?.hostPicksSets === false) return false;
  const prev = room.queue[room.currentIndex - 1];
  const next = room.queue[room.currentIndex];
  if (!prev || !next || prev.set === next.set) return false;
  // Only worth a pause when there is a real choice to make
  return new Set(room.queue.slice(room.currentIndex).map(p => p.set)).size >= 2;
}

function armSetBreak(room, sec = SET_BREAK_SEC) {
  if (room.setBreakTimeout) clearTimeout(room.setBreakTimeout);
  room.setBreakTimeout = null;
  if (room.phase !== 'SET_BREAK' || !room.setBreak) return;
  if (room.status !== 'LIVE') { room.setBreak.deadline = null; return; }
  room.setBreak.deadline = Date.now() + sec * 1000;
  room.setBreakTimeout = setTimeout(() => {
    if (room.phase !== 'SET_BREAK' || room.status !== 'LIVE') return;
    const next = remainingSets(room)[0];
    if (next) startChosenSet(room, next.set, true);
  }, sec * 1000);
}

function enterSetBreak(room) {
  room.currentIndex -= 1; // the next player has not been opened yet
  const done = room.queue[room.currentIndex]?.set;
  room.phase = 'SET_BREAK';
  room.currentPlayer = null;
  room.setBreak = { completedSet: done, deadline: null };
  const host = room.participants?.[room.hostSessionId];
  pushSystemMsg(room, `${SET_NAMES[done] || 'Set ' + done} is complete. ${host?.name || 'The host'} is choosing the next set. Trading is open until it starts.`);
  armSetBreak(room);
  broadcastRoom(room);
}

function clearSetBreak(room) {
  if (room.setBreakTimeout) clearTimeout(room.setBreakTimeout);
  room.setBreakTimeout = null;
  room.setBreak = null;
  // Set-break trading closes with the break: offers nobody answered lapse.
  const lapsed = (room.trades || []).filter(t => t.status === 'PENDING');
  lapsed.forEach(t => { t.status = 'EXPIRED'; });
  if (lapsed.length) pushSystemMsg(room, `${lapsed.length === 1 ? '1 pending trade offer' : `${lapsed.length} pending trade offers`} lapsed when bidding resumed.`);
}

// Move the chosen set to the front of what is left, keep every other set in its order, then open it.
function startChosenSet(room, setNum, auto = false) {
  const i = room.currentIndex + 1;
  const rest = room.queue.slice(i);
  const chosen = rest.filter(p => p.set === setNum);
  if (!chosen.length) return false;
  room.queue = room.queue.slice(0, i).concat(chosen, rest.filter(p => p.set !== setNum));
  clearSetBreak(room);
  const name = SET_NAMES[setNum] || `Set ${setNum}`;
  pushSystemMsg(room, auto
    ? `No set picked in time, so ${name} is up next (${chosen.length} players).`
    : `Host picked ${name} as the next set (${chosen.length} players).`);
  loadNextPlayer(room, { noBreak: true });
  return true;
}

function loadNextPlayer(room, opts = {}) {
  room.currentIndex += 1;
  if (room.currentIndex >= room.queue.length) {
    const shortTeams = getShortTeams(room);
    const humanTeams = Object.values(room.teams).filter(t => t.ownerSessionId && !t.isBot);
    if (shortTeams.length > 0 && room.unsold.length > 0) {
      if (humanTeams.length > 0) {
        openAcceleratedNominations(room);
        return;
      }
      room.queue = shuffleArray(room.unsold);
      room.unsold = [];
      room.currentIndex = 0;
      room.isAccelerated = true;
      pushSystemMsg(room, `Auto-Accelerated Round started with ${room.queue.length} unsold players.`);
    } else {
      finishAuction(room);
      return;
    }
  }
  if (!opts.noBreak && shouldBreakForSet(room)) {
    enterSetBreak(room);
    return;
  }
  room.currentPlayer = room.queue[room.currentIndex];
  room.currentBid = 0;
  room.highestBidder = null;
  room.bidHistory = [];
  room.withdrawnTeams = [];
  room.tempWithdrawnTeams = [];
  room.timeLeft = room.settings.timerSec;
  room.phase = 'BIDDING';
  broadcastRoom(room);
  scheduleBotBid(room);
  if (room.currentPlayer?.name) {
    resolveLivePlayerStats(room.currentPlayer.name).catch(() => {});
  }
  const nextUp = room.queue[room.currentIndex + 1];
  if (nextUp?.name) {
    setTimeout(() => resolveLivePlayerStats(nextUp.name).catch(() => {}), 800);
  }
}

function startTimer(room) {
  if (room.interval) clearInterval(room.interval);
  room.interval = setInterval(() => {
    if (room.status !== 'LIVE' || room.phase !== 'BIDDING' || !room.currentPlayer) return;
    room.timeLeft -= 1;
    io.to(room.code).emit('auction:tick', { timeLeft: room.timeLeft });
    if (room.timeLeft <= 0) {
      finalizeCurrentPlayer(room);
    }
  }, 1000);
}

// ========================
// POST-AUCTION DUAL ANALYTICS ENGINE (PLAYING XII + SQUAD & BACKUP DEPTH)
// ========================
function pickBestXI(squad) {
  const sorted = [...squad].sort((a, b) => b.ovr - a.ovr);
  const xi = [];
  let ovCount = 0;

  const tryAdd = (p) => {
    if (xi.find(x => x.id === p.id)) return false;
    if (p.overseas && ovCount >= 4) return false;
    xi.push(p);
    if (p.overseas) ovCount++;
    return true;
  };

  const wk = sorted.find(p => p.role === 'WK');
  if (wk) tryAdd(wk);
  sorted.filter(p => p.role === 'BAT').slice(0, 3).forEach(tryAdd);
  sorted.filter(p => p.role === 'AR').slice(0, 2).forEach(tryAdd);
  sorted.filter(p => p.role === 'BOWL').slice(0, 3).forEach(tryAdd);

  for (const p of sorted) {
    if (xi.length >= 11) break;
    tryAdd(p);
  }
  // Pick up to 4 Impact Players (substitutes) obeying IPL Overseas rules
  const impactSubs = [];
  for (const p of sorted) {
    if (impactSubs.length >= 4) break;
    if (xi.find(x => x.id === p.id)) continue;
    if (p.overseas && ovCount >= 4) continue;
    impactSubs.push(p);
  }
  return { xi, impactSubs };
}

function buildDefaultBowlingPlan(xi, impactSubs) {
  const pool = [...(xi || []), ...(impactSubs || [])];
  const bowlers = pool.filter(p => p.role === 'BOWL' || p.role === 'AR').sort((a, b) => b.ovr - a.ovr);
  const slim = (p) => ({ id: p.id, name: p.name, role: p.role, ovr: p.ovr });
  return {
    powerplay: bowlers.slice(0, 3).map(slim),
    middle: bowlers.slice(1, 5).map(slim),
    death: bowlers.slice(0, 3).map(slim)
  };
}

function pickDefaultCaptain(xi) {
  if (!xi || xi.length === 0) return null;
  const best = [...xi].sort((a, b) => ((b.captaincy || 60) - (a.captaincy || 60)) || (b.ovr - a.ovr))[0];
  return {
    id: best.id,
    name: best.name,
    role: best.role,
    ovr: best.ovr,
    captaincy: best.captaincy || 60,
    captaincyLabel: best.captaincyLabel || 'Team Captain'
  };
}

function captainRef(p) {
  return p ? { id: p.id, name: p.name, role: p.role, ovr: p.ovr, captaincy: p.captaincy || 60, captaincyLabel: p.captaincyLabel || 'Team Captain' } : null;
}

// Teams that never chose an armband (bots, auto-locked sheets) get the best captain and vice-captain pair.
function assignBestArmband(t, xi) {
  const top = Captaincy.best(xi);
  t.captain = top && top.captain ? captainRef(top.captain) : pickDefaultCaptain(xi);
  t.viceCaptain = top && top.vice ? captainRef(top.vice) : null;
}

function scoreToGradeGlobal(s) {
  return s >= 90 ? 'S' :
    s >= 84 ? 'A+' :
    s >= 78 ? 'A' :
    s >= 70 ? 'B+' :
    s >= 60 ? 'B' :
    s >= 45 ? 'C' : 'D';
}

function clampScore(v, lo = 35, hi = 98) {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function buildStrengthsAndGaps(t) {
  const strengths = [];
  const gaps = [];
  const m = t.metrics;
  const targetSquad = t.minSquadRequired || 18;
  const bc = t.backupChecklist || {};

  if (m.batting >= 82) strengths.push(`High-ceiling Playing XII batting unit (${m.batting}/100)`);
  else if (m.batting >= 74) strengths.push(`Reliable Playing XII batting core (${m.batting}/100)`);

  if (m.bowling >= 82) strengths.push(`Incisive Playing XII bowling attack (${m.bowling}/100)`);
  else if (m.bowling >= 74) strengths.push(`Balanced bowling options across phases (${m.bowling}/100)`);

  if (m.allRound >= 78) strengths.push(`Strong all-round flexibility (${m.allRound}/100)`);
  const cy = t.captaincy;
  if (cy && cy.captain && cy.total >= 2.5) strengths.push(`Armband adds +${cy.total} to the XII: ${cy.captain.name}, ${cy.tier.toLowerCase()} leader (${cy.captain.lead})`);
  if (t.impactSub) strengths.push(`Impact option ${t.impactSub.name} (${t.impactSub.role}, OVR ${t.impactSub.ovr}) enhances tactical depth`);
  if (t.meetsMinSquad) strengths.push(`Meets mandatory ${targetSquad}-player minimum (${t.squadCount}/25 signed)`);
  if (m.backupCoverage >= 80) strengths.push(`Comprehensive bench & injury cover (${m.backupCoverage}/100)`);
  if (m.benchQuality >= 80) strengths.push(`Strong reserve bench (${t.benchCount} backups, quality ${m.benchQuality}/100)`);
  if (m.formStars >= 82) strengths.push(`Sharp recent T20 form across starters (${m.formStars}/100)`);
  if (m.value >= 80) strengths.push(`Efficient purse deployment (${m.value}/100 value index)`);

  if (!t.meetsMinSquad) gaps.push(`Below mandatory ${targetSquad}-player minimum (${t.squadCount}/${targetSquad} signed, incurring a -12 squad penalty)`);
  if (m.batting < 74) gaps.push(`Playing XII batting firepower (${m.batting}/100) trails top contenders`);
  if (m.bowling < 74) gaps.push(`Bowling penetration (${m.bowling}/100) leaves middle/death overs vulnerable`);
  if (m.allRound < 68) gaps.push(`Limited all-round depth (${m.allRound}/100) restricts match-day flexibility`);
  if (cy && cy.missed >= 1 && cy.best && cy.best.captain) {
    const alt = cy.best.captain.id === cy.captain?.id
      ? `${cy.best.vice ? cy.best.vice.name : 'a stronger'} as vice-captain`
      : `${cy.best.captain.name} (leadership ${cy.best.captain.lead}) as captain`;
    gaps.unshift(`Armband leaves ${cy.missed} XII points unused: ${alt} scores higher`);
  } else if (cy && cy.total < 0) gaps.push(`Captaincy costs ${Math.abs(cy.total)} XII points (${cy.captain ? `${cy.captain.name}, leadership ${cy.captain.lead}` : 'no captain named'})`);
  if (t.roleSplit && t.roleSplit.WK === 0) gaps.push('No specialist wicketkeeper signed');
  else if (!bc.backupWK) gaps.push('No backup wicketkeeper on the bench');
  if (!bc.backupBowl) gaps.push('Thin specialist bowling reserves on the bench');
  if (!bc.backupOS) gaps.push('No overseas reserve cover on the bench');
  if (!t.impactSub && t.squadCount >= 12) gaps.push('No Impact Player named');

  if (strengths.length === 0 && t.squadCount > 0) strengths.push('Balanced developmental roster with upside');
  if (gaps.length === 0 && t.squadCount > 0) gaps.push('No major structural or backup weaknesses identified');

  t.strengths = strengths.slice(0, 5);
  t.gaps = gaps.slice(0, 4);
}

function buildDetailedAIReport(t, rank, totalTeams, neighborAbove, neighborBelow) {
  const m = t.metrics;
  const xi = t.bestXI || [];
  const bench = t.bench || [];
  const bp = t.bowlingPlan || { powerplay: [], middle: [], death: [] };
  const spentCr = ((t.spentLakhs || 0) / 100).toFixed(2);
  const leftCr = ((t.purseLeftLakhs || 0) / 100).toFixed(2);

  // Exact weighted contribution breakdown so math visibly equals overall
  const p12Contrib = (t.playing12Rating * 0.60).toFixed(1);
  const sqContrib = (t.squadDepthRating * 0.40).toFixed(1);

  const openers = xi.slice(0, 2).map(p => `${p.name} (${p.ovr})`).join(' and ');
  const oneDown = xi[2] ? `${xi[2].name} (${xi[2].ovr})` : null;
  const middle = xi.slice(3, 5).map(p => `${p.name} (${p.ovr})`).join(' and ');
  const finishers = xi.slice(5, 7).map(p => `${p.name} (${p.ovr})`).join(' and ');

  const ppNames = (bp.powerplay || []).map(b => b.name).join(', ') || 'not explicitly assigned';
  const midNames = (bp.middle || []).map(b => b.name).join(', ') || 'not explicitly assigned';
  const deathNames = (bp.death || []).map(b => b.name).join(', ') || 'not explicitly assigned';

  const topReserves = [...bench].sort((a, b) => b.ovr - a.ovr).slice(0, 3).map(p => `${p.name} (${p.role}, ${p.ovr})`).join(', ');

  const units = [
    { name: 'Playing XII Batting', val: m.batting },
    { name: 'Playing XII Bowling', val: m.bowling },
    { name: 'Captaincy & Leadership', val: m.captaincy ?? 65 },
    { name: 'All-Round Core', val: m.allRound },
    { name: 'Tactical Balance', val: m.balance },
    { name: 'Recent Form', val: m.formStars }
  ].sort((a, b) => b.val - a.val);
  const bestUnit = units[0];
  const lowestUnit = units[units.length - 1];

  // 1. Score Derivation & Ranking Rationale
  let tierDesc = '';
  if (rank === 1) {
    const lead = neighborBelow ? Math.max(0, t.overall - neighborBelow.overall) : 0;
    const edgeText = neighborBelow
      ? (lead > 0
        ? `edging out #2 ${neighborBelow.teamId} (${neighborBelow.overall}/100) by ${lead} rating point${lead === 1 ? '' : 's'}`
        : `taking the #1 tie-breaker over #2 ${neighborBelow.teamId} (${neighborBelow.overall}/100) on stronger match-day balance`)
      : 'leading the entire table';
    tierDesc = `${t.teamName} (${t.teamId}) earned #1 overall with a composite rating of ${t.overall}/100 (Grade ${t.grade}), ${edgeText}. The score comes directly from 60% Playing XII Strength (${t.playing12Rating}/100 → ${p12Contrib} pts) plus 40% Full Squad Depth (${t.squadDepthRating}/100 → ${sqContrib} pts). Their highest-scoring pillar is ${bestUnit.name} (${bestUnit.val}/100), giving them the most complete title-ready blueprint in this auction.`;
  } else if (rank <= 3) {
    const behind = neighborAbove ? Math.max(0, neighborAbove.overall - t.overall) : 0;
    const ahead = neighborBelow ? Math.max(0, t.overall - neighborBelow.overall) : 0;
    tierDesc = `${t.teamName} (${t.teamId}) finished #${rank} overall at ${t.overall}/100 (Grade ${t.grade}), firmly in the playoff contender tier. Their rating combines 60% Playing XII (${t.playing12Rating}/100 → ${p12Contrib} pts) and 40% Full Squad Depth (${t.squadDepthRating}/100 → ${sqContrib} pts). They sit ${behind === 0 ? 'level on points with' : `${behind} point${behind === 1 ? '' : 's'} behind`} #${rank - 1} ${neighborAbove ? neighborAbove.teamId : ''} primarily due to ${lowestUnit.name.toLowerCase()} (${lowestUnit.val}/100)${neighborBelow ? `, while holding a ${ahead}-point cushion over #${rank + 1} ${neighborBelow.teamId}` : ''}.`;
  } else if (rank <= Math.max(4, totalTeams - 2)) {
    const behind = neighborAbove ? Math.max(0, neighborAbove.overall - t.overall) : 0;
    tierDesc = `${t.teamName} (${t.teamId}) placed #${rank} overall with ${t.overall}/100 (Grade ${t.grade}), derived from 60% Playing XII (${t.playing12Rating}/100 → ${p12Contrib} pts) and 40% Squad Depth (${t.squadDepthRating}/100 → ${sqContrib} pts). While ${bestUnit.name} (${bestUnit.val}/100) keeps them competitive in any single fixture, finishing ${behind} point${behind === 1 ? '' : 's'} behind #${rank - 1} ${neighborAbove ? neighborAbove.teamId : ''} reflects lower consistency in ${lowestUnit.name.toLowerCase()} (${lowestUnit.val}/100) and bench margins.`;
  } else {
    const behind = neighborAbove ? Math.max(0, neighborAbove.overall - t.overall) : 0;
    tierDesc = `${t.teamName} (${t.teamId}) ranked #${rank} overall at ${t.overall}/100 (Grade ${t.grade}), calculated from 60% Playing XII (${t.playing12Rating}/100 → ${p12Contrib} pts) and 40% Squad Depth (${t.squadDepthRating}/100 → ${sqContrib} pts). Although ${bestUnit.name} (${bestUnit.val}/100) gives them a competitive foundation, trailing #${rank - 1} ${neighborAbove ? neighborAbove.teamId : ''} by ${behind} point${behind === 1 ? '' : 's'} stems from thinner margins in ${lowestUnit.name.toLowerCase()} (${lowestUnit.val}/100) and overall roster balance.`;
  }

  // 2. Batting Order Assessment
  const battingTone = m.batting >= 84 ? 'explosive, match-winning' : m.batting >= 76 ? 'well-structured, dependable' : m.batting >= 68 ? 'functional but slightly top-heavy' : 'fragile and underpowered';
  const battingDetail = xi.length >= 7
    ? `Rated ${m.batting}/100 for Playing XII Batting (27% of XII score) — a ${battingTone} order. The innings is set up by openers ${openers}${oneDown ? `, anchored at #3 by ${oneDown}` : ''}, supported through the middle overs by ${middle}, and closed out by finishers ${finishers}. Combined with a Recent Form score of ${m.formStars}/100, this batting spine directly explains their Playing XII output.`
    : `Rated ${m.batting}/100 for Playing XII Batting based on the ${xi.length} selected starters (${xi.map(p => p.name).join(', ') || 'none'}).`;

  // 3. Bowling Attack & Phase Plan
  const bowlingTone = m.bowling >= 84 ? 'high-impact, wicket-taking' : m.bowling >= 76 ? 'disciplined, multi-phase' : m.bowling >= 68 ? 'serviceable but light on strike options' : 'exposed under pressure';
  const impactPhrase = t.impactSub
    ? `Naming ${t.impactSub.name} (${t.impactSub.role}, OVR ${t.impactSub.ovr}) as the primary Impact Player adds crucial tactical flexibility, lifting Tactical Balance to ${m.balance}/100.`
    : `Without a high-impact substitute option, Tactical Balance sits at ${m.balance}/100.`;
  const bowlingDetail = `Rated ${m.bowling}/100 for Playing XII Bowling (27% of XII score) with an All-Round rating of ${m.allRound}/100 — a ${bowlingTone} unit. Phase assignments cover Powerplay (1–6): ${ppNames}; Middle Overs (7–15): ${midNames}; and Death Overs (16–20): ${deathNames}. ${impactPhrase}`;

  // 4. Squad Depth, Bench & Purse Value
  const missingBackups = [];
  if (t.backupChecklist) {
    if (!t.backupChecklist.backupWK) missingBackups.push('backup wicketkeeper');
    if (!t.backupChecklist.backupBat) missingBackups.push('reserve batter');
    if (!t.backupChecklist.backupAR) missingBackups.push('reserve all-rounder');
    if (!t.backupChecklist.backupBowl) missingBackups.push('2+ reserve bowlers');
    if (!t.backupChecklist.backupOS) missingBackups.push('overseas backup');
  }
  const complianceText = t.meetsMinSquad
    ? `They cleared the mandatory ${t.minSquadRequired}-player minimum (${t.squadCount}/25 players, ${t.overseasCount}/8 OS) with ₹${spentCr} Cr spent and ₹${leftCr} Cr left in purse (Value Efficiency: ${m.value}/100).`
    : `A -12 squad penalty reduced their depth score because only ${t.squadCount} of the mandatory ${t.minSquadRequired} players were signed (₹${spentCr} Cr spent, ₹${leftCr} Cr left; Value Efficiency: ${m.value}/100).`;
  const benchText = bench.length > 0
    ? `Backup Coverage scored ${m.backupCoverage}/100 and Bench Quality scored ${m.benchQuality}/100${topReserves ? `, headlined by reserves ${topReserves}` : ''}.${missingBackups.length ? ` Missing bench cover: ${missingBackups.join(', ')}.` : ' Every role has direct injury cover on the bench.'}`
    : `No bench reserves were available beyond the Starting XII, capping Squad Depth at ${t.squadDepthRating}/100.`;
  const depthDetail = `Full Squad Depth scored ${t.squadDepthRating}/100 (Grade ${t.squadGrade}, 40% of overall score). ${complianceText} ${benchText}`;

  // 5. Verdict Summary
  const keyTakeaway = (t.gaps && t.gaps.length && !t.gaps[0].startsWith('No major'))
    ? `What earned ${t.overall}/100: ${t.strengths[0] || bestUnit.name}. What prevented an even higher score: ${t.gaps[0]}.`
    : `What earned ${t.overall}/100: ${t.strengths.slice(0, 2).join('; ')} with no critical roster vulnerabilities.`;

  const cy = t.captaincy;
  let captaincyDetail;
  if (cy && cy.captain) {
    const pr = cy.parts || {};
    const sign = (n) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;
    const pieces = [`leadership ${sign(pr.leadership || 0)}`, `form ${sign(pr.form || 0)}`, `role ${sign(pr.role || 0)}`];
    if (pr.place) pieces.push(`place in the side ${sign(pr.place)}`);
    const vicePart = cy.vice ? `, vice-captain ${cy.vice.name} ${sign(cy.vcPts)}` : ', no vice-captain named (+0)';
    const groupPart = cy.groupPts ? `, leadership group ${sign(cy.groupPts)} (${cy.group.join(', ')})` : '';
    const missedPart = cy.missed >= 0.5 && cy.best
      ? ` The best available pair (${cy.best.captain.name} as captain${cy.best.vice ? `, ${cy.best.vice.name} as vice` : ''}) would have scored ${sign(cy.best.total)}, so this choice left ${cy.missed} XII points unused.`
      : ' No pair in this XI scores higher, so the armband is optimal.';
    captaincyDetail = `The armband is worth ${sign(cy.total)} Playing XII points. ${cy.captain.name} is a ${cy.tier.toLowerCase()} leader (${cy.captain.lead}/99${cy.captain.label ? `, ${cy.captain.label}` : ''}): ${pieces.join(', ')}${vicePart}${groupPart}.${missedPart}`;
  } else {
    captaincyDetail = 'No captain was named, which costs 4 Playing XII points.';
  }

  return {
    headline: tierDesc,
    batting: battingDetail,
    bowling: bowlingDetail,
    captaincy: captaincyDetail,
    depth: depthDetail,
    takeaway: keyTakeaway
  };
}

function buildAIExplanation(t, rank, totalTeams, neighborAbove, neighborBelow) {
  const rep = buildDetailedAIReport(t, rank, totalTeams, neighborAbove, neighborBelow);
  t.aiReport = rep;
  return `${rep.headline} ${rep.takeaway}`;
}

// ---------- Presented working ----------
// When the host reorders, every number players see is re-solved so the published working
// adds up to the scores on the board. The model's original working stays server-side
// (modelBreakdown) for "Reset to AI order" and is never sent to clients.
const XII_FIT_KEYS = ['batting', 'bowling', 'allRound', 'balance', 'form'];
const DEPTH_FIT_KEYS = ['cover', 'bench', 'value']; // squad size is a plain count, left alone
const weightedSum = (parts) => parts.reduce((a, p) => a + p.score * p.weight, 0);
const r1s = (n) => Math.round(n * 10) / 10;

function fitParts(parts, keys, totalOf, target) {
  const out = parts.map(p => ({ ...p }));
  const adj = out.filter(p => keys.includes(p.key)).sort((a, b) => b.weight - a.weight);
  if (!adj.length || totalOf(out) === target) return out;
  // Spread the change evenly first, then fine-tune one point at a time on the heaviest parts.
  const span = adj.reduce((a, p) => a + p.weight, 0);
  const even = Math.round((target - totalOf(out)) / span);
  adj.forEach(p => { p.score = Math.max(30, Math.min(100, p.score + even)); });
  let turn = 0;
  for (let guard = 0; guard < 400; guard++) {
    const cur = totalOf(out);
    if (cur === target) break;
    const up = cur < target;
    const movable = adj.filter(p => (up ? p.score < 100 : p.score > 30));
    if (!movable.length) break;
    const p = movable[turn++ % movable.length];
    p.score += up ? 1 : -1;
  }
  return out;
}

function presentBreakdown(t, xiiTarget, depthTarget) {
  if (!t.modelBreakdown && t.breakdown) t.modelBreakdown = JSON.parse(JSON.stringify(t.breakdown));
  const m = t.modelBreakdown;
  if (!m) return;
  const b = JSON.parse(JSON.stringify(m));
  const xiiTotal = (ps) => Math.max(0, Math.min(99, Math.round(weightedSum(ps) + m.xii.captain)));
  const depthTotal = (ps) => { const raw = Math.round(weightedSum(ps)); return m.depth.penalty ? Math.max(0, raw + m.depth.penalty) : raw; };
  b.xii.parts = fitParts(m.xii.parts, XII_FIT_KEYS, xiiTotal, xiiTarget);
  b.xii.base = r1s(weightedSum(b.xii.parts));
  b.xii.total = xiiTotal(b.xii.parts);
  b.depth.parts = fitParts(m.depth.parts, DEPTH_FIT_KEYS, depthTotal, depthTarget);
  b.depth.base = r1s(weightedSum(b.depth.parts));
  b.depth.total = depthTotal(b.depth.parts);
  b.exact = r1s(b.weights.xii * b.xii.total + b.weights.depth * b.depth.total);
  b.overall = Math.round(b.exact);
  t.breakdown = b;
  const X = Object.fromEntries(b.xii.parts.map(p => [p.key, p.score]));
  const D = Object.fromEntries(b.depth.parts.map(p => [p.key, p.score]));
  const origM = t.origMetrics || t.metrics;
  t.metrics = {
    ...origM,
    batting: X.batting, bowling: X.bowling, allRound: X.allRound, balance: X.balance, formStars: X.form,
    backupCoverage: D.cover, benchQuality: D.bench, value: D.value
  };
  t.playing12Rating = b.xii.total;
  t.playing12Grade = scoreToGradeGlobal(b.xii.total);
  t.squadDepthRating = b.depth.total;
  t.squadGrade = scoreToGradeGlobal(b.depth.total);
  t.overall = b.overall;
  t.grade = scoreToGradeGlobal(b.overall);
}

// What players receive: the published standings only, never the model's original
// numbers or whether the order was adjusted.
const PRIVATE_RANKING_KEYS = ['modelBreakdown', 'origAiRank', 'origOverall', 'origGrade', 'origPlaying12Rating',
  'origSquadDepthRating', 'origMetrics', 'origPlaying12Rank', 'origSquadRank'];
function publicTeam(t) {
  if (!t || typeof t !== 'object') return t;
  const o = { ...t };
  PRIVATE_RANKING_KEYS.forEach(k => { delete o[k]; });
  return o;
}
function publicRatings(r) {
  if (!r) return r;
  const { hostReordered, ...rest } = r;
  return {
    ...rest,
    rankings: (r.rankings || []).map(publicTeam),
    awards: r.awards ? { ...r.awards, champion: publicTeam(r.awards.champion) } : r.awards
  };
}

// Keep the Overall board in score order after a Playing XII or squad reorder moved scores.
function resortCombined(list) {
  list.sort((a, b) => b.overall - a.overall || ((b.breakdown?.exact || 0) - (a.breakdown?.exact || 0)));
  list.forEach((t, i) => { t.rank = i + 1; t.aiRank = i + 1; });
}

function recalculateReorderedScores(list) {
  // Preserve original score ladder sorted descending so #1 >= #2 >= #3...
  const baseScores = list.map(t => t.origOverall ?? t.overall);
  const sortedDesc = [...baseScores].sort((a, b) => b - a);

  list.forEach((t, i) => {
    t.rank = i + 1;
    t.aiRank = i + 1;
    const targetOverall = sortedDesc[i];
    const origOverall = t.origOverall ?? t.overall;
    const origP12 = t.origPlaying12Rating ?? t.playing12Rating;
    const origSq = t.origSquadDepthRating ?? t.squadDepthRating;
    const origM = t.origMetrics || t.metrics;

    const delta = targetOverall - origOverall;

    // Shift Playing XII and Squad Depth proportionally so 0.60*XII + 0.40*Squad == targetOverall
    let newP12 = clampScore(origP12 + delta, 35, 98);
    let newSq = clampScore(origSq + delta, 35, 98);
    // Exact integer reconciliation so displayed math always equals targetOverall
    let calc = Math.round(newP12 * 0.60 + newSq * 0.40);
    let guard = 0;
    while (calc !== targetOverall && guard < 25) {
      if (calc < targetOverall) {
        if (newP12 < 98) newP12 += 1;
        else if (newSq < 98) newSq += 1;
        else break;
      } else {
        if (newP12 > 35) newP12 -= 1;
        else if (newSq > 35) newSq -= 1;
        else break;
      }
      calc = Math.round(newP12 * 0.60 + newSq * 0.40);
      guard++;
    }

    presentBreakdown(t, newP12, newSq);
    buildStrengthsAndGaps(t);
  });

  // Recompute Playing XII & Squad sub-ranks
  [...list].sort((a, b) => b.playing12Rating - a.playing12Rating).forEach((t, i) => { t.playing12Rank = i + 1; });
  [...list].sort((a, b) => b.squadDepthRating - a.squadDepthRating).forEach((t, i) => { t.squadRank = i + 1; });

  list.forEach((t, i) => {
    t.aiExplanation = buildAIExplanation(t, i + 1, list.length, list[i - 1] || null, list[i + 1] || null);
  });
}

// ---------- v17 niche analytics: phases, attack mix, identity, auction report ----------
function bowlingStyleOf(p) {
  const st = String(p.style || '');
  if (st.includes('/')) {
    const b = st.split('/').slice(1).join('/').trim();
    return /WK/i.test(b) ? '' : b;
  }
  return (p.role === 'BOWL') ? st : '';
}
function isSpinner(p) {
  const b = bowlingStyleOf(p);
  return /OB|LB|SLA|LALC|Mystery|Leg|Off|Chinaman|Ambi/i.test(b) || (p.tags || []).some(t => /Spin|Leggie|Googly|Carrom/i.test(t));
}
function isPacer(p) {
  const b = bowlingStyleOf(p);
  return Boolean(b) && !isSpinner(p) && /F|M/.test(b);
}
function hasTag(p, re) { return (p.tags || []).some(t => re.test(t)); }
function clampScore(n) { return Math.max(30, Math.min(99, Math.round(n))); }

function phaseScore(players, tagRe, kind) {
  if (!players.length) return 40;
  const vals = players.map(p => {
    const ipl = p.stats?.ipl || {};
    let v = p.ovr;
    if (tagRe && hasTag(p, tagRe)) v += 4;
    if (kind === 'bat' && ipl.sr) v += Math.max(-4, Math.min(6, (ipl.sr - 138) * 0.14));
    if (kind === 'bowl' && ipl.econ) v += Math.max(-4, Math.min(5, (8.6 - ipl.econ) * 2.2));
    if (p.form === 'HOT') v += 1.5;
    return v;
  });
  const depthPenalty = kind === 'bowl' ? Math.max(0, 3 - players.length) * 6 : 0;
  return clampScore(vals.reduce((a, b) => a + b, 0) / vals.length - depthPenalty);
}

function buildNicheProfile(team, xi, impactSubs, playingXII, room) {
  const batters = xi.filter(p => p.role !== 'BOWL');
  const order = batters.length ? batters : xi;
  const top = order.slice(0, 3);
  const middle = order.slice(2, 5);
  const finish = order.slice(4, 7);
  const bowlPool = playingXII.filter(p => p.role === 'BOWL' || (p.role === 'AR' && bowlingStyleOf(p)));
  const plan = team.bowlingPlan || {};
  const pick = (ids, fallback) => {
    const byId = new Map(playingXII.map(p => [p.id, p]));
    const got = (ids || []).map(x => byId.get(Number(x?.id ?? x))).filter(Boolean);
    return got.length ? got : fallback;
  };
  const pacers = bowlPool.filter(isPacer);
  const spinners = bowlPool.filter(isSpinner);
  const byOvr = (arr) => [...arr].sort((a, b) => b.ovr - a.ovr);
  const ppBowlers = pick(plan.powerplay, byOvr(pacers.length ? pacers : bowlPool).slice(0, 3));
  const midBowlers = pick(plan.middle, byOvr(spinners.length >= 2 ? spinners : bowlPool).slice(0, 3));
  const deathBowlers = pick(plan.death, byOvr(pacers.length ? pacers : bowlPool).slice(0, 3));

  const phases = {
    ppBat: phaseScore(top, /Opener|Powerplay|Top Order|Aggressive|Explosive/i, 'bat'),
    midBat: phaseScore(middle, /Anchor|Middle|No\. 3|No\. 4|360|Spin (Hitter|Destroyer|Basher)|Sweep/i, 'bat'),
    deathBat: phaseScore(finish, /Finisher|Power Hitter|Six|Big Hitter|Clutch|Lower Order Hitter/i, 'bat'),
    ppBowl: phaseScore(ppBowlers, /New Ball|Swing|Powerplay|Seam|1st Over/i, 'bowl'),
    midBowl: phaseScore(midBowlers, /Middle Overs|Economical|Spin|Mystery|Googly|Wicket Taker|Leg/i, 'bowl'),
    deathBowl: phaseScore(deathBowlers, /Death|Yorker|Slower|Cutters|Knuckle/i, 'bowl')
  };

  const topSeven = order.slice(0, 7);
  const attack = {
    pace: pacers.length,
    spin: spinners.length,
    leftArm: bowlPool.filter(p => /^L|Left-Arm/i.test(bowlingStyleOf(p)) || hasTag(p, /Left-Arm/i)).length,
    options: bowlPool.length,
    leftBat: topSeven.filter(p => /^LHB/i.test(String(p.style || ''))).length,
    overseasXI: xi.filter(p => p.overseas).length
  };

  // Auction report card
  const sq = team.squad || [];
  const spent = sq.reduce((s, p) => s + (p.soldPrice || 0), 0);
  const baseSum = sq.reduce((s, p) => s + (p.basePrice || 0), 0);
  const priced = sq.filter(p => p.soldPrice > 0);
  const biggest = [...priced].sort((a, b) => b.soldPrice - a.soldPrice)[0] || null;
  const bestValue = [...priced].sort((a, b) => (b.ovr / Math.max(30, b.soldPrice)) - (a.ovr / Math.max(30, a.soldPrice)))[0] || null;
  const osSpend = sq.filter(p => p.overseas).reduce((s, p) => s + (p.soldPrice || 0), 0);
  const slim = (p) => p ? { id: p.id, name: p.name, role: p.role, ovr: p.ovr, price: p.soldPrice, base: p.basePrice } : null;
  const auction = {
    spent,
    avgPrice: priced.length ? Math.round(spent / priced.length) : 0,
    premiumPct: baseSum ? Math.round((spent / baseSum) * 100) : 0,
    costPerOvr: playingXII.length ? Math.round(playingXII.reduce((s, p) => s + (p.soldPrice || 0), 0) / Math.max(1, playingXII.reduce((s, p) => s + p.ovr, 0)) * 10) / 10 : 0,
    stars: sq.filter(p => p.ovr >= 90).length,
    bargains: priced.filter(p => p.soldPrice <= p.basePrice && p.ovr >= 82).length,
    overseasSpendPct: spent ? Math.round((osSpend / spent) * 100) : 0,
    paddles: (room.teamBidCounts || {})[team.id] || 0,
    tradesDone: (room.trades || []).filter(t => t.status === 'ACCEPTED' && (t.fromTeam === team.id || t.toTeam === team.id)).length,
    biggestBuy: slim(biggest),
    bestValue: slim(bestValue)
  };

  // Identity: what kind of side is this?
  const bat = (phases.ppBat + phases.midBat + phases.deathBat) / 3;
  const bowl = (phases.ppBowl + phases.midBowl + phases.deathBowl) / 3;
  const arCount = playingXII.filter(p => p.role === 'AR').length;
  let identity;
  if (auction.stars >= 5) identity = { key: 'galacticos', label: 'Galácticos', line: 'Star power everywhere you look.' };
  else if (spinners.length >= 3 && phases.midBowl >= phases.ppBowl) identity = { key: 'spin', label: 'Spin web', line: 'Squeezes the middle overs dry.' };
  else if (pacers.length >= 4 && phases.deathBowl >= 85) identity = { key: 'pace', label: 'Pace battery', line: 'New-ball heat and death-over yorkers.' };
  else if (phases.deathBat >= 88 && bat > bowl) identity = { key: 'hitters', label: 'Six-hitting machine', line: 'Built to clear the ropes at the death.' };
  else if (arCount >= 4) identity = { key: 'ar', label: 'All-rounder factory', line: 'Depth with bat and ball through the order.' };
  else if (bowl - bat >= 3) identity = { key: 'bowling', label: 'Bowling-first', line: 'Wins games by defending totals.' };
  else if (bat - bowl >= 3) identity = { key: 'batting', label: 'Batting juggernaut', line: 'Chases anything on a flat deck.' };
  else if (spent < (team.startingPurseLakhs || 12000) * 0.8 && sq.length >= 18) identity = { key: 'moneyball', label: 'Moneyball', line: 'Smart buys, purse left in the bank.' };
  else identity = { key: 'balanced', label: 'Balanced contender', line: 'No obvious hole in the XI.' };

  return { phases, attack, auction, identity, battingOrder: xi.map(p => p.id) };
}

// Give each franchise the identity that sets it apart from the rest of the room.
function assignIdentities(scored) {
  const teams = scored.filter(t => t.squadCount > 0 && t.phases);
  if (teams.length < 2) return;
  const LABELS = {
    bat: ['Batting juggernaut', 'Runs all the way down the order.'],
    hitters: ['Six-hitting machine', 'Built to clear the ropes at the death.'],
    top: ['Powerplay assassins', 'A top three that takes games away early.'],
    pace: ['Pace battery', 'New-ball heat and death-over yorkers.'],
    spin: ['Spin web', 'Squeezes the middle overs dry.'],
    ar: ['All-rounder factory', 'Depth with bat and ball through the order.'],
    value: ['Moneyball', 'Rating bought cheap. Purse well spent.'],
    stars: ['Galácticos', 'Star power everywhere you look.'],
    bench: ['Built for a long season', 'Cover in every role when injuries bite.']
  };
  const dims = {
    bat: t => (t.phases.ppBat + t.phases.midBat + t.phases.deathBat) / 3,
    hitters: t => t.phases.deathBat,
    top: t => t.phases.ppBat,
    pace: t => (t.phases.ppBowl + t.phases.deathBowl) / 2 + (t.attack?.pace || 0) * 1.5,
    spin: t => t.phases.midBowl + (t.attack?.spin || 0) * 2,
    ar: t => (t.bestXI || []).filter(p => p.role === 'AR').length,
    value: t => t.metrics?.value || 0,
    stars: t => t.auction?.stars || 0,
    bench: t => t.metrics?.benchQuality || 0
  };
  const pairs = [];
  Object.entries(dims).forEach(([key, fn]) => {
    const vals = teams.map(fn);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, v) => a + (v - mean) ** 2, 0) / vals.length) || 1;
    teams.forEach((t, i) => pairs.push({ t, key, z: (vals[i] - mean) / sd }));
  });
  pairs.sort((a, b) => b.z - a.z);
  const used = {};
  const done = new Set();
  pairs.forEach(({ t, key, z }) => {
    if (done.has(t.teamId) || z < 0.55 || (used[key] || 0) >= 2) return;
    used[key] = (used[key] || 0) + 1;
    done.add(t.teamId);
    t.identity = { key, label: LABELS[key][0], line: LABELS[key][1] };
  });
  teams.forEach(t => {
    if (!done.has(t.teamId)) t.identity = { key: 'balanced', label: 'Balanced contender', line: 'No obvious hole in the XI.' };
  });
}

function buildNicheAwards(scored, room) {
  const sold = room.soldHistory || [];
  const teamName = (id) => room.teams[id]?.name || id;
  const best = (key, fn) => {
    const arr = scored.filter(t => t.squadCount > 0);
    if (!arr.length) return null;
    return [...arr].sort((a, b) => fn(b) - fn(a))[0];
  };
  const out = [];
  const push = (key, title, teamId, headline, detail) => { if (teamId) out.push({ key, title, teamId, teamName: teamName(teamId), headline, detail }); };

  const money = best('value', t => t.metrics.value);
  if (money) push('moneyball', 'Moneyball', money.teamId, `${money.metrics.value}/100 value`, `Most rating per crore spent`);
  const spender = best('spent', t => t.auction.spent);
  if (spender) push('bigSpender', 'Big spender', spender.teamId, `₹${(spender.auction.spent / 100).toFixed(2)} Cr`, `Spent the most at the table`);
  const steal = [...sold].filter(p => p.soldPrice > 0).sort((a, b) => (b.ovr / Math.max(30, b.soldPrice)) - (a.ovr / Math.max(30, a.soldPrice)))[0];
  if (steal) push('steal', 'Steal of the auction', steal.soldTo, steal.name, `OVR ${steal.ovr} for ₹${(steal.soldPrice / 100).toFixed(2)} Cr`);
  const splurge = [...sold].filter(p => p.basePrice > 0).sort((a, b) => (b.soldPrice / b.basePrice) - (a.soldPrice / a.basePrice))[0];
  if (splurge && splurge.soldPrice > splurge.basePrice) push('splurge', 'Biggest splurge', splurge.soldTo, splurge.name, `${(splurge.soldPrice / splurge.basePrice).toFixed(1)}× base price`);
  // A war needs at least two franchises; rank by paddles, then by how many joined in.
  const war = [...sold].filter(p => (p.rivals || 0) >= 2).sort((a, b) => (b.bids || 0) - (a.bids || 0) || (b.rivals || 0) - (a.rivals || 0))[0];
  if (war && (war.bids || 0) >= 3) push('war', 'Bidding war', war.soldTo, war.name, `${war.bids} paddles between ${war.rivals} franchises`);
  const paddle = best('paddles', t => t.auction.paddles);
  if (paddle && paddle.auction.paddles > 0) push('paddle', 'Paddle warrior', paddle.teamId, `${paddle.auction.paddles} bids`, 'Never stopped raising the paddle');
  const pp = best('ppBat', t => t.phases.ppBat);
  if (pp) push('ppBat', 'Powerplay bullies', pp.teamId, `${pp.phases.ppBat}/99`, 'Best top three for overs 1–6');
  const death = best('deathBowl', t => t.phases.deathBowl);
  if (death) push('deathBowl', 'Death-over kings', death.teamId, `${death.phases.deathBowl}/99`, 'Best attack for overs 16–20');
  const spin = best('midBowl', t => t.phases.midBowl);
  if (spin) push('midBowl', 'Middle-overs squeeze', spin.teamId, `${spin.phases.midBowl}/99`, 'Best attack for overs 7–15');
  const fin = best('deathBat', t => t.phases.deathBat);
  if (fin) push('deathBat', 'Finishing school', fin.teamId, `${fin.phases.deathBat}/99`, 'Best hitters for the last five');
  const cap = best('cap', t => (t.captaincy ? t.captaincy.total : -9));
  if (cap && cap.captaincy && cap.captaincy.captain) push('armband', 'Armband', cap.teamId, cap.captaincy.captain.name, `${cap.captaincy.tier} leader · +${cap.captaincy.total} to the XII`);
  const bench = best('bench', t => t.squadDepthRating);
  if (bench) push('bench', 'Deepest bench', bench.teamId, `${bench.squadDepthRating}/100 depth`, 'Injury cover in every role');
  const hawk = best('hawk', t => t.meetsMinSquad ? t.purseLeftLakhs : -1);
  if (hawk && hawk.meetsMinSquad) push('hawk', 'Purse hawk', hawk.teamId, `₹${(hawk.purseLeftLakhs / 100).toFixed(2)} Cr left`, 'Full squad with the most money saved');
  return out;
}

function buildRoomStats(room) {
  const sold = room.soldHistory || [];
  const spend = sold.reduce((s, p) => s + (p.soldPrice || 0), 0);
  const top = [...sold].sort((a, b) => b.soldPrice - a.soldPrice)[0] || null;
  const bids = Object.values(room.teamBidCounts || {}).reduce((a, b) => a + b, 0);
  return {
    sold: sold.length,
    unsold: (room.unsold || []).length,
    spend,
    avgPrice: sold.length ? Math.round(spend / sold.length) : 0,
    topBuy: top ? { name: top.name, teamId: top.soldTo, price: top.soldPrice } : null,
    bids,
    trades: (room.trades || []).filter(t => t.status === 'ACCEPTED').length,
    overseasSpend: sold.filter(p => p.overseas).reduce((s, p) => s + (p.soldPrice || 0), 0)
  };
}

function calculateTeamRatings(room) {
  const activeTeams = Object.values(room.teams).filter(t => t.ownerSessionId || t.isBot || t.squad.length > 0);
  const avgOvr = (arr) => arr.length ? arr.reduce((s, p) => s + p.ovr, 0) / arr.length : 0;

  const scored = activeTeams.map(team => {
    const sq = team.squad;
    const auto = pickBestXI(sq);
    const xi = (team.selectedXI && team.selectedXI.length > 0) ? team.selectedXI : auto.xi;
    const impactSubs = (team.selectedXI && team.selectedXI.length > 0) ? (team.selectedImpactSubs || []) : auto.impactSubs;
    const impactSub = impactSubs.length > 0 ? [...impactSubs].sort((a, b) => b.ovr - a.ovr)[0] : null;
    const playingXII = impactSub ? [...xi, impactSub] : [...xi];
    const p12Ids = new Set(playingXII.map(p => p.id));
    const bench = sq.filter(p => !p12Ids.has(p.id));

    // ---- PART A: PLAYING XII RATING (0-100, Weight 65%) ----
    const p12Bat = playingXII.filter(p => p.role === 'BAT' || p.role === 'WK');
    const p12Bowl = playingXII.filter(p => p.role === 'BOWL');
    const p12AR = playingXII.filter(p => p.role === 'AR');
    const p12WK = playingXII.filter(p => p.role === 'WK');
    const p12Hot = playingXII.filter(p => p.form === 'HOT').length;

    const p12Batting = playingXII.length === 0 ? 0 : Math.min(100, Math.round(
      (avgOvr([...p12Bat, ...p12AR].sort((a, b) => b.ovr - a.ovr).slice(0, 7)) * 0.86) +
      Math.min(16, p12Bat.length * 3)
    ));

    const p12Bowling = playingXII.length === 0 ? 0 : Math.min(100, Math.round(
      (avgOvr([...p12Bowl, ...p12AR].sort((a, b) => b.ovr - a.ovr).slice(0, 6)) * 0.86) +
      Math.min(16, p12Bowl.length * 3.5)
    ));

    const p12AllRound = playingXII.length === 0 ? 0 : Math.min(100, Math.round(
      (avgOvr(p12AR.slice(0, 4)) * 0.65) + Math.min(38, p12AR.length * 12)
    ));

    let p12Balance = 0;
    if (playingXII.length > 0) {
      p12Balance = 32;
      if (p12WK.length >= 1) p12Balance += 18;
      if (p12Bowl.length + p12AR.length >= 6) p12Balance += 18;
      else if (p12Bowl.length + p12AR.length >= 5) p12Balance += 12;
      if (p12Bat.length + p12AR.length >= 7) p12Balance += 16;
      if (impactSub) p12Balance += 16; // Official Playing XII Impact advantage
    }

    const p12Form = playingXII.length === 0 ? 0 : Math.min(100, Math.round(
      (avgOvr(playingXII) * 0.74) + Math.min(26, p12Hot * 4.2)
    ));

    // Captaincy: the armband adds or removes Playing XII points (see public/captaincy.js).
    const capIdIn = (team.captain && xi.some(p => p.id === team.captain.id)) ? team.captain.id : null;
    const vcIdIn = (team.viceCaptain && xi.some(p => p.id === team.viceCaptain.id)) ? team.viceCaptain.id : null;
    let armband;
    if (capIdIn) armband = Captaincy.review(xi, capIdIn, vcIdIn);
    else {
      const bestPair = Captaincy.best(xi);
      armband = Captaincy.review(xi, bestPair?.captain?.id, bestPair?.vice?.id);
    }
    const chosenCap = armband.captain ? captainRef(xi.find(p => p.id === armband.captain.id)) : null;
    const vc = armband.vice ? captainRef(xi.find(p => p.id === armband.vice.id)) : null;
    // Leadership metric (0-99) for display: captain's rating, lifted by a strong vice and leadership group.
    const p12Captaincy = playingXII.length === 0 ? 0 : Math.min(99, Math.round(
      (chosenCap ? chosenCap.captaincy : 52) + armband.groupPts * 3 + Math.max(0, armband.vcPts) * 2
    ));

    const XII_WEIGHTS = { batting: 0.27, bowling: 0.27, allRound: 0.13, balance: 0.16, form: 0.17 };
    const p12Base = p12Batting * XII_WEIGHTS.batting + p12Bowling * XII_WEIGHTS.bowling +
      p12AllRound * XII_WEIGHTS.allRound + p12Balance * XII_WEIGHTS.balance + p12Form * XII_WEIGHTS.form;
    const playing12Rating = playingXII.length === 0 ? 0 : Math.max(0, Math.min(99, Math.round(p12Base + armband.total)));

    // ---- PART B: FULL SQUAD & REAL-LIFE BACKUP RATING (0-100, Min 18 Players Rule) ----
    const benchWK = bench.filter(p => p.role === 'WK');
    const benchBat = bench.filter(p => p.role === 'BAT');
    const benchAR = bench.filter(p => p.role === 'AR');
    const benchBowl = bench.filter(p => p.role === 'BOWL');
    const benchOS = bench.filter(p => p.overseas);
    const benchInd = bench.filter(p => !p.overseas);

    // Backup coverage checklist (like real IPL franchise scouting)
    let backupCoverage = 0;
    if (sq.length > 0) {
      if (benchWK.length >= 1) backupCoverage += 22;
      if (benchBat.length >= 1) backupCoverage += 18;
      if (benchAR.length >= 1) backupCoverage += 18;
      if (benchBowl.length >= 2) backupCoverage += 24;
      else if (benchBowl.length === 1) backupCoverage += 14;
      if (benchOS.length >= 2) backupCoverage += 18;
      else if (benchOS.length === 1) backupCoverage += 10;
    }

    const benchQuality = bench.length === 0 ? 0 : Math.min(100, Math.round(
      avgOvr([...bench].sort((a, b) => b.ovr - a.ovr).slice(0, 6)) * 1.05
    ));

    const targetSquad = Math.max(18, room.settings.minSquad || 18);
    const meetsMinSquad = sq.length >= targetSquad;
    const squadCompleteness = sq.length === 0 ? 0 : Math.min(100, Math.round((sq.length / targetSquad) * 100));

    const spentLakhs = team.startingPurseLakhs - team.purseLakhs;
    const totalOvr = sq.reduce((s, p) => s + p.ovr, 0);
    const valueScore = sq.length === 0 ? 0 : Math.min(100, Math.round(
      Math.min(100, (totalOvr / Math.max(1, spentLakhs / 100)) * 7.2)
    ));

    const rawSquadExact = backupCoverage * 0.35 + benchQuality * 0.25 + squadCompleteness * 0.25 + valueScore * 0.15;
    const rawSquadRating = sq.length === 0 ? 0 : Math.round(rawSquadExact);
    // Official 18-player minimum rule penalty if squad is incomplete
    const squadDepthRating = sq.length === 0 ? 0 : (meetsMinSquad ? rawSquadRating : Math.max(0, rawSquadRating - 12));

    const scoreToGrade = (s) =>
      s >= 90 ? 'S' :
      s >= 84 ? 'A+' :
      s >= 78 ? 'A' :
      s >= 70 ? 'B+' :
      s >= 60 ? 'B' :
      s >= 45 ? 'C' : 'D';

    const playing12Grade = scoreToGrade(playing12Rating);
    const squadGrade = scoreToGrade(squadDepthRating);

    // Combined reference score (60% Playing XII + 40% Full Squad)
    const overall = sq.length === 0 ? 0 : Math.round(
      playing12Rating * 0.60 + squadDepthRating * 0.40
    );
    const grade = scoreToGrade(overall);

    // Real-life scouting report (Strengths & Backup Gaps)
    const strengths = [];
    const gaps = [];
    if (p12Batting >= 83) strengths.push('Explosive Playing XII batting unit');
    if (p12Bowling >= 83) strengths.push('Lethal Playing XII bowling attack');
    if (impactSub) strengths.push(`Tactical Impact Player: ${impactSub.name} (${impactSub.role})`);
    if (meetsMinSquad) strengths.push(`Meets official ${targetSquad}-player minimum squad rule (${sq.length}/25)`);
    if (backupCoverage >= 80) strengths.push('Complete real-life bench & injury cover across all roles');
    if (benchQuality >= 82) strengths.push(`High-quality bench (${bench.length} backups avg ${Math.round(avgOvr(bench))} OVR)`);
    if (p12Hot >= 5) strengths.push(`${p12Hot} starters in HOT 2026 form`);

    if (!meetsMinSquad) gaps.push(`Under ${targetSquad}-player minimum squad rule (${sq.length}/${targetSquad} signed — -12 squad penalty)`);
    if (p12WK.length === 0) gaps.push('No specialist Wicketkeeper in Playing XII');
    if (benchWK.length === 0) gaps.push('No backup Wicketkeeper on the bench');
    if (benchBowl.length < 2) gaps.push('Thin bowling injury cover on the bench');
    if (benchOS.length === 0) gaps.push('No overseas backup on the bench');
    if (!impactSub && sq.length >= 12) gaps.push('No Impact Player selected');
    if (strengths.length === 0 && sq.length > 0) strengths.push('Balanced developmental squad');
    if (gaps.length === 0 && sq.length > 0) gaps.push('Zero structural or backup gaps detected');

    return {
      teamId: team.id,
      teamName: team.name,
      color: team.color,
      accent: team.accent,
      ownerName: team.isBot ? 'AI Franchise Bot' : (team.ownerName || 'Unclaimed'),
      ownerPicture: team.isBot ? null : (team.ownerPicture || null),
      ownerTagline: team.isBot ? 'Automated Strategy' : (team.ownerTagline || ''),
      squadCount: sq.length,
      minSquadRequired: targetSquad,
      meetsMinSquad,
      benchCount: bench.length,
      overseasCount: sq.filter(p => p.overseas).length,
      roleSplit: {
        BAT: sq.filter(p => p.role === 'BAT').length,
        WK: sq.filter(p => p.role === 'WK').length,
        AR: sq.filter(p => p.role === 'AR').length,
        BOWL: sq.filter(p => p.role === 'BOWL').length
      },
      backupChecklist: {
        backupWK: benchWK.length > 0,
        backupBat: benchBat.length > 0,
        backupAR: benchAR.length > 0,
        backupBowl: benchBowl.length >= 2,
        backupOS: benchOS.length > 0,
        backupInd: benchInd.length >= 2
      },
      spentLakhs,
      purseLeftLakhs: team.purseLakhs,
      overall,
      grade,
      playing12Rating,
      playing12Grade,
      squadDepthRating,
      squadGrade,
      captain: chosenCap,
      viceCaptain: vc,
      captaincy: armband,
      // The model's own working. Never changed by host reordering, so explanations can
      // always compare the host's order with what the numbers say.
      breakdown: {
        xii: {
          parts: [
            { key: 'batting', label: 'Batting', score: p12Batting, weight: XII_WEIGHTS.batting },
            { key: 'bowling', label: 'Bowling', score: p12Bowling, weight: XII_WEIGHTS.bowling },
            { key: 'allRound', label: 'All-round', score: p12AllRound, weight: XII_WEIGHTS.allRound },
            { key: 'balance', label: 'Balance', score: p12Balance, weight: XII_WEIGHTS.balance },
            { key: 'form', label: 'Form', score: p12Form, weight: XII_WEIGHTS.form }
          ],
          base: Math.round(p12Base * 10) / 10,
          captain: armband.total,
          total: playing12Rating
        },
        depth: {
          parts: [
            { key: 'cover', label: 'Injury cover', score: backupCoverage, weight: 0.35 },
            { key: 'bench', label: 'Bench quality', score: benchQuality, weight: 0.25 },
            { key: 'size', label: 'Squad size', score: squadCompleteness, weight: 0.25 },
            { key: 'value', label: 'Purse value', score: valueScore, weight: 0.15 }
          ],
          base: Math.round(rawSquadExact * 10) / 10,
          penalty: sq.length === 0 || meetsMinSquad ? 0 : -12,
          total: squadDepthRating
        },
        weights: { xii: 0.6, depth: 0.4 },
        overall
      },
      ...buildNicheProfile(team, xi, impactSubs, playingXII, room),
      metrics: {
        batting: p12Batting,
        bowling: p12Bowling,
        allRound: p12AllRound,
        balance: p12Balance,
        formStars: p12Form,
        captaincy: p12Captaincy,
        backupCoverage,
        benchQuality,
        value: valueScore
      },
      bestXI: xi.map(p => ({ id: p.id, name: p.name, role: p.role, ovr: p.ovr, overseas: p.overseas, soldPrice: p.soldPrice })),
      impactSub: impactSub ? { id: impactSub.id, name: impactSub.name, role: impactSub.role, ovr: impactSub.ovr, overseas: impactSub.overseas } : null,
      impactSubs: impactSubs.map(p => ({ id: p.id, name: p.name, role: p.role, ovr: p.ovr, overseas: p.overseas })),
      bench: bench.map(p => ({ id: p.id, name: p.name, role: p.role, ovr: p.ovr, overseas: p.overseas })),
      bowlingPlan: (team.bowlingPlan && (team.bowlingPlan.powerplay?.length || team.bowlingPlan.middle?.length || team.bowlingPlan.death?.length))
        ? team.bowlingPlan
        : buildDefaultBowlingPlan(xi, impactSubs),
      strengths,
      gaps
    };
  });

  // Compute independent ranks & orders for Playing XII, Full Squad, and Combined.
  // Ties on the rounded score are broken by the unrounded model score, so every
  // adjacent pair has a reason the explanation can point to.
  const exact = (t) => t.breakdown.weights.xii * t.breakdown.xii.total + t.breakdown.weights.depth * t.breakdown.depth.total;
  const xiiExact = (t) => t.breakdown.xii.base + t.breakdown.xii.captain;
  const depthExact = (t) => t.breakdown.depth.base + t.breakdown.depth.penalty;
  scored.forEach(t => {
    t.breakdown.exact = Math.round(exact(t) * 10) / 10;
    t.modelBreakdown = JSON.parse(JSON.stringify(t.breakdown));
  });
  const p12Sorted = [...scored].sort((a, b) => b.playing12Rating - a.playing12Rating || xiiExact(b) - xiiExact(a) || b.overall - a.overall);
  p12Sorted.forEach((t, i) => { t.playing12Rank = i + 1; t.origPlaying12Rank = i + 1; });
  const sqSorted = [...scored].sort((a, b) => b.squadDepthRating - a.squadDepthRating || depthExact(b) - depthExact(a) || b.overall - a.overall);
  sqSorted.forEach((t, i) => { t.squadRank = i + 1; t.origSquadRank = i + 1; });

  scored.sort((a, b) => b.overall - a.overall || exact(b) - exact(a) || xiiExact(b) - xiiExact(a));
  scored.forEach((t, i) => {
    t.rank = i + 1;
    t.aiRank = i + 1;
    t.origAiRank = i + 1;
    t.origOverall = t.overall;
    t.origGrade = t.grade;
    t.origPlaying12Rating = t.playing12Rating;
    t.origSquadDepthRating = t.squadDepthRating;
    t.origMetrics = { ...t.metrics };
    buildStrengthsAndGaps(t);
  });
  assignIdentities(scored);
  scored.forEach((t, i) => {
    t.aiExplanation = buildAIExplanation(t, i + 1, scored.length, scored[i - 1] || null, scored[i + 1] || null);
  });

  const allSold = room.soldHistory;
  const mostExpensive = allSold.length ? [...allSold].sort((a, b) => b.soldPrice - a.soldPrice)[0] : null;
  const bestSteal = allSold.length
    ? [...allSold].sort((a, b) => (b.ovr / Math.max(30, b.soldPrice)) - (a.ovr / Math.max(30, a.soldPrice)))[0]
    : null;
  const bestPlaying12Team = p12Sorted[0] || null;
  const bestBenchTeam = sqSorted[0] || null;

  return {
    hostReordered: false,
    rankings: scored,
    playing12Order: p12Sorted.map(t => t.teamId),
    squadOrder: sqSorted.map(t => t.teamId),
    awards: {
      champion: scored[0] || null,
      mostExpensive: mostExpensive ? { name: mostExpensive.name, teamId: mostExpensive.soldTo, price: mostExpensive.soldPrice } : null,
      bestSteal: bestSteal ? { name: bestSteal.name, teamId: bestSteal.soldTo, price: bestSteal.soldPrice, ovr: bestSteal.ovr } : null,
      bestPlaying12Team: bestPlaying12Team ? { teamId: bestPlaying12Team.teamId, score: bestPlaying12Team.playing12Rating } : null,
      bestBenchTeam: bestBenchTeam ? { teamId: bestBenchTeam.teamId, score: bestBenchTeam.squadDepthRating } : null,
      niche: buildNicheAwards(scored, room)
    },
    roomStats: buildRoomStats(room)
  };
}

function finalizeRatings(room) {
  if (room.interval) clearInterval(room.interval);
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
  // Auto-pick XI for any team that hasn't locked in yet
  Object.values(room.teams).forEach(t => {
    if (!t.xiLocked && t.squad.length > 0) {
      const { xi, impactSubs } = pickBestXI(t.squad);
      t.selectedXI = xi;
      t.selectedImpactSubs = impactSubs;
      assignBestArmband(t, xi);
      t.xiLocked = true;
    }
  });
  room.status = 'ENDED';
  room.phase = 'IDLE';
  room.currentPlayer = null;
  room.ratingsPublished = false;
  room.ratings = calculateTeamRatings(room);
  pushSystemMsg(room, 'All Playing XIs locked! AI is evaluating squads, batting orders, and bowling phases to decide the final rankings...');
  broadcastRoom(room);
}

function startSelectXI(room) {
  // Cancel any remaining pending trades
  room.trades.forEach(tr => { if (tr.status === 'PENDING') tr.status = 'EXPIRED'; });
  let pendingHumans = 0;
  Object.values(room.teams).forEach(t => {
    if (t.squad.length === 0) {
      t.xiLocked = true;
      return;
    }
    if (t.isBot || !t.ownerSessionId) {
      const { xi, impactSubs } = pickBestXI(t.squad);
      t.selectedXI = xi;
      t.selectedImpactSubs = impactSubs;
      assignBestArmband(t, xi);
      t.xiLocked = true;
    } else {
      t.xiLocked = false;
      pendingHumans++;
    }
  });

  if (pendingHumans === 0) {
    finalizeRatings(room);
    return;
  }

  room.status = 'SELECT_XI';
  pushSystemMsg(room, 'Trade Window closed. Managers: select and lock in your Playing XII (11 + Impact Player).');
  broadcastRoom(room);
}

function finishAuction(room) {
  if (room.interval) clearInterval(room.interval);
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
  room.currentPlayer = null;
  room.phase = 'IDLE';
  room.status = 'TRADE_WINDOW';
  pushSystemMsg(room, 'Auction complete. Post-Auction Trade Window is now OPEN — swap players or buy with remaining purse before Playing XII & Ratings.');
  broadcastRoom(room);
}

// Trades are open in the post-auction window and in the break after each set.
function tradesOpen(room) {
  return room.status === 'TRADE_WINDOW' || ((room.status === 'LIVE' || room.status === 'PAUSED') && room.phase === 'SET_BREAK');
}

function tradeIdList(single, many) {
  const raw = Array.isArray(many) && many.length ? many : (single ? [single] : []);
  return Array.from(new Set(raw.map(Number).filter(n => Number.isFinite(n) && n > 0))).slice(0, 4);
}

function tradePlayerValue(p) {
  return p ? (p.ovr * 25) + (p.soldPrice || 100) : 0;
}

function validateAndExecuteTrade(room, tr, execute = false) {
  const fromT = room.teams[tr.fromTeam];
  const toT = room.teams[tr.toTeam];
  if (!fromT || !toT || fromT.id === toT.id) return { ok: false, error: 'Invalid teams selected.' };

  const offerIds = tradeIdList(tr.offerPlayerId, tr.offerPlayerIds);
  const reqIds = tradeIdList(tr.requestPlayerId, tr.requestPlayerIds);
  const offerPs = offerIds.map(id => fromT.squad.find(p => p.id === id));
  const reqPs = reqIds.map(id => toT.squad.find(p => p.id === id));
  if (offerPs.some(p => !p)) return { ok: false, error: `${fromT.id} no longer owns one of the offered players.` };
  if (reqPs.some(p => !p)) return { ok: false, error: `${toT.id} no longer owns one of the requested players.` };

  const cash = Math.max(0, Math.round(Number(tr.cashLakhs) || 0));        // fromTeam pays toTeam
  const askCash = Math.max(0, Math.round(Number(tr.askCashLakhs) || 0));  // toTeam pays fromTeam
  if (cash > 0 && askCash > 0) return { ok: false, error: 'Cash can only move one way in a deal.' };
  if (!offerPs.length && cash <= 0) return { ok: false, error: 'Put something on your side: a player, cash, or both.' };
  if (!reqPs.length && askCash <= 0) return { ok: false, error: 'Ask for something back: a player, cash, or both.' };
  if (cash > fromT.purseLakhs) return { ok: false, error: `Not enough purse (${fromT.id} has ₹${(fromT.purseLakhs / 100).toFixed(2)} Cr left).` };
  if (askCash > toT.purseLakhs) return { ok: false, error: `${toT.id} only has ₹${(toT.purseLakhs / 100).toFixed(2)} Cr left.` };

  const minReq = Math.max(18, room.settings.minSquad || 18);
  const maxSq = room.settings.maxSquad || 25;
  const maxOS = room.settings.maxOverseas || 8;

  const offerSet = new Set(offerPs.map(p => p.id));
  const reqSet = new Set(reqPs.map(p => p.id));
  const newFromSq = fromT.squad.filter(p => !offerSet.has(p.id)).concat(reqPs);
  const newToSq = toT.squad.filter(p => !reqSet.has(p.id)).concat(offerPs);

  if (newFromSq.length > maxSq) return { ok: false, error: `${fromT.id} would go over the ${maxSq}-player cap.` };
  if (newToSq.length > maxSq) return { ok: false, error: `${toT.id} would go over the ${maxSq}-player cap.` };
  if (room.status === 'TRADE_WINDOW') {
    if (newToSq.length < minReq && newToSq.length < toT.squad.length) return { ok: false, error: `${toT.id} can't drop below the ${minReq}-player minimum. Add a player to your side.` };
    if (newFromSq.length < minReq && newFromSq.length < fromT.squad.length) return { ok: false, error: `${fromT.id} can't drop below the ${minReq}-player minimum.` };
  } else {
    // Mid-auction: squads are still being built, so instead of the minimum squad each side must keep
    // the same reserve the bidding rules use, ₹30L for every slot it still has to fill.
    const headroom = (purse, len) => purse - Math.max(0, minReq - len) * MIN_BASE_PRICE_LAKHS;
    const sides = [
      [fromT, fromT.purseLakhs + askCash - cash, newFromSq.length],
      [toT, toT.purseLakhs + cash - askCash, newToSq.length]
    ];
    for (const [t, purse, len] of sides) {
      const after = headroom(purse, len);
      if (after < 0 && after < headroom(t.purseLakhs, t.squad.length)) {
        const slots = Math.max(0, minReq - len);
        return { ok: false, error: `${t.id} must keep ₹${(slots * MIN_BASE_PRICE_LAKHS / 100).toFixed(2)} Cr to fill ${slots} more ${slots === 1 ? 'slot' : 'slots'}.` };
      }
    }
  }

  const fromOS = newFromSq.filter(p => p.overseas).length;
  const toOS = newToSq.filter(p => p.overseas).length;
  if (fromOS > maxOS && fromOS > fromT.squad.filter(p => p.overseas).length) return { ok: false, error: `${fromT.id} would go over ${maxOS} overseas players.` };
  if (toOS > maxOS && toOS > toT.squad.filter(p => p.overseas).length) return { ok: false, error: `${toT.id} would go over ${maxOS} overseas players.` };

  const offerValue = offerPs.reduce((s, p) => s + tradePlayerValue(p), 0) + cash;
  const requestValue = reqPs.reduce((s, p) => s + tradePlayerValue(p), 0) + askCash;

  if (execute) {
    fromT.squad = newFromSq;
    toT.squad = newToSq;
    reqPs.forEach(p => { p.tradedFrom = toT.id; });
    offerPs.forEach(p => { p.tradedFrom = fromT.id; });
    fromT.purseLakhs += askCash - cash;
    toT.purseLakhs += cash - askCash;
    tr.status = 'ACCEPTED';
    tr.completedAt = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const names = (list) => list.map(p => p.name).join(' + ');
    const giveTxt = [offerPs.length ? names(offerPs) : '', cash ? `₹${(cash / 100).toFixed(2)} Cr` : ''].filter(Boolean).join(' + ');
    const getTxt = [reqPs.length ? names(reqPs) : '', askCash ? `₹${(askCash / 100).toFixed(2)} Cr` : ''].filter(Boolean).join(' + ');
    pushSystemMsg(room, `Trade done: ${fromT.id} sends ${giveTxt} to ${toT.id} for ${getTxt}`);
  }
  return { ok: true, offerPs, reqPs, cash, askCash, offerValue, requestValue, offerP: offerPs[0] || null, reqP: reqPs[0] || null };
}

// ========================
// SOCKET.IO HANDLERS
// ========================
io.on('connection', (socket) => {
  let currentRoomCode = null;
  let currentSessionId = null;
  let lastBidTs = 0;
  let lastChatTs = 0;

  socket.on('room:create', async ({ token, sessionId, name, settings }, cb) => {
    const authUser = verifyToken(token);
    if (!authUser) return cb?.({ ok: false, error: 'Please sign in first.' });
    const fullUser = (await findUserById(authUser.id).catch(() => null)) || usersById.get(authUser.id) || authUser;
    const sid = fullUser.id;
    const displayName = cleanName(name || fullUser.name, 'Host');
    const room = createRoomState(sid, socket.id, displayName, null, settings);
    if (room.participants[sid]) {
      room.participants[sid].picture = getLightweightAvatarUrl(fullUser);
      room.participants[sid].tagline = fullUser.tagline || '';
    }
    currentRoomCode = room.code;
    currentSessionId = sid;
    socket.join(room.code);
    pushSystemMsg(room, `${displayName} opened Auction Room ${room.code}`);
    scheduleSaveRoom(room);
    cb?.({ ok: true, code: room.code, sessionId: sid, room: serializeRoom(room) });
  });

  socket.on('room:quickDemo', async ({ token, preferredTeam } = {}, cb) => {
    const authUser = verifyToken(token);
    if (!authUser) return cb?.({ ok: false, error: 'Session expired. Tap Try Live Demo again.' });
    const fullUser = usersById.get(authUser.id) || (await findUserById(authUser.id).catch(() => null)) || authUser;
    const sid = fullUser.id;
    const displayName = cleanName(fullUser.name, 'Guest Manager');

    const room = createRoomState(sid, socket.id, displayName, null, {
      purseCr: 120,
      timerSec: 12,
      minSquad: 18,
      poolMode: 'blitz60',
      aiBots: true
    });
    room.isDemoMode = true;
    if (room.participants[sid]) {
      room.participants[sid].picture = getLightweightAvatarUrl(fullUser);
      room.participants[sid].tagline = fullUser.tagline || 'Live Demo Manager';
    }

    const fav = String(preferredTeam || fullUser.favoriteTeam || '').toUpperCase();
    const chosenId = room.teams[fav] ? fav : 'RCB';
    const myTeam = room.teams[chosenId];
    myTeam.ownerSessionId = sid;
    myTeam.ownerName = displayName;
    myTeam.ownerPicture = getLightweightAvatarUrl(fullUser);
    myTeam.ownerTagline = fullUser.tagline || 'Live Demo Manager';
    myTeam.online = true;
    myTeam.isBot = false;
    room.participants[sid].teamId = chosenId;

    Object.values(room.teams).forEach(t => {
      if (t.id !== chosenId) {
        t.isBot = true;
        t.ownerName = 'AI Bot';
        t.online = true;
      }
    });

    currentRoomCode = room.code;
    currentSessionId = sid;
    socket.join(room.code);

    room.queue = buildQueue('blitz60');
    room.currentIndex = -1;
    room.status = 'LIVE';
    pushSystemMsg(room, `Instant Live Demo launched! You control ${chosenId} against 9 smart AI franchises (60-player Marquee Blitz).`);
    startTimer(room);
    loadNextPlayer(room);
    cb?.({ ok: true, code: room.code, sessionId: sid, room: serializeRoom(room) });
  });

  socket.on('room:join', async ({ token, code }, cb) => {
    const authUser = verifyToken(token);
    if (!authUser) return cb?.({ ok: false, error: 'Please sign in first.' });

    const clean = String(code || '').trim().toUpperCase();
    let room = rooms.get(clean);
    if (!room) {
      room = await loadRoomFromStorage(clean);
    }
    if (!room) return cb?.({ ok: false, error: 'Room not found. Double-check the 6-character code.' });

    if (room.cleanupTimeout) {
      clearTimeout(room.cleanupTimeout);
      room.cleanupTimeout = null;
    }

    const fullUser = (await findUserById(authUser.id).catch(() => null)) || usersById.get(authUser.id) || authUser;
    const sid = fullUser.id;
    const displayName = cleanName(fullUser.name, 'Manager');
    const userPic = getLightweightAvatarUrl(fullUser);
    const userTag = fullUser.tagline || '';
    currentRoomCode = room.code;
    currentSessionId = sid;
    socket.join(room.code);

    const existing = room.participants[sid];
    if (existing) {
      if (existing.disconnectTimer) { clearTimeout(existing.disconnectTimer); existing.disconnectTimer = null; }
      existing.socketId = socket.id;
      existing.online = true;
      existing.name = displayName;
      existing.picture = userPic;
      existing.tagline = userTag;
      if (existing.teamId && room.teams[existing.teamId]) {
        const t = room.teams[existing.teamId];
        t.ownerSessionId = sid;
        t.ownerName = displayName;
        t.ownerPicture = userPic;
        t.ownerTagline = userTag;
        t.online = true;
        t.isBot = false;
      }
      pushSystemMsg(room, `${displayName} rejoined${existing.teamId ? ` (${existing.teamId})` : ''}`);
      broadcastRoom(room);
      return cb?.({ ok: true, code: room.code, sessionId: sid, room: serializeRoom(room), reconnected: true });
    }

    room.participants[sid] = {
      sessionId: sid,
      socketId: socket.id,
      name: displayName,
      picture: userPic,
      tagline: userTag,
      teamId: null,
      online: true,
      disconnectTimer: null
    };
    pushSystemMsg(room, `${displayName} joined the room`);
    broadcastRoom(room);
    cb?.({ ok: true, code: room.code, sessionId: sid, room: serializeRoom(room), reconnected: false });
  });


  socket.on('trade:propose', ({ toTeamId, offerPlayerId, requestPlayerId, offerPlayerIds, requestPlayerIds, cashLakhs, askCashLakhs, note }, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || !tradesOpen(room) || !currentSessionId) {
      return cb?.({ ok: false, error: room?.status === 'LIVE' ? 'Trading opens in the break after each set.' : 'The trade window is not open.' });
    }
    const fromTeamId = room.participants[currentSessionId]?.teamId;
    if (!fromTeamId) return cb?.({ ok: false, error: 'Claim a franchise to propose trades.' });
    const openOut = room.trades.filter(t => t.status === 'PENDING' && t.fromTeam === fromTeamId).length;
    if (openOut >= 6) return cb?.({ ok: false, error: 'You have 6 offers waiting. Cancel one before sending another.' });

    const tr = {
      id: 'tr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      fromTeam: fromTeamId,
      toTeam: toTeamId,
      offerPlayerIds: tradeIdList(offerPlayerId, offerPlayerIds),
      requestPlayerIds: tradeIdList(requestPlayerId, requestPlayerIds),
      cashLakhs: Math.max(0, Math.round(Number(cashLakhs) || 0)),
      askCashLakhs: Math.max(0, Math.round(Number(askCashLakhs) || 0)),
      note: String(note || '').replace(/\s+/g, ' ').trim().slice(0, 90),
      status: 'PENDING',
      createdAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    };
    if (room.status !== 'TRADE_WINDOW') tr.afterSet = room.setBreak?.completedSet || null;
    tr.offerPlayerId = tr.offerPlayerIds[0] || null;
    tr.requestPlayerId = tr.requestPlayerIds[0] || null;

    const check = validateAndExecuteTrade(room, tr, false);
    if (!check.ok) return cb?.(check);

    const slim = (p) => ({ id: p.id, name: p.name, role: p.role, ovr: p.ovr, overseas: Boolean(p.overseas), soldPrice: p.soldPrice || 0 });
    tr.offerPlayers = check.offerPs.map(slim);
    tr.requestPlayers = check.reqPs.map(slim);
    tr.offerPlayerName = tr.offerPlayers.map(p => p.name).join(' + ') || null;
    tr.requestPlayerName = tr.requestPlayers.map(p => p.name).join(' + ') || null;
    tr.offerValue = check.offerValue;
    tr.requestValue = check.requestValue;
    room.trades.push(tr);

    const targetLabel = tr.requestPlayerName || `₹${(tr.askCashLakhs / 100).toFixed(2)} Cr`;
    const targetTeam = room.teams[toTeamId];
    if (targetTeam && targetTeam.isBot) {
      if (check.offerValue >= check.requestValue * 0.92) {
        validateAndExecuteTrade(room, tr, true);
        broadcastRoom(room);
        return cb?.({ ok: true, autoAccepted: true });
      }
      tr.status = 'DECLINED';
      tr.declineReason = 'Offer value too low';
      pushSystemMsg(room, `${toTeamId} (AI) turned down ${fromTeamId}'s offer for ${targetLabel}`);
      broadcastRoom(room);
      return cb?.({ ok: false, error: `${toTeamId} (AI) said no. Add a stronger player or more cash.` });
    }

    pushSystemMsg(room, `${fromTeamId} sent ${toTeamId} an offer for ${targetLabel}`);
    // In a set break, a fresh offer always leaves the other manager time to answer it.
    if (room.phase === 'SET_BREAK' && room.status === 'LIVE' && room.setBreak?.deadline && room.setBreak.deadline - Date.now() < SET_BREAK_OFFER_SEC * 1000) {
      armSetBreak(room, SET_BREAK_OFFER_SEC);
    }
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('trade:respond', ({ tradeId, accept }, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || !tradesOpen(room) || !currentSessionId) return cb?.({ ok: false, error: room?.status === 'LIVE' ? 'Bidding has resumed, so this offer has lapsed.' : 'Trade Window closed.' });
    const myTeamId = room.participants[currentSessionId]?.teamId;
    const tr = room.trades.find(t => t.id === tradeId && t.status === 'PENDING');
    if (!tr) return cb?.({ ok: false, error: 'Trade offer no longer pending.' });

    if (tr.fromTeam === myTeamId && !accept) {
      tr.status = 'CANCELLED';
      broadcastRoom(room);
      return cb?.({ ok: true });
    }
    if (tr.toTeam !== myTeamId) return cb?.({ ok: false, error: 'Not authorized to respond to this trade.' });

    if (!accept) {
      tr.status = 'DECLINED';
      pushSystemMsg(room, `${myTeamId} declined ${tr.fromTeam}'s offer for ${tr.requestPlayerName || 'cash'}`);
      broadcastRoom(room);
      return cb?.({ ok: true });
    }

    const res = validateAndExecuteTrade(room, tr, true);
    if (!res.ok) return cb?.(res);
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('host:closeTrades', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || room.status !== 'TRADE_WINDOW') return;
    startSelectXI(room);
  });

  socket.on('team:submitXI', ({ xiIds, impactSubIds, bowlingPlan, captainId, viceCaptainId }, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.status !== 'SELECT_XI' || !currentSessionId) {
      return cb?.({ ok: false, error: 'Playing XI selection is not active.' });
    }
    const teamId = room.participants[currentSessionId]?.teamId;
    const team = teamId ? room.teams[teamId] : null;
    if (!team) return cb?.({ ok: false, error: 'No franchise assigned.' });

    const requiredCount = Math.min(11, team.squad.length);
    const uniqueIds = Array.from(new Set((xiIds || []).map(Number)));
    const chosen = uniqueIds.map(id => team.squad.find(p => p.id === id)).filter(Boolean);

    if (chosen.length !== requiredCount) {
      return cb?.({ ok: false, error: `Please select exactly ${requiredCount} players for your Starting XI.` });
    }
    const ovInXI = chosen.filter(p => p.overseas).length;
    const indianAvail = team.squad.filter(p => !p.overseas).length;
    const minPossibleOv = Math.max(0, requiredCount - indianAvail);
    if (ovInXI > Math.max(4, minPossibleOv)) {
      return cb?.({ ok: false, error: 'Maximum 4 Overseas players allowed in your Starting XI.' });
    }

    // Four impact subs, but with four overseas in the XI only Indian bench players qualify,
    // so a thin Indian bench lowers the requirement instead of blocking the lock.
    const benchForImpact = team.squad.filter(p => !uniqueIds.includes(p.id));
    const eligibleImpact = ovInXI >= 4 ? benchForImpact.filter(p => !p.overseas).length : benchForImpact.length;
    const reqImpact = Math.min(4, Math.max(0, team.squad.length - chosen.length), eligibleImpact);
    const uniqueImpIds = Array.from(new Set((impactSubIds || []).map(Number))).filter(id => !uniqueIds.includes(id));
    const chosenImp = uniqueImpIds.map(id => team.squad.find(p => p.id === id)).filter(Boolean);

    if (chosenImp.length !== reqImpact) {
      return cb?.({ ok: false, error: `Please select exactly ${reqImpact} Impact Players from your bench.` });
    }
    if (ovInXI >= 4 && chosenImp.some(p => p.overseas)) {
      return cb?.({ ok: false, error: 'IPL Rule: Since your Starting XI already has 4 Overseas players, all 4 Impact Players must be Indian.' });
    }

    const capPlayer = chosen.find(p => p.id === Number(captainId));
    if (!capPlayer) {
      return cb?.({ ok: false, error: 'Please select a Captain (C) from your Starting XI.' });
    }
    team.selectedXI = chosen;
    team.selectedImpactSubs = chosenImp;
    team.captain = {
      id: capPlayer.id,
      name: capPlayer.name,
      role: capPlayer.role,
      ovr: capPlayer.ovr,
      captaincy: capPlayer.captaincy || 60,
      captaincyLabel: capPlayer.captaincyLabel || 'Team Captain'
    };
    const vcPlayer = chosen.find(p => p.id === Number(viceCaptainId) && p.id !== capPlayer.id);
    team.viceCaptain = captainRef(vcPlayer || null);
    const matchPool = [...chosen, ...chosenImp];
    const mapPhase = (ids) => Array.from(new Set((ids || []).map(Number)))
      .map(id => matchPool.find(p => p.id === id))
      .filter(Boolean)
      .map(p => ({ id: p.id, name: p.name, role: p.role, ovr: p.ovr }));
    const parsedPlan = {
      powerplay: mapPhase(bowlingPlan?.powerplay),
      middle: mapPhase(bowlingPlan?.middle),
      death: mapPhase(bowlingPlan?.death)
    };
    team.bowlingPlan = (parsedPlan.powerplay.length || parsedPlan.middle.length || parsedPlan.death.length)
      ? parsedPlan
      : buildDefaultBowlingPlan(chosen, chosenImp);
    team.xiLocked = true;
    pushSystemMsg(room, `${team.id} (${team.ownerName}) locked their match sheet. Captain: ${capPlayer.name}${vcPlayer ? `, vice-captain: ${vcPlayer.name}` : ''}.`);

    const allLocked = Object.values(room.teams).every(t => t.xiLocked || t.squad.length === 0 || !t.ownerSessionId);
    if (allLocked) {
      finalizeRatings(room);
    } else {
      broadcastRoom(room);
    }
    cb?.({ ok: true });
  });

  socket.on('host:finalizeRatings', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || room.status !== 'SELECT_XI') return;
    finalizeRatings(room);
  });

  socket.on('host:publishRatings', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || room.status !== 'ENDED' || !room.ratings) {
      return cb?.({ ok: false, error: 'Host only — ratings must be generated first.' });
    }
    if (room.ratingsPublished) {
      return cb?.({ ok: true, alreadyPublished: true });
    }
    room.ratingsPublished = true;
    pushSystemMsg(room, 'Official AI Franchise Power Rankings are now LIVE and permanently locked!');
    broadcastRoom(room);
    if (!room.isDemoMode) persistRoomNow(room).catch(() => {});
    cb?.({ ok: true });
  });

  socket.on('team:claim', ({ teamId }, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || !currentSessionId) return cb?.({ ok: false, error: 'Not in a room' });
    const team = room.teams[teamId];
    if (!team) return cb?.({ ok: false, error: 'Invalid franchise' });
    if (team.ownerSessionId && team.ownerSessionId !== currentSessionId) {
      return cb?.({ ok: false, error: `${team.id} is already claimed by ${team.ownerName}` });
    }
    if (room.status !== 'LOBBY' && team.isBot) {
      // Allow a late-joining human to take over an AI bot team mid-auction!
      team.isBot = false;
    }

    const part = room.participants[currentSessionId];
    if (part?.teamId && room.teams[part.teamId] && room.status === 'LOBBY') {
      room.teams[part.teamId].ownerSessionId = null;
      room.teams[part.teamId].ownerName = null;
      room.teams[part.teamId].ownerPicture = null;
      room.teams[part.teamId].ownerTagline = '';
      room.teams[part.teamId].online = false;
    } else if (part?.teamId && room.status !== 'LOBBY' && part.teamId !== teamId) {
      return cb?.({ ok: false, error: 'Cannot switch franchises once the auction is live' });
    }

    team.ownerSessionId = currentSessionId;
    team.ownerName = part?.name || 'Manager';
    team.ownerPicture = part?.picture || null;
    team.ownerTagline = part?.tagline || '';
    team.online = true;
    team.isBot = false;
    if (part) part.teamId = teamId;

    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('host:start', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return cb?.({ ok: false, error: 'Host only' });
    if (room.status !== 'LOBBY') {
      return cb?.({ ok: false, error: 'Auction already started' });
    }

    const humanClaimed = Object.values(room.teams).filter(t => t.ownerSessionId).length;
    if (humanClaimed === 0 && !room.settings.aiBots) {
      return cb?.({ ok: false, error: 'Claim at least one franchise before starting!' });
    }

    Object.values(room.teams).forEach(t => {
      if (!t.ownerSessionId && room.settings.aiBots) {
        t.isBot = true;
        t.ownerName = 'AI Bot';
        t.online = true;
      }
    });

    room.queue = buildQueue(room.settings.poolMode);
    room.currentIndex = -1;
    room.status = 'LIVE';
    pushSystemMsg(room, `IPL Mega Auction is LIVE (${room.queue.length} players in pool)`);
    startTimer(room);
    loadNextPlayer(room);
    cb?.({ ok: true });
  });

  socket.on('host:previewPostAuction', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return cb?.({ ok: false, error: 'Host only' });
    if (room.status !== 'LOBBY') return cb?.({ ok: false, error: 'Preview mode can only be launched from the Lobby.' });

    const part = room.participants[currentSessionId];
    // Auto-assign a franchise to the Host if they haven't claimed one yet
    if (part && !part.teamId) {
      const openTeam = Object.values(room.teams).find(t => !t.ownerSessionId);
      if (openTeam) {
        openTeam.ownerSessionId = currentSessionId;
        openTeam.ownerName = part.name || 'Host';
        openTeam.ownerPicture = part.picture || null;
        openTeam.ownerTagline = part.tagline || '';
        openTeam.online = true;
        openTeam.isBot = false;
        part.teamId = openTeam.id;
      }
    }

    const teamList = Object.values(room.teams);
    teamList.forEach(t => {
      if (!t.ownerSessionId) {
        t.isBot = true;
        t.ownerName = 'AI Bot';
        t.online = true;
      }
      t.squad = [];
      t.purseLakhs = t.startingPurseLakhs;
      t.selectedXI = [];
      t.selectedImpactSubs = [];
      t.bowlingPlan = { powerplay: [], middle: [], death: [] };
      t.captain = null;
      t.viceCaptain = null;
      t.xiLocked = false;
    });

    // Build balanced 18-player demo squads from the 333-player pool
    const pool = shuffleArray(PLAYERS);
    const usedIds = new Set();
    teamList.forEach(t => (t.squad || []).forEach(p => usedIds.add(p.id)));
    const minReq = Math.max(18, room.settings.minSquad || 18);
    room.soldHistory = [];
    room.teamBidCounts = {};

    const draftPlayer = (team, predicate) => {
      const ovCount = team.squad.filter(p => p.overseas).length;
      const idx = pool.findIndex(p => {
        if (usedIds.has(p.id)) return false;
        if (p.overseas && ovCount >= room.settings.maxOverseas) return false;
        return predicate(p);
      });
      if (idx === -1) return false;
      const p = pool[idx];
      usedIds.add(p.id);
      const slotsLeft = Math.max(0, minReq - team.squad.length - 1);
      const maxSafe = Math.max(30, team.purseLakhs - slotsLeft * MIN_BASE_PRICE_LAKHS - 500);
      let price = p.basePrice || 30;
      if (p.ovr >= 92) price = Math.min(maxSafe, 1100 + (p.id % 5) * 100);
      else if (p.ovr >= 88) price = Math.min(maxSafe, 600 + (p.id % 5) * 80);
      else if (p.ovr >= 84) price = Math.min(maxSafe, 300 + (p.id % 4) * 50);
      else price = Math.min(maxSafe, Math.max(30, 80 + (p.id % 4) * 25));
      price = Math.max(30, Math.min(price, team.purseLakhs - slotsLeft * MIN_BASE_PRICE_LAKHS));
      team.purseLakhs -= price;
      const demoBids = price > p.basePrice ? 2 + ((p.id * 7) % 15) : 1;
      const bought = { ...p, soldPrice: price, soldTo: team.id, bids: demoBids, rivals: demoBids > 1 ? Math.min(demoBids, 2 + (p.id % 4)) : 1 };
      team.squad.push(bought);
      room.soldHistory.push(bought);
      room.teamBidCounts[team.id] = (room.teamBidCounts[team.id] || 0) + Math.ceil(demoBids / 2);
      return true;
    };

    // Draft core roles in snake rounds so every franchise gets a balanced 18-player roster
    const roleRounds = [
      'WK', 'BAT', 'BOWL', 'AR', 'BAT', 'BOWL',
      'WK', 'AR', 'BOWL', 'BAT', 'BOWL', 'AR',
      'BAT', 'BOWL', 'AR', 'BAT', 'BOWL', 'ANY'
    ];
    roleRounds.forEach((role, rIdx) => {
      const order = rIdx % 2 === 0 ? teamList : [...teamList].reverse();
      order.forEach(t => {
        if (t.squad.length >= minReq) return;
        const ok = role === 'ANY'
          ? draftPlayer(t, () => true)
          : draftPlayer(t, p => p.role === role);
        if (!ok) draftPlayer(t, () => true);
      });
    });

    room.isDemoMode = true;
    deletePersistedRoom(room.code).catch(() => {});
    room.trades = [];
    room.ratings = null;
    room.ratingsPublished = false;
    room.status = 'TRADE_WINDOW';
    room.phase = 'IDLE';
    pushSystemMsg(room, `Demo Preview launched! All ${Object.keys(room.teams).length} franchises have sample 18-player squads — test the Trade Window, Match Sheet (11 + 4 Impact), and AI Rankings.`);
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('host:exitDemoToLobby', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return cb?.({ ok: false, error: 'Host only' });
    if (!room.isDemoMode) return cb?.({ ok: false, error: 'Not in Demo Preview mode.' });

    if (room.interval) clearInterval(room.interval);
    if (room.botTimeout) clearTimeout(room.botTimeout);
    if (room.transitionTimeout) clearTimeout(room.transitionTimeout);

    Object.values(room.teams).forEach(t => {
      if (t.isBot) {
        t.isBot = false;
        t.ownerName = null;
        t.online = false;
      }
      t.squad = [];
      t.purseLakhs = t.startingPurseLakhs;
      t.selectedXI = [];
      t.selectedImpactSubs = [];
      t.bowlingPlan = { powerplay: [], middle: [], death: [] };
      t.captain = null;
      t.viceCaptain = null;
      t.xiLocked = false;
    });

    room.isDemoMode = false;
    room.status = 'LOBBY';
    room.phase = 'IDLE';
    room.queue = [];
    room.currentIndex = -1;
    room.currentPlayer = null;
    room.soldHistory = [];
    room.teamBidCounts = {};
    room.unsold = [];
    room.trades = [];
    room.ratings = null;
    room.ratingsPublished = false;
    pushSystemMsg(room, 'Exited Demo Preview — room reset to a fresh Lobby.');
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('auction:bid', ({ expectedBid } = {}, cb) => {
    const now = Date.now();
    if (now - lastBidTs < 250) return cb?.({ ok: false, reason: 'Slow down — bid already sent' });
    lastBidTs = now;

    const room = rooms.get(currentRoomCode);
    if (!room || !currentSessionId) return cb?.({ ok: false, reason: 'Not in room' });
    const teamId = room.participants[currentSessionId]?.teamId;
    if (!teamId) return cb?.({ ok: false, reason: 'Claim a franchise to place bids' });
    const res = placeBid(room, teamId, expectedBid, false);
    cb?.(res);
  });

  socket.on('auction:withdraw', ({ mode } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || !currentSessionId || room.status !== 'LIVE' || room.phase !== 'BIDDING' || !room.currentPlayer) {
      return cb?.({ ok: false, error: 'Cannot withdraw right now.' });
    }
    const teamId = room.participants[currentSessionId]?.teamId;
    if (!teamId) return cb?.({ ok: false, error: 'Only franchise managers can withdraw.' });
    if (room.highestBidder === teamId) {
      return cb?.({ ok: false, error: 'You hold the highest bid — you cannot withdraw while leading.' });
    }

    if (mode === 'temp') {
      if (room.withdrawnTeams.includes(teamId)) {
        return cb?.({ ok: false, error: 'Already permanently withdrawn from this player.' });
      }
      if (!room.tempWithdrawnTeams.includes(teamId)) {
        room.tempWithdrawnTeams.push(teamId);
        pushSystemMsg(room, `${teamId} temporarily withdrew on ${room.currentPlayer.name}`);
      }
      if (!checkAllManagersWithdrawn(room)) {
        broadcastRoom(room);
      }
      return cb?.({ ok: true, mode: 'temp' });
    }

    // Permanent withdrawal for this player
    room.tempWithdrawnTeams = room.tempWithdrawnTeams.filter(id => id !== teamId);
    if (!room.withdrawnTeams.includes(teamId)) {
      room.withdrawnTeams.push(teamId);
      pushSystemMsg(room, `${teamId} permanently withdrew from ${room.currentPlayer.name}`);
    }
    if (!checkAllManagersWithdrawn(room)) {
      broadcastRoom(room);
    }
    cb?.({ ok: true, mode: 'permanent' });
  });

  socket.on('auction:rejoinBid', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || !currentSessionId || room.status !== 'LIVE' || room.phase !== 'BIDDING') {
      return cb?.({ ok: false, error: 'Bidding is not active.' });
    }
    const teamId = room.participants[currentSessionId]?.teamId;
    if (!teamId) return cb?.({ ok: false, error: 'No franchise assigned.' });
    if (room.withdrawnTeams.includes(teamId)) {
      return cb?.({ ok: false, error: 'You permanently withdrew from this player.' });
    }
    room.tempWithdrawnTeams = room.tempWithdrawnTeams.filter(id => id !== teamId);
    pushSystemMsg(room, `${teamId} rejoined bidding on ${room.currentPlayer?.name || 'current player'}`);
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('host:undoBid', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || room.phase !== 'BIDDING') {
      return cb?.({ ok: false, error: 'Cannot undo right now' });
    }
    if (room.bidHistory.length === 0) return cb?.({ ok: false, error: 'No bid to undo' });
    if (room.botTimeout) clearTimeout(room.botTimeout);

    const removed = room.bidHistory.pop();
    const prev = room.bidHistory[room.bidHistory.length - 1];
    room.highestBidder = prev ? prev.teamId : null;
    room.currentBid = prev ? prev.amount : 0;
    room.timeLeft = room.settings.timerSec;
    pushSystemMsg(room, `Host undid ${removed.teamId}'s ₹${(removed.amount / 100).toFixed(2)} Cr bid`);
    broadcastRoom(room);
    scheduleBotBid(room);
    cb?.({ ok: true });
  });

  socket.on('host:togglePause', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return;
    if (room.status === 'LIVE') {
      room.status = 'PAUSED';
      if (room.botTimeout) clearTimeout(room.botTimeout);
      armSetBreak(room); // stops the set-break countdown while paused
      pushSystemMsg(room, 'Auction paused by Host');
    } else if (room.status === 'PAUSED') {
      room.status = 'LIVE';
      pushSystemMsg(room, 'Auction resumed by Host');
      if (room.phase === 'SET_BREAK') armSetBreak(room);
      else scheduleBotBid(room);
    }
    broadcastRoom(room);
  });

  socket.on('host:setTimer', ({ timerSec } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) {
      return cb?.({ ok: false, error: 'Host only' });
    }
    const sec = Math.min(60, Math.max(5, Math.round(Number(timerSec) || 15)));
    room.settings.timerSec = sec;
    if (room.phase === 'BIDDING' && room.timeLeft > sec) {
      room.timeLeft = sec;
      io.to(room.code).emit('auction:tick', { timeLeft: room.timeLeft });
    }
    pushSystemMsg(room, `Host updated bid timer to ${sec}s.`);
    broadcastRoom(room);
    cb?.({ ok: true, timerSec: sec });
  });

  socket.on('host:setVisibility', ({ isPublic } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) {
      return cb?.({ ok: false, error: 'Host only' });
    }
    room.settings.isPublic = Boolean(isPublic);
    pushSystemMsg(room, `Room visibility changed to ${room.settings.isPublic ? 'PUBLIC (visible on Home Page)' : 'PRIVATE (invite code only)'}.`);
    broadcastRoom(room);
    cb?.({ ok: true, isPublic: room.settings.isPublic });
  });

  socket.on('host:setTeamCount', ({ teamCount } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return cb?.({ ok: false, error: 'Host only' });
    if (room.status !== 'LOBBY') return cb?.({ ok: false, error: 'Team count is fixed once the auction starts' });
    const next = normTeamCount(teamCount);
    if (normTeamCount(room.settings.teamCount) === next) return cb?.({ ok: true, teamCount: next });
    const keep = new Set(franchisesFor({ teamCount: next }).map(f => f.id));
    if (next === 8) {
      const claimed = Object.values(room.teams).filter(t => !keep.has(t.id) && t.ownerSessionId);
      if (claimed.length) {
        return cb?.({ ok: false, error: `${claimed.map(t => t.id).join(' and ')} ${claimed.length > 1 ? 'are' : 'is'} already claimed. Ask ${claimed.length > 1 ? 'those managers' : 'that manager'} to pick another team first.` });
      }
    }
    const purse = room.settings.purseCr * 100;
    const teams = {};
    franchisesFor({ teamCount: next }).forEach(f => {
      teams[f.id] = room.teams[f.id] || {
        ...f, ownerSessionId: null, ownerName: null, ownerPicture: null, ownerTagline: '', online: false, isBot: false,
        purseLakhs: purse, startingPurseLakhs: purse, squad: [], selectedXI: [], selectedImpactSubs: [],
        bowlingPlan: { powerplay: [], middle: [], death: [] }, captain: null, xiLocked: false
      };
    });
    room.teams = teams;
    room.settings.teamCount = next;
    pushSystemMsg(room, next === 8 ? 'This room now plays with the classic 8 franchises (no GT or LSG).' : 'This room now plays with all 10 franchises.');
    broadcastRoom(room);
    cb?.({ ok: true, teamCount: next });
  });

  socket.on('host:skip', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || !room.currentPlayer || room.phase !== 'BIDDING') return;
    finalizeCurrentPlayer(room);
  });

  socket.on('host:chooseSet', ({ setNum } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return cb?.({ ok: false, error: 'Only the host can pick the next set.' });
    if (room.phase !== 'SET_BREAK') return cb?.({ ok: false, error: 'There is no set to pick right now.' });
    if (room.status !== 'LIVE') return cb?.({ ok: false, error: 'Resume the auction first.' });
    const ok = startChosenSet(room, Number(setNum));
    cb?.(ok ? { ok: true } : { ok: false, error: 'That set has no players left.' });
  });

  socket.on('host:jumpSet', ({ setNum }) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return;
    if (room.phase === 'SET_BREAK') { if (room.status === 'LIVE') startChosenSet(room, Number(setNum)); return; }
    const idx = room.queue.findIndex((p, i) => i > room.currentIndex && p.set === Number(setNum));
    if (idx !== -1) {
      if (room.botTimeout) clearTimeout(room.botTimeout);
      if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
      room.currentIndex = idx - 1;
      pushSystemMsg(room, `Host jumped to ${SET_NAMES[Number(setNum)] || 'Set ' + setNum}`);
      loadNextPlayer(room, { noBreak: true });
    }
  });

  socket.on('host:accelerated', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return cb?.({ ok: false, error: 'Host only' });
    if (room.unsold.length === 0) return cb?.({ ok: false, error: 'No unsold players available for Accelerated Round yet.' });
    openAcceleratedNominations(room);
    cb?.({ ok: true });
  });

  socket.on('accel:nominate', ({ playerIds }, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.status !== 'ACCEL_NOMINATE' || !currentSessionId) {
      return cb?.({ ok: false, error: 'Accelerated nominations are not open.' });
    }
    const teamId = room.participants[currentSessionId]?.teamId;
    if (!teamId) return cb?.({ ok: false, error: 'Claim a franchise to nominate players.' });

    const unsoldIds = new Set(room.unsold.map(p => p.id));
    const uniqueIds = Array.from(new Set((playerIds || []).map(Number))).filter(id => unsoldIds.has(id));
    if (uniqueIds.length > 10) {
      return cb?.({ ok: false, error: 'Maximum 10 nominations allowed per franchise.' });
    }
    room.accelNominations[teamId] = uniqueIds;
    room.accelSubmitted[teamId] = true;
    pushSystemMsg(room, `${teamId} nominated ${uniqueIds.length} player(s) for the Accelerated Round.`);
    broadcastRoom(room);
    cb?.({ ok: true, count: uniqueIds.length });
  });

  socket.on('host:startAccelerated', ({ includeAllIfEmpty } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || room.status !== 'ACCEL_NOMINATE') {
      return cb?.({ ok: false, error: 'Not in Accelerated Nomination phase.' });
    }
    const nominatedIdSet = new Set();
    Object.values(room.accelNominations || {}).forEach(arr => {
      (arr || []).forEach(id => nominatedIdSet.add(Number(id)));
    });

    let selectedList = room.unsold.filter(p => nominatedIdSet.has(p.id));
    if (selectedList.length === 0) {
      if (includeAllIfEmpty) {
        selectedList = room.unsold.slice();
      } else {
        return cb?.({ ok: false, error: 'No players nominated yet! Have managers nominate up to 10 players each.' });
      }
    }

    const selectedIds = new Set(selectedList.map(p => p.id));
    room.unsold = room.unsold.filter(p => !selectedIds.has(p.id));
    room.queue = shuffleArray(selectedList);
    room.currentIndex = -1;
    room.isAccelerated = true;
    room.status = 'LIVE';
    room.accelNominations = {};
    room.accelSubmitted = {};
    pushSystemMsg(room, `Accelerated Round LIVE with ${room.queue.length} nominated player(s)!`);
    startTimer(room);
    loadNextPlayer(room);
    cb?.({ ok: true, count: room.queue.length });
  });

  socket.on('host:undoAccelerated', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) {
      return cb?.({ ok: false, error: 'Host only' });
    }
    const snap = room.preAccelSnapshot;
    if (!snap) {
      return cb?.({ ok: false, error: 'No previous auction state available to restore.' });
    }
    if (room.interval) clearInterval(room.interval);
    if (room.botTimeout) clearTimeout(room.botTimeout);
    if (room.transitionTimeout) clearTimeout(room.transitionTimeout);

    room.status = snap.status === 'PAUSED' ? 'PAUSED' : 'LIVE';
    room.phase = snap.currentPlayer ? 'BIDDING' : 'IDLE';
    room.queue = snap.queue.slice();
    room.currentIndex = snap.currentIndex;
    room.currentPlayer = snap.currentPlayer;
    room.currentBid = snap.currentBid;
    room.highestBidder = snap.highestBidder;
    room.bidHistory = snap.bidHistory.slice();
    room.timeLeft = snap.timeLeft || room.settings.timerSec;
    room.unsold = snap.unsold.slice();
    room.isAccelerated = snap.isAccelerated;
    room.withdrawnTeams = snap.withdrawnTeams.slice();
    room.tempWithdrawnTeams = snap.tempWithdrawnTeams.slice();
    room.accelNominations = {};
    room.accelSubmitted = {};
    room.preAccelSnapshot = null;

    pushSystemMsg(room, `Host cancelled Accelerated Round and restored the auction to ${room.currentPlayer ? room.currentPlayer.name : 'the previous state'}.`);
    startTimer(room);
    if (!room.currentPlayer && room.status === 'LIVE') {
      loadNextPlayer(room);
    } else {
      broadcastRoom(room);
      if (room.status === 'LIVE') scheduleBotBid(room);
    }
    cb?.({ ok: true });
  });

  socket.on('host:reorderRankings', ({ teamId, direction, category = 'combined', reset } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || room.status !== 'ENDED' || !room.ratings) {
      return cb?.({ ok: false, error: 'Host only.' });
    }
    if (room.ratingsPublished) {
      return cb?.({ ok: false, error: 'Final standings are already published and permanently locked.' });
    }
    const list = room.ratings.rankings;
    const byId = new Map(list.map(t => [t.teamId, t]));

    const syncAwards = () => {
      if (!room.ratings.awards) return;
      const p12First = byId.get(room.ratings.playing12Order?.[0]) || [...list].sort((a, b) => b.playing12Rating - a.playing12Rating)[0];
      const sqFirst = byId.get(room.ratings.squadOrder?.[0]) || [...list].sort((a, b) => b.squadDepthRating - a.squadDepthRating)[0];
      room.ratings.awards.champion = list[0] || null;
      room.ratings.awards.bestPlaying12Team = p12First ? { teamId: p12First.teamId, score: p12First.playing12Rating } : null;
      room.ratings.awards.bestBenchTeam = sqFirst ? { teamId: sqFirst.teamId, score: sqFirst.squadDepthRating } : null;
    };

    if (reset) {
      list.sort((a, b) => (a.origAiRank || a.rank) - (b.origAiRank || b.rank));
      list.forEach((t, i) => {
        t.rank = i + 1;
        t.aiRank = i + 1;
        t.overall = t.origOverall ?? t.overall;
        t.grade = t.origGrade ?? t.grade;
        t.playing12Rating = t.origPlaying12Rating ?? t.playing12Rating;
        t.playing12Grade = scoreToGradeGlobal(t.playing12Rating);
        t.squadDepthRating = t.origSquadDepthRating ?? t.squadDepthRating;
        t.squadGrade = scoreToGradeGlobal(t.squadDepthRating);
        if (t.origMetrics) t.metrics = { ...t.origMetrics };
        if (t.modelBreakdown) t.breakdown = JSON.parse(JSON.stringify(t.modelBreakdown));
        buildStrengthsAndGaps(t);
      });
      const p12S = [...list].sort((a, b) => b.playing12Rating - a.playing12Rating || b.overall - a.overall);
      p12S.forEach((t, i) => { t.playing12Rank = i + 1; });
      room.ratings.playing12Order = p12S.map(t => t.teamId);

      const sqS = [...list].sort((a, b) => b.squadDepthRating - a.squadDepthRating || b.overall - a.overall);
      sqS.forEach((t, i) => { t.squadRank = i + 1; });
      room.ratings.squadOrder = sqS.map(t => t.teamId);

      list.forEach((t, i) => {
        t.aiExplanation = buildAIExplanation(t, i + 1, list.length, list[i - 1] || null, list[i + 1] || null);
      });
      room.ratings.hostReordered = false;
      syncAwards();
      broadcastRoom(room);
      return cb?.({ ok: true });
    }

    if (category === 'playing12') {
      if (!Array.isArray(room.ratings.playing12Order) || room.ratings.playing12Order.length !== list.length) {
        room.ratings.playing12Order = [...list].sort((a, b) => b.playing12Rating - a.playing12Rating).map(t => t.teamId);
      }
      const order = room.ratings.playing12Order;
      const idx = order.indexOf(teamId);
      if (idx === -1) return cb?.({ ok: false, error: 'Team not found.' });
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= order.length) return cb?.({ ok: false, error: 'Cannot move further.' });

      const [movedId] = order.splice(idx, 1);
      order.splice(targetIdx, 0, movedId);

      // Calibrate Playing XII scores smoothly to match the customized Playing XII ladder
      const ladder = order.map(id => byId.get(id)?.origPlaying12Rating ?? byId.get(id)?.playing12Rating ?? 70).sort((a, b) => b - a);
      order.forEach((id, i) => {
        const t = byId.get(id);
        if (!t) return;
        const origP12 = t.origPlaying12Rating ?? t.playing12Rating;
        const origM = t.origMetrics || t.metrics;
        const newP12 = ladder[i];
        const shift = newP12 - origP12;
        t.playing12Rank = i + 1;
        presentBreakdown(t, newP12, t.squadDepthRating);
        buildStrengthsAndGaps(t);
      });
      resortCombined(list);
      list.forEach((t, i) => {
        t.aiExplanation = buildAIExplanation(t, i + 1, list.length, list[i - 1] || null, list[i + 1] || null);
      });
      room.ratings.hostReordered = true;
      syncAwards();
      broadcastRoom(room);
      return cb?.({ ok: true });
    }

    if (category === 'squad') {
      if (!Array.isArray(room.ratings.squadOrder) || room.ratings.squadOrder.length !== list.length) {
        room.ratings.squadOrder = [...list].sort((a, b) => b.squadDepthRating - a.squadDepthRating).map(t => t.teamId);
      }
      const order = room.ratings.squadOrder;
      const idx = order.indexOf(teamId);
      if (idx === -1) return cb?.({ ok: false, error: 'Team not found.' });
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= order.length) return cb?.({ ok: false, error: 'Cannot move further.' });

      const [movedId] = order.splice(idx, 1);
      order.splice(targetIdx, 0, movedId);

      // Calibrate Full Squad Depth scores smoothly to match the customized Squad ladder
      const ladder = order.map(id => byId.get(id)?.origSquadDepthRating ?? byId.get(id)?.squadDepthRating ?? 70).sort((a, b) => b - a);
      order.forEach((id, i) => {
        const t = byId.get(id);
        if (!t) return;
        const origSq = t.origSquadDepthRating ?? t.squadDepthRating;
        const origM = t.origMetrics || t.metrics;
        const newSq = ladder[i];
        const shift = newSq - origSq;
        t.squadRank = i + 1;
        presentBreakdown(t, t.playing12Rating, newSq);
        buildStrengthsAndGaps(t);
      });
      resortCombined(list);
      list.forEach((t, i) => {
        t.aiExplanation = buildAIExplanation(t, i + 1, list.length, list[i - 1] || null, list[i + 1] || null);
      });
      room.ratings.hostReordered = true;
      syncAwards();
      broadcastRoom(room);
      return cb?.({ ok: true });
    }

    // Default: 'combined' Overall Standings reorder
    const idx = list.findIndex(t => t.teamId === teamId);
    if (idx === -1) return cb?.({ ok: false, error: 'Team not found.' });
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) {
      return cb?.({ ok: false, error: 'Cannot move team further in that direction.' });
    }

    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    recalculateReorderedScores(list);
    room.ratings.playing12Order = [...list].sort((a, b) => b.playing12Rating - a.playing12Rating).map(t => t.teamId);
    room.ratings.squadOrder = [...list].sort((a, b) => b.squadDepthRating - a.squadDepthRating).map(t => t.teamId);
    room.ratings.hostReordered = true;
    syncAwards();
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('host:finish', ({ force } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return cb?.({ ok: false, error: 'Host only' });
    const minReq = Math.max(18, room.settings.minSquad || 18);
    const shortTeams = getShortTeams(room);
    if (shortTeams.length > 0 && !force) {
      const summary = shortTeams.slice(0, 5).map(t => `${t.id} (${t.squad.length}/${minReq})`).join(', ') +
        (shortTeams.length > 5 ? ` +${shortTeams.length - 5} more` : '');
      return cb?.({
        ok: false,
        canForce: true,
        error: `Some teams have fewer than ${minReq} players: ${summary}.`
      });
    }
    if (shortTeams.length > 0 && force) {
      pushSystemMsg(room, 'Host ended the auction early and opened the Post-Auction Trade Window.');
    }
    finishAuction(room);
    cb?.({ ok: true });
  });

  socket.on('host:releaseTeam', ({ teamId } = {}, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) {
      return cb?.({ ok: false, error: 'Host only' });
    }
    const team = room.teams[teamId];
    if (!team) return cb?.({ ok: false, error: 'Invalid franchise.' });
    if (!team.ownerSessionId) {
      return cb?.({ ok: false, error: `${team.id} is already open.` });
    }
    if (team.online && !team.isBot) {
      return cb?.({ ok: false, error: `${team.id} manager (${team.ownerName}) is currently online.` });
    }

    const oldSid = team.ownerSessionId;
    const oldName = team.ownerName || 'Offline Manager';
    if (room.participants[oldSid] && room.participants[oldSid].teamId === team.id) {
      room.participants[oldSid].teamId = null;
    }

    team.ownerSessionId = null;
    team.ownerName = null;
    team.ownerPicture = null;
    team.ownerTagline = '';
    team.online = false;
    team.isBot = false;

    pushSystemMsg(room, `Host released ${team.id} (was ${oldName}) — franchise is now OPEN for any manager to claim!`);
    broadcastRoom(room);
    cb?.({ ok: true, teamId: team.id });
  });

  socket.on('chat:send', ({ message }) => {
    const now = Date.now();
    if (now - lastChatTs < 500) return;
    lastChatTs = now;

    const room = rooms.get(currentRoomCode);
    if (!room || !currentSessionId) return;
    const text = String(message || '').trim().slice(0, 240);
    if (!text) return;
    const p = room.participants[currentSessionId];
    room.chat.push({
      system: false,
      sender: p?.name || 'Manager',
      teamId: p?.teamId || 'SPEC',
      text,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    });
    broadcastRoom(room);
  });


  socket.on('room:leave', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || !currentSessionId) return;
    const part = room.participants[currentSessionId];
    if (part && part.socketId === socket.id) {
      part.online = false;
      if (part.teamId && room.teams[part.teamId]) {
        room.teams[part.teamId].online = false;
      }
      socket.leave(room.code);
      pushSystemMsg(room, `${part.name} went offline`);
      const anyStillOnline = Object.values(room.participants).some(p => p.online);
      if (!anyStillOnline && room.status === 'LIVE' && !room.isDemoMode) {
        room.status = 'PAUSED';
        if (room.botTimeout) clearTimeout(room.botTimeout);
        pushSystemMsg(room, 'All managers left — auction auto-paused and saved for later.');
      }
      broadcastRoom(room);
      if (!anyStillOnline && !room.isDemoMode) {
        persistRoomNow(room).catch(() => {});
      }
    }
    currentRoomCode = null;
  });

  socket.on('disconnect', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || !currentSessionId) return;
    const part = room.participants[currentSessionId];
    if (!part || part.socketId !== socket.id) return;

    part.online = false;
    if (part.teamId && room.teams[part.teamId]) {
      room.teams[part.teamId].online = false;
    }
    broadcastRoom(room);

    // 60-second grace period before AI auto-fill or host handoff
    part.disconnectTimer = setTimeout(() => {
      if (part.online) return;
      if (part.teamId && room.teams[part.teamId] && room.teams[part.teamId].ownerSessionId === currentSessionId) {
        if (room.status === 'LIVE' && room.settings.aiBots) {
          room.teams[part.teamId].isBot = true;
          room.teams[part.teamId].ownerName = `${part.name} (AI Standby)`;
          pushSystemMsg(room, `AI Standby activated for ${part.teamId} while ${part.name} is offline`);
        }
      }
      if (room.hostSessionId === currentSessionId) {
        const nextOnline = Object.values(room.participants).find(p => p.online);
        if (nextOnline) {
          room.hostSessionId = nextOnline.sessionId;
          pushSystemMsg(room, `Host controls transferred to ${nextOnline.name}`);
        }
      }
      broadcastRoom(room);
    }, DISCONNECT_GRACE_MS);

    // When all human managers leave/sleep, auto-pause live auction & persist to DB so next-morning rejoin works
    const anyOnline = Object.values(room.participants).some(p => p.online);
    if (!anyOnline) {
      if (room.status === 'LIVE' && !room.isDemoMode) {
        room.status = 'PAUSED';
        if (room.botTimeout) clearTimeout(room.botTimeout);
        pushSystemMsg(room, 'All managers went offline — auction auto-paused and saved. Rejoin anytime with this Room Code.');
        persistRoomNow(room).catch(() => {});
      } else if (!room.isDemoMode) {
        persistRoomNow(room).catch(() => {});
      }

      room.cleanupTimeout = setTimeout(async () => {
        const stillEmpty = !Object.values(room.participants).some(p => p.online);
        if (stillEmpty) {
          if (room.interval) clearInterval(room.interval);
          if (room.botTimeout) clearTimeout(room.botTimeout);
          if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
          if (!room.isDemoMode) {
            await persistRoomNow(room).catch(() => {});
          }
          // Safe to release from RAM — any manager can restore it tomorrow by entering the same Room Code
          rooms.delete(room.code);
        }
      }, 15 * 60 * 1000);
    }
  });
});

server.listen(PORT, () => {
  console.log(`IPL Auction Studio v11.0 running on http://localhost:${PORT}/room (storage: ${dbPool ? 'PostgreSQL (accounts + rooms)' : 'local JSON'})`);
});

let shuttingDown = false;
async function gracefulShutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  try {
    const saves = [];
    for (const room of rooms.values()) {
      if (room.isDemoMode) continue;
      if (room.status === 'LIVE') room.status = 'PAUSED';
      if (room.interval) clearInterval(room.interval);
      if (room.botTimeout) clearTimeout(room.botTimeout);
      if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
      if (room.setBreakTimeout) clearTimeout(room.setBreakTimeout);
      saves.push(persistRoomNow(room));
    }
    await Promise.allSettled(saves);
  } catch {}
  server.close(() => {
    if (dbPool) {
      dbPool.end().catch(() => {}).finally(() => process.exit(0));
    } else {
      process.exit(0);
    }
  });
  setTimeout(() => process.exit(0), 4000).unref();
}
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
