const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const { PLAYERS, SET_NAMES } = require('./data/players');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Serve SPA on /, /room, and /room/:code (just like https://.../room)
app.get(['/', '/room', '/room/:code'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// REST API: Full 333-player register
app.get('/api/players', (req, res) => {
  res.json({ total: PLAYERS.length, setNames: SET_NAMES, players: PLAYERS });
});

// REST API: Live Wikipedia bio & portrait photo proxy with in-memory cache
const bioCache = new Map();
app.get('/api/player-bio', async (req, res) => {
  const name = String(req.query.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Missing name' });
  if (bioCache.has(name)) return res.json(bioCache.get(name));

  try {
    const fetchSummary = async (title) => {
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
      const r = await fetch(url, { headers: { 'User-Agent': 'IPLMegaAuctionApp/2.0' } });
      if (!r.ok) return null;
      const d = await r.json();
      if (d.type === 'disambiguation') return null;
      return d;
    };

    let data = await fetchSummary(`${name} (cricketer)`);
    if (!data) data = await fetchSummary(name);
    if (!data) {
      const sUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(name + ' cricketer')}&limit=1&format=json`;
      const sr = await fetch(sUrl, { headers: { 'User-Agent': 'IPLMegaAuctionApp/2.0' } });
      if (sr.ok) {
        const sd = await sr.json();
        if (sd[1] && sd[1][0]) data = await fetchSummary(sd[1][0]);
      }
    }

    const result = {
      name,
      extract: data?.extract || 'Professional cricketer registered for the IPL Mega Auction.',
      thumbnail: data?.thumbnail?.source || null,
      wikiUrl: data?.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name + ' cricketer')}`,
      cricinfoUrl: `https://www.google.com/search?q=${encodeURIComponent(name + ' ESPNcricinfo IPL stats')}`,
      iplUrl: `https://www.iplt20.com/search?q=${encodeURIComponent(name)}`
    };
    bioCache.set(name, result);
    res.json(result);
  } catch (err) {
    res.json({
      name,
      extract: 'Live web profile unavailable offline. Check ESPNcricinfo or IPLT20 links below.',
      thumbnail: null,
      wikiUrl: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name + ' cricketer')}`,
      cricinfoUrl: `https://www.google.com/search?q=${encodeURIComponent(name + ' ESPNcricinfo IPL stats')}`,
      iplUrl: `https://www.iplt20.com/search?q=${encodeURIComponent(name)}`
    });
  }
});

// ========================
// FRANCHISE DEFINITIONS
// ========================
const FRANCHISES = [
  { id: 'CSK', name: 'Chennai Super Kings', color: '#F9CD05', text: '#111' },
  { id: 'MI',  name: 'Mumbai Indians', color: '#004BA0', text: '#fff' },
  { id: 'RCB', name: 'Royal Challengers Bengaluru', color: '#EC1C24', text: '#fff' },
  { id: 'KKR', name: 'Kolkata Knight Riders', color: '#3A225D', text: '#F9CD05' },
  { id: 'SRH', name: 'Sunrisers Hyderabad', color: '#FF822A', text: '#111' },
  { id: 'RR',  name: 'Rajasthan Royals', color: '#EA1A85', text: '#fff' },
  { id: 'DC',  name: 'Delhi Capitals', color: '#0078BC', text: '#fff' },
  { id: 'PBKS', name: 'Punjab Kings', color: '#DD1F2D', text: '#fff' },
  { id: 'GT',  name: 'Gujarat Titans', color: '#1B2133', text: '#D4AF37' },
  { id: 'LSG', name: 'Lucknow Super Giants', color: '#0057E2', text: '#fff' }
];

const rooms = new Map();

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return rooms.has(code) ? genRoomCode() : code;
}

function nextIncrement(currentBidLakhs) {
  if (currentBidLakhs < 100) return 5;
  if (currentBidLakhs < 200) return 10;
  if (currentBidLakhs < 500) return 20;
  return 25;
}

function buildQueue(poolMode) {
  const list = PLAYERS.slice();
  if (poolMode === 'blitz60') {
    return list.sort((a, b) => b.ovr - a.ovr).slice(0, 60).sort((a, b) => a.set - b.set || b.ovr - a.ovr);
  }
  if (poolMode === 'top120') {
    return list.sort((a, b) => b.ovr - a.ovr).slice(0, 120).sort((a, b) => a.set - b.set || b.ovr - a.ovr);
  }
  return list; // full333 in exact Set 1 -> Set 8 order
}

function createRoomState(hostSocketId, hostName, settings) {
  const code = genRoomCode();
  const purseCr = Math.min(200, Math.max(60, Number(settings?.purseCr) || 120));
  const timerSec = Math.min(30, Math.max(8, Number(settings?.timerSec) || 15));
  const maxSquad = 25;
  const maxOverseas = 8;
  const aiBots = Boolean(settings?.aiBots ?? true);
  const poolMode = ['full333', 'top120', 'blitz60'].includes(settings?.poolMode) ? settings.poolMode : 'full333';

  const teams = {};
  FRANCHISES.forEach(f => {
    teams[f.id] = {
      ...f,
      ownerSocketId: null,
      ownerName: null,
      isBot: false,
      purseLakhs: purseCr * 100,
      startingPurseLakhs: purseCr * 100,
      squad: []
    };
  });

  const room = {
    code,
    hostSocketId,
    status: 'LOBBY', // LOBBY | LIVE | PAUSED | ENDED
    settings: { purseCr, timerSec, maxSquad, maxOverseas, aiBots, poolMode },
    participants: {}, // socketId -> { name, teamId }
    teams,
    queue: [],
    currentIndex: -1,
    currentPlayer: null,
    currentBid: 0,
    highestBidder: null,
    timeLeft: timerSec,
    unsold: [],
    soldHistory: [],
    isAccelerated: false,
    chat: [],
    ratings: null,
    interval: null,
    botTimeout: null
  };

  room.participants[hostSocketId] = { name: hostName || 'Host', teamId: null };
  rooms.set(code, room);
  return room;
}

function serializeRoom(room) {
  return {
    code: room.code,
    hostSocketId: room.hostSocketId,
    status: room.status,
    settings: room.settings,
    participants: room.participants,
    teams: room.teams,
    currentIndex: room.currentIndex,
    totalInQueue: room.queue.length,
    currentPlayer: room.currentPlayer,
    currentBid: room.currentBid,
    nextBid: room.currentPlayer
      ? (room.highestBidder ? room.currentBid + nextIncrement(room.currentBid) : room.currentPlayer.basePrice)
      : 0,
    highestBidder: room.highestBidder,
    timeLeft: room.timeLeft,
    unsoldCount: room.unsold.length,
    soldCount: room.soldHistory.length,
    isAccelerated: room.isAccelerated,
    setNames: SET_NAMES,
    chat: room.chat.slice(-50),
    ratings: room.ratings
  };
}

function broadcastRoom(room) {
  io.to(room.code).emit('room:update', serializeRoom(room));
}

function canTeamBid(room, teamId, amountLakhs) {
  const team = room.teams[teamId];
  const player = room.currentPlayer;
  if (!team || !player) return { ok: false, reason: 'Invalid team or player' };
  if (room.status !== 'LIVE') return { ok: false, reason: 'Auction is not live' };
  if (room.highestBidder === teamId) return { ok: false, reason: 'You already hold the highest bid' };
  if (team.squad.length >= room.settings.maxSquad) return { ok: false, reason: 'Squad full (25 max)' };
  const overseasCount = team.squad.filter(p => p.overseas).length;
  if (player.overseas && overseasCount >= room.settings.maxOverseas) {
    return { ok: false, reason: 'Overseas limit reached (8 max)' };
  }
  if (team.purseLakhs < amountLakhs) return { ok: false, reason: 'Insufficient purse' };
  return { ok: true };
}

function placeBid(room, teamId) {
  const player = room.currentPlayer;
  if (!player || room.status !== 'LIVE') return { ok: false, reason: 'Auction not active' };
  const amount = room.highestBidder ? room.currentBid + nextIncrement(room.currentBid) : player.basePrice;
  const check = canTeamBid(room, teamId, amount);
  if (!check.ok) return check;

  room.currentBid = amount;
  room.highestBidder = teamId;
  room.timeLeft = room.settings.timerSec;

  io.to(room.code).emit('auction:bid', {
    teamId,
    teamName: room.teams[teamId].name,
    amount,
    playerName: player.name
  });
  broadcastRoom(room);
  scheduleBotBid(room);
  return { ok: true };
}

function scheduleBotBid(room) {
  if (room.botTimeout) clearTimeout(room.botTimeout);
  if (room.status !== 'LIVE' || !room.currentPlayer || !room.settings.aiBots) return;

  const player = room.currentPlayer;
  const nextAmount = room.highestBidder ? room.currentBid + nextIncrement(room.currentBid) : player.basePrice;

  // Compute fair valuation for AI bots in Lakhs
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
    // Role need multiplier
    const roleCount = t.squad.filter(p => p.role === player.role).length;
    let roleMult = 1.0;
    if (player.role === 'WK' && roleCount === 0) roleMult = 1.25;
    else if (player.role === 'WK' && roleCount >= 2) roleMult = 0.5;
    else if (roleCount >= 6) roleMult = 0.65;
    // Reserve some purse if squad is small
    const slotsLeft = Math.max(1, 15 - t.squad.length);
    const maxAffordable = t.purseLakhs - (slotsLeft - 1) * 30;
    return nextAmount <= Math.min(fairValue * roleMult, maxAffordable);
  });

  if (eligibleBots.length === 0) return;

  const delay = 1400 + Math.floor(Math.random() * 2000);
  room.botTimeout = setTimeout(() => {
    if (room.status !== 'LIVE' || !room.currentPlayer || room.currentPlayer.id !== player.id) return;
    const bot = eligibleBots[Math.floor(Math.random() * eligibleBots.length)];
    placeBid(room, bot.id);
  }, delay);
}

function finalizeCurrentPlayer(room) {
  if (room.botTimeout) clearTimeout(room.botTimeout);
  const player = room.currentPlayer;
  if (!player) return;

  if (room.highestBidder) {
    const team = room.teams[room.highestBidder];
    team.purseLakhs -= room.currentBid;
    const bought = { ...player, soldPrice: room.currentBid, soldTo: team.id };
    team.squad.push(bought);
    room.soldHistory.push(bought);
    io.to(room.code).emit('auction:result', {
      status: 'SOLD',
      player: bought,
      teamId: team.id,
      teamName: team.name,
      price: room.currentBid
    });
  } else {
    room.unsold.push(player);
    io.to(room.code).emit('auction:result', {
      status: 'UNSOLD',
      player
    });
  }

  room.currentPlayer = null;
  room.highestBidder = null;
  room.currentBid = 0;
  broadcastRoom(room);

  setTimeout(() => {
    if (room.status === 'LIVE') loadNextPlayer(room);
  }, 2400);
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
  room.timeLeft = room.settings.timerSec;
  broadcastRoom(room);
  scheduleBotBid(room);
}

function startTimer(room) {
  if (room.interval) clearInterval(room.interval);
  room.interval = setInterval(() => {
    if (room.status !== 'LIVE' || !room.currentPlayer) return;
    room.timeLeft -= 1;
    io.to(room.code).emit('auction:tick', { timeLeft: room.timeLeft });
    if (room.timeLeft <= 0) {
      finalizeCurrentPlayer(room);
    }
  }, 1000);
}

// ========================
// END-OF-AUCTION TEAM RATING ENGINE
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

  // Ensure 1 WK, 3 BAT, 2 AR, 3 BOWL first if available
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
  const activeTeams = Object.values(room.teams).filter(t => t.ownerSocketId || t.isBot || t.squad.length > 0);

  const scored = activeTeams.map(team => {
    const sq = team.squad;
    const { xi, impactSub } = pickBestXI(sq);
    const batters = sq.filter(p => p.role === 'BAT' || p.role === 'WK');
    const bowlers = sq.filter(p => p.role === 'BOWL');
    const ars = sq.filter(p => p.role === 'AR');
    const wks = sq.filter(p => p.role === 'WK');
    const hotCount = sq.filter(p => p.form === 'HOT').length;

    const avgOvr = (arr) => arr.length ? arr.reduce((s, p) => s + p.ovr, 0) / arr.length : 0;

    // 6 Pillars (0-100)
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
      balanceScore = 40;
      if (wks.length >= 1) balanceScore += 18;
      if (bowlers.length >= 4) balanceScore += 14;
      if (batters.length >= 4) balanceScore += 14;
      if (sq.length >= 11) balanceScore += 14;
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
    if (battingScore >= 82) strengths.push('Explosive top & middle-order batting firepower');
    if (bowlingScore >= 82) strengths.push('Lethal bowling attack with strong wicket-taking depth');
    if (allRoundScore >= 78) strengths.push('Flexible multi-skill all-rounder core');
    if (hotCount >= 5) strengths.push(`${hotCount} players in HOT 2026 form`);
    if (valueScore >= 78) strengths.push('Smart auction value & purse discipline');

    if (wks.length === 0) gaps.push('Missing a specialist wicketkeeper');
    if (bowlers.length < 4) gaps.push('Thin specialist bowling depth');
    if (sq.length < 11) gaps.push(`Only ${sq.length} players signed (incomplete Playing XI)`);
    if (ars.length < 2) gaps.push('Limited all-rounder balance');
    if (strengths.length === 0 && sq.length > 0) strengths.push('Balanced developmental squad');
    if (gaps.length === 0 && sq.length > 0) gaps.push('No major structural weaknesses detected');

    return {
      teamId: team.id,
      teamName: team.name,
      color: team.color,
      ownerName: team.isBot ? 'AI Franchise Bot' : (team.ownerName || 'Unclaimed'),
      squadCount: sq.length,
      overseasCount: sq.filter(p => p.overseas).length,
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

  // Superlative Awards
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

function finishAuction(room) {
  if (room.interval) clearInterval(room.interval);
  if (room.botTimeout) clearTimeout(room.botTimeout);
  room.status = 'ENDED';
  room.currentPlayer = null;
  room.ratings = calculateTeamRatings(room);
  broadcastRoom(room);
}

// ========================
// SOCKET.IO HANDLERS
// ========================
io.on('connection', (socket) => {
  let currentRoomCode = null;

  socket.on('room:create', ({ name, settings }, cb) => {
    const room = createRoomState(socket.id, name, settings);
    currentRoomCode = room.code;
    socket.join(room.code);
    cb?.({ ok: true, code: room.code, room: serializeRoom(room) });
  });

  socket.on('room:join', ({ code, name }, cb) => {
    const clean = String(code || '').trim().toUpperCase();
    const room = rooms.get(clean);
    if (!room) return cb?.({ ok: false, error: 'Room not found. Check the 6-letter code.' });

    currentRoomCode = room.code;
    socket.join(room.code);
    room.participants[socket.id] = { name: (name || 'Manager').trim().slice(0, 20), teamId: null };
    broadcastRoom(room);
    cb?.({ ok: true, code: room.code, room: serializeRoom(room) });
  });

  socket.on('team:claim', ({ teamId }, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room) return cb?.({ ok: false, error: 'Not in a room' });
    const team = room.teams[teamId];
    if (!team) return cb?.({ ok: false, error: 'Invalid franchise' });
    if (team.ownerSocketId && team.ownerSocketId !== socket.id) {
      return cb?.({ ok: false, error: `${team.id} is already claimed by ${team.ownerName}` });
    }

    // Release previous team if any
    const part = room.participants[socket.id];
    if (part?.teamId && room.teams[part.teamId]) {
      room.teams[part.teamId].ownerSocketId = null;
      room.teams[part.teamId].ownerName = null;
    }

    team.ownerSocketId = socket.id;
    team.ownerName = part?.name || 'Manager';
    team.isBot = false;
    if (part) part.teamId = teamId;

    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on('host:updateSettings', (settings) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSocketId !== socket.id || room.status !== 'LOBBY') return;
    const purseCr = Math.min(200, Math.max(60, Number(settings.purseCr) || room.settings.purseCr));
    const timerSec = Math.min(30, Math.max(8, Number(settings.timerSec) || room.settings.timerSec));
    room.settings.purseCr = purseCr;
    room.settings.timerSec = timerSec;
    room.settings.aiBots = Boolean(settings.aiBots);
    if (['full333', 'top120', 'blitz60'].includes(settings.poolMode)) {
      room.settings.poolMode = settings.poolMode;
    }
    Object.values(room.teams).forEach(t => {
      t.purseLakhs = purseCr * 100;
      t.startingPurseLakhs = purseCr * 100;
    });
    broadcastRoom(room);
  });

  socket.on('host:start', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSocketId !== socket.id) return cb?.({ ok: false, error: 'Host only' });
    if (room.status !== 'LOBBY') return cb?.({ ok: false, error: 'Already started' });

    // Assign AI Bots to unclaimed franchises if enabled
    Object.values(room.teams).forEach(t => {
      if (!t.ownerSocketId && room.settings.aiBots) {
        t.isBot = true;
        t.ownerName = 'AI Bot';
      }
    });

    room.queue = buildQueue(room.settings.poolMode);
    room.currentIndex = -1;
    room.status = 'LIVE';
    startTimer(room);
    loadNextPlayer(room);
    cb?.({ ok: true });
  });

  socket.on('auction:bid', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room) return cb?.({ ok: false, reason: 'Not in room' });
    const teamId = room.participants[socket.id]?.teamId;
    if (!teamId) return cb?.({ ok: false, reason: 'Claim a franchise first' });
    const res = placeBid(room, teamId);
    cb?.(res);
  });

  socket.on('host:togglePause', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    if (room.status === 'LIVE') {
      room.status = 'PAUSED';
      if (room.botTimeout) clearTimeout(room.botTimeout);
    } else if (room.status === 'PAUSED') {
      room.status = 'LIVE';
      scheduleBotBid(room);
    }
    broadcastRoom(room);
  });

  socket.on('host:skip', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSocketId !== socket.id || !room.currentPlayer) return;
    finalizeCurrentPlayer(room);
  });

  socket.on('host:jumpSet', ({ setNum }) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const idx = room.queue.findIndex((p, i) => i > room.currentIndex && p.set === Number(setNum));
    if (idx !== -1) {
      if (room.botTimeout) clearTimeout(room.botTimeout);
      room.currentIndex = idx - 1;
      loadNextPlayer(room);
    }
  });

  socket.on('host:accelerated', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSocketId !== socket.id || room.unsold.length === 0) return;
    if (room.botTimeout) clearTimeout(room.botTimeout);
    room.queue = [...room.unsold];
    room.unsold = [];
    room.currentIndex = -1;
    room.isAccelerated = true;
    room.status = 'LIVE';
    startTimer(room);
    loadNextPlayer(room);
  });

  socket.on('host:finish', () => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    finishAuction(room);
  });

  socket.on('chat:send', ({ message }) => {
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const text = String(message || '').trim().slice(0, 240);
    if (!text) return;
    const p = room.participants[socket.id];
    room.chat.push({
      sender: p?.name || 'Manager',
      teamId: p?.teamId || 'SPEC',
      text,
      time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    });
    broadcastRoom(room);
  });

  socket.on('disconnect', () => {
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const part = room.participants[socket.id];
    if (part?.teamId && room.teams[part.teamId] && room.teams[part.teamId].ownerSocketId === socket.id) {
      room.teams[part.teamId].ownerSocketId = null;
      if (room.status === 'LIVE' && room.settings.aiBots) {
        room.teams[part.teamId].isBot = true;
        room.teams[part.teamId].ownerName = 'AI Bot (Auto)';
      } else {
        room.teams[part.teamId].ownerName = null;
      }
    }
    delete room.participants[socket.id];

    // Reassign host if needed
    const remainingIds = Object.keys(room.participants);
    if (remainingIds.length === 0) {
      setTimeout(() => {
        const r = rooms.get(room.code);
        if (r && Object.keys(r.participants).length === 0) {
          if (r.interval) clearInterval(r.interval);
          if (r.botTimeout) clearTimeout(r.botTimeout);
          rooms.delete(r.code);
        }
      }, 60000);
    } else if (room.hostSocketId === socket.id) {
      room.hostSocketId = remainingIds[0];
      broadcastRoom(room);
    } else {
      broadcastRoom(room);
    }
  });
});

server.listen(PORT, () => {
  console.log(`IPL Mega Auction Online server running on http://localhost:${PORT}/room`);
});
