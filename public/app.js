const socket = io({ reconnection: true, reconnectionAttempts: 15, reconnectionDelay: 1000 });

let AUTH_TOKEN = localStorage.getItem('ipl_auth_token') || '';
let CURRENT_USER = null;
let SESSION_ID = '';
let authMode = 'signin';
let pickedXIOrder = [];
let pickedImpactIds = new Set();
let pickedBowlingPlan = { powerplay: new Set(), middle: new Set(), death: new Set() };
let pickedAccelIds = new Set();
let xiPickMode = 'xi';

let state = null;
let activeStatsTab = 'ipl';
let activeRatingSort = 'combined';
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
  try { socket.emit('room:leave'); socket.disconnect(); } catch {}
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
  try { socket.emit('room:leave'); socket.disconnect(); } catch {}
  localStorage.removeItem('ipl_auction_room');
  window.location.href = '/room';
};

window.addEventListener('pagehide', () => {
  if (state) {
    try { socket.emit('room:leave'); } catch {}
  }
});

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

$('btnPreviewDemo')?.addEventListener('click', () => {
  if (!confirm('Launch Post-Auction Preview Mode? This creates sample 18-player squads so you can test the Trade Window, Match Sheet (11 + 4), and AI Rankings, then return to a fresh Lobby.')) return;
  socket.emit('host:previewPostAuction', {}, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast('Demo Preview active! Test Trades, Match Sheet & AI Rankings.', 'ok');
  });
});

document.querySelectorAll('.btn-exit-demo').forEach(btn => {
  btn.onclick = () => {
    if (!confirm('Exit Demo Preview and reset the room back to a clean Lobby?')) return;
    socket.emit('host:exitDemoToLobby', {}, (res) => {
      if (!res?.ok && res?.error) return showToast(res.error, 'err');
      pickedXIOrder = [];
      pickedImpactIds.clear();
      pickedBowlingPlan = { powerplay: new Set(), middle: new Set(), death: new Set() };
      showToast('Returned to fresh Lobby!', 'ok');
    });
  };
});
$('btnPause').onclick = () => socket.emit('host:togglePause');
$('btnUndoBid').onclick = () => {
  socket.emit('host:undoBid', {}, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};
$('btnSkip').onclick = () => socket.emit('host:skip');
$('btnAccel').onclick = () => {
  if (!confirm('Move to the Accelerated Round nomination screen? (You can return to this exact moment anytime using "Return to Previous Auction".)')) return;
  socket.emit('host:accelerated', {}, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};

function triggerUndoAccelerated() {
  if (!confirm('Return to the exact auction state before Accelerated Round was clicked?')) return;
  socket.emit('host:undoAccelerated', {}, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast('Returned to the previous auction state!', 'ok');
  });
}
$('btnUndoAccel')?.addEventListener('click', triggerUndoAccelerated);
$('btnUndoAccelLive')?.addEventListener('click', triggerUndoAccelerated);
$('btnFinish').onclick = () => {
  if (!confirm('End the live auction and proceed to the Post-Auction Trade Window?')) return;
  socket.emit('host:finish', { force: false }, (res) => {
    if (res?.ok) return;
    if (res?.canForce) {
      if (confirm(`${res.error}\n\nForce end the auction and proceed to the Trade Window anyway?`)) {
        socket.emit('host:finish', { force: true }, (res2) => {
          if (!res2?.ok && res2?.error) showToast(res2.error, 'err');
        });
      }
      return;
    }
    if (res?.error) showToast(res.error, 'err');
  });
};

$('hostReleaseTeamSelect')?.addEventListener('change', (e) => {
  const teamId = e.target.value;
  e.target.value = '';
  if (!teamId) return;
  if (!confirm(`Release ${teamId} from its offline manager so another person (or their new account) can claim it?`)) return;
  socket.emit('host:releaseTeam', { teamId }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast(`${teamId} released! Any manager can now tap ${teamId} in Franchise Purses to claim it.`, 'ok');
  });
});
$('jumpSetSelect').onchange = (e) => {
  if (e.target.value) {
    socket.emit('host:jumpSet', { setNum: Number(e.target.value) });
    e.target.value = '';
  }
};

$('hostTimerSelect')?.addEventListener('change', (e) => {
  const sec = Number(e.target.value);
  if (!sec) return;
  socket.emit('host:setTimer', { timerSec: sec }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast(`Bid timer updated to ${res.timerSec}s`, 'ok');
  });
});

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
  $('roomStatusBar')?.classList.remove('hidden');
  $('roomCodeText').textContent = state.code;

  const isHost = state.hostSessionId === SESSION_ID;
  $('viewAuth').classList.add('hidden');
  $('viewLanding').classList.add('hidden');
  $('viewLobby').classList.toggle('hidden', state.status !== 'LOBBY');
  const inArena = (state.status === 'LIVE' || state.status === 'PAUSED');
  const wasInArena = document.body.classList.contains('in-live-arena');
  document.body.classList.toggle('in-live-arena', inArena);
  if (inArena && !wasInArena) {
    activeMobileView = 'stage';
    document.querySelectorAll('.mnav-btn').forEach(b => b.classList.toggle('active', b.dataset.mview === 'stage'));
  }
  if (!inArena) {
    $('withdrawMenu')?.classList.add('hidden');
  }
  $('viewArena').classList.toggle('hidden', !inArena);
  $('viewArena').setAttribute('data-mview', activeMobileView);
  $('mobileBottomNav')?.classList.toggle('hidden', !inArena);
  $('viewAccelNominate').classList.toggle('hidden', state.status !== 'ACCEL_NOMINATE');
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
    const hts = $('hostTimerSelect');
    if (hts && state.settings?.timerSec) hts.value = String(state.settings.timerSec);
    $('btnUndoAccelLive')?.classList.toggle('hidden', !(isHost && state.hasPreAccelSnapshot));
    const relSel = $('hostReleaseTeamSelect');
    if (relSel) {
      const offlineOwned = Object.values(state.teams).filter(t => t.ownerSessionId && (!t.online || t.isBot));
      relSel.classList.toggle('hidden', !(isHost && offlineOwned.length > 0));
      relSel.innerHTML = '<option value="">Release Offline Team...</option>' +
        offlineOwned.map(t => `<option value="${t.id}">Release ${t.id} (${escapeHtml(t.ownerName || 'Offline')})</option>`).join('');
    }
    renderArena();
  } else if (state.status === 'ACCEL_NOMINATE') {
    $('hostAccelCtrls').classList.toggle('hidden', !isHost);
    $('btnUndoAccel')?.classList.toggle('hidden', !state.hasPreAccelSnapshot);
    renderAccelNominate();
  } else if (state.status === 'TRADE_WINDOW') {
    $('hostTradeCtrls').classList.toggle('hidden', !isHost);
    renderTradeWindow();
  } else if (state.status === 'SELECT_XI') {
    $('hostXICtrls').classList.toggle('hidden', !isHost);
    renderSelectXI();
  } else if (state.status === 'ENDED') {
    renderRatings();
  }
  document.querySelectorAll('.btn-exit-demo').forEach(btn => {
    btn.classList.toggle('hidden', !(isHost && state.isDemoMode));
  });
  renderOnlineManagers();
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
        ${isMine ? 'Your Franchise' : claimed ? `Claimed by ${escapeHtml(t.ownerName)}` : 'Tap to Claim Franchise'}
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
    $('setBadge').textContent = state.isAccelerated ? 'Accelerated Round' : (state.setNames[p.set] || `Set ${p.set}`);
    $('queueProgress').textContent = `PLAYER ${state.currentIndex + 1} / ${state.totalInQueue}`;
    if ($('arenaSoldCount')) $('arenaSoldCount').textContent = String(state.soldCount || 0);
    if ($('arenaUnsoldCount')) $('arenaUnsoldCount').textContent = String(state.unsoldCount || 0);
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
    const btnW = $('btnWithdraw');
    const permList = state.withdrawnTeams || [];
    const tempList = state.tempWithdrawnTeams || [];
    const isPermOut = Boolean(myTeamId && permList.includes(myTeamId));
    const isTempOut = Boolean(myTeamId && tempList.includes(myTeamId));
    const exceedsSafeMax = myTeam && state.nextBid > myTeam.maxAllowedBid;
    const overLimit = myTeam && p.overseas && myTeam.overseasCount >= state.settings.maxOverseas;
    const squadFull = myTeam && myTeam.squad.length >= state.settings.maxSquad;

    btn.innerHTML = isPermOut
      ? 'WITHDRAWN FROM THIS PLAYER'
      : exceedsSafeMax
      ? `RESERVE GUARD LOCKED (Safe Max ${fmtLakhs(myTeam.maxAllowedBid)})`
      : isTempOut
      ? `REJOIN & BID — ${fmtLakhs(state.nextBid)} <span class="kbd">SPACE</span>`
      : `PLACE BID — ${fmtLakhs(state.nextBid)} <span class="kbd">SPACE</span>`;
    btn.disabled = !myTeam || state.status !== 'LIVE' || state.phase !== 'BIDDING' || state.highestBidder === myTeamId || isPermOut || exceedsSafeMax || overLimit || squadFull;

    if (btnW) {
      btnW.innerHTML = isPermOut ? 'Out' : isTempOut ? 'Passed &#9662;' : 'Withdraw &#9662;';
      btnW.classList.toggle('withdrawn', isPermOut);
      btnW.classList.toggle('temp-withdrawn', isTempOut && !isPermOut);
      btnW.disabled = !myTeam || state.status !== 'LIVE' || state.phase !== 'BIDDING' || state.highestBidder === myTeamId || isPermOut;
      if (btnW.disabled) $('withdrawMenu')?.classList.add('hidden');
    }

    // Show active withdrawn status pills for this player
    const wBar = $('withdrawnListBar');
    if (wBar) {
      const pills = [
        ...permList.map(id => `<span class="w-pill perm">${escapeHtml(id)} Out</span>`),
        ...tempList.map(id => `<span class="w-pill temp">${escapeHtml(id)} Temp Pass</span>`)
      ];
      wBar.innerHTML = pills.join('');
      wBar.classList.toggle('hidden', pills.length === 0);
    }

    if (!myTeam) {
      $('bidStatusMsg').textContent = 'Spectator mode — claim an open AI team to bid.';
      $('maxAllowedMsg').textContent = '';
    } else {
      $('bidStatusMsg').textContent = isPermOut
        ? `Permanently withdrawn from ${p.name}. Bidding unlocks on the next player.`
        : isTempOut
        ? `Temporarily passed on ${p.name}. Tap Rejoin & Bid to jump back in.`
        : state.highestBidder === myTeamId
        ? `${myTeamId} holds the highest bid!`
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
            <span>${u.role} • ${escapeHtml(u.country)}${u.overseas ? ' · OS' : ''}</span>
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

  const cached = playerFullStatsClientCache.get(p.name);
  const live = cached?.liveStats;
  const quick = live?.quick;
  const badge = $('statsSourceBadge');
  if (badge) {
    if (live?.source) {
      badge.textContent = `LIVE · ${live.source.toUpperCase()}`;
    } else if (cached) {
      badge.textContent = 'AUCTION REGISTER STATS';
    } else {
      badge.textContent = 'FETCHING CRICBUZZ / ESPN STATS...';
    }
  }

  let html = '';
  const liveRow = activeStatsTab === 'ipl'
    ? quick?.ipl
    : activeStatsTab === 'intl'
    ? quick?.t20i
    : (quick?.t20 || quick?.odi || quick?.test);

  if (liveRow) {
    const isBowler = p.role === 'BOWL';
    if (isBowler) {
      html = `
        <div class="stat-box"><div class="k">${escapeHtml(liveRow.format)} Mat</div><div class="v mono">${escapeHtml(liveRow.matches)}</div></div>
        <div class="stat-box"><div class="k">Wickets</div><div class="v mono gold">${escapeHtml(liveRow.wkts)}</div></div>
        <div class="stat-box"><div class="k">Economy</div><div class="v mono">${escapeHtml(liveRow.econ)}</div></div>
        <div class="stat-box"><div class="k">Bowl Avg</div><div class="v mono">${escapeHtml(liveRow.bowlAvg)}</div></div>
        <div class="stat-box"><div class="k">Best (BBI)</div><div class="v mono">${escapeHtml(liveRow.bbi)}</div></div>
        <div class="stat-box"><div class="k">Runs / SR</div><div class="v mono">${escapeHtml(liveRow.runs)} / ${escapeHtml(liveRow.sr)}</div></div>
      `;
    } else if (p.role === 'AR') {
      html = `
        <div class="stat-box"><div class="k">${escapeHtml(liveRow.format)} Mat</div><div class="v mono">${escapeHtml(liveRow.matches)}</div></div>
        <div class="stat-box"><div class="k">Runs (HS)</div><div class="v mono gold">${escapeHtml(liveRow.runs)} (${escapeHtml(liveRow.hs)})</div></div>
        <div class="stat-box"><div class="k">Avg / SR</div><div class="v mono">${escapeHtml(liveRow.avg)} / ${escapeHtml(liveRow.sr)}</div></div>
        <div class="stat-box"><div class="k">Wickets</div><div class="v mono gold">${escapeHtml(liveRow.wkts)}</div></div>
        <div class="stat-box"><div class="k">Economy</div><div class="v mono">${escapeHtml(liveRow.econ)}</div></div>
        <div class="stat-box"><div class="k">Best (BBI)</div><div class="v mono">${escapeHtml(liveRow.bbi)}</div></div>
      `;
    } else {
      html = `
        <div class="stat-box"><div class="k">${escapeHtml(liveRow.format)} Mat</div><div class="v mono">${escapeHtml(liveRow.matches)}</div></div>
        <div class="stat-box"><div class="k">Runs</div><div class="v mono gold">${escapeHtml(liveRow.runs)}</div></div>
        <div class="stat-box"><div class="k">High Score</div><div class="v mono">${escapeHtml(liveRow.hs)}</div></div>
        <div class="stat-box"><div class="k">Avg / SR</div><div class="v mono">${escapeHtml(liveRow.avg)} / ${escapeHtml(liveRow.sr)}</div></div>
        <div class="stat-box"><div class="k">50s / 100s</div><div class="v mono">${escapeHtml(liveRow.fifties)} / ${escapeHtml(liveRow.hundreds)}</div></div>
        <div class="stat-box"><div class="k">4s / 6s</div><div class="v mono">${escapeHtml(liveRow.fours)} / ${escapeHtml(liveRow.sixes)}</div></div>
      `;
    }
    $('statsContent').innerHTML = html;
    return;
  }

  // Fallback while fetching or if player has no stats in this specific format
  const st = p.stats[activeStatsTab];
  if (activeStatsTab === 'ipl') {
    html = `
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
  $('playerBio').textContent = 'Fetching live Cricbuzz & ESPNcricinfo career stats...';
  $('playerPhoto').classList.add('hidden');
  $('playerInitials').classList.remove('hidden');
  if ($('statsSourceBadge')) $('statsSourceBadge').textContent = 'FETCHING LIVE STATS...';

  try {
    let data = playerFullStatsClientCache.get(name);
    if (!data) {
      const r = await fetch(`/api/player-full-stats?name=${encodeURIComponent(name)}`);
      data = await r.json();
      playerFullStatsClientCache.set(name, data);
    }
    if (lastBioPlayer !== name) return;
    const bio = data.bio || {};
    $('playerBio').textContent = (bio.extract || 'Registered IPL Mega Auction player.').slice(0, 210) + ((bio.extract || '').length > 210 ? '...' : '');
    if (bio.thumbnail) {
      $('playerPhoto').src = bio.thumbnail;
      $('playerPhoto').classList.remove('hidden');
      $('playerInitials').classList.add('hidden');
    }
    renderStats();
  } catch {
    if (lastBioPlayer !== name) return;
    $('playerBio').textContent = 'Registered IPL Mega Auction player.';
    if ($('statsSourceBadge')) $('statsSourceBadge').textContent = 'AUCTION REGISTER STATS';
  }
}

function renderRatings() {
  const r = state.ratings;
  if (!r) return;
  const isHost = state.hostSessionId === SESSION_ID;
  const published = Boolean(state.ratingsPublished);

  $('ratingsWaitCard')?.classList.toggle('hidden', published || isHost);
  $('hostPublishBanner')?.classList.toggle('hidden', published || !isHost);
  $('ratingsMainContent')?.classList.toggle('hidden', !published && !isHost);
  if (!published && !isHost) return;

  const aw = r.awards;
  $('awardsGrid').innerHTML = `
    <div class="award-card"><div class="muted tiny">TOP PLAYING XII</div><h3>${aw.bestPlaying12Team ? `${aw.bestPlaying12Team.teamId} (${aw.bestPlaying12Team.score}/100)` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">TOP SQUAD DEPTH</div><h3>${aw.bestBenchTeam ? `${aw.bestBenchTeam.teamId} (${aw.bestBenchTeam.score}/100)` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">OVERALL LEADER</div><h3>${aw.champion ? `${aw.champion.teamId} (${aw.champion.overall}/100)` : '—'}</h3></div>
    <div class="award-card"><div class="muted tiny">HIGHEST SIGNING</div><h3>${aw.mostExpensive ? `${escapeHtml(aw.mostExpensive.name)} — ${fmtLakhs(aw.mostExpensive.price)} (${aw.mostExpensive.teamId})` : '—'}</h3></div>
  `;

  $('btnResetAIRankings')?.classList.toggle('hidden', !(isHost && r.hostReordered));

  const list = [...r.rankings];

  $('rankingsList').innerHTML = list.map((t, idx) => {
    const bc = t.backupChecklist || {};
    const displayRank = idx + 1;
    const rankPad = String(displayRank).padStart(2, '0');
    const minReq = t.minSquadRequired || 18;
    const rep = t.aiReport || null;
    const reorderBtns = isHost ? `
      <span class="host-reorder-ctrls">
        <button type="button" class="btn btn-ghost btn-xs" onclick="hostMoveRank('${t.teamId}', 'up')" ${idx === 0 ? 'disabled' : ''} title="Move team up">&uarr;</button>
        <button type="button" class="btn btn-ghost btn-xs" onclick="hostMoveRank('${t.teamId}', 'down')" ${idx === list.length - 1 ? 'disabled' : ''} title="Move team down">&darr;</button>
      </span>
    ` : '';

    return `
    <article class="rank-card ${displayRank === 1 ? 'champ' : ''}" style="--team-accent:${t.color || 'var(--primary)'}">
      <div class="rank-head">
        <div class="rank-title-wrap">
          <div class="rank-num-badge">${rankPad}</div>
          <div>
            <div class="rank-title-row">
              <h3>${escapeHtml(t.teamName)} (${t.teamId})</h3>
              ${reorderBtns}
            </div>
            <p class="muted tiny" style="margin-top:2px;">${escapeHtml(t.ownerName)} &middot; ${t.squadCount}/25 Players (BAT ${t.roleSplit.BAT} / WK ${t.roleSplit.WK} / AR ${t.roleSplit.AR} / BOWL ${t.roleSplit.BOWL}) &middot; OS ${t.overseasCount}/8 &middot; Spent ${fmtLakhs(t.spentLakhs)}</p>
          </div>
        </div>
        <div class="dual-rating-boxes">
          <div class="rating-box primary">
            <span class="rbox-lbl">COMPOSITE RATING</span>
            <div class="rbox-val"><strong class="mono">${t.overall}/100</strong> <span class="rbox-grade">${t.grade}</span></div>
            <small class="tiny muted">Rank #${displayRank} of ${list.length}</small>
          </div>
          <div class="rating-box">
            <span class="rbox-lbl">XII &middot; SQUAD DEPTH</span>
            <div class="rbox-val"><strong class="mono" style="font-size:13.5px;">${t.playing12Rating} &middot; ${t.squadDepthRating}</strong></div>
            <small class="tiny muted">XII ${t.playing12Grade} &middot; Squad ${t.squadGrade}</small>
          </div>
        </div>
      </div>

      <div class="metrics-grid">
        ${Object.entries({
          'XII Batting': t.metrics.batting,
          'XII Bowling': t.metrics.bowling,
          'All-Round': t.metrics.allRound,
          'Tactical Balance': t.metrics.balance,
          'Recent Form': t.metrics.formStars,
          'Backup Cover': t.metrics.backupCoverage,
          'Bench Quality': t.metrics.benchQuality,
          'Purse Value': t.metrics.value
        }).map(([k, v]) => `
          <div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;"><span>${k}</span><strong class="mono">${v}</strong></div>
            <div class="bar-bg"><div class="bar-fg" style="width:${v}%"></div></div>
          </div>
        `).join('')}
      </div>

      <div class="backup-check-row">
        <span class="bcheck ${t.meetsMinSquad ? 'ok' : 'miss'}">${t.meetsMinSquad ? `Min ${minReq} Met (${t.squadCount})` : `Under Min (${t.squadCount}/${minReq})`}</span>
        <span class="bcheck ${bc.backupWK ? 'ok' : 'miss'}">${bc.backupWK ? 'Backup WK' : 'No Backup WK'}</span>
        <span class="bcheck ${bc.backupBat ? 'ok' : 'miss'}">${bc.backupBat ? 'Backup Batter' : 'No Backup Batter'}</span>
        <span class="bcheck ${bc.backupAR ? 'ok' : 'miss'}">${bc.backupAR ? 'Backup AR' : 'No Backup AR'}</span>
        <span class="bcheck ${bc.backupBowl ? 'ok' : 'miss'}">${bc.backupBowl ? '2+ Backup Bowlers' : 'Thin Bowl Bench'}</span>
        <span class="bcheck ${bc.backupOS ? 'ok' : 'miss'}">${bc.backupOS ? 'OS Reserve' : 'No OS Reserve'}</span>
      </div>

      ${rep ? `
        <div class="eval-report-box">
          <div class="eval-report-head">
            <span class="eval-report-title">Evaluation Report &middot; #${displayRank} (${t.overall}/100, Grade ${t.grade})</span>
            <span class="eval-formula-pill mono">60% XII (${t.playing12Rating}) + 40% Squad (${t.squadDepthRating}) = ${t.overall}</span>
          </div>
          <div class="eval-report-body">
            <p class="eval-lead">${escapeHtml(rep.headline)}</p>
            <div class="eval-pillars-grid">
              <div class="eval-subblock">
                <div class="eval-subblock-head"><span>Batting Order Assessment</span><span class="mono gold">${t.metrics.batting}/100</span></div>
                <p>${escapeHtml(rep.batting)}</p>
              </div>
              <div class="eval-subblock">
                <div class="eval-subblock-head"><span>Bowling &amp; Phase Plan</span><span class="mono gold">${t.metrics.bowling}/100</span></div>
                <p>${escapeHtml(rep.bowling)}</p>
              </div>
              <div class="eval-subblock">
                <div class="eval-subblock-head"><span>Squad Depth &amp; Purse Value</span><span class="mono gold">${t.squadDepthRating}/100</span></div>
                <p>${escapeHtml(rep.depth)}</p>
              </div>
            </div>
            <div class="eval-takeaway"><strong>Summary:</strong> ${escapeHtml(rep.takeaway)}</div>
          </div>
        </div>
      ` : (t.aiExplanation ? `
        <div class="eval-report-box">
          <div class="eval-report-head">
            <span class="eval-report-title">Evaluation Report &middot; #${displayRank} (${t.overall}/100, Grade ${t.grade})</span>
          </div>
          <div class="eval-report-body"><p class="eval-lead">${escapeHtml(t.aiExplanation)}</p></div>
        </div>
      ` : '')}

      <div style="margin-top:12px;"><strong class="tiny muted">BATTING ORDER (#1–#${t.bestXI.length}) + IMPACT PLAYERS (${(t.impactSubs || []).length}):</strong></div>
      <div class="xi-grid">
        ${t.bestXI.map((p, bi) => `<span class="xi-chip"><strong class="mono">#${bi + 1}</strong> ${escapeHtml(p.name)} (${p.role}${p.overseas ? ' · OS' : ''}) &middot; <strong class="mono gold">${p.ovr}</strong></span>`).join('')}
        ${(t.impactSubs && t.impactSubs.length ? t.impactSubs : (t.impactSub ? [t.impactSub] : [])).map(p => `<span class="xi-chip impact-chip">IMP ${escapeHtml(p.name)} (${p.role}${p.overseas ? ' · OS' : ''}) &middot; <strong class="mono">${p.ovr}</strong></span>`).join('')}
      </div>
      ${t.bowlingPlan ? `
        <div class="bowl-phase-summary">
          <span class="bowl-phase-tag"><strong>Powerplay (1–6):</strong> ${(t.bowlingPlan.powerplay || []).map(b => escapeHtml(b.name)).join(', ') || '—'}</span>
          <span class="bowl-phase-tag"><strong>Middle (7–15):</strong> ${(t.bowlingPlan.middle || []).map(b => escapeHtml(b.name)).join(', ') || '—'}</span>
          <span class="bowl-phase-tag"><strong>Death (16–20):</strong> ${(t.bowlingPlan.death || []).map(b => escapeHtml(b.name)).join(', ') || '—'}</span>
        </div>
      ` : ''}

      ${t.bench && t.bench.length ? `
        <div style="margin-top:10px;"><strong class="tiny muted">BENCH RESERVES (${t.bench.length}):</strong></div>
        <div class="xi-grid">
          ${t.bench.map(p => `<span class="xi-chip">${escapeHtml(p.name)} (${p.role}${p.overseas ? ' · OS' : ''}) &middot; <strong class="mono">${p.ovr}</strong></span>`).join('')}
        </div>
      ` : ''}
    </article>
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
  const isHost = state.hostSessionId === SESSION_ID;
  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const canRelease = isHost && team.ownerSessionId && (!team.online || team.isBot);
  const canClaimMidGame = !myTeamId && (!team.ownerSessionId || team.isBot);
  $('squadModalMeta').innerHTML = `
    <span>Purse: <strong class="mono gold">${fmtLakhs(team.purseLakhs)}</strong></span>
    <span>Safe Max Bid: <strong class="mono">${fmtLakhs(team.maxAllowedBid)}</strong></span>
    <span>Squad: <strong>${team.squad.length}/${state.settings.maxSquad}</strong></span>
    <span>OS: <strong>${team.overseasCount}/${state.settings.maxOverseas}</strong></span>
    <span>BAT ${bat} • WK ${wk} • AR ${ar} • BOWL ${bowl}</span>
    ${canRelease ? `<button type="button" class="btn btn-danger btn-xs" onclick="hostReleaseTeamFromModal('${team.id}')">Release Offline Team</button>` : ''}
    ${canClaimMidGame ? `<button type="button" class="btn btn-primary btn-xs" onclick="claimOpenTeamFromModal('${team.id}')">Claim ${team.id} Franchise</button>` : ''}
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

  const cachedLocal = allPlayersCache.find(p => p.name.toLowerCase() === playerName.toLowerCase())
    || (state?.currentPlayer?.name?.toLowerCase() === playerName.toLowerCase() ? state.currentPlayer : null);

  const existing = playerFullStatsClientCache.get(playerName);
  if (existing) {
    body.innerHTML = renderPlayerDossierHTML(playerName, existing.local || cachedLocal, existing.bio, existing.liveStats, existing.webStats, false);
    return;
  }

  body.innerHTML = renderPlayerDossierHTML(playerName, cachedLocal, null, null, null, true);

  try {
    const r = await fetch(`/api/player-full-stats?name=${encodeURIComponent(playerName)}`);
    const data = await r.json();
    playerFullStatsClientCache.set(playerName, data);
    if ($('pdModalTitle').textContent !== playerName) return;
    body.innerHTML = renderPlayerDossierHTML(playerName, data.local || cachedLocal, data.bio, data.liveStats, data.webStats, false);
  } catch {
    body.innerHTML = renderPlayerDossierHTML(playerName, cachedLocal, null, null, null, false);
  }
};

function renderPlayerDossierHTML(name, local, bio, liveStats, webStats, loading) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const thumb = bio?.thumbnail;
  const ovr = local?.ovr ?? '—';
  const form = local?.form || '';
  const sub = local
    ? `${local.country} ${local.overseas ? '(OS)' : '(IND)'} · ${local.role} · ${local.style} · Base ${fmtLakhs(local.basePrice)}`
    : (webStats ? `${webStats.country || ''} · ${webStats.role || ''}` : 'IPL Mega Auction Player');

  let statsSection = '';
  if (loading) {
    statsSection = `<div class="pd-loading">Fetching live Batting &amp; Bowling Career Stats from Cricbuzz &amp; ESPNcricinfo...</div>`;
  } else if (liveStats && ((liveStats.batting && liveStats.batting.length) || (liveStats.bowling && liveStats.bowling.length))) {
    const batRows = liveStats.batting || [];
    const bowlRows = liveStats.bowling || [];
    const srcLabel = `LIVE · ${String(liveStats.source || 'CRICBUZZ / ESPNCRICINFO').toUpperCase()}`;

    statsSection = `
      ${batRows.length ? `
        <div>
          <div class="pd-section-title">
            <span>Batting Career Summary</span>
            <span class="pd-web-badge">${escapeHtml(srcLabel)}</span>
          </div>
          <div class="pd-table-wrap">
            <table class="pd-web-table mono">
              <thead>
                <tr>
                  <th>Format</th><th>M</th><th>Inn</th><th>Runs</th><th>HS</th><th>Avg</th><th>SR</th><th>100s</th><th>50s</th><th>4s</th><th>6s</th>
                </tr>
              </thead>
              <tbody>
                ${batRows.map(r => `
                  <tr>
                    <td><strong>${escapeHtml(r.format)}</strong></td>
                    <td>${escapeHtml(r.matches)}</td>
                    <td>${escapeHtml(r.innings)}</td>
                    <td class="gold"><strong>${escapeHtml(r.runs)}</strong></td>
                    <td>${escapeHtml(r.hs)}</td>
                    <td>${escapeHtml(r.avg)}</td>
                    <td>${escapeHtml(r.sr)}</td>
                    <td>${escapeHtml(r.hundreds)}</td>
                    <td>${escapeHtml(r.fifties)}</td>
                    <td>${escapeHtml(r.fours)}</td>
                    <td>${escapeHtml(r.sixes)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      ${bowlRows.length ? `
        <div>
          <div class="pd-section-title">
            <span>Bowling Career Summary</span>
            <span class="pd-web-badge">${escapeHtml(srcLabel)}</span>
          </div>
          <div class="pd-table-wrap">
            <table class="pd-web-table mono">
              <thead>
                <tr>
                  <th>Format</th><th>M</th><th>Inn</th><th>Balls</th><th>Runs</th><th>Wkts</th><th>BBI</th><th>Econ</th><th>Avg</th><th>SR</th><th>5W</th>
                </tr>
              </thead>
              <tbody>
                ${bowlRows.map(r => `
                  <tr>
                    <td><strong>${escapeHtml(r.format)}</strong></td>
                    <td>${escapeHtml(r.matches)}</td>
                    <td>${escapeHtml(r.innings)}</td>
                    <td>${escapeHtml(r.balls || '—')}</td>
                    <td>${escapeHtml(r.runs || '—')}</td>
                    <td class="gold"><strong>${escapeHtml(r.wickets)}</strong></td>
                    <td>${escapeHtml(r.bbi)}</td>
                    <td>${escapeHtml(r.econ)}</td>
                    <td>${escapeHtml(r.avg)}</td>
                    <td>${escapeHtml(r.sr || '—')}</td>
                    <td>${escapeHtml(r.fiveW)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;
  } else {
    statsSection = `
      <div class="pd-db-card">
        <h5>Career Stats Notice</h5>
        <p class="muted tiny">Live Cricbuzz / ESPNcricinfo tables were not available for this uncapped or emerging player. Auction register summary is shown below.</p>
      </div>
    `;
  }

  let dbSection = '';
  if (local && local.stats && !liveStats) {
    const ipl = local.stats.ipl;
    const intl = local.stats.intl;
    const dom = local.stats.domestic;
    dbSection = `
      <div>
        <div class="pd-section-title"><span>Auction Register Breakdown</span></div>
        <div class="pd-db-grid">
          <div class="pd-db-card">
            <h5>IPL Register</h5>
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
            <div class="pd-kv"><span>Wickets / Econ</span><strong class="mono">${intl.wkts} / ${intl.econ || '—'}</strong></div>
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
        ${local?.retainedBy ? `<div class="retained-tag">Ex-${local.retainedBy} Retained (Nov 2026) · Available to Buy</div>` : ''}
        ${local?.tags ? `<div class="tag-row">${local.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        <p class="bio-text">${escapeHtml(bio?.extract || (loading ? 'Fetching live player profile...' : 'Registered IPL Mega Auction cricketer.'))}</p>
      </div>
    </div>
    ${statsSection}
    ${dbSection}
  `;
}


// =========================================================
// POST-AUCTION STARTING XI (11) + 4 IMPACT + BATTING & BOWLING ORDER (v5.13)
// =========================================================
function getBatPosLabel(idx) {
  if (idx === 0 || idx === 1) return `#${idx + 1} Opener`;
  if (idx === 2) return '#3 One-Down';
  if (idx === 3 || idx === 4) return `#${idx + 1} Middle`;
  if (idx === 5 || idx === 6) return `#${idx + 1} Finisher`;
  return `#${idx + 1} Lower`;
}

function setXIPickMode(mode) {
  xiPickMode = mode;
  $('modePickXI')?.classList.toggle('active', mode === 'xi');
  $('modePickImpact')?.classList.toggle('active', mode === 'impact');
  $('modeOrderPlan')?.classList.toggle('active', mode === 'order');
  $('xiSquadGrid')?.classList.toggle('hidden', mode === 'order');
  $('xiOrderPanel')?.classList.toggle('hidden', mode !== 'order');
  renderSelectXI();
}

$('btnForceRatings').onclick = () => {
  if (confirm('Generate AI ratings now? Any unlocked team will be auto-picked. Standings stay private for your review until you click Publish.')) {
    socket.emit('host:finalizeRatings');
  }
};

$('btnPublishRatings')?.addEventListener('click', () => {
  if (!confirm('Publish the final AI Franchise Power Rankings to all managers now?')) return;
  socket.emit('host:publishRatings', {}, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast('Final leaderboard published to all managers!', 'ok');
  });
});

$('modePickXI').onclick = () => setXIPickMode('xi');
$('modePickImpact').onclick = () => setXIPickMode('impact');
$('modeOrderPlan')?.addEventListener('click', () => setXIPickMode('order'));

function renderSelectXI() {
  if (!state) return;
  const activeTeams = Object.values(state.teams).filter(t => t.squad.length > 0);
  $('xiStatusBar').innerHTML = activeTeams.map(t => `
    <span class="xi-team-pill ${t.xiLocked ? 'locked' : ''}">
      ${t.xiLocked ? '✓' : '…'} ${t.id} (${escapeHtml(t.ownerName || 'Bot')})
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

  const xiSet = new Set(pickedXIOrder);

  if (myTeam.xiLocked) {
    $('xiCounters').textContent = 'Match Sheet locked in. Waiting for other managers...';
    $('btnLockXI').disabled = true;
    $('btnLockXI').textContent = 'Starting XI + 4 Impact Locked In';
  } else {
    const chosenXI = pickedXIOrder.map(id => myTeam.squad.find(p => p.id === id)).filter(Boolean);
    const chosenImp = myTeam.squad.filter(p => pickedImpactIds.has(p.id));
    const ovInXI = chosenXI.filter(p => p.overseas).length;
    $('xiCounters').textContent = `Starting XI: ${chosenXI.length}/${reqXI} · Impact Players: ${chosenImp.length}/${reqImp} · Overseas in XI: ${ovInXI}/4`;
    $('modePickXI').textContent = `1. Starting XI (${chosenXI.length}/${reqXI})`;
    $('modePickImpact').textContent = `2. Impact Players (${chosenImp.length}/${reqImp})`;
    const ready = chosenXI.length === reqXI && chosenImp.length === reqImp;
    $('btnLockXI').disabled = !ready;
    $('btnLockXI').textContent = ready
      ? 'Lock In Batting Order, Bowling Plan & Impact Players'
      : `Select ${reqXI - chosenXI.length} more Starters & ${reqImp - chosenImp.length} more Impact`;
  }

  // Render Squad Grid (Tab 1 & Tab 2)
  $('xiSquadGrid').innerHTML = myTeam.squad.map(p => {
    const xiIdx = myTeam.xiLocked
      ? (myTeam.selectedXI || []).findIndex(x => x.id === p.id)
      : pickedXIOrder.indexOf(p.id);
    const isXI = xiIdx !== -1;
    const isImp = myTeam.xiLocked
      ? (myTeam.selectedImpactSubs || []).some(x => x.id === p.id)
      : pickedImpactIds.has(p.id);
    const cls = isXI ? 'selected' : isImp ? 'impact-selected' : '';
    const badge = isXI ? `#${xiIdx + 1} XI` : isImp ? 'IMPACT' : '+ Add';
    return `
      <div class="xi-pick-card ${cls}" data-pid="${p.id}">
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <div class="tiny muted">${p.role} · ${escapeHtml(p.country)}${p.overseas ? ' (OS)' : ''}</div>
        </div>
        <div style="text-align:right">
          <div class="mono gold"><strong>OVR ${p.ovr}</strong></div>
          <div class="tiny">${badge}</div>
        </div>
      </div>
    `;
  }).join('');

  if (!myTeam.xiLocked) {
    document.querySelectorAll('#xiSquadGrid .xi-pick-card').forEach(card => {
      card.onclick = () => {
        const pid = Number(card.dataset.pid);
        const player = myTeam.squad.find(x => x.id === pid);
        if (!player) return;

        if (xiPickMode === 'xi') {
          if (xiSet.has(pid)) {
            pickedXIOrder = pickedXIOrder.filter(id => id !== pid);
          } else {
            if (pickedImpactIds.has(pid)) pickedImpactIds.delete(pid);
            if (pickedXIOrder.length >= reqXI) {
              showToast(`Starting XI is full (${reqXI}/11). Switch to tab 2 for Impact Players or tab 3 for Batting/Bowling Order.`, 'info');
              return;
            }
            const curOv = myTeam.squad.filter(x => xiSet.has(x.id) && x.overseas).length;
            const indAvail = myTeam.squad.filter(x => !x.overseas).length;
            const maxOv = Math.max(4, reqXI - indAvail);
            if (player.overseas && curOv >= maxOv) {
              showToast('Maximum 4 Overseas players allowed in your Starting XI!', 'err');
              return;
            }
            pickedXIOrder.push(pid);
            if (pickedXIOrder.length === reqXI) {
              setXIPickMode('impact');
              showToast('Starting XI complete! Now pick your 4 Impact Players.', 'ok');
              return;
            }
          }
        } else if (xiPickMode === 'impact') {
          if (pickedImpactIds.has(pid)) {
            pickedImpactIds.delete(pid);
          } else {
            if (xiSet.has(pid)) {
              showToast('Already in Starting XI — switch to tab 1 to remove from XI first.', 'err');
              return;
            }
            if (pickedImpactIds.size >= reqImp) {
              showToast(`You can only select ${reqImp} Impact Players.`, 'err');
              return;
            }
            const ovInXI = myTeam.squad.filter(x => xiSet.has(x.id) && x.overseas).length;
            if (player.overseas && ovInXI >= 4) {
              showToast('IPL Rule: Starting XI already has 4 Overseas players, so Impact Players must be Indian.', 'err');
              return;
            }
            pickedImpactIds.add(pid);
            if (pickedImpactIds.size === reqImp) {
              setXIPickMode('order');
              showToast('Now arrange your Batting Order (#1–#11) & Bowling Phases (PP/MID/DEATH)!', 'ok');
              return;
            }
          }
        }
        renderSelectXI();
      };
    });
  }

  // Render Tab 3: Batting Order (#1-#11) & Bowling Phases (PP / MID / DEATH)
  const batListEl = $('xiBattingOrderList');
  const bowlListEl = $('xiBowlingOrderList');
  if (batListEl && bowlListEl) {
    const activeXI = myTeam.xiLocked
      ? (myTeam.selectedXI || [])
      : pickedXIOrder.map(id => myTeam.squad.find(p => p.id === id)).filter(Boolean);
    const activeImp = myTeam.xiLocked
      ? (myTeam.selectedImpactSubs || [])
      : myTeam.squad.filter(p => pickedImpactIds.has(p.id));

    if (activeXI.length === 0) {
      batListEl.innerHTML = '<p class="muted tiny">Pick your Starting XI in Tab 1 first.</p>';
    } else {
      batListEl.innerHTML = activeXI.map((p, idx) => `
        <div class="xi-order-row">
          <div class="xi-order-left">
            <span class="bat-pos-badge">${getBatPosLabel(idx)}</span>
            <strong>${escapeHtml(p.name)}</strong>
            <span class="tiny muted">(${p.role})</span>
          </div>
          ${!myTeam.xiLocked ? `
            <div class="xi-order-btns">
              <button type="button" class="btn btn-ghost btn-xs" onclick="moveBatOrder(${idx}, -1)" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
              <button type="button" class="btn btn-ghost btn-xs" onclick="moveBatOrder(${idx}, 1)" ${idx === activeXI.length - 1 ? 'disabled' : ''}>&darr;</button>
            </div>
          ` : ''}
        </div>
      `).join('');
    }

    const bowlCandidates = [...activeXI, ...activeImp].filter(p => p.role === 'BOWL' || p.role === 'AR');
    const displayBowl = bowlCandidates.length > 0 ? bowlCandidates : activeXI;
    if (displayBowl.length === 0) {
      bowlListEl.innerHTML = '<p class="muted tiny">Pick your Starting XI & Impact Players first.</p>';
    } else {
      bowlListEl.innerHTML = displayBowl.map(p => {
        const isPP = myTeam.xiLocked
          ? (myTeam.bowlingPlan?.powerplay || []).some(x => x.id === p.id)
          : pickedBowlingPlan.powerplay.has(p.id);
        const isMid = myTeam.xiLocked
          ? (myTeam.bowlingPlan?.middle || []).some(x => x.id === p.id)
          : pickedBowlingPlan.middle.has(p.id);
        const isDeath = myTeam.xiLocked
          ? (myTeam.bowlingPlan?.death || []).some(x => x.id === p.id)
          : pickedBowlingPlan.death.has(p.id);
        const dis = myTeam.xiLocked ? 'disabled' : '';
        return `
          <div class="xi-order-row">
            <div class="xi-order-left">
              <strong>${escapeHtml(p.name)}</strong>
              <span class="tiny muted">${p.role} · OVR ${p.ovr}</span>
            </div>
            <div class="xi-order-btns">
              <button type="button" class="bowl-phase-btn ${isPP ? 'active' : ''}" onclick="toggleBowlPhase('powerplay', ${p.id})" ${dis}>PP</button>
              <button type="button" class="bowl-phase-btn ${isMid ? 'active' : ''}" onclick="toggleBowlPhase('middle', ${p.id})" ${dis}>MID</button>
              <button type="button" class="bowl-phase-btn ${isDeath ? 'active' : ''}" onclick="toggleBowlPhase('death', ${p.id})" ${dis}>DEATH</button>
            </div>
          </div>
        `;
      }).join('');
    }
  }
}

window.moveBatOrder = (idx, delta) => {
  const target = idx + delta;
  if (target < 0 || target >= pickedXIOrder.length) return;
  const [item] = pickedXIOrder.splice(idx, 1);
  pickedXIOrder.splice(target, 0, item);
  renderSelectXI();
};

window.toggleBowlPhase = (phase, pid) => {
  const set = pickedBowlingPlan[phase];
  if (!set) return;
  if (set.has(pid)) set.delete(pid);
  else set.add(pid);
  renderSelectXI();
};

$('btnAutoPickXI').onclick = () => {
  const myTeamId = state?.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  if (!myTeam || myTeam.xiLocked) return;
  pickedXIOrder = [];
  pickedImpactIds.clear();
  pickedBowlingPlan = { powerplay: new Set(), middle: new Set(), death: new Set() };

  const sorted = [...myTeam.squad].sort((a, b) => b.ovr - a.ovr);
  const xiObjs = [];
  let ov = 0;
  const tryAdd = (p) => {
    if (xiObjs.some(x => x.id === p.id) || xiObjs.length >= 11) return;
    if (p.overseas && ov >= 4) return;
    xiObjs.push(p);
    if (p.overseas) ov++;
  };
  const wk = sorted.find(p => p.role === 'WK');
  if (wk) tryAdd(wk);
  sorted.filter(p => p.role === 'BAT').slice(0, 3).forEach(tryAdd);
  sorted.filter(p => p.role === 'AR').slice(0, 2).forEach(tryAdd);
  sorted.filter(p => p.role === 'BOWL').slice(0, 3).forEach(tryAdd);
  sorted.forEach(tryAdd);

  // Order XI naturally: BAT -> WK -> AR -> BOWL
  const roleRank = { BAT: 1, WK: 2, AR: 3, BOWL: 4 };
  xiObjs.sort((a, b) => (roleRank[a.role] || 5) - (roleRank[b.role] || 5) || b.ovr - a.ovr);
  pickedXIOrder = xiObjs.map(p => p.id);

  // Auto-pick 4 Impact Players obeying the 4-OS rule
  const impObjs = [];
  for (const p of sorted) {
    if (pickedImpactIds.size >= 4) break;
    if (pickedXIOrder.includes(p.id)) continue;
    if (p.overseas && ov >= 4) continue;
    pickedImpactIds.add(p.id);
    impObjs.push(p);
  }

  // Auto-populate Powerplay, Middle, Death bowling phases
  const bowlers = [...xiObjs, ...impObjs].filter(p => p.role === 'BOWL' || p.role === 'AR').sort((a, b) => b.ovr - a.ovr);
  bowlers.slice(0, 3).forEach(p => pickedBowlingPlan.powerplay.add(p.id));
  bowlers.slice(1, 5).forEach(p => pickedBowlingPlan.middle.add(p.id));
  bowlers.slice(0, 3).forEach(p => pickedBowlingPlan.death.add(p.id));

  setXIPickMode('order');
};

$('btnClearXI').onclick = () => {
  pickedXIOrder = [];
  pickedImpactIds.clear();
  pickedBowlingPlan = { powerplay: new Set(), middle: new Set(), death: new Set() };
  setXIPickMode('xi');
};

$('btnLockXI').onclick = () => {
  socket.emit('team:submitXI', {
    xiIds: pickedXIOrder,
    impactSubIds: Array.from(pickedImpactIds),
    bowlingPlan: {
      powerplay: Array.from(pickedBowlingPlan.powerplay),
      middle: Array.from(pickedBowlingPlan.middle),
      death: Array.from(pickedBowlingPlan.death)
    }
  }, (res) => {
    if (!res?.ok && res?.error) {
      showToast(res.error, 'err');
      return;
    }
    showToast('Match Sheet, Batting Order & Bowling Plan locked in!', 'ok');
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
    ? targetTeam.squad.map(p => `<option value="${p.id}" ${String(p.id) === prevReq ? 'selected' : ''}>${escapeHtml(p.name)} (${p.role}${p.overseas ? ' · OS' : ''} • OVR ${p.ovr} • Bought ${fmtLakhs(p.soldPrice)})</option>`).join('')
    : '<option value="">No players</option>';

  const offSel = $('tradeOfferPlayer');
  const prevOff = offSel.value;
  offSel.innerHTML = '<option value="">None (All-Cash Trade using remaining purse)</option>' +
    (myTeam ? myTeam.squad.map(p => `<option value="${p.id}" ${String(p.id) === prevOff ? 'selected' : ''}>${escapeHtml(p.name)} (${p.role}${p.overseas ? ' · OS' : ''} • OVR ${p.ovr})</option>`).join('') : '');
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
    showToast(res.autoAccepted ? `Trade accepted by ${toTeamId} (AI)!` : `Trade offer sent to ${toTeamId}!`, 'ok');
    $('tradeCashLakhs').value = '0';
  });
};

window.respondTrade = (tradeId, accept) => {
  socket.emit('trade:respond', { tradeId, accept }, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};


// ============================================================================
// ONLINE MANAGERS LIST & WITHDRAW HANDLER (v5.2)
// ============================================================================
function renderOnlineManagers() {
  if (!state || !state.participants) return;
  const all = Object.entries(state.participants).map(([sid, p]) => ({ sid, ...p }));
  const online = all.filter(m => m.online);
  const offline = all.filter(m => !m.online);

  const countEl = $('onlineCount');
  const listEl = $('onlineManagersList');
  if (countEl) countEl.textContent = String(online.length);
  if (!listEl) return;
  if (all.length === 0) {
    listEl.innerHTML = '<span class="muted tiny">No managers in room</span>';
    return;
  }

  const renderPill = (m, isOff) => {
    const isMe = m.sid === SESSION_ID;
    const team = m.teamId && state.teams[m.teamId];
    const badgeStyle = team ? `background:${team.color};color:${team.text};` : '';
    return `
      <span class="online-mgr-pill ${isOff ? 'offline' : ''}">
        <span class="online-mgr-dot"></span>
        <span class="online-mgr-team" style="${badgeStyle}">${escapeHtml(m.teamId || 'SPEC')}</span>
        <span>${escapeHtml(m.name)}${isMe ? ' (You)' : ''}${isOff ? ' · Offline' : ''}</span>
      </span>
    `;
  };

  listEl.innerHTML = [
    ...online.map(m => renderPill(m, false)),
    ...offline.map(m => renderPill(m, true))
  ].join('');
}

// Two-Option Withdraw Menu (Temporary vs. Permanent)
$('btnWithdraw').onclick = (e) => {
  e.stopPropagation();
  if ($('btnWithdraw').disabled) return;
  $('withdrawMenu')?.classList.toggle('hidden');
};

document.addEventListener('click', (e) => {
  const menu = $('withdrawMenu');
  if (menu && !menu.classList.contains('hidden')) {
    if (!e.target.closest('.withdraw-wrap')) menu.classList.add('hidden');
  }
});

$('btnWithdrawTemp').onclick = () => {
  $('withdrawMenu')?.classList.add('hidden');
  socket.emit('auction:withdraw', { mode: 'temp' }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast('Temporarily withdrawn — you can rejoin bidding unless all managers withdraw.', 'info');
  });
};

$('btnWithdrawPerm').onclick = () => {
  $('withdrawMenu')?.classList.add('hidden');
  socket.emit('auction:withdraw', { mode: 'permanent' }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast('Permanently withdrawn from bidding on this player.', 'info');
  });
};

// ============================================================================
// ACCELERATED ROUND NOMINATION UI (UP TO 10 PLAYERS PER MANAGER, v5.3)
// ============================================================================
function renderAccelNominate() {
  if (!state) return;
  const unsold = state.unsoldPlayers || [];
  const noms = state.accelNominations || {};
  const submitted = state.accelSubmitted || {};

  // Compute unique nominated player IDs across all franchises
  const allNomSet = new Set();
  Object.values(noms).forEach(arr => (arr || []).forEach(id => allNomSet.add(Number(id))));
  if ($('accelUniqueTotal')) $('accelUniqueTotal').textContent = String(allNomSet.size);

  // Franchise submission status pills
  const humanTeams = Object.values(state.teams).filter(t => t.ownerSessionId && !t.isBot);
  $('accelStatusBar').innerHTML = humanTeams.length === 0
    ? '<span class="muted tiny">No human managers to nominate.</span>'
    : humanTeams.map(t => {
        const cnt = (noms[t.id] || []).length;
        const done = Boolean(submitted[t.id]);
        return `<span class="xi-team-pill ${done ? 'locked' : ''}">${done ? '✓' : '…'} ${t.id} (${cnt}/10)</span>`;
      }).join('');

  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  if (!myTeam) {
    $('accelPickerWrap').innerHTML = '<p class="muted">Waiting for franchise managers to submit Accelerated Round nominations...</p>';
    return;
  }

  // Prune any picked IDs that are no longer in unsold
  const unsoldIdSet = new Set(unsold.map(p => p.id));
  pickedAccelIds.forEach(id => { if (!unsoldIdSet.has(id)) pickedAccelIds.delete(id); });

  $('accelTeamTitle').textContent = `${myTeam.name} (${myTeam.id}) — Nominate Unsold Players`;
  $('accelCounters').textContent = `Nominated: ${pickedAccelIds.size} / 10 · Total Unique Shortlist: ${allNomSet.size} · Unsold Pool: ${unsold.length}`;
  $('btnSubmitAccel').textContent = submitted[myTeam.id]
    ? `Update Nominations (${pickedAccelIds.size}/10)`
    : `Submit Nominations (${pickedAccelIds.size}/10)`;

  const q = ($('accelSearch')?.value || '').trim().toLowerCase();
  const roleF = $('accelRoleFilter')?.value || '';
  const filtered = unsold.filter(p => {
    if (roleF && p.role !== roleF) return false;
    if (q && !p.name.toLowerCase().includes(q) && !p.country.toLowerCase().includes(q)) return false;
    return true;
  });

  if (filtered.length === 0) {
    $('accelUnsoldGrid').innerHTML = '<p class="muted tiny">No unsold players match your filter.</p>';
    return;
  }

  $('accelUnsoldGrid').innerHTML = filtered.map(p => {
    const isSel = pickedAccelIds.has(p.id);
    const nomByOthers = allNomSet.has(p.id) && !isSel;
    return `
      <div class="xi-pick-card ${isSel ? 'selected' : ''}" data-apid="${p.id}">
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <div class="tiny muted">${p.role} · ${escapeHtml(p.country)}${p.overseas ? ' (OS)' : ''} · Base ${fmtLakhs(p.basePrice)}</div>
        </div>
        <div style="text-align:right">
          <div class="mono gold"><strong>OVR ${p.ovr}</strong></div>
          <div class="tiny">${isSel ? 'Nominated' : nomByOthers ? 'Shortlisted' : '+ Nominate'}</div>
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('#accelUnsoldGrid .xi-pick-card').forEach(card => {
    card.onclick = () => {
      const pid = Number(card.dataset.apid);
      if (pickedAccelIds.has(pid)) {
        pickedAccelIds.delete(pid);
      } else {
        if (pickedAccelIds.size >= 10) {
          showToast('You can nominate at most 10 players for the Accelerated Round.', 'err');
          return;
        }
        pickedAccelIds.add(pid);
      }
      renderAccelNominate();
    };
  });
}

$('accelSearch')?.addEventListener('input', renderAccelNominate);
$('accelRoleFilter')?.addEventListener('change', renderAccelNominate);

$('btnClearAccel').onclick = () => {
  pickedAccelIds.clear();
  renderAccelNominate();
};

$('btnSubmitAccel').onclick = () => {
  socket.emit('accel:nominate', { playerIds: Array.from(pickedAccelIds) }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast(`Submitted ${res.count} nomination(s) for the Accelerated Round!`, 'ok');
  });
};

$('btnStartAccelNominated').onclick = () => {
  socket.emit('host:startAccelerated', { includeAllIfEmpty: false }, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};

$('btnStartAccelAll').onclick = () => {
  if (!confirm('Start the Accelerated Round with ALL unsold players?')) return;
  socket.emit('host:startAccelerated', { includeAllIfEmpty: true }, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};


// Mobile Collapsible Host Controls & Stats Panel (v5.5)
$('btnMobileHostToggle')?.addEventListener('click', () => {
  const bar = $('hostControlsBar');
  if (!bar) return;
  const open = bar.classList.toggle('mobile-open');
  if ($('mobileHostChevron')) $('mobileHostChevron').innerHTML = open ? '&#9652;' : '&#9662;';
});

$('btnMobileStatsToggle')?.addEventListener('click', () => {
  const panel = $('stageStatsPanel');
  if (!panel) return;
  const open = panel.classList.toggle('mobile-open');
  if ($('mobileStatsChevron')) $('mobileStatsChevron').innerHTML = open ? '&#9652;' : '&#9662;';
});


// Host Final Rankings Reorder & Reset (v5.8)
window.hostMoveRank = (teamId, direction) => {
  socket.emit('host:reorderRankings', { teamId, direction }, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};

$('btnResetAIRankings')?.addEventListener('click', () => {
  socket.emit('host:reorderRankings', { reset: true }, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
    else showToast('Leaderboard reset to official AI rankings.', 'ok');
  });
});


window.hostReleaseTeamFromModal = (teamId) => {
  if (!confirm(`Release ${teamId} from its offline manager so another person can claim it?`)) return;
  socket.emit('host:releaseTeam', { teamId }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    $('squadModal').classList.add('hidden');
    showToast(`${teamId} released and open to claim!`, 'ok');
  });
};

window.claimOpenTeamFromModal = (teamId) => {
  socket.emit('team:claim', { teamId }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    $('squadModal').classList.add('hidden');
    showToast(`You now control ${teamId}!`, 'ok');
  });
};
