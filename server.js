const express = require('express');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { Server } = require('socket.io');
const { PLAYERS, SET_NAMES } = require('./data/players');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingTimeout: 25000,
  pingInterval: 10000
});

const PORT = process.env.PORT || 3000;
const MIN_BASE_PRICE_LAKHS = 30;
const DISCONNECT_GRACE_MS = 60000;
const TRANSITION_DELAY_MS = 2500;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// =========================================================
// USER AUTHENTICATION (EMAIL + PASSWORD & GOOGLE SIGN-IN)
// =========================================================
const AUTH_SECRET = process.env.AUTH_SECRET || 'ipl-mega-auction-secret-2026';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

const usersByEmail = new Map();
const usersById = new Map();

function loadUsers() {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const arr = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
      arr.forEach(u => {
        usersByEmail.set(u.email, u);
        usersById.set(u.id, u);
      });
    }
  } catch {}
}
function saveUsers() {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(Array.from(usersById.values()), null, 2));
  } catch {}
}
loadUsers();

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

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, provider: u.provider, picture: u.picture || null };
}

app.get('/api/auth/config', (req, res) => {
  res.json({ googleClientId: GOOGLE_CLIENT_ID });
});

app.get('/api/auth/me', (req, res) => {
  const hdr = String(req.headers.authorization || '');
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
  const payload = verifyToken(token);
  if (!payload || !payload.id) return res.status(401).json({ ok: false, error: 'Not authenticated' });
  const u = usersById.get(payload.id) || {
    id: payload.id, name: payload.name, email: payload.email, provider: payload.provider || 'email', picture: payload.picture || null
  };
  res.json({ ok: true, user: publicUser(u) });
});

app.post('/api/auth/signup', (req, res) => {
  const name = cleanName(req.body?.name, '');
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '').trim();

  if (!name) return res.status(400).json({ ok: false, error: 'Please enter your name.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  if (password.length < 6) return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters.' });
  if (usersByEmail.has(email)) return res.status(409).json({ ok: false, error: 'An account with this email already exists. Please sign in.' });

  const user = {
    id: 'usr_' + crypto.randomBytes(8).toString('hex'),
    name,
    email,
    provider: 'email',
    passwordHash: hashPassword(password),
    picture: null
  };
  usersByEmail.set(email, user);
  usersById.set(user.id, user);
  saveUsers();

  const token = signToken(publicUser(user));
  res.json({ ok: true, token, user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '').trim();
  const user = usersByEmail.get(email);
  if (!user) return res.status(401).json({ ok: false, error: 'No account found with this email.' });
  if (user.provider === 'google' && !user.passwordHash) {
    return res.status(400).json({ ok: false, error: 'This email uses Google Sign-In. Please click Continue with Google.' });
  }
  if (!verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ ok: false, error: 'Incorrect password. Please try again.' });
  }
  const token = signToken(publicUser(user));
  res.json({ ok: true, token, user: publicUser(user) });
});

app.post('/api/auth/google', async (req, res) => {
  const credential = String(req.body?.credential || '').trim();
  if (!credential) return res.status(400).json({ ok: false, error: 'Missing Google credential.' });
  if (!GOOGLE_CLIENT_ID) return res.status(503).json({ ok: false, error: 'Google Sign-In is not configured on this server yet.' });

  try {
    const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
    if (!r.ok) return res.status(401).json({ ok: false, error: 'Invalid Google token.' });
    const info = await r.json();
    if (info.aud !== GOOGLE_CLIENT_ID) return res.status(401).json({ ok: false, error: 'Google token audience mismatch.' });

    const email = String(info.email || '').toLowerCase();
    let user = usersByEmail.get(email);
    if (!user) {
      user = {
        id: 'g_' + info.sub,
        name: cleanName(info.name || email.split('@')[0], 'Manager'),
        email,
        provider: 'google',
        picture: info.picture || null
      };
      usersByEmail.set(email, user);
      usersById.set(user.id, user);
      saveUsers();
    } else if (info.picture && !user.picture) {
      user.picture = info.picture;
      saveUsers();
    }
    const token = signToken(publicUser(user));
    res.json({ ok: true, token, user: publicUser(user) });
  } catch {
    res.status(500).json({ ok: false, error: 'Failed to verify Google Sign-In.' });
  }
});


// Health check for Render
app.get('/health', (req, res) => {
  res.json({ status: 'ok', rooms: rooms.size, players: PLAYERS.length });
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


// REST API: Live Web Full Career Stats (Wikipedia Infobox Cricketer parser + Summary)
const fullStatsCache = new Map();

function cleanWikiVal(raw) {
  if (!raw) return '';
  let s = String(raw);
  // Remove HTML comments and <ref>...</ref> tags
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
  s = s.replace(/<ref[^>]*\/>/gi, '');
  // Replace <br> with space
  s = s.replace(/<br\s*\/?>/gi, ' ');
  // Unwrap simple templates like {{nowrap|...}} or {{sort|...|...}} or {{nb|...}}
  s = s.replace(/\{\{(?:nowrap|small|big|cricinfo|nb)\|([^{}]+)\}\}/gi, '$1');
  // Unwrap [[Link|Label]] -> Label and [[Link]] -> Link
  s = s.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1');
  s = s.replace(/\[\[([^\]]+)\]\]/g, '$1');
  // Strip remaining simple templates
  s = s.replace(/\{\{[^{}]*\}\}/g, '');
  // Strip bold/italic quotes & stray HTML tags
  s = s.replace(/'''?/g, '');
  s = s.replace(/<[^>]+>/g, '');
  s = s.replace(/&nbsp;/gi, ' ').replace(/&ndash;/gi, '–').replace(/&mdash;/gi, '—');
  return s.replace(/\s+/g, ' ').trim();
}

function parseCricketerInfobox(wikitext) {
  if (!wikitext) return null;
  const startMatch = wikitext.match(/\{\{\s*Infobox\s+cricketer/i);
  if (!startMatch) return null;

  // Extract balanced {{ ... }} block for Infobox cricketer
  let idx = startMatch.index;
  let depth = 0;
  let endIdx = wikitext.length;
  for (let i = idx; i < wikitext.length - 1; i++) {
    if (wikitext[i] === '{' && wikitext[i + 1] === '{') {
      depth++;
      i++;
    } else if (wikitext[i] === '}' && wikitext[i + 1] === '}') {
      depth--;
      i++;
      if (depth === 0) {
        endIdx = i + 1;
        break;
      }
    }
  }
  const box = wikitext.slice(idx, endIdx);

  // Split top-level | key = value lines inside the infobox
  const fields = {};
  let curKey = null;
  let curVal = '';
  let dBrace = 0;
  let dBrack = 0;
  const body = box.replace(/^\{\{\s*Infobox\s+cricketer/i, '').replace(/\}\}$/, '');

  const flush = () => {
    if (curKey) {
      fields[curKey.toLowerCase().trim()] = curVal.trim();
    }
  };

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    const nxt = body[i + 1];
    if (ch === '{' && nxt === '{') { dBrace++; curVal += '{{'; i++; continue; }
    if (ch === '}' && nxt === '}') { dBrace = Math.max(0, dBrace - 1); curVal += '}}'; i++; continue; }
    if (ch === '[' && nxt === '[') { dBrack++; curVal += '[['; i++; continue; }
    if (ch === ']' && nxt === ']') { dBrack = Math.max(0, dBrack - 1); curVal += ']]'; i++; continue; }

    if (ch === '|' && dBrace === 0 && dBrack === 0) {
      flush();
      // Read key up to '='
      const eq = body.indexOf('=', i + 1);
      const nextPipe = body.indexOf('|', i + 1);
      if (eq !== -1 && (nextPipe === -1 || eq < nextPipe)) {
        curKey = body.slice(i + 1, eq);
        curVal = '';
        i = eq;
      } else {
        curKey = null;
        curVal = '';
      }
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
      format: fmt,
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

app.get('/api/player-full-stats', async (req, res) => {
  const name = String(req.query.name || '').trim().slice(0, 80);
  if (!name) return res.status(400).json({ error: 'Missing name' });
  if (fullStatsCache.has(name)) return res.json(fullStatsCache.get(name));

  const localPlayer = PLAYERS.find(p => p.name.toLowerCase() === name.toLowerCase()) || null;

  try {
    const fetchSummary = async (title) => {
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4500);
      try {
        const r = await fetch(url, {
          headers: { 'User-Agent': 'IPLMegaAuctionPro/3.5' },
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

    let summary = await fetchSummary(`${name} (cricketer)`);
    if (!summary) summary = await fetchSummary(name);
    if (!summary) {
      const sUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(name + ' cricketer')}&limit=1&format=json`;
      const sr = await fetch(sUrl, { headers: { 'User-Agent': 'IPLMegaAuctionPro/3.5' } });
      if (sr.ok) {
        const sd = await sr.json();
        if (sd[1] && sd[1][0]) summary = await fetchSummary(sd[1][0]);
      }
    }

    let webStats = null;
    const resolvedTitle = summary?.title;
    if (resolvedTitle) {
      const wUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvsection=0&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(resolvedTitle)}`;
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      try {
        const wr = await fetch(wUrl, {
          headers: { 'User-Agent': 'IPLMegaAuctionPro/3.5' },
          signal: ctrl.signal
        });
        if (wr.ok) {
          const wd = await wr.json();
          const wikitext = wd?.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content || '';
          webStats = parseCricketerInfobox(wikitext);
        }
      } finally {
        clearTimeout(t);
      }
    }

    const result = {
      name,
      local: localPlayer,
      bio: {
        extract: summary?.extract || 'Registered IPL Mega Auction cricketer.',
        thumbnail: summary?.thumbnail?.source || null,
        wikiUrl: summary?.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name + ' cricketer')}`,
        cricinfoUrl: `https://www.google.com/search?q=${encodeURIComponent(name + ' ESPNcricinfo IPL stats')}`,
        iplUrl: `https://www.iplt20.com/search?q=${encodeURIComponent(name)}`
      },
      webStats
    };
    if (fullStatsCache.size > 500) fullStatsCache.clear();
    fullStatsCache.set(name, result);
    res.json(result);
  } catch {
    res.json({
      name,
      local: localPlayer,
      bio: {
        extract: 'Live web profile temporarily unavailable. Showing verified auction database stats below.',
        thumbnail: null,
        wikiUrl: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name + ' cricketer')}`,
        cricinfoUrl: `https://www.google.com/search?q=${encodeURIComponent(name + ' ESPNcricinfo IPL stats')}`,
        iplUrl: `https://www.iplt20.com/search?q=${encodeURIComponent(name)}`
      },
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
  const minSquad = room.settings.minSquad || 15;
  const remainingRequired = Math.max(0, minSquad - team.squad.length - 1);
  const reserveLakhs = remainingRequired * MIN_BASE_PRICE_LAKHS;
  return Math.max(0, team.purseLakhs - reserveLakhs);
}

function createRoomState(hostSessionId, hostSocketId, hostName, hostPassword, settings) {
  const code = genRoomCode();
  const purseCr = Math.min(200, Math.max(60, Number(settings?.purseCr) || 120));
  const timerSec = Math.min(30, Math.max(8, Number(settings?.timerSec) || 15));
  const minSquad = Math.min(18, Math.max(11, Number(settings?.minSquad) || 15));
  const maxSquad = 25;
  const maxOverseas = 8;
  const aiBots = Boolean(settings?.aiBots ?? true);
  const poolMode = ['full333', 'top120', 'blitz60'].includes(settings?.poolMode) ? settings.poolMode : 'full333';

  const teams = {};
  FRANCHISES.forEach(f => {
    teams[f.id] = {
      ...f,
      ownerSessionId: null,
      ownerName: null,
      online: false,
      isBot: false,
      purseLakhs: purseCr * 100,
      startingPurseLakhs: purseCr * 100,
      squad: [],
      selectedXI: [],
      selectedImpactSub: null,
      xiLocked: false
    };
  });

  const room = {
    code,
    hostSessionId,
    status: 'LOBBY',       // LOBBY | LIVE | PAUSED | ENDED
    phase: 'IDLE',         // IDLE | BIDDING | TRANSITION
    settings: { purseCr, timerSec, minSquad, maxSquad, maxOverseas, aiBots, poolMode },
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
    isAccelerated: false,
    chat: [],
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
      teamId: p.teamId,
      online: p.online
    };
  });

  const safeTeams = {};
  Object.values(room.teams).forEach(t => {
    safeTeams[t.id] = {
      ...t,
      maxAllowedBid: getMaxAllowedBid(room, t),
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
    upcomingInSet: (() => {
      if (!room.queue.length) return [];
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
    ratings: room.ratings
  };
}

function broadcastRoom(room) {
  io.to(room.code).emit('room:update', serializeRoom(room));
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

function scheduleBotBid(room) {
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.status !== 'LIVE' || room.phase !== 'BIDDING' || !room.currentPlayer || !room.settings.aiBots) return;

  const player = room.currentPlayer;
  const nextAmount = room.highestBidder ? room.currentBid + nextIncrement(room.currentBid) : player.basePrice;

  // Research-calibrated valuation model (in Lakhs)
  let fairValue = player.basePrice;
  if (player.ovr >= 94) fairValue = 1650 + (player.id % 5) * 150;
  else if (player.ovr >= 91) fairValue = 1150 + (player.id % 5) * 120;
  else if (player.ovr >= 88) fairValue = 750 + (player.id % 4) * 100;
  else if (player.ovr >= 85) fairValue = 420 + (player.id % 4) * 60;
  else if (player.ovr >= 82) fairValue = 220 + (player.id % 4) * 40;
  else fairValue = Math.max(player.basePrice, 90 + (player.id % 3) * 30);

  if (player.form === 'HOT') fairValue = Math.round(fairValue * 1.15);

  const eligibleBots = Object.values(room.teams).filter(t => {
    if (!t.isBot) return false;
    if (!canTeamBid(room, t.id, nextAmount).ok) return false;
    const roleCount = t.squad.filter(p => p.role === player.role).length;
    let roleMult = 1.0;
    if (player.role === 'WK' && roleCount === 0) roleMult = 1.25;
    else if (player.role === 'WK' && roleCount >= 2) roleMult = 0.5;
    else if (roleCount >= 6) roleMult = 0.65;
    return nextAmount <= Math.min(fairValue * roleMult, getMaxAllowedBid(room, t));
  });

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
    const bought = { ...player, soldPrice: room.currentBid, soldTo: team.id };
    team.squad.push(bought);
    room.soldHistory.push(bought);
    pushSystemMsg(room, `🔨 SOLD! ${player.name} joins ${team.id} for ₹${(room.currentBid / 100).toFixed(2)} Cr`);
    io.to(room.code).emit('auction:result', {
      status: 'SOLD',
      player: bought,
      teamId: team.id,
      teamName: team.name,
      price: room.currentBid
    });
  } else {
    room.unsold.push(player);
    pushSystemMsg(room, `❌ UNSOLD: ${player.name} moves to Accelerated pool`);
    io.to(room.code).emit('auction:result', {
      status: 'UNSOLD',
      player
    });
  }

  room.currentPlayer = null;
  room.highestBidder = null;
  room.currentBid = 0;
  room.bidHistory = [];
  broadcastRoom(room);

  room.transitionTimeout = setTimeout(() => {
    if (room.status === 'LIVE') loadNextPlayer(room);
  }, TRANSITION_DELAY_MS);
}

function loadNextPlayer(room) {
  room.currentIndex += 1;
  if (room.currentIndex >= room.queue.length) {
    finishAuction(room);
    return;
  }
  room.currentPlayer = room.queue[room.currentIndex];
  room.currentBid = 0;
  room.highestBidder = null;
  room.bidHistory = [];
  room.timeLeft = room.settings.timerSec;
  room.phase = 'BIDDING';
  broadcastRoom(room);
  scheduleBotBid(room);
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
// POST-AUCTION 6-PILLAR ANALYTICS ENGINE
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
  const impactSub = sorted.find(p => !xi.find(x => x.id === p.id) && (!p.overseas || ovCount < 4)) || null;
  return { xi, impactSub };
}

function calculateTeamRatings(room) {
  const activeTeams = Object.values(room.teams).filter(t => t.ownerSessionId || t.isBot || t.squad.length > 0);

  const scored = activeTeams.map(team => {
    const sq = team.squad;
    const auto = pickBestXI(sq);
    const xi = (team.selectedXI && team.selectedXI.length > 0) ? team.selectedXI : auto.xi;
    const impactSub = team.selectedImpactSub !== undefined && team.selectedXI?.length > 0 ? team.selectedImpactSub : auto.impactSub;
    const batters = sq.filter(p => p.role === 'BAT' || p.role === 'WK');
    const bowlers = sq.filter(p => p.role === 'BOWL');
    const ars = sq.filter(p => p.role === 'AR');
    const wks = sq.filter(p => p.role === 'WK');
    const hotCount = sq.filter(p => p.form === 'HOT').length;

    const avgOvr = (arr) => arr.length ? arr.reduce((s, p) => s + p.ovr, 0) / arr.length : 0;

    const battingScore = sq.length === 0 ? 0 : Math.min(100, Math.round(
      (avgOvr([...batters, ...ars].sort((a, b) => b.ovr - a.ovr).slice(0, 6)) * 0.85) +
      Math.min(18, batters.length * 3)
    ));

    const bowlingScore = sq.length === 0 ? 0 : Math.min(100, Math.round(
      (avgOvr([...bowlers, ...ars].sort((a, b) => b.ovr - a.ovr).slice(0, 5)) * 0.85) +
      Math.min(18, bowlers.length * 3.2)
    ));

    const allRoundScore = sq.length === 0 ? 0 : Math.min(100, Math.round(
      (avgOvr(ars.slice(0, 4)) * 0.65) + Math.min(38, ars.length * 10)
    ));

    let balanceScore = 0;
    if (sq.length > 0) {
      balanceScore = 36;
      if (wks.length >= 1) balanceScore += 18;
      if (bowlers.length >= 4) balanceScore += 16;
      if (batters.length >= 4) balanceScore += 15;
      if (sq.length >= room.settings.minSquad) balanceScore += 15;
      else if (sq.length >= 11) balanceScore += 8;
    }

    const formStarScore = sq.length === 0 ? 0 : Math.min(100, Math.round(
      (avgOvr(xi) * 0.72) + Math.min(28, hotCount * 4.5)
    ));

    const spentLakhs = team.startingPurseLakhs - team.purseLakhs;
    const totalOvr = sq.reduce((s, p) => s + p.ovr, 0);
    const valueScore = sq.length === 0 ? 0 : Math.min(100, Math.round(
      Math.min(100, (totalOvr / Math.max(1, spentLakhs / 100)) * 7.2)
    ));

    const overall = sq.length === 0 ? 0 : Math.round(
      battingScore * 0.24 +
      bowlingScore * 0.24 +
      allRoundScore * 0.14 +
      balanceScore * 0.14 +
      formStarScore * 0.14 +
      valueScore * 0.10
    );

    const grade =
      overall >= 90 ? 'S' :
      overall >= 84 ? 'A+' :
      overall >= 78 ? 'A' :
      overall >= 70 ? 'B+' :
      overall >= 60 ? 'B' :
      overall >= 45 ? 'C' : 'D';

    const strengths = [];
    const gaps = [];
    if (battingScore >= 82) strengths.push('Elite top & middle-order batting firepower');
    if (bowlingScore >= 82) strengths.push('Lethal bowling unit with wicket-taking depth');
    if (allRoundScore >= 78) strengths.push('Flexible multi-skill all-rounder core');
    if (hotCount >= 5) strengths.push(`${hotCount} players carrying HOT 2026 form`);
    if (valueScore >= 78) strengths.push('Disciplined purse management & value buys');

    if (wks.length === 0) gaps.push('Missing a specialist wicketkeeper');
    if (bowlers.length < 4) gaps.push('Thin specialist bowling rotation');
    if (sq.length < room.settings.minSquad) gaps.push(`Below ${room.settings.minSquad}-player minimum squad target (${sq.length} signed)`);
    if (ars.length < 2) gaps.push('Limited all-rounder cover');
    if (strengths.length === 0 && sq.length > 0) strengths.push('Balanced developmental squad');
    if (gaps.length === 0 && sq.length > 0) gaps.push('No major structural weaknesses detected');

    return {
      teamId: team.id,
      teamName: team.name,
      color: team.color,
      accent: team.accent,
      ownerName: team.isBot ? 'AI Franchise Bot' : (team.ownerName || 'Unclaimed'),
      squadCount: sq.length,
      overseasCount: sq.filter(p => p.overseas).length,
      roleSplit: {
        BAT: sq.filter(p => p.role === 'BAT').length,
        WK: wks.length,
        AR: ars.length,
        BOWL: bowlers.length
      },
      spentLakhs,
      purseLeftLakhs: team.purseLakhs,
      overall,
      grade,
      metrics: {
        batting: battingScore,
        bowling: bowlingScore,
        allRound: allRoundScore,
        balance: balanceScore,
        formStars: formStarScore,
        value: valueScore
      },
      bestXI: xi.map(p => ({ id: p.id, name: p.name, role: p.role, ovr: p.ovr, overseas: p.overseas, soldPrice: p.soldPrice })),
      impactSub: impactSub ? { id: impactSub.id, name: impactSub.name, role: impactSub.role, ovr: impactSub.ovr } : null,
      strengths,
      gaps
    };
  });

  scored.sort((a, b) => b.overall - a.overall);
  scored.forEach((t, i) => { t.rank = i + 1; });

  const allSold = room.soldHistory;
  const mostExpensive = allSold.length ? [...allSold].sort((a, b) => b.soldPrice - a.soldPrice)[0] : null;
  const bestSteal = allSold.length
    ? [...allSold].sort((a, b) => (b.ovr / Math.max(30, b.soldPrice)) - (a.ovr / Math.max(30, a.soldPrice)))[0]
    : null;
  const bestBowlingTeam = scored.length ? [...scored].sort((a, b) => b.metrics.bowling - a.metrics.bowling)[0] : null;
  const bestBattingTeam = scored.length ? [...scored].sort((a, b) => b.metrics.batting - a.metrics.batting)[0] : null;

  return {
    rankings: scored,
    awards: {
      champion: scored[0] || null,
      mostExpensive: mostExpensive ? { name: mostExpensive.name, teamId: mostExpensive.soldTo, price: mostExpensive.soldPrice } : null,
      bestSteal: bestSteal ? { name: bestSteal.name, teamId: bestSteal.soldTo, price: bestSteal.soldPrice, ovr: bestSteal.ovr } : null,
      bestBowlingTeam: bestBowlingTeam ? { teamId: bestBowlingTeam.teamId, score: bestBowlingTeam.metrics.bowling } : null,
      bestBattingTeam: bestBattingTeam ? { teamId: bestBattingTeam.teamId, score: bestBattingTeam.metrics.batting } : null
    }
  };
}

function finalizeRatings(room) {
  if (room.interval) clearInterval(room.interval);
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
  // Auto-pick XI for any team that hasn't locked in yet
  Object.values(room.teams).forEach(t => {
    if (!t.xiLocked && t.squad.length > 0) {
      const { xi, impactSub } = pickBestXI(t.squad);
      t.selectedXI = xi;
      t.selectedImpactSub = impactSub;
      t.xiLocked = true;
    }
  });
  room.status = 'ENDED';
  room.phase = 'IDLE';
  room.currentPlayer = null;
  room.ratings = calculateTeamRatings(room);
  pushSystemMsg(room, '🏆 All Playing XIs locked! Final 6-Pillar Franchise Ratings are live.');
  broadcastRoom(room);
}

function finishAuction(room) {
  if (room.interval) clearInterval(room.interval);
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
  room.currentPlayer = null;
  room.phase = 'IDLE';

  let pendingHumans = 0;
  Object.values(room.teams).forEach(t => {
    if (t.squad.length === 0) {
      t.xiLocked = true;
      return;
    }
    if (t.isBot || !t.ownerSessionId) {
      const { xi, impactSub } = pickBestXI(t.squad);
      t.selectedXI = xi;
      t.selectedImpactSub = impactSub;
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
  pushSystemMsg(room, '📋 Auction complete! Managers: select and lock in your Playing XI to trigger final ratings.');
  broadcastRoom(room);
}

// ========================
// SOCKET.IO HANDLERS
// ========================
io.on('connection', (socket) => {
  let currentRoomCode = null;
  let currentSessionId = null;
  let lastBidTs = 0;
  let lastChatTs = 0;

  socket.on('room:create', ({ token, sessionId, name, settings }, cb) => {
    const authUser = verifyToken(token);
    if (!authUser) return cb?.({ ok: false, error: 'Please sign in first.' });
    const sid = authUser.id;
    const displayName = cleanName(name || authUser.name, 'Host');
    const room = createRoomState(sid, socket.id, displayName, null, settings);
    currentRoomCode = room.code;
    currentSessionId = sid;
    socket.join(room.code);
    pushSystemMsg(room, `${displayName} opened Auction Room ${room.code}`);
    cb?.({ ok: true, code: room.code, sessionId: sid, room: serializeRoom(room) });
  });

  socket.on('room:join', ({ token, code }, cb) => {
    const authUser = verifyToken(token);
    if (!authUser) return cb?.({ ok: false, error: 'Please sign in first.' });

    const clean = String(code || '').trim().toUpperCase();
    const room = rooms.get(clean);
    if (!room) return cb?.({ ok: false, error: 'Room not found. Double-check the 6-character code.' });

    if (room.cleanupTimeout) {
      clearTimeout(room.cleanupTimeout);
      room.cleanupTimeout = null;
    }

    const sid = authUser.id;
    const displayName = cleanName(authUser.name, 'Manager');
    currentRoomCode = room.code;
    currentSessionId = sid;
    socket.join(room.code);

    const existing = room.participants[sid];
    if (existing) {
      if (existing.disconnectTimer) { clearTimeout(existing.disconnectTimer); existing.disconnectTimer = null; }
      existing.socketId = socket.id;
      existing.online = true;
      existing.name = displayName;
      if (existing.teamId && room.teams[existing.teamId]) {
        const t = room.teams[existing.teamId];
        t.ownerSessionId = sid;
        t.ownerName = displayName;
        t.online = true;
        t.isBot = false;
      }
      pushSystemMsg(room, `🔄 ${displayName} rejoined${existing.teamId ? ` (${existing.teamId})` : ''}`);
      broadcastRoom(room);
      return cb?.({ ok: true, code: room.code, sessionId: sid, room: serializeRoom(room), reconnected: true });
    }

    room.participants[sid] = {
      sessionId: sid,
      socketId: socket.id,
      name: displayName,
      teamId: null,
      online: true,
      disconnectTimer: null
    };
    pushSystemMsg(room, `👋 ${displayName} joined the room`);
    broadcastRoom(room);
    cb?.({ ok: true, code: room.code, sessionId: sid, room: serializeRoom(room), reconnected: false });
  });

  socket.on('team:submitXI', ({ xiIds, impactSubId }, cb) => {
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
      return cb?.({ ok: false, error: `Please select exactly ${requiredCount} players for your Playing XI.` });
    }
    const ovInXI = chosen.filter(p => p.overseas).length;
    const indianAvail = team.squad.filter(p => !p.overseas).length;
    const minPossibleOv = Math.max(0, requiredCount - indianAvail);
    if (ovInXI > Math.max(4, minPossibleOv)) {
      return cb?.({ ok: false, error: 'Maximum 4 Overseas players allowed in your Playing XI.' });
    }

    let imp = null;
    if (impactSubId) {
      const found = team.squad.find(p => p.id === Number(impactSubId) && !uniqueIds.includes(p.id));
      if (found) imp = found;
    }

    team.selectedXI = chosen;
    team.selectedImpactSub = imp;
    team.xiLocked = true;
    pushSystemMsg(room, `✅ ${team.id} (${team.ownerName}) locked in their Playing XI!`);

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
      room.teams[part.teamId].online = false;
    } else if (part?.teamId && room.status !== 'LOBBY' && part.teamId !== teamId) {
      return cb?.({ ok: false, error: 'Cannot switch franchises once the auction is live' });
    }

    team.ownerSessionId = currentSessionId;
    team.ownerName = part?.name || 'Manager';
    team.online = true;
    team.isBot = false;
    if (part) part.teamId = teamId;

    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('host:start', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return cb?.({ ok: false, error: 'Host only' });
    if (room.status !== 'LOBBY') return cb?.({ ok: false, error: 'Auction already started' });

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
    pushSystemMsg(room, `🚀 IPL Mega Auction LIVE! (${room.queue.length} players in pool)`);
    startTimer(room);
    loadNextPlayer(room);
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
    pushSystemMsg(room, `↩️ Host undid ${removed.teamId}'s ₹${(removed.amount / 100).toFixed(2)} Cr bid`);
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
      pushSystemMsg(room, '⏸ Auction paused by Host');
    } else if (room.status === 'PAUSED') {
      room.status = 'LIVE';
      pushSystemMsg(room, '▶ Auction resumed by Host');
      scheduleBotBid(room);
    }
    broadcastRoom(room);
  });

  socket.on('host:skip', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || !room.currentPlayer || room.phase !== 'BIDDING') return;
    finalizeCurrentPlayer(room);
  });

  socket.on('host:jumpSet', ({ setNum }) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return;
    const idx = room.queue.findIndex((p, i) => i > room.currentIndex && p.set === Number(setNum));
    if (idx !== -1) {
      if (room.botTimeout) clearTimeout(room.botTimeout);
      if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
      room.currentIndex = idx - 1;
      pushSystemMsg(room, `⏩ Host jumped to ${SET_NAMES[Number(setNum)] || 'Set ' + setNum}`);
      loadNextPlayer(room);
    }
  });

  socket.on('host:accelerated', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId || room.unsold.length === 0) return;
    if (room.botTimeout) clearTimeout(room.botTimeout);
    if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
    room.queue = shuffleArray(room.unsold);
    room.unsold = [];
    room.currentIndex = -1;
    room.isAccelerated = true;
    room.status = 'LIVE';
    pushSystemMsg(room, `⚡ Accelerated Round started with ${room.queue.length} unsold players!`);
    startTimer(room);
    loadNextPlayer(room);
  });

  socket.on('host:finish', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSessionId !== currentSessionId) return;
    finishAuction(room);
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
          pushSystemMsg(room, `🤖 AI Standby activated for ${part.teamId} while ${part.name} is offline`);
        }
      }
      if (room.hostSessionId === currentSessionId) {
        const nextOnline = Object.values(room.participants).find(p => p.online);
        if (nextOnline) {
          room.hostSessionId = nextOnline.sessionId;
          pushSystemMsg(room, `👑 Host controls transferred to ${nextOnline.name}`);
        }
      }
      broadcastRoom(room);
    }, DISCONNECT_GRACE_MS);

    // Clean up completely empty rooms after 15 minutes
    const anyOnline = Object.values(room.participants).some(p => p.online);
    if (!anyOnline) {
      room.cleanupTimeout = setTimeout(() => {
        const stillEmpty = !Object.values(room.participants).some(p => p.online);
        if (stillEmpty) {
          if (room.interval) clearInterval(room.interval);
          if (room.botTimeout) clearTimeout(room.botTimeout);
          if (room.transitionTimeout) clearTimeout(room.transitionTimeout);
          rooms.delete(room.code);
        }
      }, 15 * 60 * 1000);
    }
  });
});

server.listen(PORT, () => {
  console.log(`IPL Mega Auction Online v3.0 running on http://localhost:${PORT}/room`);
});
