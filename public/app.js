const socket = io();

let state = null;
let mySocketId = null;
let activeStatsTab = 'ipl';
let soundEnabled = true;
let lastBioPlayer = null;
let allPlayersCache = [];

const $ = (id) => document.getElementById(id);

function fmtLakhs(l) {
  if (!l || l <= 0) return '₹0 L';
  if (l >= 100) return `₹${(l / 100).toFixed(2)} Cr`;
  return `₹${l} L`;
}

// Simple Web Audio API tones
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function playTone(freq, dur = 0.12, type = 'sine') {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch {}
}

// Auto-fill room code if opened via /room/XXXXXX
(function checkUrlRoom() {
  const m = window.location.pathname.match(/\/room\/([A-Za-z0-9]{6})/i);
  if (m) {
    $('joinCode').value = m[1].toUpperCase();
  }
})();

socket.on('connect', () => { mySocketId = socket.id; });

// Create Room
$('btnCreateRoom').onclick = () => {
  const name = $('createName').value.trim() || 'Host';
  const settings = {
    purseCr: Number($('createPurse').value) || 120,
    timerSec: Number($('createTimer').value) || 15,
    poolMode: $('createPool').value,
    aiBots: $('createBots').checked
  };
  socket.emit('room:create', { name, settings }, (res) => {
    if (res?.ok) {
      window.history.replaceState({}, '', `/room/${res.code}`);
      state = res.room;
      renderAll();
    }
  });
};

// Join Room
$('btnJoinRoom').onclick = () => {
  const name = $('joinName').value.trim() || 'Manager';
  const code = $('joinCode').value.trim().toUpperCase();
  $('landingError').textContent = '';
  socket.emit('room:join', { code, name }, (res) => {
    if (!res?.ok) {
      $('landingError').textContent = res?.error || 'Could not join room';
      return;
    }
    window.history.replaceState({}, '', `/room/${res.code}`);
    state = res.room;
    renderAll();
  });
};

$('btnCopyLink').onclick = () => {
  if (!state) return;
  const link = `${window.location.origin}/room/${state.code}`;
  navigator.clipboard?.writeText(link);
  $('btnCopyLink').textContent = 'Copied!';
  setTimeout(() => ($('btnCopyLink').textContent = 'Copy Invite Link'), 1800);
};

$('btnSound').onclick = () => {
  soundEnabled = !soundEnabled;
  $('btnSound').textContent = soundEnabled ? '🔊 Sound ON' : '🔇 Sound OFF';
};

// Host Controls
$('btnStartAuction').onclick = () => socket.emit('host:start');
$('btnPause').onclick = () => socket.emit('host:togglePause');
$('btnSkip').onclick = () => socket.emit('host:skip');
$('btnAccel').onclick = () => socket.emit('host:accelerated');
$('btnFinish').onclick = () => {
  if (confirm('Finish the auction now and generate AI Team Ratings?')) {
    socket.emit('host:finish');
  }
};
$('jumpSetSelect').onchange = (e) => {
  if (e.target.value) {
    socket.emit('host:jumpSet', { setNum: Number(e.target.value) });
    e.target.value = '';
  }
};

// Bid Button
$('btnBid').onclick = () => {
  socket.emit('auction:bid', {}, (res) => {
    if (!res?.ok && res?.reason) {
      $('bidStatusMsg').textContent = res.reason;
    }
  });
};

// Chat
$('chatForm').onsubmit = (e) => {
  e.preventDefault();
  const msg = $('chatInput').value.trim();
  if (!msg) return;
  socket.emit('chat:send', { message: msg });
  $('chatInput').value = '';
};

// Stats Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeStatsTab = btn.dataset.tab;
    renderStats();
  };
});

// Socket Events
socket.on('room:update', (room) => {
  state = room;
  renderAll();
});

socket.on('auction:tick', ({ timeLeft }) => {
  if (!state) return;
  state.timeLeft = timeLeft;
  updateTimerUI();
  if (timeLeft <= 3 && timeLeft > 0) playTone(520, 0.08, 'triangle');
});

socket.on('auction:bid', () => {
  playTone(760, 0.1, 'sine');
});

socket.on('auction:result', (res) => {
  playTone(res.status === 'SOLD' ? 880 : 240, 0.25, 'square');
  $('gavelStatus').textContent = res.status === 'SOLD' ? '🔨 SOLD!' : '❌ UNSOLD';
  $('gavelPlayer').textContent = res.player.name;
  $('gavelDetail').textContent = res.status === 'SOLD'
    ? `to ${res.teamName} (${res.teamId}) for ${fmtLakhs(res.price)}`
    : 'Moved to Accelerated Round pool';
  $('gavelOverlay').classList.remove('hidden');
  setTimeout(() => $('gavelOverlay').classList.add('hidden'), 2200);
});

function renderAll() {
  if (!state) return;
  $('roomPill').classList.remove('hidden');
  $('roomCodeText').textContent = state.code;

  const isHost = state.hostSocketId === mySocketId;
  $('viewLanding').classList.add('hidden');
  $('viewLobby').classList.toggle('hidden', state.status !== 'LOBBY');
  $('viewArena').classList.toggle('hidden', !(state.status === 'LIVE' || state.status === 'PAUSED'));
  $('viewRatings').classList.toggle('hidden', state.status !== 'ENDED');

  if (state.status === 'LOBBY') {
    $('hostLobbyControls').classList.toggle('hidden', !isHost);
    renderLobby();
  } else if (state.status === 'LIVE' || state.status === 'PAUSED') {
    $('hostControlsBar').classList.toggle('hidden', !isHost);
    $('btnPause').textContent = state.status === 'PAUSED' ? '▶ Resume' : '⏸ Pause';
    $('unsoldCount').textContent = state.unsoldCount;
    renderArena();
  } else if (state.status === 'ENDED') {
    renderRatings();
  }
}

function renderLobby() {
  const myTeamId = state.participants[mySocketId]?.teamId;
  const grid = $('franchiseGrid');
  grid.innerHTML = '';
  Object.values(state.teams).forEach(t => {
    const div = document.createElement('div');
    const isMine = t.id === myTeamId;
    const claimed = Boolean(t.ownerSocketId);
    div.className = `team-card ${isMine ? 'mine' : claimed ? 'claimed' : ''}`;
    div.innerHTML = `
      <span class="team-badge" style="background:${t.color};color:${t.text}">${t.id}</span>
      <h4>${t.name}</h4>
      <p class="muted" style="margin-top:6px;">Purse: ${fmtLakhs(t.purseLakhs)}</p>
      <p style="margin-top:8px;font-size:12px;font-weight:700;color:${isMine ? '#4ade80' : claimed ? '#f5b921' : '#94a3b8'}">
        ${isMine ? '✓ Your Franchise' : claimed ? `Claimed by ${t.ownerName}` : 'Click to Claim'}
      </p>
    `;
    div.onclick = () => socket.emit('team:claim', { teamId: t.id });
    grid.appendChild(div);
  });
}

function renderArena() {
  // Purses sidebar
  const list = $('teamPurseList');
  list.innerHTML = '';
  Object.values(state.teams).forEach(t => {
    const ov = t.squad.filter(p => p.overseas).length;
    const item = document.createElement('div');
    item.className = `purse-item ${state.highestBidder === t.id ? 'leading' : ''}`;
    item.innerHTML = `
      <div>
        <strong style="color:${t.color === '#1B2133' ? '#D4AF37' : t.color}">${t.id}</strong>
        <span class="muted tiny">(${t.ownerName || 'Open'})</span>
        <div class="tiny muted">${t.squad.length}/25 • OS ${ov}/8</div>
      </div>
      <strong>${fmtLakhs(t.purseLakhs)}</strong>
    `;
    item.onclick = () => openSquadModal(t);
    list.appendChild(item);
  });

  // Player stage
  const p = state.currentPlayer;
  if (p) {
    $('setBadge').textContent = state.isAccelerated ? '⚡ Accelerated Round' : (state.setNames[p.set] || `Set ${p.set}`);
    $('queueProgress').textContent = `Player ${state.currentIndex + 1} / ${state.totalInQueue}`;
    $('playerName').textContent = p.name;
    $('playerOvr').textContent = p.ovr;
    $('playerForm').textContent = p.form;
    $('playerForm').className = `form-badge ${p.form}`;
    $('playerSub').textContent = `${p.country} ${p.overseas ? '(OS)' : '(IND)'} • ${p.role} • ${p.style} • Base ${fmtLakhs(p.basePrice)}`;

    if (p.retainedBy) {
      $('retainedTag').textContent = `🔓 Ex-${p.retainedBy} Retained (Nov 2026) • Available to Buy`;
      $('retainedTag').classList.remove('hidden');
    } else {
      $('retainedTag').classList.add('hidden');
    }

    $('playerTags').innerHTML = (p.tags || []).map(tag => `<span class="tag">${tag}</span>`).join('');
    $('playerInitials').textContent = p.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

    if (lastBioPlayer !== p.name) {
      lastBioPlayer = p.name;
      loadLiveBio(p.name);
    }

    renderStats();

    $('currentBidText').textContent = state.highestBidder ? fmtLakhs(state.currentBid) : fmtLakhs(p.basePrice);
    $('highestBidderText').textContent = state.highestBidder
      ? `${state.highestBidder} (${state.teams[state.highestBidder].ownerName})`
      : 'Opening Bid';

    const myTeamId = state.participants[mySocketId]?.teamId;
    const btn = $('btnBid');
    btn.textContent = `🔨 PLACE BID — ${fmtLakhs(state.nextBid)}`;
    btn.disabled = !myTeamId || state.status !== 'LIVE' || state.highestBidder === myTeamId;
    $('bidStatusMsg').textContent = !myTeamId
      ? 'You are spectating (no franchise claimed).'
      : state.highestBidder === myTeamId
      ? `You (${myTeamId}) hold the highest bid!`
      : `Bidding as ${myTeamId} • Purse left: ${fmtLakhs(state.teams[myTeamId].purseLakhs)}`;
  }

  updateTimerUI();

  // Chat
  const chatBox = $('chatBox');
  chatBox.innerHTML = state.chat.map(c => `
    <div class="chat-msg">
      <span class="who">[${c.teamId}] ${c.sender}:</span>
      <span>${escapeHtml(c.text)}</span>
    </div>
  `).join('');
  chatBox.scrollTop = chatBox.scrollHeight;
}

function updateTimerUI() {
  if (!state) return;
  const max = state.settings.timerSec || 15;
  $('timerText').textContent = `${state.timeLeft}s`;
  $('timerText').classList.toggle('urgent', state.timeLeft <= 4);
  $('timerBar').style.width = `${Math.max(0, (state.timeLeft / max) * 100)}%`;
}

function renderStats() {
  const p = state?.currentPlayer;
  if (!p) return;
  const st = p.stats[activeStatsTab];
  let html = '';
  if (activeStatsTab === 'ipl') {
    html = `
      <div class="stat-box"><div class="k">IPL 2026</div><div class="v" style="font-size:12.5px;color:#f5b921">${st.season2026}</div></div>
      <div class="stat-box"><div class="k">Matches</div><div class="v">${st.matches}</div></div>
      <div class="stat-box"><div class="k">Runs</div><div class="v">${st.runs}</div></div>
      <div class="stat-box"><div class="k">Bat Avg / SR</div><div class="v">${st.avg} / ${st.sr}</div></div>
      <div class="stat-box"><div class="k">Wickets</div><div class="v">${st.wkts}</div></div>
      <div class="stat-box"><div class="k">Economy</div><div class="v">${st.econ || '-'}</div></div>
    `;
  } else if (activeStatsTab === 'intl') {
    html = `
      <div class="stat-box"><div class="k">T20I Matches</div><div class="v">${st.matches}</div></div>
      <div class="stat-box"><div class="k">Runs</div><div class="v">${st.runs}</div></div>
      <div class="stat-box"><div class="k">Avg / SR</div><div class="v">${st.avg} / ${st.sr}</div></div>
      <div class="stat-box"><div class="k">Wickets</div><div class="v">${st.wkts}</div></div>
      <div class="stat-box"><div class="k">Economy</div><div class="v">${st.econ || '-'}</div></div>
    `;
  } else {
    html = `
      <div class="stat-box"><div class="k">League</div><div class="v" style="font-size:13px">${st.league}</div></div>
      <div class="stat-box"><div class="k">Matches</div><div class="v">${st.matches}</div></div>
      <div class="stat-box"><div class="k">Runs</div><div class="v">${st.runs}</div></div>
      <div class="stat-box"><div class="k">Avg / SR</div><div class="v">${st.avg} / ${st.sr}</div></div>
      <div class="stat-box"><div class="k">Wickets</div><div class="v">${st.wkts}</div></div>
      <div class="stat-box"><div class="k">Economy</div><div class="v">${st.econ || '-'}</div></div>
    `;
  }
  $('statsContent').innerHTML = html;
}

async function loadLiveBio(name) {
  $('playerBio').textContent = 'Fetching live web profile...';
  $('playerPhoto').classList.add('hidden');
  $('playerInitials').classList.remove('hidden');
  try {
    const r = await fetch(`/api/player-bio?name=${encodeURIComponent(name)}`);
    const d = await r.json();
    if (lastBioPlayer !== name) return;
    $('playerBio').textContent = d.extract.slice(0, 220) + (d.extract.length > 220 ? '...' : '');
    $('playerLinks').innerHTML = `
      <a href="${d.wikiUrl}" target="_blank">Wikipedia ↗</a>
      <a href="${d.cricinfoUrl}" target="_blank">ESPNcricinfo ↗</a>
      <a href="${d.iplUrl}" target="_blank">IPLT20 ↗</a>
    `;
    if (d.thumbnail) {
      $('playerPhoto').src = d.thumbnail;
      $('playerPhoto').classList.remove('hidden');
      $('playerInitials').classList.add('hidden');
    }
  } catch {
    $('playerBio').textContent = 'Registered IPL Mega Auction player.';
  }
}

function renderRatings() {
  const r = state.ratings;
  if (!r) return;
  const aw = r.awards;
  $('awardsGrid').innerHTML = `
    <div class="award-card"><div class="muted tiny">🏆 AUCTION CHAMPION</div><h3>${aw.champion ? `${aw.champion.teamId} (${aw.champion.overall}/100)` : '-'}</h3></div>
    <div class="award-card"><div class="muted tiny">💰 MOST EXPENSIVE BUY</div><h3>${aw.mostExpensive ? `${aw.mostExpensive.name} — ${fmtLakhs(aw.mostExpensive.price)} (${aw.mostExpensive.teamId})` : '-'}</h3></div>
    <div class="award-card"><div class="muted tiny">💎 BEST VALUE STEAL</div><h3>${aw.bestSteal ? `${aw.bestSteal.name} (OVR ${aw.bestSteal.ovr}) — ${fmtLakhs(aw.bestSteal.price)}` : '-'}</h3></div>
    <div class="award-card"><div class="muted tiny">🎯 STRONGEST BOWLING</div><h3>${aw.bestBowlingTeam ? `${aw.bestBowlingTeam.teamId} (${aw.bestBowlingTeam.score}/100)` : '-'}</h3></div>
  `;

  $('rankingsList').innerHTML = r.rankings.map(t => `
    <div class="rank-card">
      <div class="rank-head">
        <div>
          <h3>#${t.rank} ${t.teamName} (${t.teamId})</h3>
          <p class="muted">${t.ownerName} • ${t.squadCount} Players (OS ${t.overseasCount}) • Spent ${fmtLakhs(t.spentLakhs)} • Left ${fmtLakhs(t.purseLeftLakhs)}</p>
        </div>
        <div class="grade-pill">${t.grade} • ${t.overall}/100</div>
      </div>
      <div class="metrics-grid">
        ${Object.entries({
          'Batting': t.metrics.batting,
          'Bowling': t.metrics.bowling,
          'All-Round': t.metrics.allRound,
          'Balance': t.metrics.balance,
          '2026 Form': t.metrics.formStars,
          'Value': t.metrics.value
        }).map(([k, v]) => `
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;"><span>${k}</span><strong>${v}</strong></div>
            <div class="bar-bg"><div class="bar-fg" style="width:${v}%"></div></div>
          </div>
        `).join('')}
      </div>
      <p class="tiny" style="color:#4ade80"><strong>Strengths:</strong> ${t.strengths.join(' • ')}</p>
      <p class="tiny" style="color:#f87171;margin-top:4px;"><strong>Gaps:</strong> ${t.gaps.join(' • ')}</p>
      <div style="margin-top:10px;"><strong class="tiny muted">AUTO-PICKED BEST PLAYING XI${t.impactSub ? ` (+ Impact Sub: ${t.impactSub.name})` : ''}:</strong></div>
      <div class="xi-grid">
        ${t.bestXI.map(p => `<span class="xi-chip">${p.name} (${p.role}${p.overseas ? ' ✈' : ''}) • ${p.ovr}</span>`).join('')}
      </div>
    </div>
  `).join('');
}

$('btnCopyReport').onclick = () => {
  if (!state?.ratings) return;
  const text = state.ratings.rankings.map(t =>
    `#${t.rank} ${t.teamId} (${t.grade} - ${t.overall}/100) | ${t.squadCount} players | Best XI: ${t.bestXI.map(x => x.name).join(', ')}`
  ).join('\n');
  navigator.clipboard?.writeText(text);
  $('btnCopyReport').textContent = 'Copied!';
  setTimeout(() => ($('btnCopyReport').textContent = '📋 Copy Summary'), 1800);
};

$('btnDownloadReport').onclick = () => {
  if (!state?.ratings) return;
  const blob = new Blob([JSON.stringify(state.ratings, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ipl-auction-ratings-${state.code}.json`;
  a.click();
};

// Squad Modal
function openSquadModal(team) {
  $('squadModalTitle').textContent = `${team.name} (${team.id}) — ${team.squad.length}/25 • Purse ${fmtLakhs(team.purseLakhs)}`;
  $('squadModalBody').innerHTML = team.squad.length === 0
    ? '<p class="muted">No players bought yet.</p>'
    : team.squad.map(p => `
      <div class="reg-row">
        <div><strong>${p.name}</strong> <span class="muted">(${p.role} • ${p.country} • OVR ${p.ovr})</span></div>
        <strong style="color:#f5b921">${fmtLakhs(p.soldPrice)}</strong>
      </div>
    `).join('');
  $('squadModal').classList.remove('hidden');
}
$('closeSquadModal').onclick = () => $('squadModal').classList.add('hidden');

// 333-Player Register Modal
$('btnRegister').onclick = async () => {
  $('registerModal').classList.remove('hidden');
  if (allPlayersCache.length === 0) {
    const r = await fetch('/api/players');
    const d = await r.json();
    allPlayersCache = d.players || [];
  }
  renderRegisterList();
};
$('closeRegisterModal').onclick = () => $('registerModal').classList.add('hidden');
$('regSearch').oninput = renderRegisterList;
$('regSet').onchange = renderRegisterList;
$('regRole').onchange = renderRegisterList;

function renderRegisterList() {
  const q = $('regSearch').value.trim().toLowerCase();
  const s = $('regSet').value;
  const role = $('regRole').value;
  const filtered = allPlayersCache.filter(p => {
    if (s && String(p.set) !== s) return false;
    if (role && p.role !== role) return false;
    if (q && !p.name.toLowerCase().includes(q) && !(p.retainedBy || '').toLowerCase().includes(q) && !p.country.toLowerCase().includes(q)) return false;
    return true;
  });
  $('registerBody').innerHTML = `<p class="muted tiny" style="margin-bottom:8px;">Showing ${filtered.length} of ${allPlayersCache.length} players</p>` +
    filtered.slice(0, 150).map(p => `
      <div class="reg-row">
        <div>
          <strong>${p.name}</strong> <span class="muted">(${p.country} • ${p.role} • Set ${p.set})</span>
          ${p.retainedBy ? `<span class="tag" style="color:#f5b921">Ex-${p.retainedBy}</span>` : ''}
          <div class="tiny muted">IPL 2026: ${p.stats.ipl.season2026}</div>
        </div>
        <div style="text-align:right">
          <div><strong>OVR ${p.ovr}</strong></div>
          <div class="tiny muted">Base ${fmtLakhs(p.basePrice)}</div>
        </div>
      </div>
    `).join('');
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}
