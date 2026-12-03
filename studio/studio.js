/* IPL Studio — presentation layer.
   Game logic, sockets and every auction rule live in /app.js and server.js.
   This file only drives the storefront-style home page and navigation. */
(function () {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtLakhs = (l) => (l >= 100 ? `₹${(l / 100).toFixed(2)} Cr` : `₹${l}L`);

  const FRANCHISES = [
    { id: 'CSK', name: 'Chennai Super Kings', city: 'Chennai', color: '#F9CD05', text: '#111111' },
    { id: 'MI', name: 'Mumbai Indians', city: 'Mumbai', color: '#004BA0', text: '#FFFFFF' },
    { id: 'RCB', name: 'Royal Challengers Bengaluru', city: 'Bengaluru', color: '#D81B2A', text: '#FFFFFF' },
    { id: 'KKR', name: 'Kolkata Knight Riders', city: 'Kolkata', color: '#3A225D', text: '#F9CD05' },
    { id: 'SRH', name: 'Sunrisers Hyderabad', city: 'Hyderabad', color: '#F26522', text: '#111111' },
    { id: 'RR', name: 'Rajasthan Royals', city: 'Jaipur', color: '#EA1A85', text: '#FFFFFF' },
    { id: 'DC', name: 'Delhi Capitals', city: 'Delhi', color: '#0078BC', text: '#FFFFFF' },
    { id: 'PBKS', name: 'Punjab Kings', city: 'Mullanpur', color: '#DD1F2D', text: '#FFFFFF' },
    { id: 'GT', name: 'Gujarat Titans', city: 'Ahmedabad', color: '#1B2133', text: '#D4AF37' },
    { id: 'LSG', name: 'Lucknow Super Giants', city: 'Lucknow', color: '#0057E2', text: '#FFFFFF' }
  ];
  const ROLE_NAME = { BAT: 'Batter', BOWL: 'Bowler', AR: 'All-rounder', WK: 'Wicketkeeper' };

  /* ---------- Home visibility: shown only before a room is joined ---------- */
  const viewAuth = byId('viewAuth');
  const viewLanding = byId('viewLanding');
  function syncHome() {
    const onHome = !viewAuth.classList.contains('hidden') || !viewLanding.classList.contains('hidden');
    document.body.classList.toggle('on-home', onHome);
    document.body.classList.toggle('signed-in', viewAuth.classList.contains('hidden'));
  }
  const obs = new MutationObserver(syncHome);
  [viewAuth, viewLanding].forEach((el) => obs.observe(el, { attributes: true, attributeFilter: ['class'] }));
  syncHome();

  /* ---------- Nav: hairline rule once scrolled ---------- */
  const topbar = byId('topbar');
  const onScroll = () => topbar.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Drawer ---------- */
  const drawer = byId('menuDrawer');
  const scrim = byId('menuScrim');
  const menuBtn = byId('btnMenu');
  function setDrawer(open) {
    drawer.classList.toggle('open', open);
    scrim.classList.toggle('hidden', !open);
    drawer.setAttribute('aria-hidden', String(!open));
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('drawer-open', open);
    if (open) byId('btnMenuClose').focus();
  }
  menuBtn.addEventListener('click', () => setDrawer(true));
  byId('btnMenuClose').addEventListener('click', () => setDrawer(false));
  scrim.addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('open')) setDrawer(false); });
  drawer.querySelectorAll('a.drawer-link').forEach((a) => a.addEventListener('click', () => setDrawer(false)));
  // app.js binds btnRules; close the drawer as the modal opens.
  byId('btnRules').addEventListener('click', () => setDrawer(false));
  document.querySelectorAll('[data-sign-out]').forEach((b) =>
    b.addEventListener('click', () => { setDrawer(false); byId('btnSignOut').click(); })
  );
  document.querySelectorAll('[data-open-register]').forEach((b) =>
    b.addEventListener('click', () => { setDrawer(false); byId('btnRegister').click(); })
  );

  /* ---------- Featured franchises ---------- */
  const grid = byId('collectionGrid');
  grid.innerHTML = FRANCHISES.map((f) => `
    <a href="#seat" class="collection-tile" style="--c:${f.color};--t:${f.text}">
      <span class="ct-code">${f.id}</span>
      <span class="ct-meta"><span class="ct-name">${esc(f.name)}</span><span class="ct-city">${esc(f.city)}</span></span>
    </a>`).join('');

  /* ---------- Register carousel (players as "products") ---------- */
  const carousel = byId('registerCarousel');
  const bar = byId('carouselBar');
  function updateBar() {
    const max = carousel.scrollWidth - carousel.clientWidth;
    const visible = carousel.clientWidth / Math.max(1, carousel.scrollWidth);
    const pos = max > 0 ? carousel.scrollLeft / max : 0;
    bar.style.width = `${Math.max(12, visible * 100)}%`;
    bar.style.transform = `translateX(${pos * (100 / Math.max(visible, 0.01) - 100)}%)`;
    byId('carouselPrev').disabled = carousel.scrollLeft <= 2;
    byId('carouselNext').disabled = carousel.scrollLeft >= max - 2;
  }
  const step = () => Math.max(260, carousel.clientWidth * 0.8);
  byId('carouselPrev').addEventListener('click', () => carousel.scrollBy({ left: -step(), behavior: 'smooth' }));
  byId('carouselNext').addEventListener('click', () => carousel.scrollBy({ left: step(), behavior: 'smooth' }));
  carousel.addEventListener('scroll', updateBar, { passive: true });
  window.addEventListener('resize', updateBar);

  function badgeFor(p) {
    if (p.set === 1) return '<span class="tile-badge">Marquee</span>';
    if (p.retainedBy) return `<span class="tile-badge tile-badge-light">Ex-${esc(p.retainedBy)}</span>`;
    if (p.form === 'HOT') return '<span class="tile-badge">In form</span>';
    return '';
  }

  fetch('/api/players')
    .then((r) => r.json())
    .then((data) => {
      const players = (data.players || []).slice().sort((a, b) => b.ovr - a.ovr).slice(0, 18);
      carousel.innerHTML = players.map((p) => {
        const initials = p.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
        const team = FRANCHISES.find((f) => f.id === p.retainedBy);
        const tint = team ? team.color : '#9a9a9a';
        return `
          <button type="button" class="product" data-name="${esc(p.name)}">
            <span class="product-img" style="--tint:${tint}">
              ${badgeFor(p)}
              <span class="product-initials">${initials}</span>
              <span class="product-role">${ROLE_NAME[p.role] || p.role}${p.overseas ? ' · Overseas' : ''}</span>
            </span>
            <span class="product-row">
              <span class="product-name">${esc(p.name)}</span>
              <span class="product-rating">${p.ovr} <span class="star">&#9733;</span></span>
            </span>
            <span class="product-price"><strong>${fmtLakhs(p.basePrice)}</strong> <span class="muted">base &middot; ${esc(p.country)}</span></span>
          </button>`;
      }).join('');
      carousel.querySelectorAll('.product').forEach((el) =>
        el.addEventListener('click', () => {
          if (typeof window.openPlayerDetail === 'function') window.openPlayerDetail(el.dataset.name);
        })
      );
      requestAnimationFrame(updateBar);
    })
    .catch(() => { carousel.innerHTML = '<p class="muted">Couldn&rsquo;t load the register right now.</p>'; });
})();
