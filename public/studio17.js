/* IPL Auction Studio v17: trade desk, match sheet, standings, palette, TV mode, coach marks.
   Loaded after app.js and reuses its globals (state, socket, SESSION_ID, $, helpers). */
(function () {
  'use strict';

  const ROLE_LABEL = { BAT: 'Batter', WK: 'Keeper', AR: 'All-rounder', BOWL: 'Bowler' };
  const ROLE_ORDER = { WK: 0, BAT: 1, AR: 2, BOWL: 3 };
  const ROLE_CHIPS = [['ALL', 'All'], ['BAT', 'Bat'], ['WK', 'Keep'], ['AR', 'All-round'], ['BOWL', 'Bowl']];
  const enc = (s) => encodeURIComponent(s);
  const myTeamId = () => state?.participants?.[SESSION_ID]?.teamId || null;
  const isHost = () => state && state.hostSessionId === SESSION_ID;
  const teamTag = (t) => t ? `<span class="buy-team-tag" style="background:${t.color};color:${t.text}">${t.id}</span>` : '';
  const crest = (id, size = 'xs') => (FRANCHISE_MAP[id] ? renderFranchiseCrest(id, size) : '');
  const cr = (l) => fmtLakhs(Math.max(0, Math.round(l || 0)));
  const playerValue = (p) => p ? (p.ovr * 25) + (p.soldPrice || 100) : 0;
  const byRoleThenOvr = (a, b) => (ROLE_ORDER[a.role] - ROLE_ORDER[b.role]) || (b.ovr - a.ovr);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /* ---------------------------------------------------------------------------
     HOST TOOLBAR: timer switch, more menu, H for hammer
  --------------------------------------------------------------------------- */
  document.querySelectorAll('.hb-timer [data-timer]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sel = $('hostTimerSelect');
      if (!sel) return;
      sel.value = btn.dataset.timer;
      sel.dispatchEvent(new Event('change'));
      document.querySelectorAll('.hb-timer [data-timer]').forEach(b => b.classList.toggle('active', b === btn));
    });
  });
  const hbMore = $('hbMore');
  const hbMoreBtn = $('hbMoreBtn');
  function setMoreOpen(open) {
    if (!hbMore) return;
    hbMore.classList.toggle('open', open);
    hbMoreBtn?.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  hbMoreBtn?.addEventListener('click', (e) => { e.stopPropagation(); setMoreOpen(!hbMore.classList.contains('open')); });
  document.addEventListener('click', (e) => { if (hbMore && !hbMore.contains(e.target)) setMoreOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMoreOpen(false); });
  $('btnFinish')?.addEventListener('click', () => setMoreOpen(false), true);
  $('btnUndoAccelLive')?.addEventListener('click', () => setMoreOpen(false), true);

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.target?.isContentEditable) return;
    if ((e.key === 'h' || e.key === 'H') && isHost() && state?.status === 'LIVE' && document.body.classList.contains('in-live-arena')) {
      e.preventDefault();
      $('btnSkip')?.click();
    }
  });

  /* ---------------------------------------------------------------------------
     TRADE DESK
  --------------------------------------------------------------------------- */
  const TD = { partner: null, give: new Set(), get: new Set(), dir: 'pay', roleGive: 'ALL', roleGet: 'ALL' };
  // Trading also opens in the break after each set. Until the auction ends, the minimum squad does not
  // apply; each side keeps ₹30L for every slot it still has to fill, the same reserve bidding uses.
  const RESERVE_PER_SLOT = 30;
  const inSetBreak = () => Boolean(state?.setBreak) && (state.status === 'LIVE' || state.status === 'PAUSED');
  const midAuctionTrades = () => Boolean(state) && state.status !== 'TRADE_WINDOW';
  let midTradeOpen = false;
  window.midTradeView = () => midTradeOpen && inSetBreak();
  if (activeTradeFilter === 'ALL') activeTradeFilter = 'INBOX';

  function tdCash() { return Math.max(0, Math.round(Number($('tradeCashLakhs')?.value) || 0)); }

  function meter(label, value, max, opts = {}) {
    const pct = max ? Math.max(0, Math.min(1, value / max)) : 0;
    const stateCls = opts.bad ? 'bad' : opts.warn ? 'warn' : 'ok';
    const mark = opts.mark ? `<i class="td-meter-mark" style="left:${Math.min(100, (opts.mark / max) * 100)}%"></i>` : '';
    return `
      <div class="td-meter ${stateCls}">
        <div class="td-meter-top"><span>${label}</span><strong class="mono">${opts.text || `${value}/${max}`}</strong></div>
        <div class="td-meter-bar"><i style="transform:scaleX(${pct})"></i>${mark}</div>
      </div>`;
  }

  function renderMyStrip(myTeam) {
    const el = $('tradeMyPurseInfo');
    if (!el) return;
    if (!myTeam) {
      el.innerHTML = '<div class="td-watch">You&rsquo;re watching this trade window. Claim a franchise in a new room to trade.</div>';
      return;
    }
    const s = state.settings;
    const start = myTeam.startingPurseLakhs || s.purseCr * 100;
    const minSq = Math.max(18, s.minSquad || 18);
    el.innerHTML = `
      <div class="td-me" style="--team-color:${myTeam.color}">
        ${crest(myTeam.id, 'md')}
        <div class="td-me-id"><strong>${escapeHtml(myTeam.name)}</strong><span>${escapeHtml(myTeam.ownerName || '')}</span></div>
      </div>
      <div class="td-me-meters">
        ${meter('Purse left', myTeam.purseLakhs, start, { text: cr(myTeam.purseLakhs) })}
        ${meter('Squad', myTeam.squad.length, s.maxSquad || 25, { mark: minSq, warn: !midAuctionTrades() && myTeam.squad.length < minSq })}
        ${meter('Overseas', myTeam.overseasCount, s.maxOverseas || 8)}
      </div>`;
  }

  function renderPartners(myId) {
    const bar = $('tradeTeamQuickBar');
    if (!bar) return [];
    const others = Object.values(state.teams).filter(t => t.id !== myId && (t.squad.length > 0 || midAuctionTrades()));
    if (!TD.partner || !others.some(t => t.id === TD.partner)) {
      TD.partner = others[0]?.id || null;
      TD.get.clear();
    }
    const pending = (state.trades || []).filter(tr => tr.status === 'PENDING');
    bar.innerHTML = others.map(t => {
      const n = pending.filter(tr => (tr.fromTeam === t.id && tr.toTeam === myId) || (tr.toTeam === t.id && tr.fromTeam === myId)).length;
      return `
      <button type="button" class="td-partner ${t.id === TD.partner ? 'active' : ''}" data-team="${t.id}" role="option" aria-selected="${t.id === TD.partner}" style="--team-color:${t.color}">
        ${crest(t.id, 'sm')}
        <span class="td-partner-id"><strong>${t.id}</strong><em class="mono">${cr(t.purseLakhs)}</em></span>
        <span class="td-partner-meta">${t.squad.length} players${t.isBot ? ' &middot; AI' : ''}</span>
        ${n ? `<span class="td-partner-badge">${n}</span>` : ''}
      </button>`;
    }).join('') || '<p class="muted">No other franchise has players yet.</p>';
    bar.querySelectorAll('.td-partner').forEach(b => {
      b.onclick = () => {
        if (TD.partner === b.dataset.team) return;
        TD.partner = b.dataset.team;
        TD.get.clear();
        renderTradeWindow();
      };
    });
    return others;
  }

  function renderRoleChips(side) {
    const wrap = document.querySelector(`.td-rolechips[data-for="${side}"]`);
    if (!wrap) return;
    const cur = side === 'give' ? TD.roleGive : TD.roleGet;
    wrap.innerHTML = ROLE_CHIPS.map(([k, l]) => `<button type="button" class="${k === cur ? 'active' : ''}" data-role="${k}">${l}</button>`).join('');
    wrap.querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        if (side === 'give') TD.roleGive = b.dataset.role; else TD.roleGet = b.dataset.role;
        renderTradeWindow();
      };
    });
  }

  function playerRow(p, picked, side) {
    const traded = p.tradedFrom ? `<span class="td-traded" title="Arrived in a trade">Traded</span>` : '';
    return `
      <button type="button" class="td-prow ${picked ? 'picked' : ''}" data-pid="${p.id}" data-side="${side}" aria-pressed="${picked}">
        <span class="td-check" aria-hidden="true"></span>
        <span class="td-prow-main">
          <strong>${escapeHtml(p.name)}</strong>
          <span>${ROLE_LABEL[p.role] || p.role}${p.overseas ? ' &middot; Overseas' : ''} &middot; ${cr(p.soldPrice)}</span>
        </span>
        ${traded}
        <span class="td-ovr mono">${p.ovr}</span>
      </button>`;
  }

  function renderSide(listEl, team, set, role, side, disabled) {
    if (!listEl) return;
    if (!team) { listEl.innerHTML = '<p class="td-empty">Pick a trade partner first.</p>'; return; }
    const rows = [...team.squad].sort(byRoleThenOvr).filter(p => role === 'ALL' || p.role === role);
    listEl.innerHTML = rows.map(p => playerRow(p, set.has(p.id), side)).join('')
      || `<p class="td-empty">${team.squad.length ? 'No players in this role.' : side === 'get' ? `${team.id} has no players yet. You can still sell them one for cash.` : 'You have no players yet. You can still buy one for cash.'}</p>`;
    listEl.classList.toggle('is-disabled', Boolean(disabled));
    listEl.querySelectorAll('.td-prow').forEach(b => {
      b.onclick = () => {
        if (disabled) return;
        const id = Number(b.dataset.pid);
        if (set.has(id)) set.delete(id);
        else {
          if (set.size >= 4) { showToast('Up to four players on each side.', 'info'); return; }
          set.add(id);
        }
        renderTradeWindow();
      };
    });
  }

  function simulate(myTeam, other) {
    const give = myTeam.squad.filter(p => TD.give.has(p.id));
    const get = other.squad.filter(p => TD.get.has(p.id));
    const cash = tdCash();
    const pay = TD.dir === 'pay' ? cash : 0;
    const ask = TD.dir === 'ask' ? cash : 0;
    const s = state.settings;
    const minReq = Math.max(18, s.minSquad || 18);
    const maxSq = s.maxSquad || 25;
    const maxOS = s.maxOverseas || 8;
    const mySq = myTeam.squad.length - give.length + get.length;
    const theirSq = other.squad.length - get.length + give.length;
    const myOS = myTeam.overseasCount - give.filter(p => p.overseas).length + get.filter(p => p.overseas).length;
    const theirOS = other.overseasCount - get.filter(p => p.overseas).length + give.filter(p => p.overseas).length;
    const myPurse = myTeam.purseLakhs - pay + ask;
    const theirPurse = other.purseLakhs + pay - ask;
    const issues = [];
    if (!give.length && !pay) issues.push('Add a player or cash to your side.');
    if (!get.length && !ask) issues.push('Pick what you want back.');
    if (pay > myTeam.purseLakhs) issues.push(`You only have ${cr(myTeam.purseLakhs)} to spend.`);
    if (ask > other.purseLakhs) issues.push(`${other.id} only has ${cr(other.purseLakhs)}.`);
    if (mySq > maxSq) issues.push(`You would have ${mySq} players (max ${maxSq}).`);
    if (theirSq > maxSq) issues.push(`${other.id} would have ${theirSq} players (max ${maxSq}).`);
    const mid = midAuctionTrades();
    const reserve = (len) => Math.max(0, minReq - len) * RESERVE_PER_SLOT;
    const headOk = (purse, len, team) => { const h = purse - reserve(len); return h >= 0 || h >= team.purseLakhs - reserve(team.squad.length); };
    const myMinOk = mid || !(mySq < minReq && mySq < myTeam.squad.length);
    const theirMinOk = mid || !(theirSq < minReq && theirSq < other.squad.length);
    const myPurseOk = myPurse >= 0 && (!mid || headOk(myPurse, mySq, myTeam));
    const theirPurseOk = theirPurse >= 0 && (!mid || headOk(theirPurse, theirSq, other));
    if (!theirMinOk) issues.push(`${other.id} would drop below ${minReq} players.`);
    if (!myMinOk) issues.push(`You would drop below ${minReq} players.`);
    if (mid && myPurse >= 0 && !myPurseOk) issues.push(`You must keep ${cr(reserve(mySq))} to fill ${plural(minReq - mySq, 'more slot')}.`);
    if (mid && theirPurse >= 0 && !theirPurseOk) issues.push(`${other.id} must keep ${cr(reserve(theirSq))} to fill ${plural(minReq - theirSq, 'more slot')}.`);
    if (myOS > maxOS && myOS > myTeam.overseasCount) issues.push(`You would have ${myOS} overseas (max ${maxOS}).`);
    if (theirOS > maxOS && theirOS > other.overseasCount) issues.push(`${other.id} would have ${theirOS} overseas (max ${maxOS}).`);
    const giveVal = give.reduce((a, p) => a + playerValue(p), 0) + pay;
    const getVal = get.reduce((a, p) => a + playerValue(p), 0) + ask;
    return { give, get, pay, ask, mySq, theirSq, myOS, theirOS, myPurse, theirPurse, minReq, maxSq, maxOS, issues, giveVal, getVal, myMinOk, theirMinOk, myPurseOk, theirPurseOk };
  }

  function sideChips(players, cashAmt) {
    const chips = players.map(p => `<span class="td-chip"><strong>${escapeHtml(p.name)}</strong><em>${p.role} &middot; ${p.ovr}</em></span>`);
    if (cashAmt) chips.push(`<span class="td-chip cash"><strong class="mono">${cr(cashAmt)}</strong><em>cash</em></span>`);
    return chips.join('') || '<span class="td-chip ghost">Nothing yet</span>';
  }

  function renderSummary(myTeam, other) {
    const box = $('tradeDealPreview');
    const send = $('btnProposeTrade');
    if (!box) return;
    if (!myTeam || !other) {
      box.innerHTML = '<p class="td-empty">Claim a franchise and pick a partner to build a deal.</p>';
      if (send) send.disabled = true;
      return;
    }
    const sim = simulate(myTeam, other);
    const total = Math.max(1, sim.giveVal + sim.getVal);
    const tilt = sim.giveVal && sim.getVal ? (sim.getVal - sim.giveVal) / Math.max(sim.giveVal, sim.getVal) : 0;
    const verdict = !sim.giveVal || !sim.getVal ? { k: 'idle', t: 'Add both sides to see the balance' }
      : tilt > 0.18 ? { k: 'steal', t: 'You win this deal on paper' }
      : tilt < -0.18 ? { k: 'over', t: 'You are paying over the odds' }
      : { k: 'fair', t: 'Fair deal' };
    const aiLine = other.isBot && sim.giveVal && sim.getVal
      ? `<span class="td-ai ${sim.giveVal >= sim.getVal * 0.92 ? 'yes' : 'no'}">${other.id} AI: ${sim.giveVal >= sim.getVal * 0.92 ? 'likely to accept' : 'likely to say no'}</span>`
      : '';
    const chk = (label, ok, txt) => `<li class="${ok ? 'ok' : 'bad'}"><span>${label}</span><strong class="mono">${txt}</strong></li>`;
    box.innerHTML = `
      <div class="td-deal" style="--give:${myTeam.color};--get:${other.color}">
        <div class="td-deal-side">
          <div class="td-deal-head">${crest(myTeam.id)}<span>You give</span></div>
          <div class="td-chips">${sideChips(sim.give, sim.pay)}</div>
        </div>
        <div class="td-deal-swap" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/></svg></div>
        <div class="td-deal-side">
          <div class="td-deal-head">${crest(other.id)}<span>You get</span></div>
          <div class="td-chips">${sideChips(sim.get, sim.ask)}</div>
        </div>
      </div>
      <div class="td-balance ${verdict.k}">
        <div class="td-balance-bar"><i style="width:${(sim.giveVal / total) * 100}%"></i></div>
        <div class="td-balance-line"><strong>${verdict.t}</strong>${aiLine}</div>
      </div>
      <div class="td-checks">
        <ul>
          <li class="td-checks-title">${myTeam.id} after</li>
          ${chk('Purse', sim.myPurseOk, cr(sim.myPurse))}
          ${chk('Squad', sim.mySq <= sim.maxSq && sim.myMinOk, `${sim.mySq}/${sim.maxSq}`)}
          ${chk('Overseas', !(sim.myOS > sim.maxOS && sim.myOS > myTeam.overseasCount), `${sim.myOS}/${sim.maxOS}`)}
        </ul>
        <ul>
          <li class="td-checks-title">${other.id} after</li>
          ${chk('Purse', sim.theirPurseOk, cr(sim.theirPurse))}
          ${chk('Squad', sim.theirSq <= sim.maxSq && sim.theirMinOk, `${sim.theirSq}/${sim.maxSq}`)}
          ${chk('Overseas', !(sim.theirOS > sim.maxOS && sim.theirOS > other.overseasCount), `${sim.theirOS}/${sim.maxOS}`)}
        </ul>
      </div>
      ${sim.issues.length && (sim.give.length || sim.get.length || sim.pay || sim.ask) ? `<p class="td-issue">${escapeHtml(sim.issues[0])}</p>` : ''}`;
    if (send) {
      send.disabled = sim.issues.length > 0;
      send.textContent = other.isBot ? `Send to ${other.id} (AI decides instantly)` : `Send offer to ${other.id}`;
    }
  }

  function tradeSide(tr, which) {
    const players = which === 'from'
      ? (tr.offerPlayers || (tr.offerPlayerName ? [{ name: tr.offerPlayerName }] : []))
      : (tr.requestPlayers || (tr.requestPlayerName ? [{ name: tr.requestPlayerName }] : []));
    const cash = which === 'from' ? tr.cashLakhs : tr.askCashLakhs;
    const chips = players.map(p => `<span class="td-chip"><strong>${escapeHtml(p.name)}</strong>${p.role ? `<em>${p.role} &middot; ${p.ovr}</em>` : ''}</span>`);
    if (cash > 0) chips.push(`<span class="td-chip cash"><strong class="mono">${cr(cash)}</strong><em>cash</em></span>`);
    return chips.join('') || '<span class="td-chip ghost">Nothing</span>';
  }

  const STATUS_TEXT = { PENDING: 'Waiting', ACCEPTED: 'Done', DECLINED: 'Declined', CANCELLED: 'Cancelled', EXPIRED: 'Expired' };

  function renderLedger(myId) {
    const all = (state.trades || []).slice().reverse();
    const inbox = all.filter(tr => tr.status === 'PENDING' && tr.toTeam === myId);
    if (!myId && activeTradeFilter !== 'ALL') activeTradeFilter = 'ALL';
    const list = all.filter(tr => activeTradeFilter === 'INBOX' ? (tr.toTeam === myId && tr.status === 'PENDING')
      : activeTradeFilter === 'SENT' ? tr.fromTeam === myId : true);
    const done = all.filter(tr => tr.status === 'ACCEPTED').length;
    if ($('tradeLedgerCount')) $('tradeLedgerCount').textContent = `${plural(done, 'deal')} done`;
    document.querySelectorAll('#tradeFilterPills .filter-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tfilter === activeTradeFilter);
      if (btn.dataset.tfilter === 'INBOX') btn.innerHTML = `Inbox${inbox.length ? ` <span class="td-count">${inbox.length}</span>` : ''}`;
    });
    const mLedger = document.querySelector('#mobileTradeSeg [data-mtrade="ledger"]');
    if (mLedger) mLedger.innerHTML = `Offers${inbox.length ? ` <span class="td-count">${inbox.length}</span>` : ''}`;
    const feed = $('tradeFeedList');
    if (!feed) return;
    if (!list.length) {
      const msg = activeTradeFilter === 'INBOX' ? ['No offers waiting', 'When another manager sends you a deal, it lands here.']
        : activeTradeFilter === 'SENT' ? ['You haven&rsquo;t sent anything yet', 'Build a deal on the left and send it.']
        : ['No trades yet', 'Completed and pending deals from every franchise show up here.'];
      feed.innerHTML = `<div class="td-empty-card"><strong>${msg[0]}</strong><p>${msg[1]}</p></div>`;
      return;
    }
    feed.innerHTML = list.map(tr => {
      const fromT = state.teams[tr.fromTeam];
      const toT = state.teams[tr.toTeam];
      const incoming = tr.status === 'PENDING' && tr.toTeam === myId;
      const outgoing = tr.status === 'PENDING' && tr.fromTeam === myId;
      return `
        <article class="td-offer ${tr.status.toLowerCase()} ${incoming ? 'incoming' : ''}">
          <header>
            <span class="td-offer-teams">${crest(tr.fromTeam)}<strong>${tr.fromTeam}</strong><span class="td-arrow">&rarr;</span>${crest(tr.toTeam)}<strong>${tr.toTeam}</strong></span>
            <span class="td-status ${tr.status.toLowerCase()}">${STATUS_TEXT[tr.status] || tr.status}</span>
          </header>
          <div class="td-offer-legs">
            <div><span class="td-leg-lbl">${tr.fromTeam} gives</span><div class="td-chips">${tradeSide(tr, 'from')}</div></div>
            <div><span class="td-leg-lbl">${tr.toTeam} gives</span><div class="td-chips">${tradeSide(tr, 'to')}</div></div>
          </div>
          ${tr.note ? `<p class="td-offer-note">&ldquo;${escapeHtml(tr.note)}&rdquo;</p>` : ''}
          <footer>
            <span class="td-offer-time mono">${tr.afterSet ? `<span class="td-offer-when">After Set ${tr.afterSet}</span>` : ''}${escapeHtml(tr.completedAt || tr.createdAt || '')}</span>
            ${incoming ? `
              <div class="td-offer-actions">
                <button type="button" class="btn btn-ghost btn-xs" data-act="decline" data-id="${tr.id}">Decline</button>
                <button type="button" class="btn btn-secondary btn-xs" data-act="counter" data-id="${tr.id}">Counter</button>
                <button type="button" class="btn btn-primary btn-xs" data-act="accept" data-id="${tr.id}">Accept</button>
              </div>` : ''}
            ${outgoing ? `<div class="td-offer-actions"><button type="button" class="btn btn-ghost btn-xs" data-act="cancel" data-id="${tr.id}">Withdraw offer</button></div>` : ''}
          </footer>
        </article>`;
    }).join('');
    feed.querySelectorAll('[data-act]').forEach(b => {
      b.onclick = () => {
        const tr = (state.trades || []).find(x => x.id === b.dataset.id);
        if (!tr) return;
        if (b.dataset.act === 'counter') return loadCounter(tr);
        const accept = b.dataset.act === 'accept';
        socket.emit('trade:respond', { tradeId: tr.id, accept }, (res) => {
          if (!res?.ok && res?.error) return showToast(res.error, 'err');
          showToast(accept ? 'Deal done. Squads updated.' : b.dataset.act === 'cancel' ? 'Offer withdrawn.' : 'Offer declined.', accept ? 'ok' : 'info');
        });
      };
    });
  }

  function loadCounter(tr) {
    TD.partner = tr.fromTeam;
    TD.give = new Set(tr.requestPlayerIds || (tr.requestPlayerId ? [tr.requestPlayerId] : []));
    TD.get = new Set(tr.offerPlayerIds || (tr.offerPlayerId ? [tr.offerPlayerId] : []));
    TD.roleGive = 'ALL'; TD.roleGet = 'ALL';
    if (tr.cashLakhs > 0) { TD.dir = 'ask'; $('tradeCashLakhs').value = String(tr.cashLakhs); }
    else if (tr.askCashLakhs > 0) { TD.dir = 'pay'; $('tradeCashLakhs').value = String(tr.askCashLakhs); }
    else $('tradeCashLakhs').value = '0';
    document.querySelector('#mobileTradeSeg [data-mtrade="build"]')?.click();
    renderTradeWindow();
    document.querySelector('.td-builder')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('Their offer is loaded. Adjust it and send it back.', 'info');
  }

  const TRADE_HEAD_DEFAULT = {
    eyebrow: $('tradeWindowEyebrow')?.innerHTML || '',
    sub: $('tradeWindowSub')?.textContent || '',
    note: $('tradeRulesNote')?.textContent || ''
  };
  function syncTradeHeader() {
    const mid = midAuctionTrades();
    const sb = state.setBreak;
    $('viewTrades')?.classList.toggle('td-midbreak', mid);
    $('midTradeCtrls')?.classList.toggle('hidden', !mid);
    if (mid) $('hostTradeCtrls')?.classList.add('hidden');
    if ($('tradeWindowEyebrow')) $('tradeWindowEyebrow').innerHTML = mid ? `Set break &middot; ${escapeHtml(sb?.completedName || 'Set')} done` : TRADE_HEAD_DEFAULT.eyebrow;
    if ($('tradeWindowSub')) $('tradeWindowSub').textContent = mid
      ? 'Deals done now count straight away. Offers nobody answers lapse when bidding resumes, and a new offer always leaves at least 30 seconds to answer it.'
      : TRADE_HEAD_DEFAULT.sub;
    if ($('tradeRulesNote')) $('tradeRulesNote').textContent = mid
      ? `Tap a franchise to open its squad. The ${Math.max(18, state.settings.minSquad || 18)}-player minimum waits until the auction ends; until then each side keeps ₹30L for every slot it still has to fill.`
      : TRADE_HEAD_DEFAULT.note;
    if ($('btnBackToAuction')) $('btnBackToAuction').textContent = isHost() ? 'Pick the next set' : 'Back to the auction';
  }

  window.renderTradeWindow = function renderTradeWindowV17() {
    if (!state) return;
    syncTradeHeader();
    const myId = myTeamId();
    const myTeam = myId ? state.teams[myId] : null;
    renderMyStrip(myTeam);
    renderPartners(myId);
    const other = TD.partner ? state.teams[TD.partner] : null;
    if (myTeam) [...TD.give].forEach(id => { if (!myTeam.squad.some(p => p.id === id)) TD.give.delete(id); });
    if (other) [...TD.get].forEach(id => { if (!other.squad.some(p => p.id === id)) TD.get.delete(id); });
    if ($('tdGiveTeam')) $('tdGiveTeam').innerHTML = myTeam ? `${crest(myTeam.id)}${myTeam.id}` : '';
    if ($('tdGetTeam')) $('tdGetTeam').innerHTML = other ? `${crest(other.id)}${other.id}` : '';
    renderRoleChips('give');
    renderRoleChips('get');
    renderSide($('tdGiveList'), myTeam, TD.give, TD.roleGive, 'give', !myTeam);
    renderSide($('tdGetList'), other, TD.get, TD.roleGet, 'get', !myTeam);
    document.querySelectorAll('#tdCashDir button').forEach(b => b.classList.toggle('active', b.dataset.dir === TD.dir));
    renderSummary(myTeam, other);
    renderLedger(myId);
  };

  document.querySelectorAll('#tdCashDir button').forEach(b => {
    b.onclick = () => { TD.dir = b.dataset.dir; renderTradeWindow(); };
  });
  $('tradeCashLakhs')?.addEventListener('input', () => renderTradeWindow());
  document.querySelectorAll('.td-cash [data-cash-step]').forEach(b => {
    b.onclick = () => {
      const input = $('tradeCashLakhs');
      input.value = String(Math.max(0, (Number(input.value) || 0) + Number(b.dataset.cashStep)));
      renderTradeWindow();
    };
  });
  document.querySelectorAll('.td-cash .cash-chip').forEach(b => {
    b.onclick = () => {
      const input = $('tradeCashLakhs');
      const add = Number(b.dataset.addCash) || 0;
      input.value = add === 0 ? '0' : String((Number(input.value) || 0) + add);
      renderTradeWindow();
    };
  });
  document.querySelectorAll('#tradeFilterPills .filter-pill').forEach(b => {
    b.onclick = () => { activeTradeFilter = b.dataset.tfilter; renderTradeWindow(); };
  });
  $('btnProposeTrade')?.addEventListener('click', () => {
    const myId = myTeamId();
    if (!myId || !TD.partner) return;
    const cash = tdCash();
    const payload = {
      toTeamId: TD.partner,
      offerPlayerIds: [...TD.give],
      requestPlayerIds: [...TD.get],
      cashLakhs: TD.dir === 'pay' ? cash : 0,
      askCashLakhs: TD.dir === 'ask' ? cash : 0,
      note: $('tdNote')?.value || ''
    };
    const btn = $('btnProposeTrade');
    btn.disabled = true;
    socket.emit('trade:propose', payload, (res) => {
      btn.disabled = false;
      if (!res?.ok) { showToast(res?.error || 'That offer could not be sent.', 'err'); renderTradeWindow(); return; }
      showToast(res.autoAccepted ? `${TD.partner} accepted. Deal done.` : `Offer sent to ${TD.partner}.`, 'ok');
      TD.give.clear(); TD.get.clear();
      $('tradeCashLakhs').value = '0';
      if ($('tdNote')) $('tdNote').value = '';
      renderTradeWindow();
    });
  });

  /* ---------------------------------------------------------------------------
     MATCH SHEET: XI in batting order, C / VC, impact subs, bowling plan
  --------------------------------------------------------------------------- */
  let pickedViceId = null;
  let xbRole = 'ALL';
  const SLOT_HINT = ['Opener', 'Opener', 'No. 3', 'Middle order', 'Middle order', 'Finisher', 'Finisher', 'Lower order', 'Tail', 'Tail', 'Tail'];
  const XB_FILTERS = [['ALL', 'All'], ['BAT', 'Batters'], ['WK', 'Keepers'], ['AR', 'All-rounders'], ['BOWL', 'Bowlers'], ['OS', 'Overseas']];

  function bowlStyle(p) {
    const st = String(p.style || '');
    if (st.includes('/')) { const b = st.split('/').slice(1).join('/').trim(); return /WK/i.test(b) ? '' : b; }
    return p.role === 'BOWL' ? st : '';
  }
  const canBowl = (p) => p.role === 'BOWL' || p.role === 'AR' || Boolean(bowlStyle(p));
  const isSpin = (p) => /OB|LB|SLA|LALC|Mystery|Leg|Off|Ambi/i.test(bowlStyle(p)) || (p.tags || []).some(t => /Spin|Leggie|Googly/i.test(t));

  // Impact subs: four from the bench, but only Indian players count once the XI
  // already has four overseas. A thin bench lowers the requirement (server mirrors this).
  function xbLimits(team, xiIds) {
    const reqXI = Math.min(11, team.squad.length);
    const ids = new Set(xiIds || (team.xiLocked ? (team.selectedXI || []).map(p => Number(p?.id ?? p)) : pickedXIOrder));
    const osXI = team.squad.filter(p => ids.has(p.id) && p.overseas).length;
    const bench = team.squad.filter(p => !ids.has(p.id));
    const eligible = osXI >= 4 ? bench.filter(p => !p.overseas).length : bench.length;
    const reqImp = Math.min(4, Math.max(0, team.squad.length - reqXI), eligible);
    const indAvail = team.squad.filter(p => !p.overseas).length;
    const maxOv = Math.max(4, reqXI - indAvail);
    return { reqXI, reqImp, maxOv };
  }

  function xbView(team) {
    if (team.xiLocked) {
      const plan = team.bowlingPlan || {};
      const ids = (arr) => new Set((arr || []).map(x => Number(x?.id ?? x)));
      return {
        locked: true,
        xi: (team.selectedXI || []).map(x => team.squad.find(p => p.id === x.id) || x),
        imp: (team.selectedImpactSubs || []).map(x => team.squad.find(p => p.id === x.id) || x),
        cap: team.captain?.id ?? null,
        vc: team.viceCaptain?.id ?? null,
        plan: { powerplay: ids(plan.powerplay), middle: ids(plan.middle), death: ids(plan.death) }
      };
    }
    const byId = new Map(team.squad.map(p => [p.id, p]));
    pickedXIOrder = pickedXIOrder.filter(id => byId.has(id));
    [...pickedImpactIds].forEach(id => { if (!byId.has(id) || pickedXIOrder.includes(id)) pickedImpactIds.delete(id); });
    if (pickedCaptainId !== null && !pickedXIOrder.includes(pickedCaptainId)) pickedCaptainId = null;
    if (pickedViceId !== null && (!pickedXIOrder.includes(pickedViceId) || pickedViceId === pickedCaptainId)) pickedViceId = null;
    return {
      locked: false,
      xi: pickedXIOrder.map(id => byId.get(id)),
      imp: [...pickedImpactIds].map(id => byId.get(id)).filter(Boolean),
      cap: pickedCaptainId,
      vc: pickedViceId,
      plan: pickedBowlingPlan
    };
  }

  function xbMeters(team, v, lim) {
    const os = v.xi.filter(p => p.overseas).length;
    const wk = v.xi.some(p => p.role === 'WK');
    const bowlOpts = v.xi.filter(p => p.role === 'BOWL' || p.role === 'AR').length;
    const pool = [...v.xi];
    const bestImp = [...v.imp].sort((a, b) => b.ovr - a.ovr)[0];
    if (bestImp) pool.push(bestImp);
    const avg = pool.length ? (pool.reduce((a, p) => a + p.ovr, 0) / pool.length) : 0;
    const roles = ['BAT', 'WK', 'AR', 'BOWL'].map(r => `${v.xi.filter(p => p.role === r).length} ${r}`).join(' &middot; ');
    const items = [
      { k: 'XI', v: `${v.xi.length}/${lim.reqXI}`, s: v.xi.length === lim.reqXI ? 'ok' : 'todo' },
      { k: 'Overseas', v: `${os}/4`, s: os > lim.maxOv ? 'bad' : os === 4 ? 'full' : 'ok' },
      { k: 'Keeper', v: wk ? 'In' : 'None', s: wk ? 'ok' : 'warn' },
      { k: 'Bowling options', v: String(bowlOpts), s: bowlOpts >= 5 ? 'ok' : 'warn' },
      armbandMeter(v),
      { k: 'Vice-captain', v: v.vc ? 'Set' : 'Optional', s: v.vc ? 'ok' : 'idle' },
      { k: 'Impact subs', v: `${v.imp.length}/${lim.reqImp}`, s: v.imp.length === lim.reqImp ? 'ok' : 'todo' }
    ];
    $('xbMeters').innerHTML = items.map(i => `<div class="xb-meter ${i.s}"><span>${i.k}</span><strong class="mono">${i.v}</strong></div>`).join('');
    $('xbStrength').innerHTML = pool.length ? `<span>XII average</span><strong class="mono">${avg.toFixed(1)}</strong>` : '';
    if ($('xbRoleMix')) $('xbRoleMix').innerHTML = v.xi.length ? roles : '';
    $('xbImpactCount').textContent = `${v.imp.length} / ${lim.reqImp}`;
  }

  // ---------- Armband: captaincy is worth Playing XII points ----------
  const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toFixed(1)}`;
  function armbandReview(v) {
    const C = window.IPLCaptaincy;
    return C && v.xi.length ? C.review(v.xi, v.cap, v.vc) : null;
  }
  function armbandMeter(v) {
    const rv = armbandReview(v);
    if (!v.cap || !rv) return { k: 'Captain', v: 'None', s: 'todo' };
    return { k: 'Armband', v: signed(rv.total), s: rv.missed >= 0.5 ? 'warn' : 'ok' };
  }
  function xbArmband(team, v) {
    const el = $('xbArmband');
    if (!el) return;
    const rv = armbandReview(v);
    el.classList.toggle('hidden', !rv);
    if (!rv) { el.innerHTML = ''; return; }
    const C = window.IPLCaptaincy;
    const bp = rv.best;
    const bestText = bp && bp.captain
      ? `${escapeHtml(bp.captain.name)} as captain${bp.vice ? ` and ${escapeHtml(bp.vice.name)} as vice` : ''}`
      : '';
    const canFix = !v.locked && bp && bp.captain && (bp.captain.id !== v.cap || (bp.vice && bp.vice.id !== v.vc));
    const partial = v.xi.length < Math.min(11, team.squad.length);
    let hint;
    if (!rv.captain) {
      hint = `<p class="xb-arm-hint todo">No captain yet, which costs ${Math.abs(C.constants.NO_CAPTAIN)} XII points.${bestText ? ` Best pick: ${bestText} (${signed(bp.total)}).` : ''}</p>`;
    } else if (rv.missed >= 0.5) {
      hint = `<p class="xb-arm-hint warn">${bestText} scores ${signed(bp.total)}, ${rv.missed.toFixed(1)} more than your current choice.</p>`;
    } else {
      hint = `<p class="xb-arm-hint ok">Best armband in this XI${partial ? ' so far' : ''}.</p>`;
    }
    const pr = rv.parts || {};
    const chips = rv.captain ? [
      ['Leadership', pr.leadership], ['Form', pr.form], ['Role', pr.role],
      ...(pr.place ? [['Place in side', pr.place]] : []),
      [rv.vice ? `Vice: ${rv.vice.name}` : 'No vice-captain', rv.vcPts],
      ...(rv.groupPts ? [[`Leaders on the field (${rv.group.length})`, rv.groupPts]] : [])
    ] : [];
    const cls = rv.total >= 2 ? 'good' : rv.total >= 0 ? 'mid' : 'bad';
    el.innerHTML = `
      <div class="xb-arm-top">
        <span class="xb-arm-badge" aria-hidden="true">C</span>
        <div class="xb-arm-id">
          <strong>${rv.captain ? escapeHtml(rv.captain.name) : 'No captain'}</strong>
          <em>${rv.captain ? `${rv.tier} leader &middot; ${rv.captain.lead}/99${rv.captain.label ? ` &middot; ${escapeHtml(rv.captain.label)}` : ''}` : 'Tap C on a player in your XI'}</em>
        </div>
        <div class="xb-arm-score ${cls}"><strong class="mono">${signed(rv.total)}</strong><span>XII points</span></div>
      </div>
      ${chips.length ? `<div class="xb-arm-parts">${chips.map(([l, n]) => `<span class="${n > 0 ? 'up' : n < 0 ? 'down' : ''}">${escapeHtml(l)} <b class="mono">${signed(n)}</b></span>`).join('')}</div>` : ''}
      <div class="xb-arm-foot">${hint}${canFix ? '<button type="button" class="btn btn-secondary btn-sm" id="xbUseBestArmband">Use best pair</button>' : ''}</div>`;
    const fix = $('xbUseBestArmband');
    if (fix) fix.onclick = () => {
      pickedCaptainId = bp.captain.id;
      pickedViceId = bp.vice ? bp.vice.id : null;
      showToast(`${bp.captain.name} is captain${bp.vice ? `, ${bp.vice.name} vice` : ''}. Armband ${signed(bp.total)}.`, 'ok');
      renderSelectXI();
    };
  }

  function xbPool(team, v, lim) {
    $('xbFilters').innerHTML = XB_FILTERS.map(([k, l]) => `<button type="button" class="${xbRole === k ? 'active' : ''}" data-f="${k}">${l}</button>`).join('');
    $('xbFilters').querySelectorAll('button').forEach(b => { b.onclick = () => { xbRole = b.dataset.f; renderSelectXI(); }; });
    const xiPos = new Map(v.xi.map((p, i) => [p.id, i]));
    const impSet = new Set(v.imp.map(p => p.id));
    const rows = [...team.squad].sort(byRoleThenOvr).filter(p => xbRole === 'ALL' || (xbRole === 'OS' ? p.overseas : p.role === xbRole));
    $('xiSquadGrid').innerHTML = rows.map(p => {
      const inXI = xiPos.has(p.id);
      const inImp = impSet.has(p.id);
      const tag = inXI ? `<span class="xb-pc-state xi">#${xiPos.get(p.id) + 1}</span>` : (inImp && v.locked) ? '<span class="xb-pc-state sub">Sub</span>' : '<span class="xb-pc-state"></span>';
      return `
        <div class="xb-pc ${inXI ? 'in-xi' : ''} ${inImp ? 'in-sub' : ''}" data-pid="${p.id}" role="button" tabindex="0" aria-pressed="${inXI}">
          <span class="xb-role r-${p.role}">${p.role}</span>
          <span class="xb-pc-main"><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.country)}${p.overseas ? ' &middot; Overseas' : ''} &middot; ${escapeHtml(p.style || '')}${p.form === 'HOT' ? ' &middot; <b class="xb-hot">In form</b>' : ''}</span></span>
          <span class="xb-ovr mono">${p.ovr}</span>
          ${v.locked ? tag : `${tag}<button type="button" class="xb-subbtn ${inImp ? 'on' : ''}" data-sub="${p.id}" ${inXI ? 'disabled' : ''} aria-label="${inImp ? 'Remove from' : 'Add to'} impact subs">${inImp ? 'Sub &#10003;' : '+ Sub'}</button>`}
        </div>`;
    }).join('');
    if (v.locked) return;
    $('xiSquadGrid').querySelectorAll('.xb-pc').forEach(card => {
      const act = () => toggleXI(team, Number(card.dataset.pid), lim);
      card.onclick = (e) => { if (!e.target.closest('.xb-subbtn')) act(); };
      card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });
    $('xiSquadGrid').querySelectorAll('.xb-subbtn').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); toggleImpact(team, Number(b.dataset.sub), lim); };
    });
  }

  function toggleXI(team, pid, lim) {
    const p = team.squad.find(x => x.id === pid);
    if (!p) return;
    if (pickedXIOrder.includes(pid)) {
      pickedXIOrder = pickedXIOrder.filter(id => id !== pid);
      ['powerplay', 'middle', 'death'].forEach(k => pickedBowlingPlan[k].delete(pid));
    } else {
      if (pickedXIOrder.length >= lim.reqXI) return showToast('Your XI is full. Remove someone first, or add them as a sub.', 'info');
      const os = pickedXIOrder.filter(id => team.squad.find(x => x.id === id)?.overseas).length;
      if (p.overseas && os >= lim.maxOv) return showToast('Four overseas players is the limit in the XI.', 'err');
      pickedImpactIds.delete(pid);
      pickedXIOrder.push(pid);
      if (p.overseas && os + 1 >= 4) {
        const osSubs = [...pickedImpactIds].filter(id => team.squad.find(x => x.id === id)?.overseas);
        if (osSubs.length) {
          osSubs.forEach(id => pickedImpactIds.delete(id));
          showToast(`Four overseas in the XI, so subs must be Indian. Removed ${osSubs.length} overseas sub${osSubs.length === 1 ? '' : 's'}.`, 'info');
        }
      }
      const lim2 = xbLimits(team);
      if (pickedXIOrder.length === lim2.reqXI && pickedImpactIds.size < lim2.reqImp) showToast('XI complete. Now pick your impact subs.', 'ok');
    }
    renderSelectXI();
  }

  function toggleImpact(team, pid, lim) {
    const p = team.squad.find(x => x.id === pid);
    if (!p || pickedXIOrder.includes(pid)) return;
    if (pickedImpactIds.has(pid)) pickedImpactIds.delete(pid);
    else {
      if (pickedImpactIds.size >= lim.reqImp) return showToast(`Only ${lim.reqImp} impact subs allowed.`, 'info');
      const osXI = pickedXIOrder.filter(id => team.squad.find(x => x.id === id)?.overseas).length;
      if (p.overseas && osXI >= 4) return showToast('With four overseas in the XI, every impact sub must be Indian.', 'err');
      pickedImpactIds.add(pid);
    }
    renderSelectXI();
  }

  function xbSheet(team, v, lim) {
    const list = $('xiBattingOrderList');
    const rows = [];
    for (let i = 0; i < lim.reqXI; i++) {
      const p = v.xi[i];
      if (!p) { rows.push(`<li class="xb-row empty"><span class="xb-slot mono">${i + 1}</span><span class="xb-row-hint">${SLOT_HINT[i] || 'Player'}</span></li>`); continue; }
      const isC = v.cap === p.id;
      const isVC = v.vc === p.id;
      rows.push(`
        <li class="xb-row ${isC ? 'is-c' : ''}" data-pid="${p.id}" ${v.locked ? '' : 'draggable="true"'}>
          <span class="xb-slot mono">${i + 1}</span>
          <span class="xb-row-main"><strong>${escapeHtml(p.name)}${isC ? ' <b class="xb-badge c">C</b>' : ''}${isVC ? ' <b class="xb-badge vc">VC</b>' : ''}</strong><span>${SLOT_HINT[i] || ''} &middot; ${ROLE_LABEL[p.role] || p.role}${p.overseas ? ' &middot; Overseas' : ''}${(p.captaincy || 60) >= 80 ? ` &middot; <b class="xb-leadtag ${(p.captaincy || 60) >= 90 ? 'elite' : ''}">Lead ${p.captaincy}</b>` : ''}</span></span>
          <span class="xb-ovr mono">${p.ovr}</span>
          ${v.locked ? '' : `
          <span class="xb-row-tools">
            <button type="button" class="xb-lead ${isC ? 'on' : ''}" data-cap="${p.id}" aria-pressed="${isC}" title="Make captain · leadership ${p.captaincy || 60}">C</button>
            <button type="button" class="xb-lead vc ${isVC ? 'on' : ''}" data-vc="${p.id}" aria-pressed="${isVC}" title="Make vice-captain · leadership ${p.captaincy || 60}">VC</button>
            <button type="button" class="xb-move" data-move="-1" data-i="${i}" aria-label="Move up" ${i === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="m6 15 6-6 6 6"/></svg></button>
            <button type="button" class="xb-move" data-move="1" data-i="${i}" aria-label="Move down" ${i === v.xi.length - 1 ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>
            <button type="button" class="xb-x" data-x="${p.id}" aria-label="Remove ${escapeHtml(p.name)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
          </span>`}
        </li>`);
    }
    list.innerHTML = rows.join('');
    const imp = $('xbImpactList');
    const impRows = [];
    for (let i = 0; i < lim.reqImp; i++) {
      const p = v.imp[i];
      impRows.push(p
        ? `<div class="xb-imp"><span class="xb-role r-${p.role}">${p.role}</span><strong>${escapeHtml(p.name)}</strong><span class="xb-ovr mono">${p.ovr}</span>${v.locked ? '' : `<button type="button" class="xb-x" data-unsub="${p.id}" aria-label="Remove sub"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`}</div>`
        : '<div class="xb-imp empty">Pick a sub from the squad</div>');
    }
    imp.innerHTML = impRows.join('');
    if (v.locked) return;
    list.querySelectorAll('[data-cap]').forEach(b => { b.onclick = () => { const id = Number(b.dataset.cap); pickedCaptainId = pickedCaptainId === id ? null : id; if (pickedViceId === id) pickedViceId = null; renderSelectXI(); }; });
    list.querySelectorAll('[data-vc]').forEach(b => { b.onclick = () => { const id = Number(b.dataset.vc); pickedViceId = pickedViceId === id ? null : id; if (pickedCaptainId === id) pickedCaptainId = null; renderSelectXI(); }; });
    list.querySelectorAll('[data-move]').forEach(b => {
      b.onclick = () => {
        const i = Number(b.dataset.i); const j = i + Number(b.dataset.move);
        if (j < 0 || j >= pickedXIOrder.length) return;
        [pickedXIOrder[i], pickedXIOrder[j]] = [pickedXIOrder[j], pickedXIOrder[i]];
        renderSelectXI();
      };
    });
    list.querySelectorAll('[data-x]').forEach(b => { b.onclick = () => toggleXI(team, Number(b.dataset.x), lim); });
    imp.querySelectorAll('[data-unsub]').forEach(b => { b.onclick = () => toggleImpact(team, Number(b.dataset.unsub), lim); });
    // Drag to reorder (desktop)
    let dragId = null;
    list.querySelectorAll('.xb-row[draggable]').forEach(row => {
      row.addEventListener('dragstart', (e) => { dragId = Number(row.dataset.pid); row.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
      row.addEventListener('dragend', () => { row.classList.remove('dragging'); list.querySelectorAll('.drop-target').forEach(r => r.classList.remove('drop-target')); });
      row.addEventListener('dragover', (e) => { e.preventDefault(); row.classList.add('drop-target'); });
      row.addEventListener('dragleave', () => row.classList.remove('drop-target'));
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        const target = Number(row.dataset.pid);
        if (!dragId || dragId === target) return;
        const from = pickedXIOrder.indexOf(dragId);
        const to = pickedXIOrder.indexOf(target);
        pickedXIOrder.splice(from, 1);
        pickedXIOrder.splice(to, 0, dragId);
        renderSelectXI();
      });
    });
  }

  function xbBowling(team, v) {
    const grid = $('xiBowlingOrderList');
    const pool = [...v.xi, ...v.imp].filter(canBowl).sort((a, b) => (a.role === 'BOWL' ? 0 : 1) - (b.role === 'BOWL' ? 0 : 1) || b.ovr - a.ovr);
    const phases = [['powerplay', 'Powerplay'], ['middle', 'Middle'], ['death', 'Death']];
    if (!pool.length) { grid.innerHTML = '<p class="td-empty">Add bowlers or all-rounders to your XI to plan the overs.</p>'; return; }
    const count = (k) => pool.filter(p => v.plan[k].has(p.id)).length;
    grid.innerHTML = `
      <div class="xb-bowl-row head"><span>Bowler</span>${phases.map(([k, l]) => `<span class="${count(k) >= 2 && count(k) <= 4 ? 'ok' : ''}">${l}<em>${count(k)}</em></span>`).join('')}</div>
      ${pool.map(p => {
        const sub = v.imp.some(x => x.id === p.id);
        const kind = isSpin(p) ? 'Spin' : bowlStyle(p) ? 'Pace' : 'Part-time';
        return `<div class="xb-bowl-row">
          <span class="xb-bowl-name"><strong>${escapeHtml(p.name)}</strong><em>${kind}${sub ? ' &middot; sub' : ''} &middot; ${p.ovr}</em></span>
          ${phases.map(([k]) => `<button type="button" class="xb-ph ${v.plan[k].has(p.id) ? 'on' : ''}" data-ph="${k}" data-pid="${p.id}" aria-pressed="${v.plan[k].has(p.id)}" ${v.locked ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg></button>`).join('')}
        </div>`;
      }).join('')}`;
    if (v.locked) return;
    grid.querySelectorAll('.xb-ph').forEach(b => {
      b.onclick = () => {
        const set = pickedBowlingPlan[b.dataset.ph];
        const id = Number(b.dataset.pid);
        if (set.has(id)) set.delete(id); else set.add(id);
        renderSelectXI();
      };
    });
  }

  function xbLockbar(team, v, lim) {
    const btn = $('btnLockXI');
    const hint = $('xbLockHint');
    if (v.locked) {
      btn.disabled = true;
      btn.textContent = 'Match sheet locked';
      hint.innerHTML = `<strong>Locked.</strong> ${team.captain?.name ? `Captain ${escapeHtml(team.captain.name)}. ` : ''}Waiting for the other managers.`;
      return;
    }
    const need = [];
    if (v.xi.length < lim.reqXI) need.push(`${lim.reqXI - v.xi.length} more in the XI`);
    if (v.imp.length < lim.reqImp) need.push(`${lim.reqImp - v.imp.length} impact sub${lim.reqImp - v.imp.length === 1 ? '' : 's'}`);
    if (!v.cap) need.push('a captain');
    btn.disabled = need.length > 0;
    btn.textContent = need.length ? 'Lock match sheet' : 'Lock match sheet';
    hint.innerHTML = need.length ? `Still need ${need.join(', ')}.` : '<strong>Ready.</strong> Locking is final for this auction.';
  }

  window.renderSelectXI = function renderSelectXIV17() {
    if (!state) return;
    const teams = Object.values(state.teams).filter(t => t.squad.length > 0);
    $('xiStatusBar').innerHTML = teams.map(t => `
      <span class="xi-team-pill ${t.xiLocked ? 'locked' : ''}" title="${escapeHtml(t.ownerName || 'AI')}">
        ${crest(t.id)}<strong>${t.id}</strong><em>${t.xiLocked ? 'Locked' : 'Picking'}</em>
      </span>`).join('');
    const myId = myTeamId();
    const team = myId ? state.teams[myId] : null;
    const wrap = $('xiBuilderWrap');
    if (!team || team.squad.length === 0) {
      wrap.classList.add('is-watching');
      $('xiSquadGrid').innerHTML = '';
      $('xbMeters').innerHTML = '<div class="xb-watch">You&rsquo;re watching. Managers are locking in their match sheets.</div>';
      return;
    }
    wrap.classList.remove('is-watching');
    const lim = xbLimits(team);
    const v = xbView(team);
    $('xiTeamTitle').textContent = `${team.id} squad`;
    $('xiCounters').textContent = v.locked ? 'Your match sheet is locked.' : `Tap to add to the XI. ${team.squad.length} players.`;
    xbMeters(team, v, lim);
    xbPool(team, v, lim);
    xbSheet(team, v, lim);
    xbArmband(team, v);
    xbBowling(team, v);
    xbLockbar(team, v, lim);
  };

  document.querySelectorAll('#xbMobileSeg .seg-btn').forEach(b => {
    b.onclick = () => {
      $('viewSelectXI').setAttribute('data-mxi', b.dataset.mxi);
      document.querySelectorAll('#xbMobileSeg .seg-btn').forEach(x => x.classList.toggle('active', x === b));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });

  $('btnAutoPickXI')?.addEventListener('click', () => {
    const team = state?.teams?.[myTeamId()];
    if (!team || team.xiLocked) return;
    const lim = xbLimits(team);
    const sorted = [...team.squad].sort((a, b) => b.ovr - a.ovr);
    const xi = []; let os = 0;
    const add = (p) => { if (!p || xi.includes(p) || xi.length >= lim.reqXI) return; if (p.overseas && os >= lim.maxOv) return; xi.push(p); if (p.overseas) os++; };
    add(sorted.find(p => p.role === 'WK'));
    sorted.filter(p => p.role === 'BAT').slice(0, 4).forEach(add);
    sorted.filter(p => p.role === 'AR').slice(0, 2).forEach(add);
    sorted.filter(p => p.role === 'BOWL').slice(0, 4).forEach(add);
    sorted.forEach(add);
    const batOrder = (p) => p.role === 'BOWL' ? 3 : p.role === 'AR' ? 2 : 1;
    xi.sort((a, b) => batOrder(a) - batOrder(b) || b.ovr - a.ovr);
    pickedXIOrder = xi.map(p => p.id);
    pickedImpactIds = new Set();
    const limSubs = xbLimits(team, pickedXIOrder);
    sorted.filter(p => !xi.includes(p) && !(p.overseas && os >= 4)).slice(0, limSubs.reqImp).forEach(p => pickedImpactIds.add(p.id));
    const pair = window.IPLCaptaincy ? window.IPLCaptaincy.best(xi) : null;
    const leaders = [...xi].sort((a, b) => (b.captaincy || 60) - (a.captaincy || 60));
    pickedCaptainId = pair?.captain?.id ?? leaders[0]?.id ?? null;
    pickedViceId = pair?.vice?.id ?? leaders[1]?.id ?? null;
    const bowlers = xi.filter(canBowl).sort((a, b) => b.ovr - a.ovr);
    const pace = bowlers.filter(p => !isSpin(p));
    const spin = bowlers.filter(isSpin);
    pickedBowlingPlan = { powerplay: new Set(), middle: new Set(), death: new Set() };
    (pace.length ? pace : bowlers).slice(0, 3).forEach(p => pickedBowlingPlan.powerplay.add(p.id));
    (spin.length >= 2 ? spin : bowlers.slice(1)).slice(0, 3).forEach(p => pickedBowlingPlan.middle.add(p.id));
    (pace.length ? pace : bowlers).slice(0, 3).forEach(p => pickedBowlingPlan.death.add(p.id));
    renderSelectXI();
    showToast('Best XII picked. Tweak anything you like.', 'ok');
  });

  $('btnClearXI')?.addEventListener('click', () => {
    pickedXIOrder = []; pickedImpactIds = new Set(); pickedCaptainId = null; pickedViceId = null;
    pickedBowlingPlan = { powerplay: new Set(), middle: new Set(), death: new Set() };
    renderSelectXI();
  });

  $('btnLockXI')?.addEventListener('click', () => {
    if (!pickedCaptainId) return showToast('Pick a captain first. Tap C next to a player.', 'err');
    if (!confirm('Lock your match sheet? You can’t change it after this.')) return;
    socket.emit('team:submitXI', {
      xiIds: pickedXIOrder,
      impactSubIds: [...pickedImpactIds],
      captainId: pickedCaptainId,
      viceCaptainId: pickedViceId,
      bowlingPlan: { powerplay: [...pickedBowlingPlan.powerplay], middle: [...pickedBowlingPlan.middle], death: [...pickedBowlingPlan.death] }
    }, (res) => {
      if (!res?.ok && res?.error) return showToast(res.error, 'err');
      showToast('Match sheet locked.', 'ok');
    });
  });

  $('btnForceRatings')?.addEventListener('click', () => {
    if (!confirm('Rate every franchise now? Teams that haven’t locked will be auto-picked. Only you see the results until you publish.')) return;
    socket.emit('host:finalizeRatings');
  });

  /* ---------------------------------------------------------------------------
     FINAL STANDINGS
  --------------------------------------------------------------------------- */
  const PHASES = [
    ['ppBat', 'PP bat', 'Powerplay batting'], ['midBat', 'Mid bat', 'Middle-overs batting'], ['deathBat', 'Death bat', 'Death batting'],
    ['ppBowl', 'PP bowl', 'Powerplay bowling'], ['midBowl', 'Mid bowl', 'Middle-overs bowling'], ['deathBowl', 'Death bowl', 'Death bowling']
  ];
  const HONOUR_ICON = {
    moneyball: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    bigSpender: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    steal: '<path d="M20 12v10H4V12"/><path d="M2 7h20v5H2z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    splurge: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    war: '<path d="m14.5 12.5-8 8a2.12 2.12 0 0 1-3-3l8-8"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/>',
    paddle: '<path d="M18 11V6a2 2 0 0 0-4 0v1"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    ppBat: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    deathBowl: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    midBowl: '<path d="M21 12a9 9 0 1 1-6.22-8.56"/><path d="M21 3v6h-6"/>',
    deathBat: '<path d="M12 2v8"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="M16 18a4 4 0 0 0-8 0"/>',
    armband: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    bench: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    hawk: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/>'
  };
  let stExpanded = null;

  function isLightTeam(id) {
    const f = FRANCHISE_MAP[id];
    if (!f) return false;
    const [r, g, b] = hexToRgb(f.color);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
  }
  function gradeClass(g) { return 'g-' + String(g || 'C').replace('+', 'p'); }
  function ring(score, color, size = 120) {
    const r = (size - 12) / 2;
    const c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(100, score)) / 100);
    return `<svg class="st-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="st-ring-track"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="st-ring-fill" style="stroke:${color};stroke-dasharray:${c};--off:${off}"/>
    </svg>`;
  }

  function sortedList(r) {
    const byId = new Map(r.rankings.map(t => [t.teamId, t]));
    let list = [...r.rankings];
    if (activeRatingSort === 'playing12') {
      list = (r.playing12Order || []).length === list.length ? r.playing12Order.map(id => byId.get(id)).filter(Boolean) : list.sort((a, b) => b.playing12Rating - a.playing12Rating);
    } else if (activeRatingSort === 'squad') {
      list = (r.squadOrder || []).length === list.length ? r.squadOrder.map(id => byId.get(id)).filter(Boolean) : list.sort((a, b) => b.squadDepthRating - a.squadDepthRating);
    } else if (activeRatingSort === 'value') {
      list.sort((a, b) => (b.metrics?.value || 0) - (a.metrics?.value || 0));
    }
    return list;
  }

  function scoreOf(t) {
    return activeRatingSort === 'playing12' ? [t.playing12Rating, t.playing12Grade]
      : activeRatingSort === 'squad' ? [t.squadDepthRating, t.squadGrade]
      : activeRatingSort === 'value' ? [t.metrics?.value || 0, null]
      : [t.overall, t.grade];
  }

  function renderChampion(t) {
    const el = $('stChampion');
    if (!t) { el.innerHTML = ''; return; }
    const a = t.auction || {};
    el.style.setProperty('--team-color', t.color || 'var(--accent)');
    el.classList.toggle('is-light', isLightTeam(t.teamId));
    el.innerHTML = `
      <div class="st-champ-glow" aria-hidden="true"></div>
      <div class="st-champ-main">
        <span class="st-champ-kicker">${activeRatingSort === 'combined' ? 'Champions' : 'Top of this board'}</span>
        <div class="st-champ-crest">${crest(t.teamId, 'lg')}</div>
        <h3>${escapeHtml(t.teamName)}</h3>
        <div class="st-champ-owner">${renderAvatarHtml(t.ownerName, t.ownerPicture, 'mgr-avatar-sm')}<span>${escapeHtml(t.ownerName)}</span></div>
        ${t.identity ? `<p class="st-identity"><strong>${escapeHtml(t.identity.label)}.</strong> ${escapeHtml(t.identity.line)}</p>` : ''}
      </div>
      <div class="st-champ-score">
        <div class="st-ring-wrap">${ring(t.overall, t.color || 'var(--accent)', 168)}<div class="st-ring-num"><strong class="mono">${t.overall}</strong><span>Overall</span></div></div>
        <span class="st-grade ${gradeClass(t.grade)}">${t.grade}</span>
      </div>
      <dl class="st-champ-stats">
        <div><dt>Playing XII</dt><dd class="mono">${t.playing12Rating}</dd></div>
        <div><dt>Squad depth</dt><dd class="mono">${t.squadDepthRating}</dd></div>
        <div><dt>Captain</dt><dd>${escapeHtml(t.captain?.name || '—')}</dd></div>
        <div><dt>Spent</dt><dd class="mono">${cr(a.spent ?? t.spentLakhs)}</dd></div>
      </dl>`;
  }

  function renderPodium(list) {
    const el = $('ratingsPodium');
    const top = list.slice(0, 3);
    if (top.length < 2) { el.innerHTML = ''; return; }
    const order = top.length === 3 ? [top[1], top[0], top[2]] : [top[1], top[0]];
    el.innerHTML = order.map(t => {
      const pos = list.indexOf(t) + 1;
      const [score, grade] = scoreOf(t);
      return `
        <div class="st-pod p${pos}" style="--team-color:${t.color}">
          <div class="st-pod-top">${crest(t.teamId, 'md')}<strong>${t.teamId}</strong><span>${escapeHtml(t.ownerName)}</span></div>
          <div class="st-pod-block"><span class="st-pod-pos">${pos}</span><strong class="mono">${score}</strong>${grade ? `<em class="st-grade ${gradeClass(grade)}">${grade}</em>` : '<em class="st-grade">value</em>'}</div>
        </div>`;
    }).join('');
  }

  function phaseBars(t, compact) {
    const ph = t.phases || {};
    return PHASES.map(([k, short, long]) => {
      const v = ph[k] || 0;
      const pct = Math.max(0, Math.min(1, (v - 40) / 59));
      return compact
        ? `<i class="st-spark ${k.includes('Bowl') ? 'bowl' : 'bat'}" style="--h:${pct}" title="${long}: ${v}"></i>`
        : `<div class="st-phase"><span>${long}</span><div class="st-phase-bar ${k.includes('Bowl') ? 'bowl' : 'bat'}"><i style="transform:scaleX(${pct})"></i></div><strong class="mono">${v}</strong></div>`;
    }).join('');
  }

  function detailHtml(t, canEdit, idx, len) {
    const a = t.auction || {};
    const at = t.attack || {};
    const xi = t.bestXI || [];
    const subs = t.impactSubs || (t.impactSub ? [t.impactSub] : []);
    const capId = t.captain?.id; const vcId = t.viceCaptain?.id;
    return `
      <div class="st-detail">
        <div class="st-col">
          <h4>Phase ratings</h4>
          ${phaseBars(t, false)}
          <div class="st-attack">
            <span><strong>${at.pace ?? 0}</strong> pace</span><span><strong>${at.spin ?? 0}</strong> spin</span>
            <span><strong>${at.leftArm ?? 0}</strong> left-arm</span><span><strong>${at.leftBat ?? 0}</strong> left-handers in top 7</span>
          </div>
        </div>
        <div class="st-col">
          <h4>Playing XII</h4>
          <ol class="st-xi">
            ${xi.map(p => `<li><span class="mono">${xi.indexOf(p) + 1}</span><strong>${escapeHtml(p.name)}${p.id === capId ? ' <b class="xb-badge c">C</b>' : ''}${p.id === vcId ? ' <b class="xb-badge vc">VC</b>' : ''}</strong><em>${p.role}${p.overseas ? ' &middot; OS' : ''}</em><span class="mono">${p.ovr}</span></li>`).join('')}
          </ol>
          ${subs.length ? `<p class="st-subs"><span>Impact subs</span> ${subs.map(p => escapeHtml(p.name)).join(', ')}</p>` : ''}
        </div>
        <div class="st-col">
          <h4>Auction report card</h4>
          <dl class="st-report">
            <div><dt>Spent</dt><dd class="mono">${cr(a.spent)}</dd></div>
            <div><dt>Average buy</dt><dd class="mono">${cr(a.avgPrice)}</dd></div>
            <div><dt>Paid vs base</dt><dd class="mono">${a.premiumPct || 0}%</dd></div>
            <div><dt>Stars (90+)</dt><dd class="mono">${a.stars || 0}</dd></div>
            <div><dt>Paddles raised</dt><dd class="mono">${a.paddles || 0}</dd></div>
            <div><dt>Trades done</dt><dd class="mono">${a.tradesDone || 0}</dd></div>
          </dl>
          ${a.biggestBuy ? `<p class="st-callout"><span>Biggest buy</span><strong>${escapeHtml(a.biggestBuy.name)}</strong><em class="mono">${cr(a.biggestBuy.price)}</em></p>` : ''}
          ${a.bestValue ? `<p class="st-callout good"><span>Best value</span><strong>${escapeHtml(a.bestValue.name)}</strong><em class="mono">OVR ${a.bestValue.ovr} &middot; ${cr(a.bestValue.price)}</em></p>` : ''}
          <div class="st-notes">
            ${(t.strengths || []).slice(0, 3).map(s => `<p class="plus">${escapeHtml(s)}</p>`).join('')}
            ${(t.gaps || []).slice(0, 2).map(s => `<p class="minus">${escapeHtml(s)}</p>`).join('')}
          </div>
          <div class="st-detail-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-share="${t.teamId}">Share card</button>
            ${canEdit ? `<button type="button" class="btn btn-ghost btn-sm" data-move="up" data-team="${t.teamId}" ${idx === 0 ? 'disabled' : ''}>Move up</button>
            <button type="button" class="btn btn-ghost btn-sm" data-move="down" data-team="${t.teamId}" ${idx === len - 1 ? 'disabled' : ''}>Move down</button>` : ''}
          </div>
        </div>
      </div>`;
  }

  /* ---------------------------------------------------------------------------
     WHY THIS ORDER: the AI's reasoning for the published order, rebuilt whenever
     the order changes. t.breakdown always adds up to the scores on the board.
  --------------------------------------------------------------------------- */
  const WHY_MODE = {
    combined: { name: 'Overall', wx: 0.6, wd: 0.4 },
    playing12: { name: 'Playing XII', wx: 1, wd: 0 },
    squad: { name: 'Squad depth', wx: 0, wd: 1 }
  };
  const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  const sgn = (n) => `${n > 0.04 ? '+' : n < -0.04 ? '−' : '±'}${Math.abs(n).toFixed(1)}`;
  const andList = (arr) => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;
  const hasModel = (r) => r && r.rankings.length > 1 && r.rankings.every(t => t.breakdown && t.breakdown.xii && t.breakdown.depth);
  const surname = (t) => { const n = t.captaincy?.captain?.name; return n ? n.split(' ').slice(-1)[0] : 'no captain'; };
  function modelScore(t, mode) { const m = WHY_MODE[mode]; return m.wx * t.breakdown.xii.total + m.wd * t.breakdown.depth.total; }
  function modelExact(t, mode) {
    const m = WHY_MODE[mode], b = t.breakdown;
    return m.wx * Math.min(99, b.xii.base + b.xii.captain) + m.wd * Math.max(0, b.depth.base + b.depth.penalty);
  }

  // Each component's contribution to the gap between A and B, in model points.
  function whyDrivers(A, B, mode) {
    const m = WHY_MODE[mode], out = [];
    if (m.wx) {
      A.breakdown.xii.parts.forEach((p, i) => {
        const q = B.breakdown.xii.parts[i] || { score: 0 };
        out.push({ label: p.label, a: p.score, b: q.score, pts: (p.score - q.score) * p.weight * m.wx });
      });
      const ca = A.breakdown.xii.captain, cb = B.breakdown.xii.captain;
      out.push({ label: 'Armband', a: sgn(ca), b: sgn(cb), pts: (ca - cb) * m.wx, note: `${surname(A)} vs ${surname(B)}` });
    }
    if (m.wd) {
      A.breakdown.depth.parts.forEach((p, i) => {
        const q = B.breakdown.depth.parts[i] || { score: 0 };
        out.push({ label: p.label, a: p.score, b: q.score, pts: (p.score - q.score) * p.weight * m.wd });
      });
      const pa = A.breakdown.depth.penalty, pb = B.breakdown.depth.penalty;
      if (pa !== pb) out.push({ label: '18-player rule', a: pa, b: pb, pts: (pa - pb) * m.wd });
    }
    return out.filter(d => Math.abs(d.pts) >= 0.05).sort((x, y) => Math.abs(y.pts) - Math.abs(x.pts));
  }
  const driverChip = (d) => `<span class="st-why-chip ${d.pts > 0 ? 'up' : 'down'}">${escapeHtml(d.label)}${d.note ? ` <i>${escapeHtml(d.note)}</i>` : ''} <span class="mono">${d.a} vs ${d.b}</span> <b class="mono">${sgn(d.pts)}</b></span>`;
  const driverText = (d) => `${d.label.toLowerCase()} ${d.a} vs ${d.b}${d.note ? ` (${d.note})` : ''}, worth ${sgn(d.pts)}`;
  function phaseEdges(A, B) {
    return PHASES.map(([k, , label]) => ({ label, a: A.phases?.[k], b: B.phases?.[k] }))
      .filter(e => e.a != null && e.b != null && e.a - e.b >= 3).sort((x, y) => (y.a - y.b) - (x.a - x.b));
  }

  // One head-to-head between neighbours on the board, as data for HTML and plain text.
  function whyPair(A, B, i, mode) {
    const sa = modelScore(A, mode), sb = modelScore(B, mode);
    const margin = sa - sb;
    const ds = whyDrivers(A, B, mode);
    const pros = ds.filter(d => d.pts > 0), cons = ds.filter(d => d.pts < 0);
    let text;
    if (Math.round(sa) === Math.round(sb) && margin < 0.6) {
      const tb = pros[0];
      text = `Level on ${Math.round(sa)}. ${A.teamId} take the tie-break on ${tb ? `${tb.label.toLowerCase()} (${tb.a} vs ${tb.b})` : 'overall balance'}.${pros.length > 1 ? ` Also ahead on ${andList(pros.slice(1, 3).map(driverText))}.` : ''}${cons.length ? ` ${B.teamId} answer with ${andList(cons.slice(0, 2).map(driverText))}.` : ''}`;
    } else {
      text = `${A.teamId} ${f1(sa)}, ${B.teamId} ${f1(sb)}: ${margin < 0.6 ? 'a photo finish, ' : ''}${f1(margin)} clear.${pros.length ? ` Won on ${andList(pros.slice(0, 3).map(driverText))}.` : ''}${cons.length ? ` ${B.teamId} claw back through ${andList(cons.slice(0, 2).map(driverText))}.` : ''}`;
    }
    return { A, B, i, margin: Math.max(0, margin), text, chips: [...pros.slice(0, 3), ...cons.slice(0, 2)] };
  }

  function whyLead(list, mode, pairs) {
    const m = WHY_MODE[mode];
    const [first, second] = list;
    const p0 = pairs[0];
    const topDriver = p0 && p0.chips.find(d => d.pts > 0);
    const tight = [...pairs].sort((a, b) => Math.abs(a.margin) - Math.abs(b.margin))[0];
    const topGap = modelScore(first, mode) - modelScore(second, mode);
    const topLevel = Math.round(modelScore(first, mode)) === Math.round(modelScore(second, mode)) && topGap < 0.6;
    let s = topLevel
      ? `${m.name}, as scored by the AI model. ${first.teamId} and ${second.teamId} finish level on ${Math.round(modelScore(first, mode))}; ${first.teamId} take the top spot on the tie-break${topDriver ? `, ${driverText(topDriver)}` : ''}.`
      : `${m.name}, as scored by the AI model. ${first.teamId} top it on ${f1(modelScore(first, mode))}, ${f1(topGap)} ahead of ${second.teamId}${topDriver ? `, mostly on ${driverText(topDriver)}` : ''}.`;
    if (tight && tight !== p0) s += ` Tightest race: #${tight.i + 1} ${tight.A.teamId} vs ${tight.B.teamId}, ${Math.round(modelScore(tight.A, mode)) === Math.round(modelScore(tight.B, mode)) ? `level on ${Math.round(modelScore(tight.A, mode))}, settled on the tie-break` : `${f1(Math.abs(tight.margin))} apart`}.`;
    if (m.wx) {
      const arm = [...list].sort((a, b) => b.breakdown.xii.captain - a.breakdown.xii.captain);
      const hi = arm[0], lo = arm[arm.length - 1];
      const spread = hi.breakdown.xii.captain - lo.breakdown.xii.captain;
      if (spread >= 0.5) s += ` Armbands swung the Playing XII by up to ${f1(spread)}: ${hi.teamId} ${sgn(hi.breakdown.xii.captain)} under ${hi.captaincy?.captain?.name || 'their captain'}, ${lo.teamId} ${sgn(lo.breakdown.xii.captain)}${lo.captaincy?.missed >= 0.5 ? ` with ${f1(lo.captaincy.missed)} left unused` : ''}.`;
    } else {
      const short = list.filter(t => t.breakdown.depth.penalty < 0).map(t => t.teamId);
      if (short.length) s += ` ${andList(short)} lose 12 for finishing under the 18-player minimum.`;
    }
    return s;
  }

  function whyFormula(mode) {
    const xii = '<span>Batting <b>27%</b></span><span>Bowling <b>27%</b></span><span>Form <b>17%</b></span><span>Balance <b>16%</b></span><span>All-round <b>13%</b></span><span class="arm">+ armband <b>−4 to +5</b></span>';
    const depth = '<span>Injury cover <b>35%</b></span><span>Bench quality <b>25%</b></span><span>Squad size <b>25%</b></span><span>Purse value <b>15%</b></span><span class="pen">−12 under 18 players</span>';
    if (mode === 'playing12') return `<div class="st-why-row"><strong>Playing XII</strong>${xii}</div>`;
    if (mode === 'squad') return `<div class="st-why-row"><strong>Squad depth</strong>${depth}</div>`;
    return `<div class="st-why-row top"><strong>Overall</strong><span>Playing XII <b>60%</b></span><span>Squad depth <b>40%</b></span></div>
      <div class="st-why-row"><strong>Playing XII</strong>${xii}</div>
      <div class="st-why-row"><strong>Squad depth</strong>${depth}</div>`;
  }

  function buildWhy(r, list) {
    const mode = activeRatingSort;
    if (!WHY_MODE[mode] || !hasModel(r)) return null;
    const pairs = list.slice(0, -1).map((A, i) => whyPair(A, list[i + 1], i, mode));
    return { mode, pairs, lead: whyLead(list, mode, pairs) };
  }

  function renderWhy(r, list) {
    const sec = $('stWhy');
    if (!sec) return;
    const w = buildWhy(r, list);
    if (!w) {
      sec.classList.toggle('hidden', !hasModel(r) || !r.rankings.length);
      $('stWhyMode').textContent = 'Auction value';
      $('stWhyBadge').innerHTML = '';
      $('stWhyLead').textContent = 'Auction value is a single index: squad rating per crore spent. Switch to Overall, Playing XII or Squad depth to see how the model reasoned.';
      $('stWhyFormula').innerHTML = ''; $('stWhyPairs').innerHTML = '';
      $('stWhyHeat').innerHTML = ''; $('stWhyVerdicts').innerHTML = '';
      $('stWhyPairsTitle')?.classList.add('hidden');
      return;
    }
    sec.classList.remove('hidden');
    $('stWhyMode').textContent = `${WHY_MODE[w.mode].name} · AI model`;
    $('stWhyBadge').innerHTML = '<span class="st-why-badge model">AI verdict</span>';
    $('stWhyLead').textContent = w.lead;
    $('stWhyFormula').innerHTML = whyFormula(w.mode);
    $('stWhyHeat').innerHTML = heatHtml(list, w.mode);
    bindHeatTips($('stWhyHeat'));
    $('stWhyVerdicts').innerHTML = verdictListHtml(list, w.mode);
    $('stWhyVerdicts').querySelectorAll('[data-report]').forEach(btn => {
      btn.onclick = () => {
        stExpanded = btn.dataset.report; lastRatingsRenderKey = ''; renderRatings();
        const row = document.querySelector(`#rankingsList [data-expand="${btn.dataset.report}"]`);
        row?.closest('.st-row')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        row?.focus({ preventScroll: true });
      };
    });
    $('stWhyPairsTitle')?.classList.remove('hidden');
    $('stWhyPairs').innerHTML = w.pairs.map(p => `
      <li class="st-why-pair">
        <div class="st-why-pair-head">
          <span class="mono st-why-rank">#${p.i + 1}</span>${crest(p.A.teamId)}<strong>${p.A.teamId}</strong><span class="st-why-over">over</span>${crest(p.B.teamId)}<strong>${p.B.teamId}</strong>
          <em class="mono">${p.margin >= 0.05 ? sgn(p.margin) : 'Tie-break'}</em>
        </div>
        <p>${escapeHtml(p.text)}</p>
        ${p.chips.length ? `<div class="st-why-chips">${p.chips.map(driverChip).join('')}</div>` : ''}
      </li>`).join('');
  }

  // The model's working for one team: every weight, score and point.
  function modelHtml(t, list) {
    if (!t.breakdown || !t.breakdown.xii) return '';
    const b = t.breakdown, cy = t.captaincy || {};
    const row = (p, w) => `<tr><td>${escapeHtml(p.label)}</td><td class="mono">${Math.round(p.weight * 100)}%</td><td class="mono">${p.score}</td><td class="mono">${f1(p.score * p.weight)}</td></tr>`;
    const capLine = cy.captain
      ? `${escapeHtml(cy.captain.name)}, ${cy.tier.toLowerCase()} leader ${cy.captain.lead}: leadership ${sgn(cy.parts?.leadership || 0)}, form ${sgn(cy.parts?.form || 0)}, role ${sgn(cy.parts?.role || 0)}${cy.parts?.place ? `, place ${sgn(cy.parts.place)}` : ''}${cy.vice ? `, vice ${escapeHtml(cy.vice.name)} ${sgn(cy.vcPts)}` : ', no vice'}${cy.groupPts ? `, leaders on the field ${sgn(cy.groupPts)}` : ''}`
      : 'No captain named';
    const missed = cy.missed >= 0.5 && cy.best?.captain
      ? `<p class="st-model-warn">Best pair was ${escapeHtml(cy.best.captain.name)}${cy.best.vice ? ` with ${escapeHtml(cy.best.vice.name)}` : ''} (${sgn(cy.best.total)}): ${f1(cy.missed)} XII points left unused.</p>` : '';
    const exact = 0.6 * b.xii.total + 0.4 * b.depth.total;
    return `
      <div class="st-model">
        <h4>The working: how ${escapeHtml(t.teamId)} scored</h4>
        <div class="st-model-grid">
          <table class="st-model-table">
            <thead><tr><th>Playing XII</th><th>Weight</th><th>Score</th><th>Points</th></tr></thead>
            <tbody>${b.xii.parts.map(p => row(p)).join('')}
              <tr class="sub"><td colspan="3">Weighted total</td><td class="mono">${f1(b.xii.base)}</td></tr>
              <tr class="arm"><td colspan="3">Armband <span>${capLine}</span></td><td class="mono">${sgn(b.xii.captain)}</td></tr>
              <tr class="total"><td colspan="3">Playing XII</td><td class="mono">${b.xii.total}</td></tr>
            </tbody>
          </table>
          <table class="st-model-table">
            <thead><tr><th>Squad depth</th><th>Weight</th><th>Score</th><th>Points</th></tr></thead>
            <tbody>${b.depth.parts.map(p => row(p)).join('')}
              <tr class="sub"><td colspan="3">Weighted total</td><td class="mono">${f1(b.depth.base)}</td></tr>
              ${b.depth.penalty ? `<tr class="pen"><td colspan="3">Under the 18-player minimum</td><td class="mono">${b.depth.penalty}</td></tr>` : ''}
              <tr class="total"><td colspan="3">Squad depth</td><td class="mono">${b.depth.total}</td></tr>
            </tbody>
          </table>
        </div>
        <p class="st-model-eq mono">Overall = 60% &times; ${b.xii.total} + 40% &times; ${b.depth.total} = ${f1(exact)} &rarr; ${Math.round(exact)}</p>
        ${missed}
      </div>`;
  }

  function whyPlainText(r, list) {
    const w = buildWhy(r, list);
    if (!w) return '';
    return [`Why this order (${WHY_MODE[w.mode].name})`, w.lead, '', 'Team by team',
      ...list.map((t, i) => `${i + 1}. ${t.teamId}: ${teamVerdict(t, i, list, w.mode)}`), '', 'Head to head',
      ...w.pairs.map(p => `#${p.i + 1} ${p.A.teamId} over ${p.B.teamId}: ${p.text}`)].join('\n');
  }

  /* ---------------------------------------------------------------------------
     TEAM REPORTS + HEAT TABLE: league context for every component, a written
     analyst report per franchise, and where each team gains or loses points.
     Everything reads the published working, so it always matches the board.
  --------------------------------------------------------------------------- */
  const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  const PHASE_LONG = Object.fromEntries(PHASES.map(([k, , long]) => [k, long.toLowerCase()]));
  const SHORT_LABEL = { 'All-round': 'All-rd', 'Injury cover': 'Cover', 'Bench quality': 'Bench', 'Squad size': 'Size', 'Purse value': 'Value' };
  const reportMode = () => (WHY_MODE[activeRatingSort] ? activeRatingSort : 'combined');

  // Every component that feeds the score in this mode, with its weight in that mode.
  function heatColumns(list, mode) {
    const m = WHY_MODE[mode], cols = [], t0 = list[0];
    if (m.wx) {
      t0.breakdown.xii.parts.forEach((p, i) => cols.push({ label: p.label, w: p.weight * m.wx, get: t => t.breakdown.xii.parts[i]?.score ?? 0 }));
      cols.push({ label: 'Armband', w: m.wx, signed: true, get: t => t.breakdown.xii.captain });
    }
    if (m.wd) {
      t0.breakdown.depth.parts.forEach((p, i) => cols.push({ label: p.label, w: p.weight * m.wd, get: t => t.breakdown.depth.parts[i]?.score ?? 0 }));
      if (list.some(t => t.breakdown.depth.penalty)) cols.push({ label: 'Under 18', w: m.wd, signed: true, get: t => t.breakdown.depth.penalty || 0 });
    }
    cols.forEach(c => {
      const vals = list.map(c.get);
      c.avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sorted = [...vals].sort((a, b) => b - a);
      c.rankOf = (v) => sorted.indexOf(v) + 1;
      c.short = SHORT_LABEL[c.label] || c.label;
    });
    return cols;
  }
  // Points gained or lost against an average side, in the current mode's points.
  const vsAvg = (c, t) => (c.get(t) - c.avg) * c.w;
  const shownVal = (c, v) => (c.signed ? sgn(v) : String(v));
  function heatClass(d, mode) {
    const k = mode === 'combined' ? 1 : 1.6, a = Math.abs(d);
    const step = a < 0.12 * k ? 0 : a < 0.45 * k ? 1 : a < 1 * k ? 2 : 3;
    return step === 0 ? 'hx-0' : `${d > 0 ? 'hx-p' : 'hx-n'}${step}`;
  }
  const totalOf = (t, mode) => (mode === 'combined' ? t.overall : mode === 'playing12' ? t.playing12Rating : t.squadDepthRating);

  function heatHtml(list, mode) {
    const cols = heatColumns(list, mode);
    const name = WHY_MODE[mode].name;
    const head = `<tr><th scope="col" class="hx-team">Team</th>${cols.map(c => `<th scope="col" title="${escapeHtml(c.label)}: ${c.signed ? 'points added straight to the score' : `${Math.round(c.w * 100)}% of ${escapeHtml(name)}`}">${escapeHtml(c.short)}<small>${c.signed ? 'pts' : Math.round(c.w * 100) + '%'}</small></th>`).join('')}<th scope="col" class="hx-total">${escapeHtml(name)}</th></tr>`;
    const body = list.map((t, i) => {
      const cells = cols.map(c => {
        const v = c.get(t), d = vsAvg(c, t);
        const tip = `${t.teamId} · ${c.label} ${shownVal(c, v)} · ${ordinal(c.rankOf(v))} of ${list.length} · ${sgn(d)} vs an average side`;
        return `<td class="${heatClass(d, mode)}" tabindex="0" data-tip="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}"><span class="mono">${shownVal(c, v)}</span></td>`;
      }).join('');
      return `<tr><th scope="row" class="hx-team"><span class="hx-tn"><span class="mono">${i + 1}</span>${crest(t.teamId)}<b>${t.teamId}</b></span></th>${cells}<td class="hx-total mono">${totalOf(t, mode)}</td></tr>`;
    }).join('');
    return `
      <div class="hx-head">
        <h4>Where the points come from</h4>
        <div class="hx-legend" role="img" aria-label="Colour scale: blue gains points against an average side, red loses them, grey is about average">
          <span>Loses points</span><i class="hx-n3"></i><i class="hx-n2"></i><i class="hx-n1"></i><i class="hx-0"></i><i class="hx-p1"></i><i class="hx-p2"></i><i class="hx-p3"></i><span>Gains points</span>
        </div>
      </div>
      <p class="hx-note">Each cell is a component score. Its colour shows how many ${escapeHtml(name)} points that score gains or loses against an average side once weighted, so a big number on a light weight can still be pale. Hover or tap a cell for its league rank.</p>
      <div class="hx-scroll"><table class="hx-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
  }

  function bindHeatTips(root) {
    let tip = document.getElementById('hxTip');
    if (!tip) { tip = document.createElement('div'); tip.id = 'hxTip'; tip.className = 'hx-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    const show = (td) => {
      tip.textContent = td.dataset.tip;
      tip.classList.add('on');
      const r = td.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
      tip.style.top = `${r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8}px`;
    };
    const hide = () => tip.classList.remove('on');
    root.querySelectorAll('td[data-tip]').forEach(td => {
      td.addEventListener('pointerenter', () => show(td));
      td.addEventListener('pointerleave', hide);
      td.addEventListener('focus', () => show(td));
      td.addEventListener('blur', hide);
      td.addEventListener('click', () => show(td));
    });
    root.querySelector('.hx-scroll')?.addEventListener('scroll', hide, { passive: true });
    window.addEventListener('scroll', hide, { passive: true, once: true });
  }

  // League context for one team: each component's value, league rank and worth against an average side.
  function leagueContext(t, list, mode) {
    return heatColumns(list, mode).map(c => ({ label: c.label, v: c.get(t), signed: c.signed, rank: c.rankOf(c.get(t)), d: vsAvg(c, t) }));
  }
  const ctxLine = (c, n) => `${c.label.toLowerCase()} ${c.signed ? sgn(c.v) : c.v}, ${ordinal(c.rank)} of ${n} (${sgn(c.d)})`;
  function phaseRank(t, list, key) {
    const vals = list.map(o => o.phases?.[key] ?? 0).sort((a, b) => b - a);
    return vals.indexOf(t.phases?.[key] ?? 0) + 1;
  }
  const names = (arr, n) => andList((arr || []).filter(Boolean).slice(0, n).map(p => escapeHtml(p.name || String(p))));
  const orList = (arr) => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} or ${arr[arr.length - 1]}`;
  const article = (w) => (/^[aeiou]/i.test(w) ? 'an' : 'a');
  const countOf = (n, w) => (n ? plural(n, w) : `no ${w}s`);
  // Rank of a team's component within the league (ties share a rank).
  function partRank(t, list, side, idx) {
    const vals = list.map(o => o.breakdown[side].parts[idx]?.score ?? 0).sort((a, b) => b - a);
    return vals.indexOf(t.breakdown[side].parts[idx]?.score ?? 0) + 1;
  }
  // Same rule as the head-to-heads: equal rounded scores within 0.6 are level, split by the tie-break.
  const isLevel = (A, B, mode) => { const a = modelScore(A, mode), b = modelScore(B, mode); return Math.round(a) === Math.round(b) && a - b < 0.6; };
  const gapUp = (t, above, mode) => (isLevel(above, t, mode)
    ? `level with ${above.teamId} on ${Math.round(modelScore(t, mode))} but behind on the tie-break`
    : `${f1(modelScore(above, mode) - modelScore(t, mode))} behind ${above.teamId}`);
  const gapDown = (t, below, mode) => (isLevel(t, below, mode)
    ? `level with ${below.teamId} on ${Math.round(modelScore(t, mode))} but ahead on the tie-break`
    : `${f1(modelScore(t, mode) - modelScore(below, mode))} clear of ${below.teamId}`);

  function standingLine(t, i, list, mode) {
    const n = list.length, rank = i + 1;
    const above = list[i - 1];
    let below = list[i + 1];
    let up = above ? gapUp(t, above, mode) : '', down = below ? gapDown(t, below, mode) : '';
    if (above && below && isLevel(above, t, mode) && isLevel(t, below, mode)) {
      up = `level on ${Math.round(modelScore(t, mode))} with ${above.teamId} and ${below.teamId}, placed between them on the tie-break`; down = '';
      below = null;
    }
    const table = mode === 'combined', po = table && n >= 8;
    const best = { combined: 'Champions', playing12: 'Best Playing XII in the league', squad: 'Deepest squad in the league' }[mode];
    if (rank === 1) return `${best}${below ? `, ${down}` : ''}.`;
    if (table && rank === 2) return `Runners-up, ${up}${below ? ` and ${down}` : ''}.`;
    if (table && rank === 3) return `Third, ${up}${below ? ` and ${down}` : ''}.`;
    if (po && rank === 4) return `Holds the last playoff place, ${up}${below ? ` and ${down}` : ''}.`;
    if (po && rank === 5) return `First side outside the playoffs, ${up}${below ? ` and ${down}` : ''}.`;
    if (rank === n) return `Bottom of the table, ${up}.`;
    return `${ordinal(rank)} of ${n}, ${up}${below ? ` and ${down}` : ''}.`;
  }

  // Two or three sentences per team for the "Team by team" list.
  function teamVerdict(t, i, list, mode) {
    const ctx = leagueContext(t, list, mode);
    const best = [...ctx].sort((a, b) => b.d - a.d).filter(c => c.d >= 0.1).slice(0, 2);
    const worst = [...ctx].sort((a, b) => a.d - b.d).filter(c => c.d <= -0.1).slice(0, 2);
    const fmt = (c) => `${c.label.toLowerCase()} (${c.signed ? sgn(c.v) : c.v}, ${ordinal(c.rank)})`;
    const so = seasonCache.data?.byId?.[t.teamId];
    const odds = so ? ` Projected playoffs ${pct(so.playoffs)}, title ${pct(so.title)}.` : '';
    return `${standingLine(t, i, list, mode)} ${best.length ? `Gains most on ${andList(best.map(fmt))}` : 'Nothing clearly above the league average'}${worst.length ? `; loses most on ${andList(worst.map(fmt))}` : '; nothing clearly below it'}.${odds}`;
  }

  /* ---------------------------------------------------------------------------
     SEASON PROJECTION + BY THE NUMBERS: a seeded simulation of an IPL-format
     season from the published ratings, and the XI's career IPL numbers.
  --------------------------------------------------------------------------- */
  const SEASON_SIMS = 5000;
  const SEASON_K = 10; // a 5-point rating edge wins about 62% of matches, 10 points about 73%
  const winProb = (a, b) => 1 / (1 + Math.exp(-(a - b) / SEASON_K));
  function seededRng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const pct = (x) => (x >= 0.995 ? '>99%' : x > 0 && x < 0.005 ? '<1%' : `${Math.round(x * 100)}%`);

  // Ten teams: two snake-seeded groups of five. Each side plays its group twice, the other group once
  // and its mirror team a second time: 14 games. Any other size: home and away against everyone.
  function seasonFixtures(n) {
    const fx = [], group = Array(n).fill('');
    if (n === 10) {
      const A = [], B = [];
      for (let i = 0; i < n; i++) { const row = Math.floor(i / 2); ((row % 2 === 0) === (i % 2 === 0) ? A : B).push(i); }
      A.forEach(i => { group[i] = 'A'; }); B.forEach(i => { group[i] = 'B'; });
      [A, B].forEach(G => G.forEach((x, a) => G.slice(a + 1).forEach(y => { fx.push([x, y], [y, x]); })));
      A.forEach(x => B.forEach(y => fx.push([x, y])));
      A.forEach((x, k) => fx.push([B[k], x]));
    } else {
      for (let x = 0; x < n; x++) for (let y = x + 1; y < n; y++) fx.push([x, y], [y, x]);
    }
    return { fx, group };
  }

  let seasonCache = { key: '', data: null };
  function buildSeason(r) {
    const list = r.rankings || [];
    if (list.length < 4 || !hasModel(r)) return null;
    const s = list.map(t => modelScore(t, 'combined'));
    const key = `${state.code}|${list.map((t, i) => `${t.teamId}:${s[i].toFixed(2)}`).join(',')}`;
    if (seasonCache.key === key) return seasonCache.data;
    const n = list.length, { fx, group } = seasonFixtures(n);
    const P = fx.map(([a, b]) => winProb(s[a], s[b]));
    const R = seededRng(hashStr(key));
    const games = Array(n).fill(0); fx.forEach(([a, b]) => { games[a]++; games[b]++; });
    const wins = new Float64Array(n), first = new Float64Array(n), top4 = new Float64Array(n), fin = new Float64Array(n), title = new Float64Array(n);
    const w = new Int16Array(n), tb = new Float64Array(n), idx = [...Array(n).keys()];
    const play = (x, y) => (R() < winProb(s[x], s[y]) ? x : y);
    for (let k = 0; k < SEASON_SIMS; k++) {
      w.fill(0);
      for (let g = 0; g < fx.length; g++) { if (R() < P[g]) w[fx[g][0]]++; else w[fx[g][1]]++; }
      for (let i = 0; i < n; i++) { wins[i] += w[i]; tb[i] = R() + s[i] * 0.02; } // net run rate stand-in
      idx.sort((x, y) => (w[y] - w[x]) || (tb[y] - tb[x]));
      first[idx[0]]++;
      const [a, b, c, d] = idx;
      top4[a]++; top4[b]++; top4[c]++; top4[d]++;
      const q1 = play(a, b), q1Loser = q1 === a ? b : a;
      const q2 = play(q1Loser, play(c, d));
      fin[q1]++; fin[q2]++;
      title[play(q1, q2)]++;
    }
    const sched = list.map((_, i) => {
      let sum = 0, c = 0;
      fx.forEach(([a, b]) => { if (a === i) { sum += s[b]; c++; } else if (b === i) { sum += s[a]; c++; } });
      return c ? sum / c : 0;
    });
    const schedSorted = [...sched].sort((a, b) => b - a);
    const rows = list.map((t, i) => ({
      teamId: t.teamId, group: group[i], games: games[i], wins: wins[i] / SEASON_SIMS,
      top: first[i] / SEASON_SIMS, playoffs: top4[i] / SEASON_SIMS, final: fin[i] / SEASON_SIMS, title: title[i] / SEASON_SIMS,
      sched: sched[i], schedRank: schedSorted.indexOf(sched[i]) + 1
    }));
    const data = { rows, byId: Object.fromEntries(rows.map(x => [x.teamId, x])), ipl: n === 10, n, strength: list.map((t, i) => ({ group: group[i], s: s[i] })) };
    seasonCache = { key, data };
    return data;
  }

  function seasonLead(sd) {
    const rows = sd.rows;
    const byTitle = [...rows].sort((a, b) => b.title - a.title);
    const [fav, next] = byTitle;
    const bubble = [...rows].filter(x => x.playoffs > 0.2 && x.playoffs < 0.8).sort((a, b) => Math.abs(a.playoffs - 0.5) - Math.abs(b.playoffs - 0.5))[0];
    const long = [...rows].sort((a, b) => a.playoffs - b.playoffs)[0];
    let out = `Across ${SEASON_SIMS.toLocaleString('en-IN')} simulated seasons, ${fav.teamId} lift the trophy ${pct(fav.title)} of the time and reach the playoffs in ${pct(fav.playoffs)}.`;
    if (next) out += ` ${next.teamId} are the nearest challengers at ${pct(next.title)}.`;
    if (bubble && bubble !== fav) out += ` The playoff bubble belongs to ${bubble.teamId}, in the top four ${pct(bubble.playoffs)} of the time.`;
    if (long && long !== bubble) out += ` ${long.teamId} make it in only ${pct(long.playoffs)}.`;
    if (sd.ipl) {
      const avg = (g) => { const xs = (seasonCache.data === sd ? sd.strength : []).filter(x => x.group === g).map(x => x.s); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0; };
      const a = avg('A'), b = avg('B');
      if (a && b) out += Math.abs(a - b) < 0.3 ? ` The two groups are evenly matched (${f1(a)} and ${f1(b)} on average).` : ` Group ${a > b ? 'A' : 'B'} is the tougher group, averaging ${f1(Math.max(a, b))} to ${f1(Math.min(a, b))}.`;
    }
    return out;
  }

  function seasonTableHtml(sd, list) {
    const bar = (x) => `<span class="ss-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round(x * 100))}%"></i></span>`;
    const rows = list.map((t, i) => {
      const x = sd.byId[t.teamId];
      if (!x) return '';
      const rec = `${x.wins.toFixed(1)}–${(x.games - x.wins).toFixed(1)}`;
      const tip = (k, v) => `${t.teamId} · ${k} ${v}`;
      return `<tr>
        <th scope="row" class="hx-team"><span class="hx-tn"><span class="mono">${i + 1}</span>${crest(t.teamId)}<b>${t.teamId}</b></span></th>
        ${sd.ipl ? `<td class="ss-c">${x.group}</td>` : ''}
        <td class="ss-c mono" tabindex="0" data-tip="${escapeHtml(tip('projected record', `${rec} from ${x.games} games, ${(x.wins * 2).toFixed(1)} points`))}">${rec}</td>
        <td class="ss-c mono">${pct(x.top)}</td>
        <td class="ss-b" tabindex="0" data-tip="${escapeHtml(tip('reach the playoffs', pct(x.playoffs)))}"><span class="mono">${pct(x.playoffs)}</span>${bar(x.playoffs)}</td>
        <td class="ss-c mono">${pct(x.final)}</td>
        <td class="ss-b" tabindex="0" data-tip="${escapeHtml(tip('win the title', pct(x.title)))}"><span class="mono">${pct(x.title)}</span>${bar(x.title)}</td>
        <td class="ss-c" tabindex="0" data-tip="${escapeHtml(tip('schedule', `opponents average ${f1(x.sched)}, ${ordinal(x.schedRank)} toughest`))}"><span class="mono">${f1(x.sched)}</span><small>${ordinal(x.schedRank)}</small></td>
      </tr>`;
    }).join('');
    return `<div class="hx-scroll"><table class="hx-table ss-table">
      <thead><tr><th scope="col" class="hx-team">Team</th>${sd.ipl ? '<th scope="col">Group</th>' : ''}<th scope="col">Record<small>wins–losses</small></th><th scope="col">Top spot</th><th scope="col">Playoffs</th><th scope="col">Final</th><th scope="col">Title</th><th scope="col">Schedule<small>opp. avg · rank</small></th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  }

  function renderSeason(r, sd) {
    const sec = $('stSeason');
    if (!sec) return;
    sec.classList.toggle('hidden', !sd);
    if (!sd) return;
    const list = r.rankings;
    $('stSeasonMode').textContent = `${sd.ipl ? '' : 'Home and away · '}${sd.rows[0].games} games each · ${SEASON_SIMS.toLocaleString('en-IN')} simulated seasons`;
    $('stSeasonLead').textContent = seasonLead(sd);
    $('stSeasonTable').innerHTML = seasonTableHtml(sd, list);
    bindHeatTips($('stSeasonTable'));
    $('stSeasonNote').textContent = `${sd.ipl ? 'Groups are snake-seeded from the overall standings. Each side plays its group twice, the other group once and its mirror team twice. ' : `All ${sd.n} sides play each other home and away. `}Each match goes to the higher-rated side with a probability set by the gap in overall rating: a 5-point edge wins about 62% of the time. The top four play Qualifier 1, the Eliminator, Qualifier 2 and the Final.`;
  }

  function seasonPlainText(r, sd) {
    if (!sd) return '';
    return ['Season projection', seasonLead(sd), ...r.rankings.map((t, i) => {
      const x = sd.byId[t.teamId];
      return x ? `${i + 1}. ${t.teamId}: ${x.wins.toFixed(1)} wins, playoffs ${pct(x.playoffs)}, title ${pct(x.title)}` : '';
    }).filter(Boolean)].join('\n');
  }

  // Career IPL numbers for a team's XI, ranked across the league.
  const ballsOf = (ov) => { const o = Number(ov) || 0; return Math.floor(o) * 6 + Math.round((o % 1) * 10); };
  function fullXI(t) {
    const byId = new Map((state.teams?.[t.teamId]?.squad || []).map(p => [p.id, p]));
    return (t.bestXI || []).map(p => byId.get(p.id) || p);
  }
  function fullBench(t) {
    const byId = new Map((state.teams?.[t.teamId]?.squad || []).map(p => [p.id, p]));
    return (t.bench || []).map(p => byId.get(p.id) || p);
  }
  function xiNumbers(t) {
    const xi = fullXI(t), ipl = (p) => p.stats?.ipl || {};
    const top7 = xi.filter(p => p.role !== 'BOWL').slice(0, 7);
    let runs = 0, faced = 0, sixes = 0, tons = 0;
    top7.forEach(p => { const s = ipl(p); runs += s.runs || 0; if (s.sr) faced += (s.runs || 0) * 100 / s.sr; sixes += s.sixes || 0; tons += (s.fifties || 0) + (s.hundreds || 0); });
    const bp = t.bowlingPlan || {};
    const planIds = new Set([...(bp.powerplay || []), ...(bp.middle || []), ...(bp.death || [])].map(p => Number(p?.id ?? p)));
    const attack = xi.filter(p => (planIds.size ? planIds.has(p.id) : (p.role === 'BOWL' || p.role === 'AR')));
    let wk = 0, balls = 0, conceded = 0;
    attack.forEach(p => { const s = ipl(p), b = ballsOf(s.overs); if (b >= 60) { wk += s.wkts || 0; balls += b; conceded += (s.econ || 0) * b / 6; } });
    return {
      runs, sr: faced ? (runs * 100) / faced : 0, sixes, tons,
      wk, econ: balls ? conceded / (balls / 6) : 0, bpw: wk ? balls / wk : 0,
      caps: xi.reduce((a, p) => a + (ipl(p).matches || 0), 0),
      hot: xi.filter(p => p.form === 'HOT').length,
      nations: new Set(xi.map(p => p.country).filter(Boolean)).size,
      uncapped: xi.filter(p => !(ipl(p).matches)).length
    };
  }
  const NUM_FIELDS = [
    ['runs', 'IPL runs, top seven', v => Math.round(v).toLocaleString('en-IN'), 1],
    ['sr', 'Strike rate, top seven', v => v.toFixed(1), 1],
    ['sixes', 'IPL sixes, top seven', v => Math.round(v).toLocaleString('en-IN'), 1],
    ['wk', 'IPL wickets, attack', v => Math.round(v).toLocaleString('en-IN'), 1],
    ['econ', 'Economy, attack', v => v.toFixed(2), -1],
    ['bpw', 'Balls per wicket', v => v.toFixed(1), -1],
    ['caps', 'IPL caps in the XI', v => Math.round(v).toLocaleString('en-IN'), 1],
    ['hot', 'Players in hot form', v => String(v), 1]
  ];
  let numbersCache = { key: '', data: null };
  function leagueNumbers(list) {
    const key = list.map(t => t.teamId + (t.bestXI || []).map(p => p.id).join('.')).join('|');
    if (numbersCache.key === key) return numbersCache.data;
    const byId = Object.fromEntries(list.map(t => [t.teamId, xiNumbers(t)]));
    const ranks = {};
    NUM_FIELDS.forEach(([k, , , dir]) => {
      const vals = list.map(t => byId[t.teamId][k]).filter(v => !(dir < 0 && !v)).sort((a, b) => dir * (b - a));
      ranks[k] = (v) => (dir < 0 && !v ? list.length : vals.indexOf(v) + 1);
    });
    numbersCache = { key, data: { byId, ranks } };
    return numbersCache.data;
  }

  function headlineStat(p) {
    const s = p.stats?.ipl || {};
    const bat = s.runs >= 100 ? `${s.runs.toLocaleString('en-IN')} IPL runs at a strike rate of ${s.sr}` : '';
    const bowl = s.wkts >= 10 ? `${s.wkts} IPL wickets at ${s.econ} an over` : '';
    const line = p.role === 'BOWL' ? (bowl || bat) : p.role === 'AR' ? [bat, bowl].filter(Boolean).join(' and ') : (bat || bowl);
    return line || 'yet to make a mark in the IPL';
  }

  // The full analyst report inside an expanded row.
  function reportHtml(t, list) {
    if (!t.breakdown?.xii) return '';
    const mode = reportMode(), m = WHY_MODE[mode];
    const i = list.indexOf(t);
    if (i < 0) return '';
    const n = list.length, b = t.breakdown;
    const xi = t.bestXI || [], bench = t.bench || [], subs = t.impactSubs || [];
    const ph = t.phases || {}, at = t.attack || {}, au = t.auction || {}, cy = t.captaincy || {};
    const S = [];

    // Verdict and how the score is built
    S.push(['Verdict', `${escapeHtml(standingLine(t, i, list, mode))} ${t.identity ? `The model reads them as <b>${escapeHtml(t.identity.label)}</b>: ${escapeHtml(t.identity.line || '')}` : ''} Of the overall ${t.overall}, the Playing XII (${b.xii.total}) supplies ${f1(0.6 * b.xii.total)} and squad depth (${b.depth.total}) the other ${f1(0.4 * b.depth.total)}.`]);

    // Why this rank: neighbours and the gap to the top
    const why = [];
    if (i > 0) why.push(`<b>Below #${i} ${list[i - 1].teamId}.</b> ${escapeHtml(whyPair(list[i - 1], t, i - 1, mode).text)}`);
    if (i < n - 1) why.push(`<b>Above #${i + 2} ${list[i + 1].teamId}.</b> ${escapeHtml(whyPair(t, list[i + 1], i, mode).text)}`);
    if (i > 1) {
      const top = list[0];
      const gap = whyDrivers(top, t, mode).filter(d => d.pts > 0).slice(0, 3);
      if (gap.length) why.push(`<b>Gap to #1 ${top.teamId}: ${f1(modelScore(top, mode) - modelScore(t, mode))}.</b> Mostly ${escapeHtml(andList(gap.map(d => `${d.label.toLowerCase()} ${d.b} vs ${d.a} (${sgn(-d.pts)})`)))}.`);
    }
    S.push([`Why ${ordinal(i + 1)}`, why.join('<br>'), { wide: true }]);

    // Against the league
    const ctx = leagueContext(t, list, mode);
    const strong = [...ctx].sort((a, c) => c.d - a.d).filter(c => c.d > 0.05).slice(0, 3);
    const weak = [...ctx].sort((a, c) => a.d - c.d).filter(c => c.d < -0.05).slice(0, 3);
    S.push(['Against the league', `${strong.length ? `Above an average side on ${escapeHtml(andList(strong.map(c => ctxLine(c, n))))}.` : 'Nowhere clearly above an average side.'} ${weak.length ? `Below it on ${escapeHtml(andList(weak.map(c => ctxLine(c, n))))}.` : 'No component below the league average.'} Figures in brackets are ${escapeHtml(m.name)} points gained or lost after weighting.`]);

    // By the numbers: career IPL output of the XI, ranked across the league
    const LN = leagueNumbers(list), num = LN.byId[t.teamId];
    if (num) {
      const tiles = NUM_FIELDS.map(([k, label, fmt]) => {
        const rk = LN.ranks[k](num[k]);
        return `<div class="st-num-tile${rk <= 3 ? ' top' : ''}"><strong class="mono">${num[k] ? fmt(num[k]) : '–'}</strong><span>${label}</span><em>${ordinal(rk)} of ${n}</em></div>`;
      }).join('');
      const line = `The top seven have ${Math.round(num.runs).toLocaleString('en-IN')} IPL runs between them at a strike rate of ${num.sr.toFixed(1)}, with ${Math.round(num.sixes).toLocaleString('en-IN')} sixes and ${plural(num.tons, 'fifty-plus score')}. ${num.wk ? `The attack has taken ${num.wk.toLocaleString('en-IN')} IPL wickets at ${num.econ.toFixed(2)} an over, one every ${num.bpw.toFixed(1)} balls.` : 'The attack is new to the IPL.'} ${num.caps.toLocaleString('en-IN')} IPL ${num.caps === 1 ? 'cap' : 'caps'} across the XI${num.uncapped ? `, ${num.uncapped} yet to play an IPL game` : ''}; ${plural(num.nations, 'nation')} represented.`;
      S.push(['By the numbers', `<div class="st-num-grid">${tiles}</div><p>${line}</p>`, { wide: true, raw: true }]);
    }

    // Batting
    const order = xi.filter(p => p.role !== 'BOWL');
    if (order.length >= 5) {
      const bat = PHASES.slice(0, 3).map(([k]) => `${PHASE_LONG[k]} ${ph[k] ?? '–'} (${ordinal(phaseRank(t, list, k))})`);
      const stars = xi.filter(p => p.ovr >= 90 && p.role !== 'BOWL');
      const lb = at.leftBat || 0;
      S.push(['Batting', `Batting scores ${b.xii.parts[0]?.score}, ${ordinal(partRank(t, list, 'xii', 0))} in the league. ${names(order.slice(0, 2), 2)} open, ${escapeHtml(order[2]?.name || '')} bats at three, ${names(order.slice(3, 5), 2)} run the middle${order.length > 5 ? ` and ${names(order.slice(5, 7), 2)} finish` : ''}. By phase: ${bat.join(', ')}. ${lb ? `${plural(lb, 'left-hander')} in the top seven ${lb >= 2 ? 'force bowlers to keep changing lines' : 'adds some variety'}.` : 'No left-hander in the top seven, so bowlers can settle on one line.'}${stars.length ? ` Star bats (90+): ${names(stars, 4)}.` : ''}`]);
    }

    // Bowling
    const bp = t.bowlingPlan || {};
    const bowl = PHASES.slice(3).map(([k]) => ({ k, v: ph[k] ?? 0, r: phaseRank(t, list, k) }));
    const soft = [...bowl].sort((a, c) => a.v - c.v)[0];
    const plan = [['Powerplay', bp.powerplay], ['middle overs', bp.middle], ['death', bp.death]].filter(([, a]) => a && a.length).map(([l, a]) => `${l}: ${names(a, 4)}`);
    S.push(['Bowling', `Bowling scores ${b.xii.parts[1]?.score}, ${ordinal(partRank(t, list, 'xii', 1))} in the league, from ${plural(at.options ?? 0, 'option')}: ${at.pace ?? 0} pace, ${at.spin ?? 0} spin, ${at.leftArm ?? 0} left-arm. By phase: ${bowl.map(x => `${PHASE_LONG[x.k]} ${x.v} (${ordinal(x.r)})`).join(', ')}. ${plan.length ? `${plan.join('; ')}.` : ''} ${soft ? `Softest spot: ${PHASE_LONG[soft.k]} at ${soft.v}.` : ''}`]);

    // Match-winners and the weak link
    const fx = fullXI(t);
    if (fx.length >= 5) {
      const stars = [...fx].sort((a, c) => c.ovr - a.ovr).slice(0, 3);
      const weakP = [...fx].sort((a, c) => a.ovr - c.ovr)[0];
      const osXI = fx.filter(p => p.overseas).length;
      const alt = fullBench(t).filter(p => p.role === weakP.role && p.ovr > weakP.ovr && (!p.overseas || weakP.overseas || osXI < 4)).sort((a, c) => c.ovr - a.ovr)[0];
      const starLine = stars.map(p => `<b>${escapeHtml(p.name)}</b> (${p.role}, ${p.ovr}${p.form === 'HOT' ? ', hot form' : ''}): ${escapeHtml(headlineStat(p))}${p.stats?.ipl?.season2026 ? `; last season ${escapeHtml(p.stats.ipl.season2026)}` : ''}.`).join(' ');
      S.push(['Match-winners and weak link', `${starLine} Weakest starter: ${escapeHtml(weakP.name)} (${weakP.role}, ${weakP.ovr}), ${escapeHtml(headlineStat(weakP))}. ${alt ? `The strongest bench alternative in that role is ${escapeHtml(alt.name)} (${alt.ovr}${alt.overseas ? ', overseas' : ''}).` : 'No one on the bench in that role rates higher.'}`]);
    }

    // Captaincy
    if (cy.captain) {
      const armRank = list.map(o => o.breakdown.xii.captain).sort((a, c) => c - a).indexOf(b.xii.captain) + 1;
      const pr = cy.parts || {};
      S.push(['Captaincy', `${escapeHtml(cy.captain.name)} leads as ${article(String(cy.tier))} ${escapeHtml(String(cy.tier).toLowerCase())} captain (leadership ${cy.captain.lead}${cy.captain.label ? `, ${escapeHtml(cy.captain.label)}` : ''}). The armband is worth ${sgn(b.xii.captain)} to the Playing XII, ${ordinal(armRank)} in the league: leadership ${sgn(pr.leadership || 0)}, form ${sgn(pr.form || 0)}, role ${sgn(pr.role || 0)}${pr.place ? `, place in the side ${sgn(pr.place)}` : ''}${cy.vice ? `, vice-captain ${escapeHtml(cy.vice.name)} ${sgn(cy.vcPts)}` : ', no vice-captain'}${cy.groupPts ? `, ${plural(cy.group.length, 'other senior leader')} on the field ${sgn(cy.groupPts)}` : ''}. ${cy.missed >= 0.5 && cy.best?.captain ? `${escapeHtml(cy.best.captain.name)}${cy.best.vice ? ` with ${escapeHtml(cy.best.vice.name)}` : ''} would have scored ${sgn(cy.best.total)}, ${f1(cy.missed)} more.` : 'No other pair in this XI scores higher.'}`]);
    } else {
      S.push(['Captaincy', `No captain named, which costs ${sgn(b.xii.captain)} on the Playing XII.`]);
    }

    // Squad depth
    const bc = t.backupChecklist || {};
    const missing = [!bc.backupWK && 'a backup keeper', !bc.backupBat && 'a reserve batter', !bc.backupAR && 'a reserve all-rounder', !bc.backupBowl && 'a second reserve bowler', !bc.backupOS && 'overseas cover'].filter(Boolean);
    const topBench = [...bench].sort((a, c) => c.ovr - a.ovr).slice(0, 3);
    const dp = b.depth.parts;
    S.push(['Squad depth', `Depth scores ${b.depth.total}: ${dp.map(p => `${p.label.toLowerCase()} ${p.score}`).join(', ')}${b.depth.penalty ? `, then ${b.depth.penalty} for finishing under 18 players` : ''}. ${plural(t.squadCount || 0, 'player')} signed, ${t.overseasCount || 0} overseas. Impact subs: ${names(subs, 4) || 'none'}. Best reserves: ${topBench.map(p => `${escapeHtml(p.name)} (${p.role}, ${p.ovr})`).join(', ') || 'none'}. ${missing.length ? `Missing ${andList(missing)}.` : 'Every role has cover on the bench.'}`]);

    // Auction
    if (au.spent != null) {
      S.push(['Auction', `Spent ${cr(au.spent)} with ${cr(t.purseLeftLakhs || 0)} left. Average buy ${cr(au.avgPrice)}; the squad cost ${((au.premiumPct || 0) / 100).toFixed(1)}× its combined base price. ${countOf(au.stars || 0, 'star')} (90+) and ${countOf(au.bargains || 0, 'bargain')} at base price. ${au.biggestBuy ? `Biggest buy ${escapeHtml(au.biggestBuy.name)} at ${cr(au.biggestBuy.price)}.` : ''} ${au.bestValue ? `Best value ${escapeHtml(au.bestValue.name)}, OVR ${au.bestValue.ovr} for ${cr(au.bestValue.price)}.` : ''} ${au.paddles ? `Raised the paddle ${au.paddles} times` : 'Barely bid'}${au.tradesDone ? ` and completed ${plural(au.tradesDone, 'trade')}` : ''}.`]);
    }

    // Season outlook from the simulation
    const so = seasonCache.data?.byId?.[t.teamId];
    if (so) {
      S.push(['Season outlook', `Projected ${so.wins.toFixed(1)} wins from ${so.games} games${so.group ? ` in Group ${so.group}` : ''}, with the ${ordinal(so.schedRank)} toughest schedule (opponents average ${f1(so.sched)}). Top of the table in ${pct(so.top)} of simulated seasons, top four in ${pct(so.playoffs)}, the final in ${pct(so.final)} and the title in ${pct(so.title)}.`]);
    }

    // What moves them
    if (i > 0) {
      const above = list[i - 1];
      const level = isLevel(above, t, mode);
      // Level sides need to go clear on the rounded score; otherwise just pass the side above.
      const need = level ? Math.max(0.1, Math.round(modelScore(above, mode)) + 0.5 - modelScore(t, mode)) : Math.max(0.1, modelScore(above, mode) - modelScore(t, mode) + 0.1);
      const parts = [...(m.wx ? b.xii.parts.map(p => ({ ...p, w: p.weight * m.wx })) : []), ...(m.wd ? b.depth.parts.filter(p => p.key !== 'size').map(p => ({ ...p, w: p.weight * m.wd })) : [])];
      const levers = parts.map(p => ({ ...p, gain: Math.ceil(need / p.w) })).filter(p => p.score + p.gain <= 100).sort((a, c) => a.gain - c.gain).slice(0, 3)
        .map(p => `${p.label.toLowerCase()} from ${p.score} to ${p.score + p.gain}`);
      const arm = (cy.missed || 0) * m.wx;
      const extra = [];
      if (arm >= 0.1) extra.push(arm >= need ? `The best armband pair alone would do it (${sgn(arm)}).` : `The best armband pair would add ${sgn(arm)} on its own.`);
      if (missing.length && m.wd) extra.push(`Adding ${missing[0]} would lift injury cover.`);
      const lead = level ? `Level with ${above.teamId} on ${Math.round(modelScore(t, mode))}, split only by the tie-break. ${f1(need)} more would put them clear.` : `Needs ${f1(need)} more to pass ${above.teamId}.`;
      S.push(['To climb a place', `${lead} ${levers.length ? `${level ? 'Smallest moves' : 'Any one of these would do it'}: ${escapeHtml(orList(levers))}.` : 'No single component can close it alone.'} ${extra.join(' ')} ${weak[0] ? `Biggest drag today: ${escapeHtml(ctxLine(weak[0], n))}.` : ''}`]);
    } else if (list[1]) {
      const chaser = list[1];
      const threat = whyDrivers(chaser, t, mode).filter(d => d.pts > 0)[0];
      S.push(['Holding on', `${chaser.teamId} are ${isLevel(t, chaser, mode) ? `level on ${Math.round(modelScore(t, mode))}, behind only on the tie-break,` : `${f1(modelScore(t, mode) - modelScore(chaser, mode))} behind`}${threat ? ` and lead on ${escapeHtml(driverText(threat))}` : ''}. ${weak[0] ? `The flank to protect: ${escapeHtml(ctxLine(weak[0], n))}.` : 'There is no weak flank to protect.'}`]);
    }

    return `
      <div class="st-analyst">
        <div class="st-analyst-head"><h4>AI analyst report</h4><span>${escapeHtml(m.name)} view</span></div>
        <div class="st-analyst-grid">
          ${S.map(([h, body, o = {}], k) => `<section${o.wide || k === 0 ? ' class="wide"' : ''}><h5>${h}</h5>${o.raw ? body : `<p>${body}</p>`}</section>`).join('')}
        </div>
      </div>`;
  }

  function verdictListHtml(list, mode) {
    return `
      <h4 class="st-verdicts-title">Team by team</h4>
      <ol class="st-verdicts">
        ${list.map((t, i) => `<li><span class="mono st-why-rank">${i + 1}</span>${crest(t.teamId)}<div><strong>${escapeHtml(t.teamName)}</strong><p>${escapeHtml(teamVerdict(t, i, list, mode))}</p></div><button type="button" class="btn btn-ghost btn-sm" data-report="${t.teamId}">Full report</button></li>`).join('')}
      </ol>`;
  }

  function renderBoard(r, list) {
    const canEdit = isHost() && !state.ratingsPublished && activeRatingSort !== 'value';
    const el = $('rankingsList');
    el.innerHTML = list.map((t, i) => {
      const [score, grade] = scoreOf(t);
      const open = stExpanded === t.teamId;
      const mine = t.teamId === myTeamId();
      return `
        <article class="st-row ${open ? 'open' : ''} ${mine ? 'mine' : ''}" style="--team-color:${t.color}">
          <button type="button" class="st-row-main" data-expand="${t.teamId}" aria-expanded="${open}">
            <span class="st-rank mono">${i + 1}</span>
            <span class="st-team">${crest(t.teamId, 'sm')}<span><strong>${escapeHtml(t.teamName)}${mine ? ' <b class="st-you">You</b>' : ''}</strong><em>${escapeHtml(t.ownerName)}${t.identity ? ` &middot; ${escapeHtml(t.identity.label)}` : ''}</em></span></span>
            <span class="st-sparks" aria-label="Phase ratings">${phaseBars(t, true)}</span>
            <span class="st-num mono">${t.playing12Rating}</span>
            <span class="st-num mono">${t.squadDepthRating}</span>
            <span class="st-score"><strong class="mono">${score}</strong>${grade ? `<em class="st-grade ${gradeClass(grade)}">${grade}</em>` : ''}</span>
            <svg class="st-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          ${open ? detailHtml(t, canEdit, i, list.length) + reportHtml(t, list) + modelHtml(t, list) : ''}
        </article>`;
    }).join('');
    el.querySelectorAll('[data-expand]').forEach(b => {
      b.onclick = () => { stExpanded = stExpanded === b.dataset.expand ? null : b.dataset.expand; lastRatingsRenderKey = ''; renderRatings(); };
    });
    el.querySelectorAll('[data-share]').forEach(b => { b.onclick = () => shareResultCard(b.dataset.share); });
    el.querySelectorAll('[data-move]').forEach(b => {
      b.onclick = () => socket.emit('host:reorderRankings', { teamId: b.dataset.team, direction: b.dataset.move, category: activeRatingSort }, (res) => {
        if (!res?.ok && res?.error) showToast(res.error, 'err');
      });
    });
  }

  function renderHonours(r) {
    const list = r.awards?.niche || [];
    const el = $('awardsGrid');
    if ($('rankingsCountLabel')) $('rankingsCountLabel').textContent = list.length ? `${list.length} awards` : '';
    if (!list.length) {
      const aw = r.awards || {};
      el.innerHTML = [
        aw.mostExpensive && { title: 'Most expensive', teamId: aw.mostExpensive.teamId, headline: aw.mostExpensive.name, detail: cr(aw.mostExpensive.price), key: 'bigSpender' },
        aw.bestSteal && { title: 'Steal of the auction', teamId: aw.bestSteal.teamId, headline: aw.bestSteal.name, detail: `OVR ${aw.bestSteal.ovr} for ${cr(aw.bestSteal.price)}`, key: 'steal' }
      ].filter(Boolean).map(honourCard).join('');
      return;
    }
    el.innerHTML = list.map(honourCard).join('');
  }
  function honourCard(h) {
    const t = state.teams[h.teamId];
    return `
      <div class="st-honour" style="--team-color:${t?.color || 'var(--accent)'}">
        <div class="st-honour-ico"><svg viewBox="0 0 24 24" aria-hidden="true">${HONOUR_ICON[h.key] || HONOUR_ICON.armband}</svg></div>
        <span class="st-honour-title">${escapeHtml(h.title)}</span>
        <strong>${escapeHtml(h.headline)}</strong>
        <span class="st-honour-team">${crest(h.teamId)}${escapeHtml(h.teamId)}</span>
        <em>${escapeHtml(h.detail)}</em>
      </div>`;
  }

  function renderNumbers(r) {
    const s = r.roomStats;
    const el = $('stNumbers');
    if (!s) { el.innerHTML = ''; return; }
    const cells = [
      [cr(s.spend), 'spent in total'], [String(s.sold), 'players sold'], [String(s.unsold), 'went unsold'],
      [cr(s.avgPrice), 'average price'], [String(s.bids), 'paddles raised'], [String(s.trades), 'trades done'],
      [s.topBuy ? cr(s.topBuy.price) : '—', s.topBuy ? `top buy: ${escapeHtml(s.topBuy.name)}` : 'top buy'],
      [s.spend ? `${Math.round((s.overseasSpend / s.spend) * 100)}%` : '0%', 'spent on overseas']
    ];
    el.innerHTML = cells.map(([v, l]) => `<div class="st-numcell"><strong class="mono">${v}</strong><span>${l}</span></div>`).join('');
  }

  window.renderRatings = function renderRatingsV17() {
    const r = state?.ratings;
    if (!r) return;
    const host = isHost();
    const published = Boolean(state.ratingsPublished);
    $('ratingsWaitCard')?.classList.toggle('hidden', published || host);
    $('hostPublishBanner')?.classList.toggle('hidden', published || !host);
    $('ratingsMainContent')?.classList.toggle('hidden', !published && !host);
    $('btnResetAIRankings')?.classList.toggle('hidden', !(host && !published));
    if (!published && !host) return;
    const key = [activeRatingSort, host, published, stExpanded, myTeamId(),
      r.rankings.map(t => `${t.teamId}:${t.overall}:${t.playing12Rating}:${t.squadDepthRating}:${t.ownerPicture || ''}`).join('|'),
      (r.playing12Order || []).join(','), (r.squadOrder || []).join(',')].join('#');
    if (key === lastRatingsRenderKey) return;
    lastRatingsRenderKey = key;
    document.querySelectorAll('#ratingSortPills .filter-pill').forEach(b => b.classList.toggle('active', b.dataset.rsort === activeRatingSort));
    const list = sortedList(r);
    const season = buildSeason(r);
    renderChampion(list[0]);
    renderPodium(list);
    renderBoard(r, list);
    renderWhy(r, list);
    renderSeason(r, season);
    renderHonours(r);
    renderNumbers(r);
  };

  document.querySelectorAll('#ratingSortPills .filter-pill').forEach(b => {
    b.onclick = () => { activeRatingSort = b.dataset.rsort; renderRatings(); };
  });
  $('btnPublishRatings')?.addEventListener('click', () => {
    if (!confirm('Publish the standings to everyone? They lock for good once published.')) return;
    socket.emit('host:publishRatings', {}, (res) => {
      if (!res?.ok && res?.error) return showToast(res.error, 'err');
      showToast('Standings published.', 'ok');
    });
  });
  $('btnResetAIRankings')?.addEventListener('click', () => {
    socket.emit('host:reorderRankings', { reset: true }, (res) => {
      if (!res?.ok && res?.error) showToast(res.error, 'err');
      else showToast('Order reset to the analysts’ ranking.', 'ok');
    });
  });
  $('btnCopyReport')?.addEventListener('click', () => {
    const r = state?.ratings;
    if (!r) return;
    const lines = sortedList(r).map((t, i) => `${i + 1}. ${t.teamId} ${t.overall} (${t.grade}) · XII ${t.playing12Rating} · Squad ${t.squadDepthRating}${t.identity ? ` · ${t.identity.label}` : ''}`);
    const why = whyPlainText(r, sortedList(r));
    const season = seasonPlainText(r, buildSeason(r));
    navigator.clipboard?.writeText(`IPL Auction Studio · Room ${state.code}\n${lines.join('\n')}${why ? `\n\n${why}` : ''}${season ? `\n\n${season}` : ''}`);
    showToast('Standings copied.', 'ok');
  });
  $('btnDownloadReport')?.addEventListener('click', () => {
    if (!state?.ratings) return;
    const blob = new Blob([JSON.stringify(state.ratings, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ipl-auction-standings-${state.code}.json`;
    a.click();
  });
  $('btnShareCard')?.addEventListener('click', () => {
    const r = state?.ratings;
    if (!r) return;
    const mine = r.rankings.find(t => t.teamId === myTeamId());
    shareResultCard((mine || sortedList(r)[0]).teamId);
  });

  /* ---------------------------------------------------------------------------
     SHAREABLE RESULT CARD (1080 x 1920 story)
  --------------------------------------------------------------------------- */
  function hexToRgb(hex) {
    const m = String(hex || '').replace('#', '').match(/^([0-9a-f]{6})$/i);
    if (!m) return [10, 98, 214];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fitText(ctx, text, maxW, size, weight = 700) {
    let s = size;
    do { ctx.font = `${weight} ${s}px -apple-system, "SF Pro Display", "Inter", "Segoe UI", sans-serif`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 20);
  }

  async function shareResultCard(teamId) {
    const r = state?.ratings;
    const t = r?.rankings.find(x => x.teamId === teamId);
    if (!t) return;
    const rank = [...r.rankings].sort((a, b) => a.rank - b.rank).findIndex(x => x.teamId === teamId) + 1 || t.rank;
    const W = 1080, H = 1920;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const [cr0, cg0, cb0] = hexToRgb(t.color);
    const font = (w, s) => `${w} ${s}px -apple-system, "SF Pro Display", "Inter", "Segoe UI", sans-serif`;

    // Background: deep team-tinted gradient with soft glow
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, `rgb(${Math.round(cr0 * 0.55)},${Math.round(cg0 * 0.55)},${Math.round(cb0 * 0.55)})`);
    bg.addColorStop(1, '#050507');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.78, 260, 40, W * 0.78, 260, 760);
    glow.addColorStop(0, `rgba(${cr0},${cg0},${cb0},0.85)`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = font(600, 34);
    ctx.fillText('IPL Auction Studio', 84, 132);
    ctx.textAlign = 'right';
    ctx.fillText(`Room ${state.code}`, W - 84, 132);
    ctx.textAlign = 'left';

    // Rank + name
    ctx.fillStyle = '#fff';
    ctx.font = font(800, 300);
    ctx.fillText(`#${rank}`, 72, 470);
    ctx.font = font(600, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText(rank === 1 ? 'Champions of the auction' : `of ${r.rankings.length} franchises`, 84, 540);

    ctx.fillStyle = '#fff';
    fitText(ctx, t.teamName, W - 168, 84, 800);
    ctx.fillText(t.teamName, 84, 680);
    ctx.font = font(500, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fillText(`Managed by ${t.ownerName}`, 84, 740);

    if (t.identity) {
      ctx.font = font(700, 36);
      const label = t.identity.label;
      const lw = ctx.measureText(label).width + 56;
      roundRect(ctx, 84, 790, lw, 70, 35);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(label, 112, 838);
    }

    // Score panel
    const py = 920;
    roundRect(ctx, 84, py, W - 168, 300, 44);
    ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill();
    const cells = [['Overall', t.overall, t.grade], ['Playing XII', t.playing12Rating, t.playing12Grade], ['Squad', t.squadDepthRating, t.squadGrade]];
    const cw = (W - 168) / 3;
    cells.forEach(([lbl, val, g], i) => {
      const cx = 84 + cw * i + cw / 2;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = font(800, i === 0 ? 120 : 96);
      ctx.fillText(String(val), cx, py + 160);
      ctx.font = font(600, 32);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(`${lbl} · ${g}`, cx, py + 230);
    });
    ctx.textAlign = 'left';

    // Phase bars
    let y = 1320;
    ctx.font = font(700, 34);
    ctx.fillStyle = '#fff';
    ctx.fillText('Phase by phase', 84, y);
    y += 30;
    PHASES.forEach(([k, , long], i) => {
      const v = t.phases?.[k] || 0;
      const rowY = y + i * 62;
      ctx.font = font(500, 30);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.fillText(long, 84, rowY + 36);
      const bx = 470, bw = 430;
      roundRect(ctx, bx, rowY + 14, bw, 18, 9); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
      roundRect(ctx, bx, rowY + 14, Math.max(18, bw * Math.max(0, (v - 40) / 59)), 18, 9); ctx.fillStyle = k.includes('Bowl') ? '#7cd4a0' : '#ffffff'; ctx.fill();
      ctx.font = font(700, 30); ctx.fillStyle = '#fff'; ctx.textAlign = 'right';
      ctx.fillText(String(v), W - 84, rowY + 36);
      ctx.textAlign = 'left';
    });

    // Captain + top picks
    y = 1760;
    ctx.font = font(600, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    const cap = t.captain?.name ? `Captain ${t.captain.name}` : '';
    const best = t.auction?.bestValue ? `Best value ${t.auction.bestValue.name}` : '';
    ctx.fillText([cap, best].filter(Boolean).join('  ·  '), 84, y);
    ctx.font = font(500, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText('Fan-made game. Not affiliated with the BCCI or the IPL.', 84, y + 70);

    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (!blob) return showToast('Could not draw the card.', 'err');
    const file = new File([blob], `${t.teamId}-auction-result.png`, { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `${t.teamName} · #${rank}`, text: `${t.teamName} finished #${rank} in our IPL auction (${t.overall}/100).` });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    showToast('Result card saved.', 'ok');
  }
  window.shareResultCard = shareResultCard;

  /* ---------------------------------------------------------------------------
     COMMAND PALETTE (Cmd/Ctrl K)
  --------------------------------------------------------------------------- */
  const cmdk = $('cmdk');
  const cmdkInput = $('cmdkInput');
  const cmdkList = $('cmdkList');
  let cmdkItems = [];
  let cmdkActive = 0;
  let cmdkLastFocus = null;

  async function ensurePlayers() {
    if (allPlayersCache.length) return;
    try { const d = await (await fetch('/api/players')).json(); allPlayersCache = d.players || []; } catch (e) { /* offline */ }
  }
  function soldInfo(pid) {
    if (!state?.teams) return null;
    for (const t of Object.values(state.teams)) {
      const p = t.squad.find(x => x.id === pid);
      if (p) return { teamId: t.id, price: p.soldPrice };
    }
    return (state.unsoldIds || []).includes(pid) ? { unsold: true } : null;
  }
  const ICON = {
    action: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    team: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    player: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    host: '<path d="m14.5 12.5-8 8a2.12 2.12 0 0 1-3-3l8-8"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/>'
  };

  function buildCommands(q) {
    const items = [];
    const inRoom = Boolean(state?.code);
    const inArena = document.body.classList.contains('in-live-arena');
    const cur = document.documentElement.getAttribute('data-theme');
    const acts = [
      { g: 'Actions', k: 'action', t: cur === 'dark' ? 'Switch to light mode' : 'Switch to dark mode', run: () => $('btnTheme').onclick({}) },
      { g: 'Actions', k: 'action', t: 'Appearance: follow my device', run: () => $('btnTheme').onclick({ pick: 'system' }) },
      { g: 'Actions', k: 'action', t: 'Rules and scoring', run: () => openRulesModal() },
      { g: 'Actions', k: 'action', t: 'Browse the player register', run: () => $('btnRegister').click() },
      { g: 'Actions', k: 'action', t: soundEnabled ? 'Mute sound effects' : 'Turn sound on', run: () => $('btnSound')?.click() }
    ];
    if (inRoom) acts.push({ g: 'Actions', k: 'action', t: 'Copy invite link', sub: `Room ${state.code}`, run: () => $('btnCopyLink')?.click() });
    if (inArena) acts.push({ g: 'Actions', k: 'action', t: document.body.classList.contains('tv-mode') ? 'Leave TV mode' : 'TV mode', sub: 'Big-screen view', run: () => toggleTv() });
    if (inArena && isHost()) {
      acts.push({ g: 'Host', k: 'host', t: 'Hammer', sub: 'Sell to the leader or pass · H', run: () => $('btnSkip').click() });
      acts.push({ g: 'Host', k: 'host', t: state.status === 'PAUSED' ? 'Resume auction' : 'Pause auction', run: () => $('btnPause').click() });
      acts.push({ g: 'Host', k: 'host', t: 'Undo last bid', run: () => $('btnUndoBid').click() });
    }
    const ql = q.trim().toLowerCase();
    const match = (s) => !ql || String(s).toLowerCase().includes(ql);
    acts.filter(a => match(a.t) || match(a.sub || '')).forEach(a => items.push(a));
    if (inRoom) {
      Object.values(state.teams).filter(t => match(t.id) || match(t.name) || match(t.ownerName || '')).slice(0, ql ? 10 : 4).forEach(t => {
        items.push({ g: 'Franchises', k: 'team', t: t.name, sub: `${t.ownerName || 'Open'} · ${t.squad.length} players · ${cr(t.purseLakhs)} left`, crest: t.id, run: () => openSquadModal(t) });
      });
    }
    if (ql.length >= 2) {
      allPlayersCache.filter(p => match(p.name) || match(p.country)).sort((a, b) => b.ovr - a.ovr).slice(0, 8).forEach(p => {
        const si = soldInfo(p.id);
        const status = si ? (si.unsold ? 'Unsold' : `${si.teamId} · ${cr(si.price)}`) : `Base ${cr(p.basePrice)}`;
        items.push({ g: 'Players', k: 'player', t: p.name, sub: `${p.role} · ${p.country} · OVR ${p.ovr} · ${status}`, run: () => openPlayerDetail(p.name) });
      });
    }
    return items;
  }

  function renderCmdk() {
    cmdkItems = buildCommands(cmdkInput.value);
    if (cmdkActive >= cmdkItems.length) cmdkActive = 0;
    let lastG = '';
    cmdkList.innerHTML = cmdkItems.length ? cmdkItems.map((it, i) => {
      const head = it.g !== lastG ? `<div class="cmdk-group">${it.g}</div>` : '';
      lastG = it.g;
      const ico = it.crest ? crest(it.crest, 'xs') : `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[it.k]}</svg>`;
      return `${head}<button type="button" class="cmdk-item ${i === cmdkActive ? 'active' : ''}" data-i="${i}" role="option" aria-selected="${i === cmdkActive}">
        <span class="cmdk-ico">${ico}</span><span class="cmdk-txt"><strong>${escapeHtml(it.t)}</strong>${it.sub ? `<em>${escapeHtml(it.sub)}</em>` : ''}</span>
        <svg class="cmdk-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`;
    }).join('') : `<div class="cmdk-empty">No matches for &ldquo;${escapeHtml(cmdkInput.value)}&rdquo;</div>`;
    cmdkList.querySelectorAll('.cmdk-item').forEach(b => {
      b.onmouseenter = () => { cmdkActive = Number(b.dataset.i); paintActive(); };
      b.onclick = () => runCmd(Number(b.dataset.i));
    });
  }
  function paintActive() {
    cmdkList.querySelectorAll('.cmdk-item').forEach(b => {
      const on = Number(b.dataset.i) === cmdkActive;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on);
      if (on) b.scrollIntoView({ block: 'nearest' });
    });
  }
  function runCmd(i) {
    const it = cmdkItems[i];
    if (!it) return;
    closeCmdk();
    setTimeout(() => it.run(), 60);
  }
  async function openCmdk() {
    if (!cmdk) return;
    cmdkLastFocus = document.activeElement;
    cmdk.classList.remove('hidden', 'closing');
    document.body.classList.add('cmdk-open');
    cmdkInput.value = '';
    cmdkActive = 0;
    renderCmdk();
    requestAnimationFrame(() => cmdkInput.focus());
    await ensurePlayers();
    if (!cmdk.classList.contains('hidden')) renderCmdk();
  }
  function closeCmdk() {
    if (!cmdk || cmdk.classList.contains('hidden')) return;
    cmdk.classList.add('closing');
    document.body.classList.remove('cmdk-open');
    setTimeout(() => cmdk.classList.add('hidden'), 180);
    cmdkLastFocus?.focus?.();
  }
  window.openCommandPalette = openCmdk;
  cmdkInput?.addEventListener('input', () => { cmdkActive = 0; renderCmdk(); });
  cmdkInput?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); cmdkActive = Math.min(cmdkItems.length - 1, cmdkActive + 1); paintActive(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cmdkActive = Math.max(0, cmdkActive - 1); paintActive(); }
    else if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdkActive); }
    else if (e.key === 'Escape') { e.preventDefault(); closeCmdk(); }
  });
  cmdk?.querySelector('[data-cmdk-close]')?.addEventListener('click', closeCmdk);
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (cmdk.classList.contains('hidden')) openCmdk(); else closeCmdk();
    }
  });
  $('btnCmdK')?.addEventListener('click', openCmdk);
  $('mRowSearch')?.addEventListener('click', () => {
    $('mSheetBackdrop')?.click();
    setTimeout(openCmdk, 300);
  });
  const kbd = document.querySelector('.cmdk-kbd');
  if (kbd && !/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) kbd.textContent = 'Ctrl K';

  /* ---------------------------------------------------------------------------
     TV MODE: big-screen view for watch parties
  --------------------------------------------------------------------------- */
  function toggleTv(force) {
    const on = typeof force === 'boolean' ? force : !document.body.classList.contains('tv-mode');
    document.body.classList.toggle('tv-mode', on);
    $('btnTvMode')?.setAttribute('aria-pressed', on ? 'true' : 'false');
    try {
      if (on && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (e) { /* not supported */ }
    if (on) showToast('TV mode. Press T or Esc to leave.', 'info');
  }
  $('btnTvMode')?.addEventListener('click', () => toggleTv());
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('tv-mode')) toggleTv(false); });
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') || e.target?.isContentEditable) return;
    if ((e.key === 't' || e.key === 'T') && document.body.classList.contains('in-live-arena')) { e.preventDefault(); toggleTv(); }
    if (e.key === 'Escape' && document.body.classList.contains('tv-mode')) toggleTv(false);
  });
  new MutationObserver(() => {
    if (!document.body.classList.contains('in-live-arena') && document.body.classList.contains('tv-mode')) toggleTv(false);
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  /* ---------------------------------------------------------------------------
     FIRST-VISIT COACH MARKS in the auction room
  --------------------------------------------------------------------------- */
  const COACH_KEY = 'ipl_coach_v17';
  const coach = $('coach');
  const visible = (el) => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const COACH_STEPS = [
    { title: 'Raise your paddle', text: 'Tap Bid, or press Space on a keyboard. The button turns green while you hold the top bid.', el: () => $('btnBid') },
    { title: 'Watch every purse', text: 'Your franchise is pinned to the top. The thin bar shows how much purse is left.', el: () => visible($('teamPurseList')) ? $('teamPurseList') : document.querySelector('.mnav-btn[data-mview="purses"]') },
    { title: 'Beat the clock', text: 'Each new bid resets the timer. When it runs out, the hammer falls.', el: () => $('timerText')?.closest('.timer-ring, .timer-wrap, .bid-timer') || $('timerText') }
  ];
  let coachIdx = 0;
  function placeCoach() {
    const step = COACH_STEPS[coachIdx];
    const el = step?.el();
    if (!el || !visible(el)) return false;
    const r = el.getBoundingClientRect();
    const ring = coach.querySelector('.coach-ring');
    const pad = 8;
    ring.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
    const card = coach.querySelector('.coach-card');
    const cw = Math.min(320, window.innerWidth - 24);
    const below = r.bottom + 14 + 170 < window.innerHeight;
    const top = below ? r.bottom + 14 : Math.max(12, r.top - 14 - card.offsetHeight);
    const left = Math.max(12, Math.min(window.innerWidth - cw - 12, r.left + r.width / 2 - cw / 2));
    card.style.cssText = `left:${left}px;top:${top}px;width:${cw}px`;
    $('coachStep').textContent = `${coachIdx + 1} / ${COACH_STEPS.length}`;
    $('coachTitle').textContent = step.title;
    $('coachText').textContent = step.text;
    $('coachNext').textContent = coachIdx === COACH_STEPS.length - 1 ? 'Got it' : 'Next';
    return true;
  }
  function endCoach() { coach.classList.add('hidden'); localStorage.setItem(COACH_KEY, '1'); }
  function showCoachStep() {
    while (coachIdx < COACH_STEPS.length && !placeCoach()) coachIdx++;
    if (coachIdx >= COACH_STEPS.length) return endCoach();
    coach.classList.remove('hidden');
  }
  $('coachNext')?.addEventListener('click', () => { coachIdx++; showCoachStep(); });
  $('coachSkip')?.addEventListener('click', endCoach);
  window.addEventListener('resize', () => { if (!coach.classList.contains('hidden')) placeCoach(); });
  function maybeCoach() {
    if (localStorage.getItem(COACH_KEY) || !coach || !coach.classList.contains('hidden')) return;
    if (!document.body.classList.contains('in-live-arena') || !state?.currentPlayer) return;
    if (!state.participants?.[SESSION_ID]?.teamId) return;
    coachIdx = 0;
    setTimeout(() => { if (document.body.classList.contains('in-live-arena')) showCoachStep(); }, 1200);
    localStorage.setItem(COACH_KEY, 'pending');
  }
  if (localStorage.getItem(COACH_KEY) === 'pending') localStorage.removeItem(COACH_KEY);
  new MutationObserver(maybeCoach).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.replayCoachTips = () => { localStorage.removeItem(COACH_KEY); coachIdx = 0; showCoachStep(); };

  /* ---------------------------------------------------------------------------
     SET BREAK: when a set finishes, the host picks which set comes next.
  --------------------------------------------------------------------------- */
  let setBreakKey = '';
  let setBreakClock = null;
  let setBreakEndsAt = 0;
  let setBreakPending = false;
  const SET_ROLE_LABEL = { BAT: 'BAT', WK: 'WK', AR: 'AR', BOWL: 'BOWL' };
  const shortSetName = (name) => String(name || '').replace(/^Set \d+:\s*/, '');

  function setBreakPanel() {
    let panel = document.getElementById('setBreakPanel');
    if (!panel) {
      const stage = document.querySelector('#viewArena .player-stage');
      if (!stage) return null;
      panel = document.createElement('section');
      panel.id = 'setBreakPanel';
      panel.className = 'set-break hidden';
      panel.setAttribute('aria-live', 'polite');
      stage.querySelector('.stage-meta')?.after(panel);
    }
    return panel;
  }

  function setBreakTick() {
    const mt = document.getElementById('midTradeClock');
    if (mt) {
      const live = state?.setBreak && state.status === 'LIVE' && setBreakEndsAt;
      const left = live ? Math.max(0, Math.round((setBreakEndsAt - Date.now()) / 1000)) : 0;
      mt.textContent = !state?.setBreak ? '' : state.status === 'PAUSED' ? 'Paused' : live ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '';
      mt.closest('.mt-clock')?.classList.toggle('soon', Boolean(live) && left <= 10);
      const lbl = document.getElementById('midTradeClockLbl');
      if (lbl) lbl.textContent = state?.status === 'PAUSED' ? 'Auction' : 'Next set in';
    }
    const el = document.getElementById('setBreakClock');
    if (!el) return;
    if (!state?.setBreak || state.status !== 'LIVE' || !setBreakEndsAt) {
      el.textContent = state?.status === 'PAUSED' ? 'Paused' : '';
      return;
    }
    const left = Math.max(0, Math.round((setBreakEndsAt - Date.now()) / 1000));
    el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    el.closest('.set-break-foot')?.classList.toggle('soon', left <= 10);
  }

  function renderSetBreak() {
    const sb = state?.setBreak;
    const stage = document.querySelector('#viewArena .player-stage');
    const panel = setBreakPanel();
    if (!stage || !panel) return;
    const on = Boolean(sb) && (state.status === 'LIVE' || state.status === 'PAUSED');
    stage.classList.toggle('set-break-on', on);
    document.getElementById('viewArena')?.classList.toggle('set-break-active', on);
    panel.classList.toggle('hidden', !on);
    if (on) {
      // The "Up next" strip has nothing to show until the host picks
      const strip = $('upcomingSetStrip');
      if (strip && lastUpcomingRenderKey !== '__setbreak') {
        lastUpcomingRenderKey = '__setbreak';
        strip.innerHTML = `<span class="muted tiny">${isHost() ? 'Pick the next set below.' : 'Waiting for the host to pick the next set.'}</span>`;
      }
      if ($('upcomingSetCount')) $('upcomingSetCount').textContent = `${plural(sb.options.length, 'set')} left`;
    }
    if (!on) {
      setBreakKey = ''; setBreakPending = false;
      if (setBreakClock) { clearInterval(setBreakClock); setBreakClock = null; }
      return;
    }
    if ($('setBadge')) $('setBadge').textContent = `${sb.completedName} · complete`;
    const host = isHost();
    const key = JSON.stringify([sb.completedSet, sb.summary, sb.options.map(o => [o.set, o.count]), host, state.status]);
    if (sb.secondsLeft != null && state.status === 'LIVE') setBreakEndsAt = Date.now() + sb.secondsLeft * 1000;
    else setBreakEndsAt = 0;
    if (key !== setBreakKey) {
      setBreakKey = key;
      setBreakPending = false;
      const s = sb.summary || {};
      const hostName = state.participants?.[state.hostSessionId]?.name || 'The host';
      const next = sb.options[0];
      const card = (o, i) => {
        const roles = Object.entries(o.roles || {}).filter(([, n]) => n).map(([r, n]) => `${SET_ROLE_LABEL[r] || r} ${n}`).join(' · ');
        const inner = `
          <span class="sb-opt-top"><span class="sb-num mono">${o.set}</span>${i === 0 ? '<span class="sb-next">Next in order</span>' : ''}</span>
          <strong>${escapeHtml(shortSetName(o.name))}</strong>
          <span class="sb-opt-stats"><b class="mono">${o.count}</b> players · avg OVR <b class="mono">${o.avgOvr}</b>${o.stars ? ` · <b class="mono">${o.stars}</b> stars` : ''} · <b class="mono">${o.overseas}</b> overseas</span>
          ${roles ? `<span class="sb-opt-roles">${roles}</span>` : ''}
          <span class="sb-opt-names">${o.top.map(p => `${escapeHtml(p.name)} <i class="mono">${p.ovr}</i>`).join('<em>·</em>')}</span>`;
        return host
          ? `<button type="button" class="sb-opt" data-set="${o.set}" aria-label="Start ${escapeHtml(o.name)}, ${o.count} players">${inner}<span class="sb-go">Start this set</span></button>`
          : `<div class="sb-opt">${inner}</div>`;
      };
      panel.innerHTML = `
        <div class="sb-head">
          <span class="sb-eyebrow">Set complete</span>
          <h3>${escapeHtml(sb.completedName)}</h3>
          <div class="sb-summary">
            <span><b class="mono">${s.sold || 0}</b> sold</span>
            <span><b class="mono">${s.unsold || 0}</b> unsold</span>
            <span><b class="mono">${cr(s.spend || 0)}</b> spent</span>
            ${s.topBuy ? `<span class="sb-top">Top buy ${crest(s.topBuy.teamId)}<b>${escapeHtml(s.topBuy.name)}</b> <span class="mono">${cr(s.topBuy.price)}</span></span>` : ''}
          </div>
        </div>
        <div class="sb-trade" id="sbTrade"></div>
        <p class="sb-lead">${host
          ? `Pick the set to auction next. ${plural(sb.options.length, 'set')} left.`
          : `${escapeHtml(hostName)} is picking the next set. ${plural(sb.options.length, 'set')} left.`}</p>
        <div class="sb-grid">${sb.options.map(card).join('')}</div>
        <p class="set-break-foot">${state.status === 'PAUSED'
          ? 'Auction paused. The countdown restarts when the host resumes.'
          : `${next ? `If no set is picked, ${escapeHtml(shortSetName(next.name))} starts automatically in` : 'Starting in'} <b id="setBreakClock" class="mono"></b>`}</p>`;
      panel.querySelectorAll('button.sb-opt').forEach(btn => {
        btn.onclick = () => {
          if (setBreakPending) return;
          if (state.status !== 'LIVE') return showToast('Resume the auction first.', 'err');
          setBreakPending = true;
          panel.querySelectorAll('button.sb-opt').forEach(b => { b.disabled = true; });
          btn.classList.add('picked');
          socket.emit('host:chooseSet', { setNum: Number(btn.dataset.set) }, (res) => {
            if (!res?.ok) {
              setBreakPending = false;
              panel.querySelectorAll('button.sb-opt').forEach(b => { b.disabled = false; });
              btn.classList.remove('picked');
              if (res?.error) showToast(res.error, 'err');
            }
          });
        };
      });
    }
    renderSetBreakTrades();
    if (!setBreakClock) setBreakClock = setInterval(setBreakTick, 500);
    setBreakTick();
  }

  /* Trading in the set break: a bar in the break panel opens the trade desk, and new offers raise a toast. */
  function renderSetBreakTrades() {
    const box = $('sbTrade');
    if (!box) return;
    const myId = myTeamId();
    const set = state.setBreak?.completedSet;
    const trades = (state.trades || []).filter(t => t.afterSet === set);
    const inbox = trades.filter(t => t.status === 'PENDING' && t.toTeam === myId).length;
    const done = trades.filter(t => t.status === 'ACCEPTED').length;
    const key = JSON.stringify([myId, set, inbox, done]);
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    const sub = myId
      ? (inbox ? `${plural(inbox, 'offer')} waiting for you.` : 'Swap players or cash with any franchise before the next set starts.')
      : 'Managers can swap players and cash until the next set starts.';
    box.innerHTML = `
      <span class="sb-trade-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/></svg></span>
      <span class="sb-trade-txt"><strong>Trading is open</strong><span>${sub}${done ? ` ${plural(done, 'deal')} done this break.` : ''}</span></span>
      <button type="button" class="btn ${inbox ? 'btn-primary' : 'btn-secondary'} btn-sm" id="btnOpenMidTrades">${myId ? 'Open trades' : 'See trades'}${inbox ? ` <span class="td-count">${inbox}</span>` : ''}</button>`;
    $('btnOpenMidTrades').onclick = () => openMidTrades(inbox ? 'INBOX' : null);
  }

  function openMidTrades(filter) {
    if (!inSetBreak()) return;
    midTradeOpen = true;
    if (filter) activeTradeFilter = filter;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function closeMidTrades() {
    midTradeOpen = false;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  $('btnBackToAuction')?.addEventListener('click', closeMidTrades);

  let seenOffers = null;
  function syncMidTrades() {
    if (midTradeOpen && !inSetBreak()) {
      midTradeOpen = false;
      showToast('Bidding is back on, so set-break trading has closed.', 'info');
      renderAll();
      return;
    }
    if (window.midTradeView()) renderTradeWindow();
    // Toast new offers to me while I'm on the auction screen
    const myId = myTeamId();
    const incoming = (state.trades || []).filter(t => t.status === 'PENDING' && t.toTeam === myId);
    if (!seenOffers) { seenOffers = new Set(incoming.map(t => t.id)); return; }
    incoming.filter(t => !seenOffers.has(t.id)).forEach(t => {
      seenOffers.add(t.id);
      if (!window.midTradeView()) showToast(`${t.fromTeam} sent you a trade offer. Tap Open trades to answer it.`, 'info');
    });
  }

  if (typeof window.renderArena === 'function') {
    const baseRenderArena = window.renderArena;
    window.renderArena = function renderArenaV17() {
      baseRenderArena();
      renderSetBreak();
      syncMidTrades();
    };
  }
})();
