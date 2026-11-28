const socket = io({ reconnection: true, reconnectionAttempts: 15, reconnectionDelay: 1000 });

let AUTH_TOKEN = localStorage.getItem('ipl_auth_token') || '';
let CURRENT_USER = null;
let SESSION_ID = '';
let authMode = 'signin';
let pickedXIIds = new Set();
let pickedImpactIds = new Set();
let xiPickMode = 'xi';

let state = null;
let activeStatsTab = 'ipl';
let activeRatingSort = 'playing12';
let activeMobileView = 'stage';
let lastSeenChatCount = 0;
let soundEnabled = true;
let lastBioPlayer = null;
let lastBuysRenderKey = '';
let lastUpcomingRenderKey = '';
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
    minSquad: Number($('createMinSquad').value) || 18,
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

const SVG_MOON = '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
const SVG_SUN = '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const SVG_VOL_ON = '<svg class="ico" viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const SVG_VOL_OFF = '<svg class="ico" viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

$('btnSound').onclick = () => {
  soundEnabled = !soundEnabled;
  $('btnSound').innerHTML = soundEnabled ? SVG_VOL_ON : SVG_VOL_OFF;
};

// Studio Light (Default) / Broadcast Dark Theme Switcher
(function initTheme() {
  const saved = localStorage.getItem('ipl_auction_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  const btn = $('btnTheme');
  if (btn) btn.innerHTML = saved === 'dark' ? SVG_SUN : SVG_MOON;
})();

$('btnTheme').onclick = () => {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('ipl_auction_theme', next);
  $('btnTheme').innerHTML = next === 'dark' ? SVG_SUN : SVG_MOON;
  showToast(next === 'dark' ? 'Switched to Broadcast Dark theme' : 'Switched to Studio Light theme', 'info');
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
  if (confirm('Finish the auction and move to Playing XII selection? (All teams must have at least 18 players.)')) {
    socket.emit('host:finish', {}, (res) => {
      if (!res?.ok && res?.error) {
        showToast(res.error, 'err');
      }
    });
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
  if (e.code === 'KeyM' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    if (voiceActive) {
      e.preventDefault();
      toggleVoiceMute();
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

// Rating Leaderboard Switcher (Playing XII vs Full Squad vs Combined)
document.querySelectorAll('.rsort-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.rsort-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeRatingSort = btn.dataset.rsort;
    renderRatings();
  };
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
  $('gavelStatus').textContent = res.status === 'SOLD' ? 'SOLD' : 'UNSOLD';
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
  $('voiceBar')?.classList.remove('hidden');
  $('roomCodeText').textContent = state.code;

  const isHost = state.hostSessionId === SESSION_ID;
  $('viewAuth').classList.add('hidden');
  $('viewLanding').classList.add('hidden');
  $('viewLobby').classList.toggle('hidden', state.status !== 'LOBBY');
  const inArena = (state.status === 'LIVE' || state.status === 'PAUSED');
  $('viewArena').classList.toggle('hidden', !inArena);
  $('viewArena').setAttribute('data-mview', activeMobileView);
  $('mobileBottomNav')?.classList.toggle('hidden', !inArena);
  $('viewTrades').classList.toggle('hidden', state.status !== 'TRADE_WINDOW');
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
    $('btnPause').textContent = state.status === 'PAUSED' ? 'Resume' : 'Pause';
    $('pauseBadge').classList.toggle('hidden', state.status !== 'PAUSED');
    $('unsoldCount').textContent = state.unsoldCount;
    renderArena();
  } else if (state.status === 'TRADE_WINDOW') {
    $('hostTradeCtrls').classList.toggle('hidden', !isHost);
    renderTradeWindow();
  } else if (state.status === 'SELECT_XI') {
    $('hostXICtrls').classList.toggle('hidden', !isHost);
    renderSelectXI();
  } else if (state.status === 'ENDED') {
    renderRatings();
  }
  if (state.voicePeers) renderVoiceRoster(state.voicePeers);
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
        <span class="${t.squad.length >= (state.settings.minSquad || 18) ? 'text-success' : ''}">Squad ${t.squad.length}/${state.settings.maxSquad} ${t.squad.length >= (state.settings.minSquad || 18) ? '✓' : `(min ${state.settings.minSquad || 18})`}</span>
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
      $('retainedTag').textContent = `Ex-${p.retainedBy} Retained (Nov 2026) · Unlocked`;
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

    renderScoutBrief(p);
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
    const exceedsSafeMax = myTeam && state.nextBid > myTeam.maxAllowedBid;
    const overLimit = myTeam && p.overseas && myTeam.overseasCount >= state.settings.maxOverseas;
    const squadFull = myTeam && myTeam.squad.length >= state.settings.maxSquad;

    btn.innerHTML = exceedsSafeMax
      ? `RESERVE GUARD LOCKED (Safe Max ${fmtLakhs(myTeam.maxAllowedBid)})`
      : `PLACE BID — ${fmtLakhs(state.nextBid)} <span class="kbd">SPACE</span>`;
    btn.disabled = !myTeam || state.status !== 'LIVE' || state.phase !== 'BIDDING' || state.highestBidder === myTeamId || exceedsSafeMax || overLimit || squadFull;

    if (!myTeam) {
      $('bidStatusMsg').textContent = 'Spectator mode — claim an open AI team to bid.';
      $('maxAllowedMsg').textContent = '';
    } else {
      $('bidStatusMsg').textContent = state.highestBidder === myTeamId
        ? `✓ ${myTeamId} holds the highest bid!`
        : exceedsSafeMax
        ? `Reserve Guard active: ₹${(myTeam.reservedLakhs/100).toFixed(2)} Cr locked for ${Math.max(0, myTeam.slotsToMin - 1)} remaining min-18 slots`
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

  // Lower Broadcast Deck: Latest Buys (Continuous Auto-Scrolling Ticker)
  const buys = state.latestBuys || [];
  $('latestBuysCount').textContent = `${state.soldCount || 0} SOLD`;
  const buysKey = buys.map(b => `${b.id}:${b.soldTo}:${b.soldPrice}`).join('|');

  if (buysKey !== lastBuysRenderKey) {
    lastBuysRenderKey = buysKey;
    const buysStrip = $('latestBuysStrip');
    if (buys.length === 0) {
      buysStrip.innerHTML = '<span class="muted tiny">No players sold yet — waiting for the first gavel!</span>';
    } else {
      const baseCards = buys.map(b => {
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
      // Ensure track is always wide enough for a seamless -50% infinite loop
      const repeatUnit = buys.length < 4 ? baseCards.repeat(Math.ceil(6 / buys.length)) : baseCards;
      const dur = Math.max(18, (buys.length < 4 ? 6 : buys.length) * 3.6);
      buysStrip.innerHTML = `<div class="ticker-marquee-track scrolling" style="animation-duration:${dur}s">${repeatUnit}${repeatUnit}</div>`;
    }

  }

  // Lower Broadcast Deck: Upcoming Players in Current Set (Continuous Auto-Scrolling Ticker)
  const upcoming = state.upcomingInSet || [];
  $('upcomingSetCount').textContent = `${upcoming.length} REMAINING IN SET`;
  const upKey = upcoming.map(u => u.id).join('|');

  if (upKey !== lastUpcomingRenderKey) {
    lastUpcomingRenderKey = upKey;
    const upStrip = $('upcomingSetStrip');
    if (upcoming.length === 0) {
      upStrip.innerHTML = '<span class="muted tiny">Last player of this set is currently on the block!</span>';
    } else {
      const upCards = upcoming.map(u => `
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
      const repeatUp = upcoming.length < 4 ? upCards.repeat(Math.ceil(6 / upcoming.length)) : upCards;
      const durUp = Math.max(20, (upcoming.length < 4 ? 6 : upcoming.length) * 3.4);
      upStrip.innerHTML = `<div class="ticker-marquee-track scrolling" style="animation-duration:${durUp}s">${repeatUp}${repeatUp}</div>`;
    }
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
    <div class="award-card"><div class="muted tiny">#1 PLAYING XII RATING</div><h3>${aw.bestPlaying12Team ? `${aw.bestPlaying12Team.teamId} (${aw.bestPlaying12Team.score}/100)` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">#1 FULL SQUAD RATING</div><h3>${aw.bestBenchTeam ? `${aw.bestBenchTeam.teamId} (${aw.bestBenchTeam.score}/100)` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">COMBINED CHAMPION</div><h3>${aw.champion ? `${aw.champion.teamId} (${aw.champion.overall}/100)` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">MOST EXPENSIVE BUY</div><h3>${aw.mostExpensive ? `${escapeHtml(aw.mostExpensive.name)} — ${fmtLakhs(aw.mostExpensive.price)} (${aw.mostExpensive.teamId})` : '—'}</h3></div>
  `;

  const list = [...r.rankings];
  if (activeRatingSort === 'playing12') list.sort((a, b) => b.playing12Rating - a.playing12Rating);
  else if (activeRatingSort === 'squad') list.sort((a, b) => b.squadDepthRating - a.squadDepthRating);
  else list.sort((a, b) => b.overall - a.overall);

  $('rankingsList').innerHTML = list.map((t, idx) => {
    const bc = t.backupChecklist || {};
    const displayRank = idx + 1;
    const minReq = t.minSquadRequired || 18;
    return `
    <div class="rank-card ${displayRank === 1 ? 'champ' : ''}">
      <div class="rank-head">
        <div>
          <h3>#${displayRank} ${escapeHtml(t.teamName)} (${t.teamId})</h3>
          <p class="muted">${escapeHtml(t.ownerName)} • ${t.squadCount}/25 Players (BAT ${t.roleSplit.BAT} | WK ${t.roleSplit.WK} | AR ${t.roleSplit.AR} | BOWL ${t.roleSplit.BOWL}) • OS ${t.overseasCount}/8 • Spent ${fmtLakhs(t.spentLakhs)}</p>
        </div>
        <div class="dual-rating-boxes">
          <div class="rating-box ${activeRatingSort === 'playing12' ? 'primary' : ''}">
            <span class="rbox-lbl">PLAYING XII RATING</span>
            <div class="rbox-val"><strong class="mono">${t.playing12Rating}/100</strong> <span class="rbox-grade">${t.playing12Grade}</span></div>
            <small class="tiny muted">Rank #${t.playing12Rank}</small>
          </div>
          <div class="rating-box ${activeRatingSort === 'squad' ? 'primary' : ''}">
            <span class="rbox-lbl">FULL SQUAD RATING</span>
            <div class="rbox-val"><strong class="mono">${t.squadDepthRating}/100</strong> <span class="rbox-grade">${t.squadGrade}</span></div>
            <small class="tiny muted">Rank #${t.squadRank}</small>
          </div>
        </div>
      </div>

      <div class="metrics-grid">
        ${Object.entries({
          'XII Batting': t.metrics.batting,
          'XII Bowling': t.metrics.bowling,
          'XII All-Round': t.metrics.allRound,
          'XII Balance': t.metrics.balance,
          '2026 Form': t.metrics.formStars,
          'Backup Cover': t.metrics.backupCoverage,
          'Bench Quality': t.metrics.benchQuality,
          'Purse Value': t.metrics.value
        }).map(([k, v]) => `
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;"><span>${k}</span><strong class="mono">${v}</strong></div>
            <div class="bar-bg"><div class="bar-fg" style="width:${v}%"></div></div>
          </div>
        `).join('')}
      </div>

      <div class="backup-check-row">
        <span class="bcheck ${t.meetsMinSquad ? 'ok' : 'miss'}">${t.meetsMinSquad ? `✅ ${t.squadCount}/${minReq}+ Squad Min Met` : `⚠️ Under ${minReq}-Player Min (${t.squadCount}/${minReq})`}</span>
        <span class="bcheck ${bc.backupWK ? 'ok' : 'miss'}">${bc.backupWK ? '✅' : '⚠️'} Backup WK</span>
        <span class="bcheck ${bc.backupBat ? 'ok' : 'miss'}">${bc.backupBat ? '✅' : '⚠️'} Backup Batter</span>
        <span class="bcheck ${bc.backupAR ? 'ok' : 'miss'}">${bc.backupAR ? '✅' : '⚠️'} Backup AR</span>
        <span class="bcheck ${bc.backupBowl ? 'ok' : 'miss'}">${bc.backupBowl ? '✅' : '⚠️'} 2+ Backup Bowlers</span>
        <span class="bcheck ${bc.backupOS ? 'ok' : 'miss'}">${bc.backupOS ? '✅' : '⚠️'} Overseas Cover</span>
      </div>

      <p class="tiny text-success" style="margin-top:8px;"><strong>Strengths:</strong> ${t.strengths.map(escapeHtml).join(' • ')}</p>
      <p class="tiny text-danger" style="margin-top:4px;"><strong>Gaps:</strong> ${t.gaps.map(escapeHtml).join(' • ')}</p>

      <div style="margin-top:12px;"><strong class="tiny muted">STARTING XI (${t.bestXI.length}) + ⚡ IMPACT PLAYERS (${(t.impactSubs || []).length}):</strong></div>
      <div class="xi-grid">
        ${t.bestXI.map(p => `<span class="xi-chip">${escapeHtml(p.name)} (${p.role}${p.overseas ? ' ✈' : ''}) • <strong class="mono gold">${p.ovr}</strong></span>`).join('')}
        ${(t.impactSubs && t.impactSubs.length ? t.impactSubs : (t.impactSub ? [t.impactSub] : [])).map(p => `<span class="xi-chip impact-chip">⚡ ${escapeHtml(p.name)} (${p.role}${p.overseas ? ' ✈' : ''}) • <strong class="mono">${p.ovr}</strong></span>`).join('')}
      </div>

      ${t.bench && t.bench.length ? `
        <div style="margin-top:10px;"><strong class="tiny muted">BENCH &amp; BACKUPS (${t.bench.length}):</strong></div>
        <div class="xi-grid">
          ${t.bench.map(p => `<span class="xi-chip">${escapeHtml(p.name)} (${p.role}${p.overseas ? ' ✈' : ''}) • <strong class="mono">${p.ovr}</strong></span>`).join('')}
        </div>
      ` : ''}
    </div>
  `;
  }).join('');
}

$('btnCopyReport').onclick = () => {
  if (!state?.ratings) return;
  const text = state.ratings.rankings.map(t =>
    `#${t.rank} ${t.teamId} | Playing XII: ${t.playing12Rating}/100 (${t.playing12Grade}) | Full Squad: ${t.squadDepthRating}/100 (${t.squadGrade}) | ${t.squadCount}/25 players`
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
    webSection = `<div class="pd-loading">Pulling live career stats from web (Test / ODI / T20I / FC / List A / T20 / IPL)...</div>`;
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
          <span>Live Career Statistics (Pulled from Web)</span>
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
        <div class="pd-section-title"><span>IPL Mega Auction Database Breakdown</span></div>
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
// POST-AUCTION STARTING XI (11) + 4 IMPACT PLAYERS BUILDER (v4.7)
// =========================================================
$('btnForceRatings').onclick = () => {
  if (confirm('Finalize ratings now? Any team that has not locked in will have their Starting XI + 4 Impact Players auto-picked.')) {
    socket.emit('host:finalizeRatings');
  }
};

$('modePickXI').onclick = () => {
  xiPickMode = 'xi';
  $('modePickXI').classList.add('active');
  $('modePickImpact').classList.remove('active');
};
$('modePickImpact').onclick = () => {
  xiPickMode = 'impact';
  $('modePickImpact').classList.add('active');
  $('modePickXI').classList.remove('active');
};

function renderSelectXI() {
  if (!state) return;
  const activeTeams = Object.values(state.teams).filter(t => t.squad.length > 0);
  $('xiStatusBar').innerHTML = activeTeams.map(t => `
    <span class="xi-team-pill ${t.xiLocked ? 'locked' : ''}">
      ${t.xiLocked ? '✅' : '⏳'} ${t.id} (${escapeHtml(t.ownerName || 'Bot')})
    </span>
  `).join('');

  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  if (!myTeam || myTeam.squad.length === 0) {
    $('xiBuilderWrap').innerHTML = '<p class="muted">Waiting for franchise managers to lock in their Starting XI + 4 Impact Players...</p>';
    return;
  }

  $('xiTeamTitle').textContent = `${myTeam.name} (${myTeam.id}) — Match Sheet (11 + 4 Impact)`;
  const reqXI = Math.min(11, myTeam.squad.length);
  const reqImp = Math.min(4, Math.max(0, myTeam.squad.length - reqXI));

  if (myTeam.xiLocked) {
    $('xiCounters').textContent = `✓ Match Sheet Locked In! Waiting for other managers...`;
    $('btnLockXI').disabled = true;
    $('btnLockXI').textContent = 'Starting XI + 4 Impact Locked In';
  } else {
    const chosenXI = myTeam.squad.filter(p => pickedXIIds.has(p.id));
    const chosenImp = myTeam.squad.filter(p => pickedImpactIds.has(p.id));
    const ovInXI = chosenXI.filter(p => p.overseas).length;
    $('xiCounters').textContent = `Starting XI: ${chosenXI.length}/${reqXI} • Impact Players: ${chosenImp.length}/${reqImp} • Overseas in XI: ${ovInXI}/4`;
    $('modePickXI').textContent = `1. Starting XI (${chosenXI.length}/${reqXI})`;
    $('modePickImpact').textContent = `2. Impact Players (${chosenImp.length}/${reqImp})`;
    const ready = chosenXI.length === reqXI && chosenImp.length === reqImp;
    $('btnLockXI').disabled = !ready;
    $('btnLockXI').textContent = ready
      ? 'Lock In 11 Starters + 4 Impact Players'
      : `Select ${reqXI - chosenXI.length} more Starters & ${reqImp - chosenImp.length} more Impact`;
  }

  $('xiSquadGrid').innerHTML = myTeam.squad.map(p => {
    const isXI = myTeam.xiLocked
      ? (myTeam.selectedXI || []).some(x => x.id === p.id)
      : pickedXIIds.has(p.id);
    const isImp = myTeam.xiLocked
      ? (myTeam.selectedImpactSubs || []).some(x => x.id === p.id)
      : pickedImpactIds.has(p.id);
    const cls = isXI ? 'selected' : isImp ? 'impact-selected' : '';
    const badge = isXI ? 'XI' : isImp ? 'IMPACT' : '+ Add';
    return `
      <div class="xi-pick-card ${cls}" data-pid="${p.id}">
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <div class="tiny muted">${p.role} • ${escapeHtml(p.country)}${p.overseas ? ' ✈' : ''}</div>
        </div>
        <div style="text-align:right">
          <div class="mono gold"><strong>OVR ${p.ovr}</strong></div>
          <div class="tiny">${badge}</div>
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

        if (xiPickMode === 'xi') {
          if (pickedXIIds.has(pid)) {
            pickedXIIds.delete(pid);
          } else {
            if (pickedImpactIds.has(pid)) pickedImpactIds.delete(pid);
            if (pickedXIIds.size >= reqXI) {
              showToast(`Starting XI is full (${reqXI}/11). Switch to tab 2 to pick your 4 Impact Players!`, 'info');
              return;
            }
            const curOv = myTeam.squad.filter(x => pickedXIIds.has(x.id) && x.overseas).length;
            const indAvail = myTeam.squad.filter(x => !x.overseas).length;
            const maxOv = Math.max(4, reqXI - indAvail);
            if (player.overseas && curOv >= maxOv) {
              showToast('Maximum 4 Overseas players allowed in your Starting XI!', 'err');
              return;
            }
            pickedXIIds.add(pid);
            if (pickedXIIds.size === reqXI) {
              xiPickMode = 'impact';
              $('modePickImpact').classList.add('active');
              $('modePickXI').classList.remove('active');
              showToast('Starting XI complete! Now pick your 4 ⚡ Impact Players.', 'ok');
            }
          }
        } else {
          if (pickedImpactIds.has(pid)) {
            pickedImpactIds.delete(pid);
          } else {
            if (pickedXIIds.has(pid)) {
              showToast('Already in Starting XI — switch to tab 1 to remove from XI first.', 'err');
              return;
            }
            if (pickedImpactIds.size >= reqImp) {
              showToast(`You can only select ${reqImp} Impact Players.`, 'err');
              return;
            }
            const ovInXI = myTeam.squad.filter(x => pickedXIIds.has(x.id) && x.overseas).length;
            if (player.overseas && ovInXI >= 4) {
              showToast('IPL Rule: Starting XI already has 4 Overseas players, so Impact Players must be Indian.', 'err');
              return;
            }
            pickedImpactIds.add(pid);
          }
        }
        renderSelectXI();
      };
    });
  }
}

$('btnAutoPickXI').onclick = () => {
  const myTeamId = state?.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  if (!myTeam || myTeam.xiLocked) return;
  pickedXIIds.clear();
  pickedImpactIds.clear();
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

  // Auto-pick 4 Impact Players obeying the 4-OS rule
  for (const p of sorted) {
    if (pickedImpactIds.size >= 4) break;
    if (pickedXIIds.has(p.id)) continue;
    if (p.overseas && ov >= 4) continue;
    pickedImpactIds.add(p.id);
  }
  renderSelectXI();
};

$('btnClearXI').onclick = () => {
  pickedXIIds.clear();
  pickedImpactIds.clear();
  xiPickMode = 'xi';
  $('modePickXI').classList.add('active');
  $('modePickImpact').classList.remove('active');
  renderSelectXI();
};

$('btnLockXI').onclick = () => {
  socket.emit('team:submitXI', {
    xiIds: Array.from(pickedXIIds),
    impactSubIds: Array.from(pickedImpactIds)
  }, (res) => {
    if (!res?.ok && res?.error) {
      showToast(res.error, 'err');
      return;
    }
    showToast('Starting XI + 4 Impact Players locked in!', 'ok');
  });
};


// =========================================================
// LIVE AUCTION TABLE BRIEF SCOUT RATING (v4.5)
// =========================================================
function renderScoutBrief(p) {
  if (!p) return;
  let tier = 'B • SQUAD DEPTH';
  let valRange = '₹30L – ₹1.5 Cr';
  if (p.ovr >= 94) { tier = 'S-TIER • FRANCHISE ICON'; valRange = '₹14.0 – ₹20.0 Cr'; }
  else if (p.ovr >= 91) { tier = 'A+ • MARQUEE MATCH-WINNER'; valRange = '₹10.0 – ₹15.0 Cr'; }
  else if (p.ovr >= 88) { tier = 'A • CORE STARTER'; valRange = '₹6.5 – ₹11.0 Cr'; }
  else if (p.ovr >= 85) { tier = 'B+ • HIGH-IMPACT PICK'; valRange = '₹3.5 – ₹7.0 Cr'; }
  else if (p.ovr >= 82) { tier = 'B • SMART VALUE / BACKUP'; valRange = '₹1.5 – ₹4.0 Cr'; }

  const roleDesc = p.role === 'WK' ? 'wicketkeeper-batter' : p.role === 'AR' ? 'all-rounder' : p.role === 'BOWL' ? 'bowler' : 'batter';
  const formText = p.form === 'HOT' ? 'in red-hot 2026 form' : p.form === 'RISING' ? 'rising fast' : 'proven and reliable';
  const s26 = p.stats?.ipl?.season2026 ? ` (${p.stats.ipl.season2026})` : '';
  const topTag = (p.tags && p.tags.length) ? ` Known for: ${p.tags.slice(0, 2).join(', ')}.` : '';

  $('scoutTierPill').textContent = `${tier} · ${p.ovr}/100`;
  $('scoutFairVal').textContent = `Est. Value: ${valRange}`;
  $('scoutVerdictText').textContent = `${p.overseas ? 'Overseas' : 'Indian'} ${roleDesc} ${formText}${s26}.${topTag}`;
}


// =========================================================
// POST-AUCTION TRADE WINDOW UI (v4.6)
// =========================================================
$('btnCloseTrades').onclick = () => {
  if (confirm('Close the Trade Window and move all managers to Playing XII selection?')) {
    socket.emit('host:closeTrades');
  }
};

function renderTradeWindow() {
  if (!state) return;
  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;

  $('tradeMyPurseInfo').textContent = myTeam
    ? `Bidding as ${myTeam.id} • Remaining Purse: ${fmtLakhs(myTeam.purseLakhs)} • Squad: ${myTeam.squad.length}/25 (OS ${myTeam.overseasCount}/8)`
    : 'Spectator mode — viewing live franchise trades.';

  // Populate Target Franchise dropdown
  const otherTeams = Object.values(state.teams).filter(t => t.id !== myTeamId && t.squad.length > 0);
  const targetSel = $('tradeTargetTeam');
  const prevTarget = targetSel.value;
  targetSel.innerHTML = otherTeams.map(t => `<option value="${t.id}" ${t.id === prevTarget ? 'selected' : ''}>${t.id} — ${t.name} (${t.squad.length} players, ${fmtLakhs(t.purseLakhs)})</option>`).join('');

  populateTradePlayers();

  // Render trade feed
  const feed = $('tradeFeedList');
  const trades = (state.trades || []).slice().reverse();
  if (trades.length === 0) {
    feed.innerHTML = '<p class="muted tiny">No trade offers yet. Propose a player swap or cash deal on the left!</p>';
  } else {
    feed.innerHTML = trades.map(tr => {
      const isIncoming = tr.status === 'PENDING' && tr.toTeam === myTeamId;
      const isOutgoing = tr.status === 'PENDING' && tr.fromTeam === myTeamId;
      const offerText = tr.offerPlayerName
        ? `<strong>${escapeHtml(tr.offerPlayerName)}</strong>${tr.cashLakhs > 0 ? ` + <strong class="mono gold">${fmtLakhs(tr.cashLakhs)}</strong>` : ''}`
        : `<strong class="mono gold">${fmtLakhs(tr.cashLakhs)}</strong> (All-Cash)`;
      return `
        <div class="trade-item ${tr.status.toLowerCase()}">
          <div class="trade-item-top">
            <span>${tr.fromTeam} ⇄ ${tr.toTeam}</span>
            <span class="tag">${tr.status}</span>
          </div>
          <div class="trade-item-body">
            ${tr.fromTeam} offers ${offerText} for ${tr.toTeam}'s <strong>${escapeHtml(tr.requestPlayerName || 'Player')}</strong>
          </div>
          ${isIncoming ? `
            <div class="trade-item-actions">
              <button class="btn btn-gold btn-xs" onclick="respondTrade('${tr.id}', true)">Accept Trade</button>
              <button class="btn btn-danger btn-xs" onclick="respondTrade('${tr.id}', false)">Decline</button>
            </div>
          ` : ''}
          ${isOutgoing ? `
            <div class="trade-item-actions">
              <button class="btn btn-ghost btn-xs" onclick="respondTrade('${tr.id}', false)">Cancel Offer</button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }
}

function populateTradePlayers() {
  if (!state) return;
  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  const targetTeam = state.teams[$('tradeTargetTeam').value];

  const reqSel = $('tradeRequestPlayer');
  const prevReq = reqSel.value;
  reqSel.innerHTML = targetTeam
    ? targetTeam.squad.map(p => `<option value="${p.id}" ${String(p.id) === prevReq ? 'selected' : ''}>${escapeHtml(p.name)} (${p.role}${p.overseas ? ' ✈' : ''} • OVR ${p.ovr} • Bought ${fmtLakhs(p.soldPrice)})</option>`).join('')
    : '<option value="">No players</option>';

  const offSel = $('tradeOfferPlayer');
  const prevOff = offSel.value;
  offSel.innerHTML = '<option value="">None (All-Cash Trade using remaining purse)</option>' +
    (myTeam ? myTeam.squad.map(p => `<option value="${p.id}" ${String(p.id) === prevOff ? 'selected' : ''}>${escapeHtml(p.name)} (${p.role}${p.overseas ? ' ✈' : ''} • OVR ${p.ovr})</option>`).join('') : '');
}

$('tradeTargetTeam').onchange = populateTradePlayers;

$('btnProposeTrade').onclick = () => {
  const toTeamId = $('tradeTargetTeam').value;
  const requestPlayerId = $('tradeRequestPlayer').value ? Number($('tradeRequestPlayer').value) : null;
  const offerPlayerId = $('tradeOfferPlayer').value ? Number($('tradeOfferPlayer').value) : null;
  const cashLakhs = Number($('tradeCashLakhs').value) || 0;
  socket.emit('trade:propose', { toTeamId, offerPlayerId, requestPlayerId, cashLakhs }, (res) => {
    if (!res?.ok) {
      showToast(res?.error || 'Trade could not be sent', 'err');
      return;
    }
    showToast(res.autoAccepted ? `🤝 Trade ACCEPTED by ${toTeamId} (AI)!` : `📩 Trade offer sent to ${toTeamId}!`, 'ok');
    $('tradeCashLakhs').value = '0';
  });
};

window.respondTrade = (tradeId, accept) => {
  socket.emit('trade:respond', { tradeId, accept }, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};


// ============================================================================
// WEBRTC PEER-TO-PEER VOICE CHAT ENGINE (v5.1)
// ============================================================================
let voiceActive = false;
let voiceMuted = false;
let voiceDeafened = false;
let localVoiceStream = null;
let voiceIceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' }
];
const voicePCs = new Map();        // peerSocketId -> RTCPeerConnection
const voiceAudios = new Map();     // peerSocketId -> HTMLAudioElement
const voiceAnalysers = new Map();  // socketId -> { analyser, data }
let voiceRosterData = [];
let voiceSpeakTimer = null;
let voiceAudioCtx = null;

const SVG_MIC_ON = '<svg class="ico" viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
const SVG_MIC_OFF = '<svg class="ico" viewBox="0 0 24 24"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
const SVG_HEAD_ON = '<svg class="ico" viewBox="0 0 24 24"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>';

// Load ICE / STUN / TURN config from server
fetch('/api/voice/config').then(r => r.json()).then(cfg => {
  if (cfg?.iceServers?.length) voiceIceServers = cfg.iceServers;
}).catch(() => {});

function attachAnalyser(id, stream) {
  try {
    if (!voiceAudioCtx) voiceAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (voiceAudioCtx.state === 'suspended') voiceAudioCtx.resume();
    const src = voiceAudioCtx.createMediaStreamSource(stream);
    const analyser = voiceAudioCtx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    voiceAnalysers.set(id, { analyser, data: new Uint8Array(analyser.frequencyBinCount) });
  } catch {}
}

function startSpeakingMonitor() {
  if (voiceSpeakTimer) clearInterval(voiceSpeakTimer);
  voiceSpeakTimer = setInterval(() => {
    voiceAnalysers.forEach((entry, id) => {
      const pill = document.querySelector(`.voice-peer-pill[data-vsid="${id}"]`);
      if (!pill) return;
      if (id === socket.id && voiceMuted) {
        pill.classList.remove('speaking');
        return;
      }
      entry.analyser.getByteFrequencyData(entry.data);
      let sum = 0;
      for (let i = 0; i < entry.data.length; i++) sum += entry.data[i];
      const avg = sum / entry.data.length;
      pill.classList.toggle('speaking', avg > 16);
    });
  }, 160);
}

function createVoicePeerConnection(peerSocketId, isInitiator) {
  if (voicePCs.has(peerSocketId)) return voicePCs.get(peerSocketId);
  const pc = new RTCPeerConnection({ iceServers: voiceIceServers });
  voicePCs.set(peerSocketId, pc);

  if (localVoiceStream) {
    localVoiceStream.getTracks().forEach(track => pc.addTrack(track, localVoiceStream));
  }

  pc.onicecandidate = (e) => {
    if (e.candidate) {
      socket.emit('voice:signal', { to: peerSocketId, signal: { candidate: e.candidate } });
    }
  };

  pc.ontrack = (e) => {
    const remoteStream = e.streams[0];
    if (!remoteStream) return;
    let audioEl = voiceAudios.get(peerSocketId);
    if (!audioEl) {
      audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioEl.playsInline = true;
      $('voiceAudioPool').appendChild(audioEl);
      voiceAudios.set(peerSocketId, audioEl);
    }
    audioEl.srcObject = remoteStream;
    audioEl.muted = voiceDeafened;
    audioEl.play().catch(() => {});
    attachAnalyser(peerSocketId, remoteStream);
  };

  pc.onconnectionstatechange = () => {
    if (['failed', 'closed'].includes(pc.connectionState)) {
      closeVoicePeer(peerSocketId);
    }
  };

  if (isInitiator) {
    pc.createOffer()
      .then(offer => pc.setLocalDescription(offer))
      .then(() => {
        socket.emit('voice:signal', { to: peerSocketId, signal: { sdp: pc.localDescription } });
      })
      .catch(() => {});
  }
  return pc;
}

function closeVoicePeer(peerSocketId) {
  const pc = voicePCs.get(peerSocketId);
  if (pc) {
    try { pc.close(); } catch {}
    voicePCs.delete(peerSocketId);
  }
  const audioEl = voiceAudios.get(peerSocketId);
  if (audioEl) {
    audioEl.srcObject = null;
    audioEl.remove();
    voiceAudios.delete(peerSocketId);
  }
  voiceAnalysers.delete(peerSocketId);
}

async function joinVoiceChat() {
  if (voiceActive) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    showToast('Voice chat requires HTTPS and a modern browser with microphone support.', 'err');
    return;
  }
  try {
    localVoiceStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false
    });
  } catch {
    showToast('Microphone permission denied. Allow mic access in your browser settings to join voice.', 'err');
    return;
  }

  voiceActive = true;
  voiceMuted = false;
  voiceDeafened = false;
  attachAnalyser(socket.id, localVoiceStream);
  startSpeakingMonitor();
  updateVoiceButtons();

  socket.emit('voice:join', {}, (res) => {
    if (!res?.ok) {
      leaveVoiceChat();
      showToast(res?.error || 'Could not join voice channel', 'err');
      return;
    }
    (res.peers || []).forEach(p => {
      if (p.socketId !== socket.id) createVoicePeerConnection(p.socketId, true);
    });
    showToast('Connected to War Room Voice Chat', 'ok');
  });
}

function leaveVoiceChat() {
  if (!voiceActive) return;
  voiceActive = false;
  voiceMuted = false;
  voiceDeafened = false;
  socket.emit('voice:leave');

  Array.from(voicePCs.keys()).forEach(closeVoicePeer);
  if (localVoiceStream) {
    localVoiceStream.getTracks().forEach(t => t.stop());
    localVoiceStream = null;
  }
  voiceAnalysers.delete(socket.id);
  if (voiceSpeakTimer) { clearInterval(voiceSpeakTimer); voiceSpeakTimer = null; }
  updateVoiceButtons();
  showToast('Left Voice Chat', 'info');
}

function toggleVoiceMute() {
  if (!voiceActive || !localVoiceStream) return;
  voiceMuted = !voiceMuted;
  localVoiceStream.getAudioTracks().forEach(t => { t.enabled = !voiceMuted; });
  socket.emit('voice:mute', { muted: voiceMuted });
  updateVoiceButtons();
}

function toggleVoiceDeafen() {
  if (!voiceActive) return;
  voiceDeafened = !voiceDeafened;
  voiceAudios.forEach(a => { a.muted = voiceDeafened; });
  updateVoiceButtons();
}

function updateVoiceButtons() {
  $('btnVoiceJoin').classList.toggle('hidden', voiceActive);
  $('btnVoiceMute').classList.toggle('hidden', !voiceActive);
  $('btnVoiceDeafen').classList.toggle('hidden', !voiceActive);
  $('btnVoiceLeave').classList.toggle('hidden', !voiceActive);

  $('btnVoiceMute').classList.toggle('is-muted', voiceMuted);
  $('btnVoiceMute').innerHTML = `${voiceMuted ? SVG_MIC_OFF : SVG_MIC_ON}<span>${voiceMuted ? 'Muted' : 'Mic On'}</span>`;

  $('btnVoiceDeafen').classList.toggle('is-deafened', voiceDeafened);
  $('btnVoiceDeafen').innerHTML = `${SVG_HEAD_ON}<span>${voiceDeafened ? 'Deafened' : 'Audio On'}</span>`;
}

function renderVoiceRoster(peers) {
  voiceRosterData = peers || [];
  const box = $('voiceRoster');
  if (!box) return;
  if (voiceRosterData.length === 0) {
    box.innerHTML = '<span class="muted tiny">Voice Channel idle — click Join Voice to talk live with managers</span>';
    return;
  }
  box.innerHTML = voiceRosterData.map(vp => {
    const isMe = vp.socketId === socket.id;
    return `
      <span class="voice-peer-pill ${vp.muted ? 'muted' : ''}" data-vsid="${escapeHtml(vp.socketId)}">
        <span class="voice-peer-dot"></span>
        <span class="voice-peer-team">${escapeHtml(vp.teamId || 'SPEC')}</span>
        <span>${escapeHtml(vp.name)}${isMe ? ' (You)' : ''}</span>
        ${vp.muted ? '<span class="tiny text-danger">Muted</span>' : ''}
      </span>
    `;
  }).join('');
}

$('btnVoiceJoin').onclick = joinVoiceChat;
$('btnVoiceLeave').onclick = leaveVoiceChat;
$('btnVoiceMute').onclick = toggleVoiceMute;
$('btnVoiceDeafen').onclick = toggleVoiceDeafen;

socket.on('voice:roster', (peers) => renderVoiceRoster(peers));

socket.on('voice:peer-left', ({ socketId }) => closeVoicePeer(socketId));

socket.on('voice:signal', async ({ from, signal }) => {
  if (!voiceActive || !from || !signal) return;
  try {
    const pc = createVoicePeerConnection(from, false);
    if (signal.sdp) {
      await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      if (signal.sdp.type === 'offer') {
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('voice:signal', { to: from, signal: { sdp: pc.localDescription } });
      }
    } else if (signal.candidate) {
      await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
    }
  } catch {}
});
