const socket = io({ reconnection: true, reconnectionAttempts: 15, reconnectionDelay: 1000 });

let AUTH_TOKEN = localStorage.getItem('ipl_auth_token') || '';
let CURRENT_USER = null;
let SESSION_ID = '';
let authMode = 'signin';
let pickedXIIds = new Set();

let state = null;
let activeStatsTab = 'ipl';
let activeMobileView = 'stage';
let lastSeenChatCount = 0;
let soundEnabled = true;
let lastBioPlayer = null;
let allPlayersCache = [];

const $ = (id) => document.getElementById(id);

function fmtLakhs(l) {
  if (!l || l <= 0) return '₹0 L';
  if (l >= 100) return `₹${(l / 100).toFixed(2)} Cr`;
  return `₹${l} L`;
}

function showToast(msg, type = 'info') {
  const stack = $('toastStack');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 3200);
}

// Web Audio API Luxury Tones
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
function playTone(freq, dur = 0.11, type = 'sine') {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch {}
}

// Connection Indicator + Auto-Rejoin on Refresh / Reconnect
function tryAutoRejoin() {
  if (!AUTH_TOKEN || !CURRENT_USER) return;
  const urlMatch = window.location.pathname.match(/\/room\/([A-Za-z0-9]{6})/i);
  const savedCode = localStorage.getItem('ipl_auction_room');
  if (urlMatch) {
    const code = urlMatch[1].toUpperCase();
    $('joinCode').value = code;
    if (savedCode === code) {
      socket.emit('room:join', { token: AUTH_TOKEN, code }, (res) => {
        if (res?.ok) {
          state = res.room;
          renderAll();
          if (res.reconnected) showToast(`Reconnected to Room ${code}`, 'ok');
        }
      });
    }
  }
}

socket.on('connect', () => {
  $('connBadge').className = 'conn-pill online';
  $('connText').textContent = 'Connected';
  tryAutoRejoin();
});

socket.on('disconnect', () => {
  $('connBadge').className = 'conn-pill offline';
  $('connText').textContent = 'Reconnecting...';
});

// Rules Modal Helpers
window.openRulesModal = () => $('rulesModal').classList.remove('hidden');
$('btnRules').onclick = () => $('rulesModal').classList.remove('hidden');
$('closeRulesModal').onclick = () => $('rulesModal').classList.add('hidden');

// =========================================================
// AUTHENTICATION FLOW (EMAIL + PASSWORD & GOOGLE SIGN-IN)
// =========================================================
function applyAuthUser(token, user) {
  AUTH_TOKEN = token;
  CURRENT_USER = user;
  SESSION_ID = user.id;
  localStorage.setItem('ipl_auth_token', token);
  $('userPillName').textContent = user.name;
  $('userPill').classList.remove('hidden');
  if ($('createName') && !$('createName').value) $('createName').value = user.name;
  $('viewAuth').classList.add('hidden');
  if (!state) $('viewLanding').classList.remove('hidden');
  tryAutoRejoin();
}

function setAuthMode(mode) {
  authMode = mode;
  $('tabSignIn').classList.toggle('active', mode === 'signin');
  $('tabSignUp').classList.toggle('active', mode === 'signup');
  $('authNameGroup').classList.toggle('hidden', mode !== 'signup');
  $('btnAuthSubmit').textContent = mode === 'signup' ? 'Create Account & Enter' : 'Sign In to Auction';
  $('authError').textContent = '';
}
$('tabSignIn').onclick = () => setAuthMode('signin');
$('tabSignUp').onclick = () => setAuthMode('signup');

$('authForm').onsubmit = async (e) => {
  e.preventDefault();
  $('authError').textContent = '';
  const email = $('authEmail').value.trim();
  const password = $('authPassword').value.trim();
  const name = $('authName').value.trim();
  const endpoint = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
  try {
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const d = await r.json();
    if (!d.ok) {
      $('authError').textContent = d.error || 'Authentication failed';
      return;
    }
    applyAuthUser(d.token, d.user);
    showToast(`Welcome, ${d.user.name}!`, 'ok');
  } catch {
    $('authError').textContent = 'Network error. Please try again.';
  }
};

$('btnSignOut').onclick = () => {
  localStorage.removeItem('ipl_auth_token');
  localStorage.removeItem('ipl_auction_room');
  window.location.href = '/room';
};

// Bootstrap existing session & Google Identity Services
(async function initAuth() {
  if (AUTH_TOKEN) {
    try {
      const r = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${AUTH_TOKEN}` } });
      const d = await r.json();
      if (d.ok && d.user) {
        applyAuthUser(AUTH_TOKEN, d.user);
      } else {
        localStorage.removeItem('ipl_auth_token');
        AUTH_TOKEN = '';
      }
    } catch {}
  }

  try {
    const cfgR = await fetch('/api/auth/config');
    const cfg = await cfgR.json();
    if (cfg.googleClientId) {
      const initGSI = () => {
        if (!window.google?.accounts?.id) return setTimeout(initGSI, 300);
        window.google.accounts.id.initialize({
          client_id: cfg.googleClientId,
          callback: async (response) => {
            try {
              const r = await fetch('/api/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: response.credential })
              });
              const d = await r.json();
              if (!d.ok) { $('authError').textContent = d.error || 'Google Sign-In failed'; return; }
              applyAuthUser(d.token, d.user);
              showToast(`Signed in with Google as ${d.user.name}`, 'ok');
            } catch {
              $('authError').textContent = 'Google Sign-In failed.';
            }
          }
        });
        $('btnGoogleFallback').classList.add('hidden');
        window.google.accounts.id.renderButton($('googleBtnOfficial'), {
          theme: 'outline', size: 'large', width: 320, text: 'continue_with'
        });
      };
      initGSI();
    } else {
      $('btnGoogleFallback').onclick = () => {
        showToast('To activate Google Sign-In, add GOOGLE_CLIENT_ID in Render Environment Variables. Email & Password works right now!', 'info');
      };
    }
  } catch {}
})();

// Create Room
$('btnCreateRoom').onclick = () => {
  const name = $('createName').value.trim() || CURRENT_USER?.name || 'Host';
  const settings = {
    purseCr: Number($('createPurse').value) || 120,
    timerSec: Number($('createTimer').value) || 15,
    minSquad: Number($('createMinSquad').value) || 15,
    poolMode: $('createPool').value,
    aiBots: $('createBots').checked
  };
  socket.emit('room:create', { token: AUTH_TOKEN, name, settings }, (res) => {
    if (!res?.ok) {
      showToast(res?.error || 'Could not create room', 'err');
      return;
    }
    localStorage.setItem('ipl_auction_room', res.code);
    window.history.replaceState({}, '', `/room/${res.code}`);
    state = res.room;
    renderAll();
    showToast(`Room ${res.code} created! Share the invite link.`, 'ok');
  });
};

// Join Room
$('btnJoinRoom').onclick = () => {
  const code = $('joinCode').value.trim().toUpperCase();
  $('landingError').textContent = '';
  if (code.length !== 6) {
    $('landingError').textContent = 'Please enter a valid 6-character room code.';
    return;
  }
  socket.emit('room:join', { token: AUTH_TOKEN, code }, (res) => {
    if (!res?.ok) {
      $('landingError').textContent = res?.error || 'Could not join room';
      return;
    }
    localStorage.setItem('ipl_auction_room', res.code);
    window.history.replaceState({}, '', `/room/${res.code}`);
    state = res.room;
    renderAll();
    showToast(res.reconnected ? `Welcome back! Your franchise was restored.` : `Joined Room ${res.code}! Claim your franchise.`, 'ok');
  });
};

$('btnLogout').onclick = () => {
  if (!confirm('Exit this room? You can rejoin anytime mid-game with the same Room Code.')) return;
  localStorage.removeItem('ipl_auction_room');
  window.location.href = '/room';
};

$('btnCopyLink').onclick = () => {
  if (!state) return;
  const link = `${window.location.origin}/room/${state.code}`;
  navigator.clipboard?.writeText(link);
  showToast('Invite link copied! Send it on WhatsApp or Discord.', 'ok');
};

$('btnSound').onclick = () => {
  soundEnabled = !soundEnabled;
  $('btnSound').textContent = soundEnabled ? '🔊' : '🔇';
};

// Light Luxury (Default) / Dark Stadium Theme Switcher
(function initTheme() {
  const saved = localStorage.getItem('ipl_auction_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  const btn = $('btnTheme');
  if (btn) btn.textContent = saved === 'dark' ? '☀️' : '🌙';
})();

$('btnTheme').onclick = () => {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('ipl_auction_theme', next);
  $('btnTheme').textContent = next === 'dark' ? '☀️' : '🌙';
  showToast(next === 'dark' ? 'Switched to Midnight Stadium theme' : 'Switched to Ivory Pavilion light theme', 'info');
};

// Host Controls
$('btnStartAuction').onclick = () => {
  socket.emit('host:start', {}, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};
$('btnPause').onclick = () => socket.emit('host:togglePause');
$('btnUndoBid').onclick = () => {
  socket.emit('host:undoBid', {}, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};
$('btnSkip').onclick = () => socket.emit('host:skip');
$('btnAccel').onclick = () => socket.emit('host:accelerated');
$('btnFinish').onclick = () => {
  if (confirm('Finish the auction now and generate the 6-Pillar AI Team Ratings?')) {
    socket.emit('host:finish');
  }
};
$('jumpSetSelect').onchange = (e) => {
  if (e.target.value) {
    socket.emit('host:jumpSet', { setNum: Number(e.target.value) });
    e.target.value = '';
  }
};

// Place Bid (with Race-Condition ExpectedBid Guard)
function triggerBid() {
  if (!state || state.status !== 'LIVE' || state.phase !== 'BIDDING') return;
  socket.emit('auction:bid', { expectedBid: state.nextBid }, (res) => {
    if (!res?.ok && res?.reason) {
      showToast(res.reason, 'err');
    }
  });
}
$('btnBid').onclick = triggerBid;

// Desktop Spacebar Shortcut (ignored when typing in inputs)
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    if (state && state.status === 'LIVE' && !$('btnBid').disabled) {
      e.preventDefault();
      triggerBid();
    }
  }
  if (e.code === 'Escape') {
    if (!$('playerDetailModal').classList.contains('hidden')) {
      $('playerDetailModal').classList.add('hidden');
    } else {
      $('rulesModal').classList.add('hidden');
      $('squadModal').classList.add('hidden');
      $('registerModal').classList.add('hidden');
    }
  }
});

// Chat & Quick Reactions
$('chatForm').onsubmit = (e) => {
  e.preventDefault();
  const msg = $('chatInput').value.trim();
  if (!msg) return;
  socket.emit('chat:send', { message: msg });
  $('chatInput').value = '';
};
document.querySelectorAll('.react-btn').forEach(btn => {
  btn.onclick = () => socket.emit('chat:send', { message: btn.dataset.msg });
});
document.querySelectorAll('.emoji-send-btn').forEach(btn => {
  btn.onclick = () => socket.emit('chat:send', { message: btn.dataset.emoji });
});

// Native Mobile Bottom Nav Tabs
function setMobileView(view) {
  activeMobileView = view;
  const arena = $('viewArena');
  if (arena) arena.setAttribute('data-mview', view);
  document.querySelectorAll('.mnav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.mview === view);
  });
  if (view === 'chat') {
    $('mnavChatDot')?.classList.add('hidden');
    if (state?.chat) lastSeenChatCount = state.chat.length;
    setTimeout(() => {
      const cb = $('chatBox');
      if (cb) cb.scrollTop = cb.scrollHeight;
    }, 30);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}
document.querySelectorAll('.mnav-btn').forEach(btn => {
  btn.onclick = () => setMobileView(btn.dataset.mview);
});

// Stats Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeStatsTab = btn.dataset.tab;
    renderStats();
  };
});

// Socket Broadcasts
socket.on('room:update', (room) => {
  state = room;
  renderAll();
});

socket.on('auction:tick', ({ timeLeft }) => {
  if (!state) return;
  state.timeLeft = timeLeft;
  updateTimerUI();
  if (timeLeft <= 3 && timeLeft > 0) playTone(540, 0.08, 'triangle');
});

socket.on('auction:bid', () => playTone(780, 0.09, 'sine'));

socket.on('auction:result', (res) => {
  playTone(res.status === 'SOLD' ? 920 : 240, 0.25, 'square');
  $('gavelStatus').textContent = res.status === 'SOLD' ? '🔨 SOLD!' : '❌ UNSOLD';
  $('gavelPlayer').textContent = res.player.name;
  $('gavelDetail').textContent = res.status === 'SOLD'
    ? `to ${res.teamName} (${res.teamId}) for ${fmtLakhs(res.price)}`
    : 'Moved to Accelerated Round Pool';
  $('gavelOverlay').classList.remove('hidden');
  setTimeout(() => $('gavelOverlay').classList.add('hidden'), 2300);
});

function renderAll() {
  if (!state) return;
  $('roomPill').classList.remove('hidden');
  $('roomCodeText').textContent = state.code;

  const isHost = state.hostSessionId === SESSION_ID;
  $('viewAuth').classList.add('hidden');
  $('viewLanding').classList.add('hidden');
  $('viewLobby').classList.toggle('hidden', state.status !== 'LOBBY');
  const inArena = (state.status === 'LIVE' || state.status === 'PAUSED');
  $('viewArena').classList.toggle('hidden', !inArena);
  $('viewArena').setAttribute('data-mview', activeMobileView);
  $('mobileBottomNav')?.classList.toggle('hidden', !inArena);
  $('viewSelectXI').classList.toggle('hidden', state.status !== 'SELECT_XI');
  $('viewRatings').classList.toggle('hidden', state.status !== 'ENDED');

  if (state.status === 'LOBBY') {
    $('hostLobbyControls').classList.toggle('hidden', !isHost);
    $('lobbyPurse').textContent = `₹${state.settings.purseCr} Cr`;
    $('lobbyTimer').textContent = `${state.settings.timerSec}s`;
    $('lobbySquad').textContent = `${state.settings.minSquad}–${state.settings.maxSquad}`;
    renderLobby();
  } else if (state.status === 'LIVE' || state.status === 'PAUSED') {
    $('hostControlsBar').classList.toggle('hidden', !isHost);
    $('btnPause').textContent = state.status === 'PAUSED' ? '▶ Resume' : '⏸ Pause';
    $('pauseBadge').classList.toggle('hidden', state.status !== 'PAUSED');
    $('unsoldCount').textContent = state.unsoldCount;
    renderArena();
  } else if (state.status === 'SELECT_XI') {
    $('hostXICtrls').classList.toggle('hidden', !isHost);
    renderSelectXI();
  } else if (state.status === 'ENDED') {
    renderRatings();
  }
}

function renderLobby() {
  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const grid = $('franchiseGrid');
  grid.innerHTML = '';
  Object.values(state.teams).forEach(t => {
    const div = document.createElement('div');
    const isMine = t.id === myTeamId;
    const claimed = Boolean(t.ownerSessionId);
    div.className = `team-card ${isMine ? 'mine' : claimed ? 'claimed' : ''}`;
    div.style.setProperty('--team-color', t.accent || t.color);
    div.innerHTML = `
      <span class="team-badge" style="background:${t.color};color:${t.text}">${t.id}</span>
      <h4>${t.name}</h4>
      <p class="muted mono" style="margin-top:6px;">Purse: ${fmtLakhs(t.purseLakhs)}</p>
      <p class="team-claim-status ${isMine ? 'is-mine' : claimed ? 'is-claimed' : 'is-open'}">
        ${isMine ? '✓ Your Franchise' : claimed ? `Claimed by ${escapeHtml(t.ownerName)}` : 'Tap to Claim Franchise'}
      </p>
    `;
    div.onclick = () => {
      socket.emit('team:claim', { teamId: t.id }, (res) => {
        if (!res?.ok && res?.error) showToast(res.error, 'err');
      });
    };
    grid.appendChild(div);
  });
}

function renderArena() {
  const list = $('teamPurseList');
  list.innerHTML = '';
  Object.values(state.teams).forEach(t => {
    const item = document.createElement('div');
    item.className = `purse-item ${state.highestBidder === t.id ? 'leading' : ''}`;
    const pct = Math.min(100, Math.round((t.squad.length / state.settings.maxSquad) * 100));
    item.innerHTML = `
      <div class="purse-top">
        <div>
          <span class="status-dot ${t.online || t.isBot ? 'on' : 'off'}"></span>
          <span class="purse-team-pill" style="background:${t.color};color:${t.text}">${t.id}</span>
          <span class="muted tiny">(${escapeHtml(t.ownerName || 'Open')})</span>
        </div>
        <strong class="mono">${fmtLakhs(t.purseLakhs)}</strong>
      </div>
      <div class="tiny muted" style="display:flex;justify-content:space-between;margin-top:4px;">
        <span>Squad ${t.squad.length}/${state.settings.maxSquad}</span>
        <span>OS ${t.overseasCount}/${state.settings.maxOverseas}</span>
      </div>
      <div class="mini-bar"><div class="mini-bar-fill" style="width:${pct}%"></div></div>
    `;
    item.onclick = () => openSquadModal(t);
    list.appendChild(item);
  });

  const p = state.currentPlayer;
  if (p) {
    $('setBadge').textContent = state.isAccelerated ? '⚡ Accelerated Round' : (state.setNames[p.set] || `Set ${p.set}`);
    $('queueProgress').textContent = `PLAYER ${state.currentIndex + 1} / ${state.totalInQueue}`;
    $('playerName').textContent = p.name;
    $('playerOvr').textContent = p.ovr;
    $('playerForm').textContent = p.form;
    $('playerForm').className = `form-badge ${p.form}`;
    $('playerSub').textContent = `${p.country} ${p.overseas ? '(OS)' : '(IND)'} • ${p.role} • ${p.style} • Base ${fmtLakhs(p.basePrice)}`;

    if (p.retainedBy) {
      $('retainedTag').textContent = `🔓 Ex-${p.retainedBy} Retained (Nov 2026) • Unlocked & Available`;
      $('retainedTag').classList.remove('hidden');
    } else {
      $('retainedTag').classList.add('hidden');
    }

    $('playerTags').innerHTML = (p.tags || []).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
    $('playerInitials').textContent = p.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

    if (lastBioPlayer !== p.name) {
      lastBioPlayer = p.name;
      loadLiveBio(p.name);
    }

    renderStats();

    $('currentBidText').textContent = state.highestBidder ? fmtLakhs(state.currentBid) : fmtLakhs(p.basePrice);
    $('highestBidderText').textContent = state.highestBidder
      ? `${state.highestBidder} • ${state.teams[state.highestBidder].ownerName}`
      : 'Opening Bid';

    // Bid History Tape
    const tape = $('bidTape');
    if (state.bidHistory && state.bidHistory.length > 0) {
      tape.innerHTML = state.bidHistory.slice().reverse().map((b, i) => `
        <span class="tape-chip mono ${i === 0 ? 'latest' : ''}">${b.teamId} ${fmtLakhs(b.amount)}</span>
      `).join('');
    } else {
      tape.innerHTML = '<span class="muted tiny">Awaiting opening paddle raise...</span>';
    }

    const myTeamId = state.participants[SESSION_ID]?.teamId;
    const myTeam = myTeamId ? state.teams[myTeamId] : null;
    const btn = $('btnBid');
    btn.innerHTML = `🔨 PLACE BID — ${fmtLakhs(state.nextBid)} <span class="kbd">SPACE</span>`;
    btn.disabled = !myTeam || state.status !== 'LIVE' || state.phase !== 'BIDDING' || state.highestBidder === myTeamId;

    if (!myTeam) {
      $('bidStatusMsg').textContent = 'Spectator mode — claim an open AI team to bid.';
      $('maxAllowedMsg').textContent = '';
    } else {
      $('bidStatusMsg').textContent = state.highestBidder === myTeamId
        ? `✓ ${myTeamId} holds the highest bid!`
        : `Bidding as ${myTeamId} • Purse: ${fmtLakhs(myTeam.purseLakhs)}`;
      $('maxAllowedMsg').textContent = `Safe Max Bid: ${fmtLakhs(myTeam.maxAllowedBid)}`;
    }
  }

  updateTimerUI();

  // Chat (highlight emoji-only messages nicely)
  const chatBox = $('chatBox');
  chatBox.innerHTML = state.chat.map(c => {
    if (c.system) return `<div class="chat-msg sys">${escapeHtml(c.text)}</div>`;
    const isShortEmoji = /^[\p{Emoji}‍️\s]{1,8}$/u.test(c.text);
    return `<div class="chat-msg ${isShortEmoji ? 'emoji-only' : ''}"><span class="who">[${escapeHtml(c.teamId)}] ${escapeHtml(c.sender)}:</span><span>${escapeHtml(c.text)}</span></div>`;
  }).join('');
  chatBox.scrollTop = chatBox.scrollHeight;
  if (activeMobileView === 'chat') {
    lastSeenChatCount = state.chat.length;
    $('mnavChatDot')?.classList.add('hidden');
  } else if (state.chat.length > lastSeenChatCount) {
    $('mnavChatDot')?.classList.remove('hidden');
  }

  // Lower Broadcast Deck: Latest Buys (Horizontal Scroll)
  const buys = state.latestBuys || [];
  $('latestBuysCount').textContent = `${state.soldCount || 0} SOLD`;
  const buysStrip = $('latestBuysStrip');
  if (buys.length === 0) {
    buysStrip.innerHTML = '<span class="muted tiny">No players sold yet — waiting for the first gavel!</span>';
  } else {
    buysStrip.innerHTML = buys.map(b => {
      const team = state.teams[b.soldTo];
      const bg = team ? team.color : '#334155';
      const fg = team ? team.text : '#fff';
      return `
        <div class="buy-chip clickable" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(b.name)}'))">
          <div class="buy-chip-top">
            <span>${escapeHtml(b.name)}</span>
            <span class="buy-team-tag" style="background:${bg};color:${fg}">${escapeHtml(b.soldTo)}</span>
          </div>
          <div class="buy-chip-sub">
            <span>${b.role} • OVR ${b.ovr}</span>
            <strong class="mono gold">${fmtLakhs(b.soldPrice)}</strong>
          </div>
        </div>
      `;
    }).join('');
  }

  // Lower Broadcast Deck: Upcoming Players in Current Set (Horizontal Scroll)
  const upcoming = state.upcomingInSet || [];
  $('upcomingSetCount').textContent = `${upcoming.length} REMAINING IN SET`;
  const upStrip = $('upcomingSetStrip');
  if (upcoming.length === 0) {
    upStrip.innerHTML = '<span class="muted tiny">Last player of this set is currently on the block!</span>';
  } else {
    upStrip.innerHTML = upcoming.map(u => `
      <div class="upcoming-chip clickable" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(u.name)}'))">
        <div class="upcoming-chip-top">
          <span>${escapeHtml(u.name)}</span>
          <span class="mono gold tiny">OVR ${u.ovr}</span>
        </div>
        <div class="upcoming-chip-sub">
          <span>${u.role} • ${escapeHtml(u.country)}${u.overseas ? ' ✈' : ''}</span>
          <span class="mono">Base ${fmtLakhs(u.basePrice)}</span>
        </div>
      </div>
    `).join('');
  }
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
      <div class="stat-box"><div class="k">IPL 2026</div><div class="v gold" style="font-size:12.5px">${escapeHtml(st.season2026)}</div></div>
      <div class="stat-box"><div class="k">Matches</div><div class="v mono">${st.matches}</div></div>
      <div class="stat-box"><div class="k">Runs</div><div class="v mono">${st.runs}</div></div>
      <div class="stat-box"><div class="k">Avg / SR</div><div class="v mono">${st.avg} / ${st.sr}</div></div>
      <div class="stat-box"><div class="k">Wickets</div><div class="v mono">${st.wkts}</div></div>
      <div class="stat-box"><div class="k">Economy</div><div class="v mono">${st.econ || '—'}</div></div>
    `;
  } else if (activeStatsTab === 'intl') {
    html = `
      <div class="stat-box"><div class="k">T20I Mat</div><div class="v mono">${st.matches}</div></div>
      <div class="stat-box"><div class="k">Runs</div><div class="v mono">${st.runs}</div></div>
      <div class="stat-box"><div class="k">Avg / SR</div><div class="v mono">${st.avg} / ${st.sr}</div></div>
      <div class="stat-box"><div class="k">Wickets</div><div class="v mono">${st.wkts}</div></div>
      <div class="stat-box"><div class="k">Economy</div><div class="v mono">${st.econ || '—'}</div></div>
    `;
  } else {
    html = `
      <div class="stat-box"><div class="k">League</div><div class="v" style="font-size:12.5px">${escapeHtml(st.league)}</div></div>
      <div class="stat-box"><div class="k">Matches</div><div class="v mono">${st.matches}</div></div>
      <div class="stat-box"><div class="k">Runs</div><div class="v mono">${st.runs}</div></div>
      <div class="stat-box"><div class="k">Avg / SR</div><div class="v mono">${st.avg} / ${st.sr}</div></div>
      <div class="stat-box"><div class="k">Wickets</div><div class="v mono">${st.wkts}</div></div>
      <div class="stat-box"><div class="k">Economy</div><div class="v mono">${st.econ || '—'}</div></div>
    `;
  }
  $('statsContent').innerHTML = html;
}

async function loadLiveBio(name) {
  $('playerBio').textContent = 'Fetching live verified profile...';
  $('playerPhoto').classList.add('hidden');
  $('playerInitials').classList.remove('hidden');
  try {
    const r = await fetch(`/api/player-bio?name=${encodeURIComponent(name)}`);
    const d = await r.json();
    if (lastBioPlayer !== name) return;
    $('playerBio').textContent = d.extract.slice(0, 210) + (d.extract.length > 210 ? '...' : '');
    $('playerLinks').innerHTML = `
      <a href="${d.wikiUrl}" target="_blank" rel="noopener">Wikipedia ↗</a>
      <a href="${d.cricinfoUrl}" target="_blank" rel="noopener">ESPNcricinfo ↗</a>
      <a href="${d.iplUrl}" target="_blank" rel="noopener">IPLT20 ↗</a>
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
    <div class="award-card"><div class="muted tiny">🏆 AUCTION CHAMPION</div><h3>${aw.champion ? `${aw.champion.teamId} (${aw.champion.overall}/100)` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">💰 MOST EXPENSIVE BUY</div><h3>${aw.mostExpensive ? `${escapeHtml(aw.mostExpensive.name)} — ${fmtLakhs(aw.mostExpensive.price)} (${aw.mostExpensive.teamId})` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">💎 BEST VALUE STEAL</div><h3>${aw.bestSteal ? `${escapeHtml(aw.bestSteal.name)} (OVR ${aw.bestSteal.ovr}) — ${fmtLakhs(aw.bestSteal.price)}` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">🎯 STRONGEST BOWLING</div><h3>${aw.bestBowlingTeam ? `${aw.bestBowlingTeam.teamId} (${aw.bestBowlingTeam.score}/100)` : '—'}</h3></div>
  `;

  $('rankingsList').innerHTML = r.rankings.map(t => `
    <div class="rank-card ${t.rank === 1 ? 'champ' : ''}">
      <div class="rank-head">
        <div>
          <h3>#${t.rank} ${escapeHtml(t.teamName)} (${t.teamId})</h3>
          <p class="muted">${escapeHtml(t.ownerName)} • ${t.squadCount} Players (BAT ${t.roleSplit.BAT} | WK ${t.roleSplit.WK} | AR ${t.roleSplit.AR} | BOWL ${t.roleSplit.BOWL}) • OS ${t.overseasCount} • Spent ${fmtLakhs(t.spentLakhs)}</p>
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
            <div style="display:flex;justify-content:space-between;font-size:12px;"><span>${k}</span><strong class="mono">${v}</strong></div>
            <div class="bar-bg"><div class="bar-fg" style="width:${v}%"></div></div>
          </div>
        `).join('')}
      </div>
      <p class="tiny text-success"><strong>Strengths:</strong> ${t.strengths.map(escapeHtml).join(' • ')}</p>
      <p class="tiny text-danger" style="margin-top:4px;"><strong>Gaps:</strong> ${t.gaps.map(escapeHtml).join(' • ')}</p>
      <div style="margin-top:12px;"><strong class="tiny muted">AUTO-PICKED BEST PLAYING XI${t.impactSub ? ` (+ Impact Sub: ${escapeHtml(t.impactSub.name)})` : ''}:</strong></div>
      <div class="xi-grid">
        ${t.bestXI.map(p => `<span class="xi-chip">${escapeHtml(p.name)} (${p.role}${p.overseas ? ' ✈' : ''}) • <strong class="mono gold">${p.ovr}</strong></span>`).join('')}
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
  showToast('Standings copied to clipboard!', 'ok');
};

$('btnDownloadReport').onclick = () => {
  if (!state?.ratings) return;
  const blob = new Blob([JSON.stringify(state.ratings, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ipl-auction-ratings-${state.code}.json`;
  a.click();
};

// Squad Inspector Modal
function openSquadModal(team) {
  $('squadModalTitle').textContent = `${team.name} (${team.id})`;
  const bat = team.squad.filter(p => p.role === 'BAT').length;
  const wk = team.squad.filter(p => p.role === 'WK').length;
  const ar = team.squad.filter(p => p.role === 'AR').length;
  const bowl = team.squad.filter(p => p.role === 'BOWL').length;
  $('squadModalMeta').innerHTML = `
    <span>Purse: <strong class="mono gold">${fmtLakhs(team.purseLakhs)}</strong></span>
    <span>Safe Max Bid: <strong class="mono">${fmtLakhs(team.maxAllowedBid)}</strong></span>
    <span>Squad: <strong>${team.squad.length}/${state.settings.maxSquad}</strong></span>
    <span>OS: <strong>${team.overseasCount}/${state.settings.maxOverseas}</strong></span>
    <span>BAT ${bat} • WK ${wk} • AR ${ar} • BOWL ${bowl}</span>
  `;
  $('squadModalBody').innerHTML = team.squad.length === 0
    ? '<p class="muted">No players signed yet.</p>'
    : team.squad.map(p => `
      <div class="reg-row clickable" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(p.name)}'))">
        <div><strong>${escapeHtml(p.name)}</strong> <span class="muted">(${p.role} • ${p.country} • OVR ${p.ovr})</span> <span class="tiny gold">• Tap for full stats</span></div>
        <strong class="mono gold">${fmtLakhs(p.soldPrice)}</strong>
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
  $('registerBody').innerHTML = `<p class="muted tiny" style="margin-bottom:8px;">Showing ${filtered.length} of ${allPlayersCache.length} registered players</p>` +
    filtered.slice(0, 150).map(p => `
      <div class="reg-row clickable" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(p.name)}'))">
        <div>
          <strong>${escapeHtml(p.name)}</strong> <span class="muted">(${p.country} • ${p.role} • Set ${p.set})</span>
          ${p.retainedBy ? `<span class="tag gold">Ex-${p.retainedBy}</span>` : ''}
          <div class="tiny muted">IPL 2026: ${escapeHtml(p.stats.ipl.season2026)} <span class="gold">• Tap for full web stats →</span></div>
        </div>
        <div style="text-align:right">
          <div class="mono gold"><strong>OVR ${p.ovr}</strong></div>
          <div class="tiny muted mono">Base ${fmtLakhs(p.basePrice)}</div>
        </div>
      </div>
    `).join('');
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}


// =========================================================
// PLAYER FULL STATS & LIVE WEB DOSSIER (v3.5)
// =========================================================
const playerFullStatsClientCache = new Map();

$('closePlayerDetailModal').onclick = () => $('playerDetailModal').classList.add('hidden');
$('btnStageFullStats').onclick = () => {
  if (state?.currentPlayer?.name) openPlayerDetail(state.currentPlayer.name);
};

window.openPlayerDetail = async function openPlayerDetail(playerName) {
  const modal = $('playerDetailModal');
  const body = $('pdModalBody');
  $('pdModalTitle').textContent = playerName;
  modal.classList.remove('hidden');

  // Show immediate local preview + live web loading indicator
  const cachedLocal = allPlayersCache.find(p => p.name.toLowerCase() === playerName.toLowerCase())
    || (state?.currentPlayer?.name?.toLowerCase() === playerName.toLowerCase() ? state.currentPlayer : null);

  body.innerHTML = renderPlayerDossierHTML(playerName, cachedLocal, null, null, true);

  try {
    let data = playerFullStatsClientCache.get(playerName);
    if (!data) {
      const r = await fetch(`/api/player-full-stats?name=${encodeURIComponent(playerName)}`);
      data = await r.json();
      playerFullStatsClientCache.set(playerName, data);
    }
    if ($('pdModalTitle').textContent !== playerName) return;
    body.innerHTML = renderPlayerDossierHTML(playerName, data.local || cachedLocal, data.bio, data.webStats, false);
  } catch {
    body.innerHTML = renderPlayerDossierHTML(playerName, cachedLocal, null, null, false);
  }
};

function renderPlayerDossierHTML(name, local, bio, webStats, loading) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const thumb = bio?.thumbnail;
  const ovr = local?.ovr ?? '—';
  const form = local?.form || '';
  const sub = local
    ? `${local.country} ${local.overseas ? '(OS)' : '(IND)'} • ${local.role} • ${local.style} • Base ${fmtLakhs(local.basePrice)}`
    : (webStats ? `${webStats.country || ''} • ${webStats.role || ''}` : 'IPL Mega Auction Player');

  let webSection = '';
  if (loading) {
    webSection = `<div class="pd-loading">🌐 Pulling live career stats from web (Test / ODI / T20I / FC / List A / T20 / IPL)...</div>`;
  } else if (webStats && webStats.columns && webStats.columns.length > 0) {
    const cols = webStats.columns;
    const rows = [
      ['Matches', c => c.matches],
      ['Runs Scored', c => c.runs],
      ['Batting Avg', c => c.batAvg],
      ['100s / 50s', c => c.hundredsFifties],
      ['Top Score', c => c.topScore],
      ['Balls Bowled', c => c.deliveries],
      ['Wickets', c => c.wickets],
      ['Bowling Avg', c => c.bowlAvg],
      ['5 Wkts in Inn', c => c.fivefor],
      ['Best Bowling', c => c.bestBowling],
      ['Catches / St', c => c.catchesStumpings]
    ];
    webSection = `
      <div>
        <div class="pd-section-title">
          <span>🌐 Live Career Statistics (Pulled from Web)</span>
          <span class="pd-web-badge">VERIFIED WIKIPEDIA INFOBOX</span>
        </div>
        ${webStats.batting || webStats.bowling ? `<p class="muted tiny" style="margin-bottom:8px;">${webStats.batting ? `<strong>Bat:</strong> ${escapeHtml(webStats.batting)}` : ''}${webStats.batting && webStats.bowling ? ' &nbsp;•&nbsp; ' : ''}${webStats.bowling ? `<strong>Bowl:</strong> ${escapeHtml(webStats.bowling)}` : ''}</p>` : ''}
        <div class="pd-table-wrap">
          <table class="pd-web-table mono">
            <thead>
              <tr>
                <th>Metric</th>
                ${cols.map(c => `<th>${escapeHtml(c.format)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map(([label, fn]) => `
                <tr>
                  <td>${label}</td>
                  ${cols.map(c => `<td>${escapeHtml(fn(c))}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    webSection = `
      <div class="pd-db-card">
        <h5>🌐 Live Web Career Table</h5>
        <p class="muted tiny">No structured Wikipedia career table found for this emerging player yet. Full auction database stats are shown below, or open ESPNcricinfo / IPLT20 links above.</p>
      </div>
    `;
  }

  let dbSection = '';
  if (local && local.stats) {
    const ipl = local.stats.ipl;
    const intl = local.stats.intl;
    const dom = local.stats.domestic;
    dbSection = `
      <div>
        <div class="pd-section-title"><span>📊 IPL Mega Auction Database Breakdown</span></div>
        <div class="pd-db-grid">
          <div class="pd-db-card">
            <h5>IPL (2026 &amp; Career)</h5>
            <div class="pd-kv"><span>IPL 2026</span><strong class="gold">${escapeHtml(ipl.season2026)}</strong></div>
            <div class="pd-kv"><span>Matches</span><strong class="mono">${ipl.matches}</strong></div>
            <div class="pd-kv"><span>Runs</span><strong class="mono">${ipl.runs}</strong></div>
            <div class="pd-kv"><span>Avg / SR</span><strong class="mono">${ipl.avg} / ${ipl.sr}</strong></div>
            <div class="pd-kv"><span>Wickets / Econ</span><strong class="mono">${ipl.wkts} / ${ipl.econ || '—'}</strong></div>
          </div>
          <div class="pd-db-card">
            <h5>International (T20I)</h5>
            <div class="pd-kv"><span>Matches</span><strong class="mono">${intl.matches}</strong></div>
            <div class="pd-kv"><span>Runs</span><strong class="mono">${intl.runs}</strong></div>
            <div class="pd-kv"><span>Avg / SR</span><strong class="mono">${intl.avg} / ${intl.sr}</strong></div>
            <div class="pd-kv"><span>Wickets</span><strong class="mono">${intl.wkts}</strong></div>
            <div class="pd-kv"><span>Economy</span><strong class="mono">${intl.econ || '—'}</strong></div>
          </div>
          <div class="pd-db-card">
            <h5>Domestic / Global T20</h5>
            <div class="pd-kv"><span>League</span><strong>${escapeHtml(dom.league)}</strong></div>
            <div class="pd-kv"><span>Matches</span><strong class="mono">${dom.matches}</strong></div>
            <div class="pd-kv"><span>Runs</span><strong class="mono">${dom.runs}</strong></div>
            <div class="pd-kv"><span>Avg / SR</span><strong class="mono">${dom.avg} / ${dom.sr}</strong></div>
            <div class="pd-kv"><span>Wickets / Econ</span><strong class="mono">${dom.wkts} / ${dom.econ || '—'}</strong></div>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="pd-hero">
      <div class="pd-avatar">
        ${thumb ? `<img src="${thumb}" alt="${escapeHtml(name)}" />` : `<div class="initials">${initials}</div>`}
        <div class="ovr-shield"><span class="ovr-lbl">OVR</span><span class="ovr-val mono">${ovr}</span></div>
      </div>
      <div class="player-info">
        <div class="name-row">
          <h2 style="font-size:21px;">${escapeHtml(name)}</h2>
          ${form ? `<span class="form-badge ${form}">${form}</span>` : ''}
        </div>
        <div class="player-sub">${escapeHtml(sub)}</div>
        ${local?.retainedBy ? `<div class="retained-tag">🔓 Ex-${local.retainedBy} Retained (Nov 2026) • Available to Buy</div>` : ''}
        ${local?.tags ? `<div class="tag-row">${local.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        <p class="bio-text">${escapeHtml(bio?.extract || (loading ? 'Fetching live web bio...' : 'Registered IPL Mega Auction cricketer.'))}</p>
        <div class="web-links">
          <a href="${bio?.wikiUrl || `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name + ' cricketer')}`}" target="_blank" rel="noopener">Wikipedia ↗</a>
          <a href="${bio?.cricinfoUrl || `https://www.google.com/search?q=${encodeURIComponent(name + ' ESPNcricinfo IPL stats')}`}" target="_blank" rel="noopener">ESPNcricinfo ↗</a>
          <a href="${bio?.iplUrl || `https://www.iplt20.com/search?q=${encodeURIComponent(name)}`}" target="_blank" rel="noopener">IPLT20 ↗</a>
        </div>
      </div>
    </div>
    ${webSection}
    ${dbSection}
  `;
}


// =========================================================
// POST-AUCTION PLAYING XI BUILDER (v4.2)
// =========================================================
$('btnForceRatings').onclick = () => {
  if (confirm('Finalize ratings now? Any team that has not locked in will have their Best XI auto-picked.')) {
    socket.emit('host:finalizeRatings');
  }
};

function renderSelectXI() {
  if (!state) return;
  // Status bar of all active franchises
  const activeTeams = Object.values(state.teams).filter(t => t.squad.length > 0);
  $('xiStatusBar').innerHTML = activeTeams.map(t => `
    <span class="xi-team-pill ${t.xiLocked ? 'locked' : ''}">
      ${t.xiLocked ? '✅' : '⏳'} ${t.id} (${escapeHtml(t.ownerName || 'Bot')})
    </span>
  `).join('');

  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  if (!myTeam || myTeam.squad.length === 0) {
    $('xiBuilderWrap').innerHTML = '<p class="muted">Waiting for franchise managers to lock in their Playing XIs...</p>';
    return;
  }

  $('xiTeamTitle').textContent = `${myTeam.name} (${myTeam.id}) — Choose Your Playing XI`;
  const reqCount = Math.min(11, myTeam.squad.length);

  if (myTeam.xiLocked) {
    $('xiCounters').textContent = `✓ Playing XI Locked In! Waiting for other managers...`;
    $('btnLockXI').disabled = true;
    $('btnLockXI').textContent = '✅ Playing XI Locked In';
  } else {
    const chosenPlayers = myTeam.squad.filter(p => pickedXIIds.has(p.id));
    const ovCount = chosenPlayers.filter(p => p.overseas).length;
    $('xiCounters').textContent = `Selected: ${chosenPlayers.length} / ${reqCount} • Overseas: ${ovCount} / 4`;
    $('btnLockXI').disabled = chosenPlayers.length !== reqCount;
    $('btnLockXI').textContent = `🔒 Lock In Playing XI (${chosenPlayers.length}/${reqCount})`;
  }

  // Render squad cards
  $('xiSquadGrid').innerHTML = myTeam.squad.map(p => {
    const isSel = myTeam.xiLocked
      ? (myTeam.selectedXI || []).some(x => x.id === p.id)
      : pickedXIIds.has(p.id);
    return `
      <div class="xi-pick-card ${isSel ? 'selected' : ''}" data-pid="${p.id}">
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <div class="tiny muted">${p.role} • ${escapeHtml(p.country)}${p.overseas ? ' ✈' : ''}</div>
        </div>
        <div style="text-align:right">
          <div class="mono gold"><strong>OVR ${p.ovr}</strong></div>
          <div class="tiny">${isSel ? '✅ XI' : '+ Add'}</div>
        </div>
      </div>
    `;
  }).join('');

  if (!myTeam.xiLocked) {
    document.querySelectorAll('.xi-pick-card').forEach(card => {
      card.onclick = () => {
        const pid = Number(card.dataset.pid);
        const player = myTeam.squad.find(x => x.id === pid);
        if (!player) return;
        if (pickedXIIds.has(pid)) {
          pickedXIIds.delete(pid);
        } else {
          if (pickedXIIds.size >= reqCount) {
            showToast(`You can only select ${reqCount} players for your Playing XI.`, 'err');
            return;
          }
          const curOv = myTeam.squad.filter(x => pickedXIIds.has(x.id) && x.overseas).length;
          const indAvail = myTeam.squad.filter(x => !x.overseas).length;
          const maxOv = Math.max(4, reqCount - indAvail);
          if (player.overseas && curOv >= maxOv) {
            showToast('Maximum 4 Overseas players allowed in your Playing XI!', 'err');
            return;
          }
          pickedXIIds.add(pid);
        }
        renderSelectXI();
      };
    });
  }

  // Populate Impact Sub dropdown from unselected bench
  const bench = myTeam.squad.filter(p => !pickedXIIds.has(p.id));
  const curImp = $('xiImpactSelect').value;
  $('xiImpactSelect').innerHTML = '<option value="">None / Auto-pick bench</option>' +
    bench.map(p => `<option value="${p.id}" ${String(p.id) === curImp ? 'selected' : ''}>${escapeHtml(p.name)} (${p.role} • OVR ${p.ovr})</option>`).join('');
}

$('btnAutoPickXI').onclick = () => {
  const myTeamId = state?.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  if (!myTeam || myTeam.xiLocked) return;
  pickedXIIds.clear();
  const sorted = [...myTeam.squad].sort((a, b) => b.ovr - a.ovr);
  let ov = 0;
  const tryAdd = (p) => {
    if (pickedXIIds.has(p.id) || pickedXIIds.size >= 11) return;
    if (p.overseas && ov >= 4) return;
    pickedXIIds.add(p.id);
    if (p.overseas) ov++;
  };
  const wk = sorted.find(p => p.role === 'WK');
  if (wk) tryAdd(wk);
  sorted.filter(p => p.role === 'BAT').slice(0, 3).forEach(tryAdd);
  sorted.filter(p => p.role === 'AR').slice(0, 2).forEach(tryAdd);
  sorted.filter(p => p.role === 'BOWL').slice(0, 3).forEach(tryAdd);
  sorted.forEach(tryAdd);
  renderSelectXI();
};

$('btnClearXI').onclick = () => {
  pickedXIIds.clear();
  renderSelectXI();
};

$('btnLockXI').onclick = () => {
  const xiIds = Array.from(pickedXIIds);
  const impactSubId = $('xiImpactSelect').value ? Number($('xiImpactSelect').value) : null;
  socket.emit('team:submitXI', { xiIds, impactSubId }, (res) => {
    if (!res?.ok && res?.error) {
      showToast(res.error, 'err');
      return;
    }
    showToast('Playing XI locked in!', 'ok');
  });
};
