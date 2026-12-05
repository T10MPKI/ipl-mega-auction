const socket = io({ reconnection: true, reconnectionAttempts: 15, reconnectionDelay: 1000 });

let AUTH_TOKEN = localStorage.getItem('ipl_auth_token') || '';
let CURRENT_USER = null;
let SESSION_ID = '';
let authMode = 'signin';
let pickedXIOrder = [];
let pickedImpactIds = new Set();
let pickedCaptainId = null;
let pickedBowlingPlan = { powerplay: new Set(), middle: new Set(), death: new Set() };
let pickedAccelIds = new Set();
let xiPickMode = 'xi';

let state = null;
let activeStatsTab = 'ipl';
let activeRatingSort = 'combined';
let activeTradeFilter = 'ALL';
let activeMobileView = 'stage';
let lastSeenChatCount = 0;
let soundEnabled = true;
let lastBioPlayer = null;
let lastBuysRenderKey = '';
let lastUpcomingRenderKey = '';
let lastLobbyRenderKey = '';
let lastPursesRenderKey = '';
let lastStagePlayerKey = '';
let lastChatRenderKey = '';
let lastOnlineRenderKey = '';
let lastRatingsRenderKey = '';
let renderScheduled = false;
let allPlayersCache = [];
let activeHomeStatsTab = 'allTimeRuns';
const statsPlayerPhotoCache = new Map();

// Official IPL Trophy Leaderboard (2008–2026 · 19 Seasons)
const IPL_TROPHY_LEADERBOARD = [
  { id: 'CSK',  name: 'Chennai Super Kings',         titles: 5, years: ['2010', '2011', '2018', '2021', '2023'], runnersUp: 5, played: 267, won: 148, winPct: 55.84, note: 'Joint-Most Titles' },
  { id: 'MI',   name: 'Mumbai Indians',              titles: 5, years: ['2013', '2015', '2017', '2019', '2020'], runnersUp: 1, played: 291, won: 155, winPct: 53.95, note: 'Most Match Wins' },
  { id: 'KKR',  name: 'Kolkata Knight Riders',       titles: 3, years: ['2012', '2014', '2024'],                 runnersUp: 1, played: 279, won: 140, winPct: 51.44, note: '3× Champions' },
  { id: 'RCB',  name: 'Royal Challengers Bengaluru', titles: 2, years: ['2025', '2026'],                         runnersUp: 3, played: 287, won: 143, winPct: 51.23, note: 'Defending Champions', defending: true },
  { id: 'GT',   name: 'Gujarat Titans',              titles: 1, years: ['2022'],                                 runnersUp: 2, played: 77,  won: 47,  winPct: 61.03, note: 'Highest Win %' },
  { id: 'RR',   name: 'Rajasthan Royals',            titles: 1, years: ['2008'],                                 runnersUp: 1, played: 252, won: 123, winPct: 50.20, note: 'Inaugural Champions' },
  { id: 'SRH',  name: 'Sunrisers Hyderabad',         titles: 1, years: ['2016'],                                 runnersUp: 2, played: 211, won: 102, winPct: 49.04, note: '2016 Champions' },
  { id: 'PBKS', name: 'Punjab Kings',                titles: 0, years: [],                                       runnersUp: 2, played: 277, won: 126, winPct: 46.90, note: '2014 & 2025 Finalists' },
  { id: 'DC',   name: 'Delhi Capitals',              titles: 0, years: [],                                       runnersUp: 1, played: 280, won: 125, winPct: 46.57, note: '2020 Finalists' },
  { id: 'LSG',  name: 'Lucknow Super Giants',        titles: 0, years: [],                                       runnersUp: 0, played: 72,  won: 34,  winPct: 47.88, note: '2× Playoffs' }
];

// Official IPL Stats Center Data (Through IPL 2026 Final — iplt20.com / Official Records)
const IPL_OFFICIAL_STATS = {
  allTimeRuns: {
    theme: 'orange',
    capLabel: 'All-Time Orange Cap',
    subtitle: 'Most Career Runs in IPL History (2008–2026)',
    metricLabel: 'Runs',
    cols: ['Mat', 'Avg', 'SR', '100 / 50', 'HS'],
    players: [
      { name: 'Virat Kohli',      team: 'RCB',  val: '9,336', sub: 'RCB · 2008–2026',      c1: '283', c2: '40.42', c3: '134.80', c4: '9 / 68',  c5: '113' },
      { name: 'Rohit Sharma',     team: 'MI',   val: '7,329', sub: 'MI / DEC · 2008–2026', c1: '281', c2: '29.91', c3: '132.92', c4: '2 / 49',  c5: '109*' },
      { name: 'Shikhar Dhawan',   team: 'PBKS', val: '6,769', sub: 'PBKS / DC / SRH',      c1: '222', c2: '35.25', c3: '127.14', c4: '2 / 51',  c5: '106*' },
      { name: 'David Warner',     team: 'SRH',  val: '6,565', sub: 'SRH / DC · 3× Cap',    c1: '184', c2: '40.52', c3: '139.77', c4: '4 / 62',  c5: '126' },
      { name: 'KL Rahul',         team: 'DC',   val: '5,815', sub: 'DC / LSG / PBKS',      c1: '159', c2: '46.15', c3: '136.40', c4: '6 / 45',  c5: '152*' },
      { name: 'Suresh Raina',     team: 'CSK',  val: '5,528', sub: 'CSK / GL · Mr. IPL',   c1: '205', c2: '32.51', c3: '136.73', c4: '1 / 39',  c5: '100*' },
      { name: 'MS Dhoni',         team: 'CSK',  val: '5,439', sub: 'CSK · 5× Champion',    c1: '278', c2: '38.30', c3: '137.50', c4: '0 / 24',  c5: '84*' },
      { name: 'Ajinkya Rahane',   team: 'KKR',  val: '5,367', sub: 'KKR / RR / CSK',       c1: '212', c2: '30.15', c3: '125.40', c4: '2 / 35',  c5: '105*' },
      { name: 'Sanju Samson',     team: 'CSK',  val: '5,181', sub: 'CSK / RR / DC',        c1: '191', c2: '31.79', c3: '140.20', c4: '5 / 27',  c5: '119' },
      { name: 'Jos Buttler',      team: 'GT',   val: '4,646', sub: 'GT / RR / MI',         c1: '138', c2: '39.71', c3: '148.50', c4: '7 / 28',  c5: '124' }
    ]
  },
  allTimeWkts: {
    theme: 'purple',
    capLabel: 'All-Time Purple Cap',
    subtitle: 'Most Career Wickets in IPL History (2008–2026)',
    metricLabel: 'Wkts',
    cols: ['Mat', 'Avg', 'Econ', 'BBI', '4W / 5W'],
    players: [
      { name: 'Yuzvendra Chahal',    team: 'PBKS', val: '233', sub: 'PBKS / RR / RCB',   c1: '188', c2: '23.25', c3: '8.05', c4: '5/40', c5: '8 / 1' },
      { name: 'Bhuvneshwar Kumar',   team: 'RCB',  val: '226', sub: 'RCB / SRH · 2× Cap', c1: '206', c2: '26.16', c3: '7.71', c4: '5/19', c5: '4 / 2' },
      { name: 'Sunil Narine',        team: 'KKR',  val: '207', sub: 'KKR · 2012–2026',    c1: '201', c2: '25.42', c3: '6.80', c4: '5/19', c5: '7 / 1' },
      { name: 'Piyush Chawla',       team: 'MI',   val: '192', sub: 'MI / KKR / PBKS',    c1: '192', c2: '26.60', c3: '7.96', c4: '4/17', c5: '2 / 0' },
      { name: 'Jasprit Bumrah',      team: 'MI',   val: '187', sub: 'MI · 2013–2026',     c1: '158', c2: '23.74', c3: '7.34', c4: '5/10', c5: '3 / 2' },
      { name: 'Ravichandran Ashwin', team: 'CSK',  val: '187', sub: 'CSK / RR / PBKS',    c1: '221', c2: '30.22', c3: '7.20', c4: '4/34', c5: '1 / 0' },
      { name: 'Dwayne Bravo',        team: 'CSK',  val: '183', sub: 'CSK / MI · 2× Cap',  c1: '161', c2: '23.82', c3: '8.38', c4: '4/22', c5: '2 / 0' },
      { name: 'Ravindra Jadeja',     team: 'RR',   val: '180', sub: 'RR / CSK · 2008–26', c1: '268', c2: '30.36', c3: '7.71', c4: '5/16', c5: '3 / 1' },
      { name: 'Rashid Khan',         team: 'GT',   val: '179', sub: 'GT / SRH · 2017–26', c1: '153', c2: '23.92', c3: '7.28', c4: '4/24', c5: '3 / 0' },
      { name: 'Lasith Malinga',      team: 'MI',   val: '170', sub: 'MI · 2009–2019',     c1: '122', c2: '19.79', c3: '7.14', c4: '5/13', c5: '6 / 1' }
    ]
  },
  runs2026: {
    theme: 'orange',
    capLabel: 'IPL 2026 Orange Cap',
    subtitle: 'Official TATA IPL 2026 Leading Run Scorers',
    metricLabel: 'Runs',
    cols: ['Mat', 'Avg', 'SR', '6s', 'HS'],
    players: [
      { name: 'Vaibhav Sooryavanshi', team: 'RR',   val: '776', sub: 'RR · MVP & Orange Cap', c1: '16', c2: '48.50', c3: '237.30', c4: '72', c5: '103' },
      { name: 'Shubman Gill',         team: 'GT',   val: '732', sub: 'GT · 2026 Finalist',    c1: '16', c2: '45.75', c3: '163.02', c4: '33', c5: '104' },
      { name: 'Sai Sudharsan',        team: 'GT',   val: '722', sub: 'GT · 75 Fours (Most)',  c1: '17', c2: '45.13', c3: '157.98', c4: '30', c5: '100' },
      { name: 'Virat Kohli',          team: 'RCB',  val: '675', sub: 'RCB · Final POTM',      c1: '16', c2: '56.25', c3: '165.84', c4: '25', c5: '105*' },
      { name: 'Heinrich Klaasen',     team: 'SRH',  val: '624', sub: 'SRH · 6×50s',           c1: '15', c2: '48.00', c3: '160.00', c4: '31', c5: '69' },
      { name: 'Ishan Kishan',         team: 'SRH',  val: '602', sub: 'SRH · 60 Fours',        c1: '15', c2: '40.13', c3: '168.15', c4: '32', c5: '94' },
      { name: 'KL Rahul',             team: 'DC',   val: '593', sub: 'DC · Highest 152*',     c1: '14', c2: '45.62', c3: '154.42', c4: '31', c5: '152*' },
      { name: 'Abhishek Sharma',      team: 'SRH',  val: '563', sub: 'SRH · 43 Sixes',        c1: '15', c2: '37.53', c3: '188.29', c4: '43', c5: '135*' }
    ]
  },
  wkts2026: {
    theme: 'purple',
    capLabel: 'IPL 2026 Purple Cap',
    subtitle: 'Official TATA IPL 2026 Leading Wicket Takers',
    metricLabel: 'Wkts',
    cols: ['Mat', 'Avg', 'Econ', 'BBI', 'Team'],
    players: [
      { name: 'Kagiso Rabada',     team: 'GT',  val: '29', sub: 'GT · Purple Cap Winner', c1: '17', c2: '21.58', c3: '9.68',  c4: '3/25', c5: 'GT' },
      { name: 'Bhuvneshwar Kumar', team: 'RCB', val: '28', sub: 'RCB · Champion Pace',    c1: '16', c2: '17.89', c3: '7.95',  c4: '4/23', c5: 'RCB' },
      { name: 'Jofra Archer',      team: 'RR',  val: '25', sub: 'RR · Express Pace',      c1: '16', c2: '22.36', c3: '9.31',  c4: '3/17', c5: 'RR' },
      { name: 'Rashid Khan',       team: 'GT',  val: '21', sub: 'GT · Leg-Spin',          c1: '17', c2: '24.57', c3: '9.07',  c4: '4/33', c5: 'GT' },
      { name: 'Anshul Kamboj',     team: 'CSK', val: '21', sub: 'CSK · Seam Breakout',    c1: '14', c2: '25.23', c3: '10.52', c4: '3/22', c5: 'CSK' },
      { name: 'Eshan Malinga',     team: 'SRH', val: '20', sub: 'SRH · Death Bowling',    c1: '15', c2: '22.80', c3: '8.75',  c4: '4/32', c5: 'SRH' },
      { name: 'Mohammed Siraj',    team: 'GT',  val: '19', sub: 'GT · Most Dot Balls',    c1: '17', c2: '26.10', c3: '8.85',  c4: '3/24', c5: 'GT' },
      { name: 'Rasikh Dar',        team: 'RCB', val: '19', sub: 'RCB · Slower Balls',     c1: '14', c2: '21.32', c3: '8.90',  c4: '4/24', c5: 'RCB' }
    ]
  },
  sixesRecords: {
    theme: 'emerald',
    capLabel: 'All-Time Super Sixes',
    subtitle: 'Most Career Sixes & Iconic IPL Records (2008–2026)',
    metricLabel: 'Sixes',
    cols: ['Career Runs', 'HS', 'Avg', 'SR', 'Role'],
    players: [
      { name: 'Chris Gayle',    team: 'RCB', val: '357', sub: 'RCB / PBKS / KKR · Universe Boss', c1: '4,965', c2: '175*', c3: '39.72', c4: '148.96', c5: 'BAT' },
      { name: 'Rohit Sharma',   team: 'MI',  val: '323', sub: 'MI / DEC · Most by Indian',        c1: '7,329', c2: '109*', c3: '29.91', c4: '132.92', c5: 'BAT' },
      { name: 'Virat Kohli',    team: 'RCB', val: '316', sub: 'RCB · 973 Runs in 2016',           c1: '9,336', c2: '113',  c3: '40.42', c4: '134.80', c5: 'BAT' },
      { name: 'MS Dhoni',       team: 'CSK', val: '264', sub: 'CSK · Ultimate Finisher',          c1: '5,439', c2: '84*',  c3: '38.30', c4: '137.50', c5: 'WK' },
      { name: 'AB de Villiers', team: 'RCB', val: '251', sub: 'RCB / DC · Mr. 360',               c1: '5,162', c2: '133*', c3: '39.70', c4: '151.68', c5: 'BAT' },
      { name: 'Sanju Samson',   team: 'CSK', val: '243', sub: 'CSK / RR · Clean Striker',         c1: '5,181', c2: '119',  c3: '31.79', c4: '140.20', c5: 'WK' },
      { name: 'KL Rahul',       team: 'DC',  val: '239', sub: 'DC / LSG · 152* in 2026',          c1: '5,815', c2: '152*', c3: '46.15', c4: '136.40', c5: 'WK' },
      { name: 'David Warner',   team: 'SRH', val: '236', sub: 'SRH / DC · 3× Orange Cap',         c1: '6,565', c2: '126',  c3: '40.52', c4: '139.77', c5: 'BAT' }
    ]
  }
};

function scheduleRenderAll() {
  if (renderScheduled) return;
  renderScheduled = true;
  requestAnimationFrame(() => {
    renderScheduled = false;
    renderAll();
  });
}

const $ = (id) => document.getElementById(id);

function fmtLakhs(l) {
  if (!l || l <= 0) return '₹0 L';
  if (l >= 100) return `₹${(l / 100).toFixed(2)} Cr`;
  return `₹${l} L`;
}


// =========================================================
// FRANCHISE CREST SVG LOGOS & MANAGER AVATAR HELPERS (v9.0)
// =========================================================
const FRANCHISE_DIRECTORY = [
  { id: 'CSK',  name: 'Chennai Super Kings',          short: 'Super Kings',   color: '#F9CD05', secondary: '#1D4ED8', text: '#111111' },
  { id: 'MI',   name: 'Mumbai Indians',               short: 'Indians',       color: '#004BA0', secondary: '#D4AF37', text: '#FFFFFF' },
  { id: 'RCB',  name: 'Royal Challengers Bengaluru',  short: 'Challengers',   color: '#D81B2A', secondary: '#1E1B18', text: '#FFFFFF' },
  { id: 'KKR',  name: 'Kolkata Knight Riders',        short: 'Knight Riders', color: '#3A225D', secondary: '#F9CD05', text: '#F9CD05' },
  { id: 'SRH',  name: 'Sunrisers Hyderabad',          short: 'Sunrisers',     color: '#F26522', secondary: '#1F1F1F', text: '#111111' },
  { id: 'RR',   name: 'Rajasthan Royals',             short: 'Royals',        color: '#EA1A85', secondary: '#1D4ED8', text: '#FFFFFF' },
  { id: 'DC',   name: 'Delhi Capitals',               short: 'Capitals',      color: '#0078BC', secondary: '#E11D48', text: '#FFFFFF' },
  { id: 'PBKS', name: 'Punjab Kings',                 short: 'Punjab Kings',  color: '#DD1F2D', secondary: '#F59E0B', text: '#FFFFFF' },
  { id: 'GT',   name: 'Gujarat Titans',               short: 'Titans',        color: '#1B2133', secondary: '#D4AF37', text: '#D4AF37' },
  { id: 'LSG',  name: 'Lucknow Super Giants',         short: 'Super Giants',  color: '#0057E2', secondary: '#F97316', text: '#FFFFFF' }
];
const FRANCHISE_MAP = Object.fromEntries(FRANCHISE_DIRECTORY.map(f => [f.id, f]));

function getFranchiseCrestSvg(teamId) {
  const f = FRANCHISE_MAP[teamId] || { id: teamId || 'IPL', color: '#1a73e8', secondary: '#ffffff', text: '#ffffff' };
  const emblems = {
    CSK: `<path d="M22 25l4-7 6 5 6-5 4 7H22Z" fill="#1D4ED8"/><circle cx="32" cy="36" r="11" fill="#1D4ED8"/><path d="M26 35c2-4 10-4 12 0-1.5 5-10.5 5-12 0Z" fill="#F9CD05"/>`,
    MI:  `<circle cx="32" cy="32" r="14" fill="none" stroke="#D4AF37" stroke-width="2.5"/><path d="M32 16l3 10 10-3-7 8 9 5-11 1 3 10-7-8-7 8 3-10-11-1 9-5-7-8 10 3 3-10Z" fill="#D4AF37"/>`,
    RCB: `<path d="M22 20l5-5 5 4 5-4 5 5-2 6H24l-2-6Z" fill="#F9CD05"/><path d="M32 28c7 0 11 5 10 13-3 4-7 6-10 7-3-1-7-3-10-7-1-8 3-13 10-13Z" fill="#111111" stroke="#F9CD05" stroke-width="2"/><text x="32" y="42" text-anchor="middle" fill="#F9CD05" font-size="11" font-weight="800" font-family="sans-serif">RCB</text>`,
    KKR: `<path d="M21 20h22l-3 17-8 9-8-9-3-17Z" fill="#F9CD05"/><path d="M25 25h14l-2 10-5 5-5-5-2-10Z" fill="#3A225D"/><path d="M26 29h12v3H26Z" fill="#F9CD05"/>`,
    SRH: `<circle cx="32" cy="34" r="10" fill="#FFD166"/><path d="M16 40c5-5 10-7 16-7s11 2 16 7" stroke="#1F1F1F" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 16v5M20 21l3 4M44 21l-3 4M15 32h5M44 32h5" stroke="#1F1F1F" stroke-width="2.6" stroke-linecap="round"/>`,
    RR:  `<path d="M18 39l4-16 10 8 10-8 4 16H18Z" fill="#FFD166" stroke="#1D4ED8" stroke-width="2"/><circle cx="22" cy="21" r="2.6" fill="#FFFFFF"/><circle cx="32" cy="17" r="3" fill="#FFFFFF"/><circle cx="42" cy="21" r="2.6" fill="#FFFFFF"/><rect x="19" y="41" width="26" height="4" rx="2" fill="#1D4ED8"/>`,
    DC:  `<path d="M20 19h24v16c0 8-12 13-12 13S20 43 20 35V19Z" fill="#E11D48" stroke="#FFFFFF" stroke-width="2"/><path d="M24 27l8-4 8 4-3 10h-10l-3-10Z" fill="#FFFFFF"/><circle cx="29" cy="31" r="1.8" fill="#0078BC"/><circle cx="35" cy="31" r="1.8" fill="#0078BC"/>`,
    PBKS:`<path d="M20 18h24v17c0 7-12 13-12 13S20 42 20 35V18Z" fill="#F59E0B" stroke="#FFFFFF" stroke-width="2"/><path d="M25 27l3-5 4 3 4-3 3 5-2 10H27l-2-10Z" fill="#DD1F2D"/>`,
    GT:  `<path d="M18 19l14-5 14 5v16c0 8-14 14-14 14S18 43 18 35V19Z" fill="#1B2133" stroke="#D4AF37" stroke-width="2.5"/><path d="M34 21l-9 12h7l-2 11 9-13h-7l2-10Z" fill="#D4AF37"/>`,
    LSG: `<path d="M14 29c6-6 12-6 18 0 6-6 12-6 18 0-5 7-11 11-18 15-7-4-13-8-18-15Z" fill="#F97316" stroke="#FFFFFF" stroke-width="1.8"/><circle cx="32" cy="28" r="5" fill="#FFFFFF"/><circle cx="32" cy="28" r="2.4" fill="#0057E2"/>`
  };
  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${f.id} crest">
    <rect x="2" y="2" width="60" height="60" rx="16" fill="${f.color}"/>
    <path d="M18 2h28a16 16 0 0 1 16 16v28a16 16 0 0 1-16 16H34L62 18V18A16 16 0 0 0 46 2H18Z" fill="${f.secondary}" opacity="0.24"/>
    <rect x="3.5" y="3.5" width="57" height="57" rx="14.5" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
    ${emblems[teamId] || `<text x="32" y="38" text-anchor="middle" fill="#fff" font-size="18" font-weight="800" font-family="sans-serif">${f.id}</text>`}
  </svg>`;
}

function renderFranchiseCrest(teamId, size = 'md') {
  return `<span class="franchise-crest franchise-crest-${size}">${getFranchiseCrestSvg(teamId)}</span>`;
}

function getInitials(name) {
  const parts = String(name || 'M').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(parts[0] || 'M').slice(0, 2).toUpperCase();
}

function renderAvatarHtml(name, picture, cls = 'mgr-avatar-sm') {
  if (picture) {
    return `<span class="${cls}"><img src="${escapeHtml(picture)}" alt="${escapeHtml(name || 'Manager')}" /></span>`;
  }
  return `<span class="${cls}">${escapeHtml(getInitials(name))}</span>`;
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
// AUTHENTICATION, TERMS & CONDITIONS & MANAGER PROFILE (v9.0)
// =========================================================
let pendingProfilePhoto = undefined; // undefined = unchanged, null = removed, string = new dataUrl
let homeMarqueeLoaded = false;

window.openTermsModal = (requireAccept = false) => {
  $('termsAcceptBar')?.classList.toggle('hidden', !requireAccept);
  $('closeTermsModal')?.classList.toggle('hidden', Boolean(requireAccept));
  $('termsModal')?.classList.remove('hidden');
};
$('closeTermsModal')?.addEventListener('click', () => $('termsModal')?.classList.add('hidden'));

$('btnAcceptTerms')?.addEventListener('click', async () => {
  try {
    const r = await fetch('/api/auth/accept-terms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AUTH_TOKEN}` }
    });
    const d = await r.json();
    if (!d.ok) return showToast(d.error || 'Could not record acceptance', 'err');
    CURRENT_USER = d.user;
    $('termsModal')?.classList.add('hidden');
    showToast('Terms & Conditions accepted!', 'ok');
    finishPostAuthRouting(CURRENT_USER);
  } catch {
    showToast('Network error while accepting terms.', 'err');
  }
});

$('btnDeclineTerms')?.addEventListener('click', () => {
  $('btnSignOut').click();
});

// Time-of-day greeting followed by the manager's profile name, e.g. "Good evening, Rishi Varma".
function greetingPart(date = new Date()) {
  const hr = date.getHours();
  return hr < 5 ? 'Up late' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
}
function managerGreeting(name) {
  const n = String(name || '').trim();
  return n ? `${greetingPart()}, ${n}` : greetingPart();
}
function refreshGreeting() {
  const text = managerGreeting(CURRENT_USER?.name);
  ['homeGreeting', 'mHomeGreeting'].forEach(id => { const el = $(id); if (el && el.textContent !== text) el.textContent = text; });
  const part = greetingPart();
  if ($('mSheetGreet') && $('mSheetGreet').textContent !== part) $('mSheetGreet').textContent = part;
}
setInterval(refreshGreeting, 60 * 1000);

function updateUserUI(user) {
  if (!user) return;
  $('userPillName').textContent = user.name;
  const navAv = $('userPillAvatar');
  if (navAv) {
    navAv.innerHTML = user.picture
      ? `<img src="${escapeHtml(user.picture)}" alt="${escapeHtml(user.name)}" />`
      : escapeHtml(getInitials(user.name));
  }
  $('userPill').classList.remove('hidden');
  if ($('createName')) $('createName').value = user.name;

  // Update Home Page Manager Card
  const hmAv = $('homeMgrAvatar');
  if (hmAv) {
    hmAv.innerHTML = user.picture
      ? `<img src="${escapeHtml(user.picture)}" alt="${escapeHtml(user.name)}" />`
      : escapeHtml(getInitials(user.name));
  }
  if ($('homeMgrName')) $('homeMgrName').textContent = user.name;
  refreshGreeting();
  if ($('homeMgrTagline')) {
    $('homeMgrTagline').textContent = user.tagline
      ? user.tagline
      : 'Add a strategy bio & profile photo for Final Standings';
  }
  const favEl = $('homeMgrFav');
  if (favEl) {
    if (user.favoriteTeam && FRANCHISE_MAP[user.favoriteTeam]) {
      favEl.innerHTML = `${renderFranchiseCrest(user.favoriteTeam, 'xs')} <span>${FRANCHISE_MAP[user.favoriteTeam].name}</span>`;
    } else {
      favEl.textContent = 'No Favorite Franchise';
    }
  }

  // Sync dedicated Mobile Profile tab card
  const mpAv = $('mobileProfAvatar');
  if (mpAv) {
    mpAv.innerHTML = user.picture
      ? `<img src="${escapeHtml(user.picture)}" alt="${escapeHtml(user.name)}" />`
      : escapeHtml(getInitials(user.name));
  }
  if ($('mobileProfName')) $('mobileProfName').textContent = user.name;
  if ($('mobileProfTagline')) {
    $('mobileProfTagline').textContent = user.tagline || 'Add a strategy bio & photo for Final Standings';
  }
  const mpFav = $('mobileProfFav');
  if (mpFav) {
    mpFav.innerHTML = (user.favoriteTeam && FRANCHISE_MAP[user.favoriteTeam])
      ? `${renderFranchiseCrest(user.favoriteTeam, 'xs')} <span>${FRANCHISE_MAP[user.favoriteTeam].name}</span>`
      : 'No Favorite Franchise';
  }
}

const SVG_TROPHY_SM = '<svg class="trophy-ico-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 4h2a1 1 0 0 1 1 1v2a5 5 0 0 1-4.12 4.92A6.01 6.01 0 0 1 13 15.92V19h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-3.08a6.01 6.01 0 0 1-3.88-4A5 5 0 0 1 3 7V5a1 1 0 0 1 1-1h2V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1ZM5 6v1a3 3 0 0 0 2.13 2.87A6 6 0 0 1 7 8V6H5Zm14 0h-2v2a6 6 0 0 1-.13 1.87A3 3 0 0 0 19 7V6Z"/></svg>';

function renderHomeTrophyLeaderboard() {
  const el = $('homeTrophyLeaderboard');
  if (!el || el.dataset.built) return;
  el.dataset.built = '1';

  el.innerHTML = `
    <div class="trophy-table-head">
      <span>Rank &amp; Franchise</span>
      <span>IPL Titles</span>
      <span>Winning Seasons</span>
      <span class="th-num">Finals (RU)</span>
      <span class="th-num">Played / Won</span>
      <span class="th-num">Win %</span>
    </div>
    <div class="trophy-table-body">
      ${IPL_TROPHY_LEADERBOARD.map((t, idx) => {
        const f = FRANCHISE_MAP[t.id] || { color: '#1a73e8', text: '#fff' };
        const cups = t.titles > 0
          ? `<div class="trophy-cups-row">${Array.from({ length: t.titles }).map(() => SVG_TROPHY_SM).join('')}<strong class="mono trophy-num">${t.titles}</strong></div>`
          : `<span class="muted mono" style="font-weight:700;">0</span>`;
        const yrs = t.years.length
          ? t.years.map(y => `<span class="yr-chip ${y === '2026' ? 'yr-latest' : ''}">${y}</span>`).join('')
          : `<span class="tiny muted">${escapeHtml(t.note)}</span>`;
        return `
          <div class="trophy-row ${t.defending ? 'defending-row' : ''}" style="--team-color:${f.color};">
            <div class="tr-team-cell">
              <span class="tr-rank mono">${String(idx + 1).padStart(2, '0')}</span>
              ${renderFranchiseCrest(t.id, 'md')}
              <div class="tr-team-info">
                <div class="tr-name-line">
                  <strong>${escapeHtml(t.name)}</strong>
                  ${t.defending ? '<span class="defending-pill">Defending Champions</span>' : ''}
                </div>
                <span class="tiny muted">${t.id} &middot; ${escapeHtml(t.note)}</span>
              </div>
            </div>
            <div class="tr-titles-cell">${cups}</div>
            <div class="tr-years-cell">${yrs}</div>
            <div class="tr-num-cell mono">${t.titles + t.runnersUp} <span class="tiny muted">(${t.runnersUp} RU)</span></div>
            <div class="tr-num-cell mono">${t.played} / <strong>${t.won}</strong></div>
            <div class="tr-win-cell">
              <span class="mono"><strong>${t.winPct.toFixed(2)}%</strong></span>
              <div class="tr-win-track"><div class="tr-win-fill" style="width:${Math.min(100, t.winPct)}%;background:${f.color};"></div></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

async function hydrateStatsPlayerPhotos(names) {
  const unique = Array.from(new Set(names)).filter(n => !statsPlayerPhotoCache.has(n));
  if (unique.length > 0) {
    try {
      const r = await fetch(`/api/player-photos?names=${encodeURIComponent(unique.join(','))}`);
      const d = await r.json();
      if (d?.photos) {
        Object.entries(d.photos).forEach(([k, url]) => {
          if (url) statsPlayerPhotoCache.set(k, url);
        });
      }
    } catch {}
  }

  document.querySelectorAll('[data-stat-photo]').forEach(container => {
    const name = container.getAttribute('data-stat-photo');
    const url = statsPlayerPhotoCache.get(name);
    if (!url || container.querySelector('img')) return;
    const img = document.createElement('img');
    img.src = url;
    img.alt = name;
    img.loading = 'lazy';
    img.onload = () => {
      container.innerHTML = '';
      container.appendChild(img);
    };
  });
}

function renderHomeOfficialStats(tabKey = activeHomeStatsTab) {
  activeHomeStatsTab = tabKey;
  const hub = $('homeOfficialStatsHub');
  if (!hub) return;

  document.querySelectorAll('#iplStatsTabs .ist-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.istat === tabKey);
  });

  const cat = IPL_OFFICIAL_STATS[tabKey] || IPL_OFFICIAL_STATS.allTimeRuns;
  const leader = cat.players[0];
  const leaderTeam = FRANCHISE_MAP[leader.team] || { color: '#1a73e8', text: '#fff' };
  const leaderPhoto = statsPlayerPhotoCache.get(leader.name);

  hub.innerHTML = `
    <!-- #1 Official Cap Holder Hero Banner -->
    <div class="stat-leader-hero theme-${cat.theme}" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(leader.name)}'))">
      <div class="slh-left">
        <div class="slh-portrait" data-stat-photo="${escapeHtml(leader.name)}">
          ${leaderPhoto ? `<img src="${escapeHtml(leaderPhoto)}" alt="${escapeHtml(leader.name)}" />` : `<span>${escapeHtml(getInitials(leader.name))}</span>`}
        </div>
        <div class="slh-copy">
          <div class="slh-badges">
            <span class="cap-pill ${cat.theme}">#1 &middot; ${escapeHtml(cat.capLabel)}</span>
            <span class="buy-team-tag" style="background:${leaderTeam.color};color:${leaderTeam.text}">${leader.team}</span>
          </div>
          <h4>${escapeHtml(leader.name)}</h4>
          <p class="tiny muted">${escapeHtml(cat.subtitle)} &middot; ${escapeHtml(leader.sub)}</p>
        </div>
      </div>

      <div class="slh-right">
        <div class="slh-big-stat">
          <strong class="mono">${escapeHtml(leader.val)}</strong>
          <span>${escapeHtml(cat.metricLabel)}</span>
        </div>
        <div class="slh-mini-cols">
          <div><span>${escapeHtml(cat.cols[0])}</span><strong class="mono">${escapeHtml(leader.c1)}</strong></div>
          <div><span>${escapeHtml(cat.cols[1])}</span><strong class="mono">${escapeHtml(leader.c2)}</strong></div>
          <div><span>${escapeHtml(cat.cols[2])}</span><strong class="mono">${escapeHtml(leader.c3)}</strong></div>
          <div><span>${escapeHtml(cat.cols[4])}</span><strong class="mono">${escapeHtml(leader.c5)}</strong></div>
        </div>
      </div>
    </div>

    <!-- Full-Width Player Leaderboard with Portrait Avatars -->
    <div class="ipl-stat-table-wrap">
      <div class="ipl-stat-head">
        <span>Rank &amp; Player</span>
        <span class="th-num">${escapeHtml(cat.metricLabel)}</span>
        <span class="th-num">${escapeHtml(cat.cols[0])}</span>
        <span class="th-num">${escapeHtml(cat.cols[1])}</span>
        <span class="th-num">${escapeHtml(cat.cols[2])}</span>
        <span class="th-num">${escapeHtml(cat.cols[3])}</span>
        <span class="th-num">${escapeHtml(cat.cols[4])}</span>
      </div>
      <div class="ipl-stat-rows">
        ${cat.players.map((p, idx) => {
          const tf = FRANCHISE_MAP[p.team] || { color: '#334155', text: '#fff' };
          const photo = statsPlayerPhotoCache.get(p.name);
          return `
            <button type="button" class="ipl-stat-row ${idx === 0 ? 'is-leader' : ''}" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(p.name)}'))">
              <div class="isr-player">
                <span class="isr-rank mono">${String(idx + 1).padStart(2, '0')}</span>
                <span class="isr-avatar" data-stat-photo="${escapeHtml(p.name)}">
                  ${photo ? `<img src="${escapeHtml(photo)}" alt="${escapeHtml(p.name)}" loading="lazy" />` : `<span>${escapeHtml(getInitials(p.name))}</span>`}
                </span>
                <div class="isr-meta">
                  <div class="isr-name-row">
                    <strong>${escapeHtml(p.name)}</strong>
                    <span class="buy-team-tag" style="background:${tf.color};color:${tf.text}">${p.team}</span>
                  </div>
                  <span class="tiny muted">${escapeHtml(p.sub)}</span>
                </div>
              </div>
              <div class="isr-val mono theme-${cat.theme}">${escapeHtml(p.val)}</div>
              <div class="isr-num mono">${escapeHtml(p.c1)}</div>
              <div class="isr-num mono">${escapeHtml(p.c2)}</div>
              <div class="isr-num mono">${escapeHtml(p.c3)}</div>
              <div class="isr-num mono">${escapeHtml(p.c4)}</div>
              <div class="isr-num mono">${escapeHtml(p.c5)}</div>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  hydrateStatsPlayerPhotos(cat.players.map(p => p.name));
}

document.querySelectorAll('#iplStatsTabs .ist-tab').forEach(btn => {
  btn.onclick = () => renderHomeOfficialStats(btn.dataset.istat || 'allTimeRuns');
});

function renderHomeCommandCenter() {
  loadPublicRooms();
  loadPastGames();

  if (!homeMarqueeLoaded) {
    homeMarqueeLoaded = true;
    (async () => {
      try {
        if (allPlayersCache.length === 0) {
          const r = await fetch('/api/players');
          const d = await r.json();
          allPlayersCache = d.players || [];
        }
      } catch {
        homeMarqueeLoaded = false;
      }
    })();
  }
}

function openProfileModal(isFirstTime = false) {
  if (!CURRENT_USER) return;
  pendingProfilePhoto = undefined;
  $('profileModalHeading').textContent = isFirstTime ? 'Complete Your Manager Profile' : 'Edit Manager Profile';
  $('profileModalSub').textContent = isFirstTime
    ? 'Upload your photo and set your strategy bio — shown on the Lobby and Final Standings.'
    : 'Update your display name, photo, strategy tagline, or favorite franchise.';
  $('profileNameInput').value = CURRENT_USER.name || '';
  $('profileTaglineInput').value = CURRENT_USER.tagline || '';
  $('profileFavTeamInput').value = CURRENT_USER.favoriteTeam || '';
  $('profileError').textContent = '';
  $('btnSkipProfile')?.classList.toggle('hidden', !isFirstTime);

  const prev = $('profilePreviewCircle');
  if (prev) {
    prev.innerHTML = CURRENT_USER.picture
      ? `<img src="${escapeHtml(CURRENT_USER.picture)}" alt="Profile preview" />`
      : escapeHtml(getInitials(CURRENT_USER.name));
  }
  $('profileModal')?.classList.remove('hidden');
}

$('btnOpenProfile')?.addEventListener('click', () => openProfileModal(false));
$('btnHomeEditProfile')?.addEventListener('click', () => openProfileModal(false));
$('closeProfileModal')?.addEventListener('click', () => $('profileModal')?.classList.add('hidden'));
$('btnSkipProfile')?.addEventListener('click', async () => {
  // Mark profileCompleted on server so it doesn't nag every refresh
  try {
    const r = await fetch('/api/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AUTH_TOKEN}` },
      body: JSON.stringify({ name: CURRENT_USER.name, tagline: CURRENT_USER.tagline || '', favoriteTeam: CURRENT_USER.favoriteTeam || '' })
    });
    const d = await r.json();
    if (d.ok && d.user) {
      CURRENT_USER = d.user;
      if (d.token) { AUTH_TOKEN = d.token; localStorage.setItem('ipl_auth_token', d.token); }
      updateUserUI(CURRENT_USER);
    }
  } catch {}
  $('profileModal')?.classList.add('hidden');
});

$('profilePhotoInput')?.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    $('profileError').textContent = 'Please select a JPG, PNG, or WebP image.';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 192;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      pendingProfilePhoto = canvas.toDataURL('image/jpeg', 0.84);
      $('profilePreviewCircle').innerHTML = `<img src="${pendingProfilePhoto}" alt="Preview" />`;
      $('profileError').textContent = '';
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
  e.target.value = '';
});

$('btnRemoveProfilePhoto')?.addEventListener('click', () => {
  pendingProfilePhoto = null;
  $('profilePreviewCircle').textContent = getInitials($('profileNameInput').value || CURRENT_USER?.name || 'M');
});

$('profileForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  $('profileError').textContent = '';
  const name = $('profileNameInput').value.trim();
  const tagline = $('profileTaglineInput').value.trim();
  const favoriteTeam = $('profileFavTeamInput').value;
  if (!name) { $('profileError').textContent = 'Please enter a display name.'; return; }

  const payload = { name, tagline, favoriteTeam };
  if (pendingProfilePhoto !== undefined) payload.picture = pendingProfilePhoto;

  try {
    const r = await fetch('/api/auth/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AUTH_TOKEN}` },
      body: JSON.stringify(payload)
    });
    const d = await r.json();
    if (!d.ok) { $('profileError').textContent = d.error || 'Could not save profile.'; return; }
    CURRENT_USER = d.user;
    if (d.token) { AUTH_TOKEN = d.token; localStorage.setItem('ipl_auth_token', d.token); }
    updateUserUI(CURRENT_USER);
    $('profileModal')?.classList.add('hidden');
    showToast('Manager profile saved!', 'ok');
  } catch {
    $('profileError').textContent = 'Network error. Please try again.';
  }
});

function finishPostAuthRouting(user) {
  updateUserUI(user);
  $('viewAuth').classList.add('hidden');
  if (!state) {
    $('viewLanding').classList.remove('hidden');
    renderHomeCommandCenter();
  }
  tryAutoRejoin();

  if (!user.termsAccepted) {
    openTermsModal(true);
  } else if (!user.profileCompleted) {
    openProfileModal(true);
  }
}

function applyAuthUser(token, user) {
  AUTH_TOKEN = token;
  CURRENT_USER = user;
  SESSION_ID = user.id;
  localStorage.setItem('ipl_auth_token', token);
  finishPostAuthRouting(user);
}

function setAuthMode(mode) {
  authMode = mode;
  $('tabSignIn').classList.toggle('active', mode === 'signin');
  $('tabSignUp').classList.toggle('active', mode === 'signup');
  $('authNameGroup').classList.toggle('hidden', mode !== 'signup');
  $('authTermsGroup')?.classList.toggle('hidden', mode !== 'signup');
  $('btnAuthSubmit').textContent = mode === 'signup' ? 'Create Account & Enter' : 'Sign In to Studio';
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
  const acceptedTerms = Boolean($('authTermsCheck')?.checked);

  if (authMode === 'signup' && !acceptedTerms) {
    $('authError').textContent = 'Please accept the Terms & Conditions to create an account.';
    return;
  }

  const endpoint = authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
  try {
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, acceptedTerms })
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
              const acceptedTerms = Boolean($('authTermsCheck')?.checked);
              const r = await fetch('/api/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: response.credential, acceptedTerms })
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
    aiBots: $('createBots').checked,
    isPublic: ($('createVisibility')?.value || 'public') === 'public',
    teamCount: Number($('createTeams')?.value) === 8 ? 8 : 10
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

// Studio Light (Default) / Broadcast Dark Theme Switcher + Android Status Bar Theme Color
function syncThemeMeta(theme) {
  const m = $('metaThemeColor');
  if (m) m.setAttribute('content', theme === 'dark' ? '#000000' : '#f5f5f7');
}
// Appearance preference: 'light' | 'dark' | 'system' (follows the device).
const systemDarkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function themePref() { return localStorage.getItem('ipl_auction_theme') || 'system'; }
function resolveTheme(pref) { return pref === 'system' ? (systemDarkQuery && systemDarkQuery.matches ? 'dark' : 'light') : pref; }
function paintTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  syncThemeMeta(theme);
  const btn = $('btnTheme');
  if (btn) btn.innerHTML = theme === 'dark' ? SVG_SUN : SVG_MOON;
}
(function initTheme() {
  paintTheme(resolveTheme(themePref()));
  systemDarkQuery?.addEventListener?.('change', () => {
    if (themePref() === 'system') $('btnTheme').onclick({ pick: 'system' });
  });
})();

$('btnTheme').onclick = (ev) => {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const pick = ev && ev.pick;
  const nextPref = pick || (cur === 'dark' ? 'light' : 'dark');
  const next = resolveTheme(nextPref);
  localStorage.setItem('ipl_auction_theme', nextPref);
  if (next === cur) { paintTheme(next); document.dispatchEvent(new CustomEvent('themepref')); return; }
  const apply = () => {
    paintTheme(next);
    document.dispatchEvent(new CustomEvent('themepref'));
  };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduce) { apply(); return; }
  // Circular reveal that grows out of the toggle button.
  // The reveal can start from another control (the mobile menu passes revealFrom); hidden buttons have no box.
  const src = ev && (ev.revealFrom || (ev.currentTarget && ev.currentTarget.getBoundingClientRect()));
  const r = src && src.width ? src : null;
  const x = r ? r.left + r.width / 2 : window.innerWidth - 40;
  const y = r ? r.top + r.height / 2 : 26;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const t = document.startViewTransition(apply);
  t.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
    );
  }).catch(() => {});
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
      pickedCaptainId = null;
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
  if (!confirm('Start the accelerated round? Managers nominate unsold players next. You can come back to this exact moment later.')) return;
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
  if (!confirm('Finish the auction and open the trade window? Bidding ends for everyone.')) return;
  socket.emit('host:finish', { force: false }, (res) => {
    if (res?.ok) return;
    if (res?.canForce) {
      if (confirm(`${res.error}\n\nEnd it anyway and open the trade window?`)) {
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
      $('profileModal')?.classList.add('hidden');
      if ($('termsAcceptBar')?.classList.contains('hidden')) $('termsModal')?.classList.add('hidden');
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
  scheduleRenderAll();
});

socket.on('auction:tick', ({ timeLeft }) => {
  if (!state) return;
  state.timeLeft = timeLeft;
  updateTimerUI();
  if (timeLeft <= 3 && timeLeft > 0) playTone(540, 0.08, 'triangle');
});

socket.on('auction:bid', () => playTone(780, 0.09, 'sine'));

socket.on('auction:result', (res) => {
  const isSold = res.status === 'SOLD';
  playBroadcastGavel(isSold);
  const myTeamId = state?.participants?.[SESSION_ID]?.teamId;
  const isMine = isSold && res.teamId && res.teamId === myTeamId;
  const fMeta = (isSold && FRANCHISE_MAP[res.teamId]) ? FRANCHISE_MAP[res.teamId] : null;
  const ov = $('gavelOverlay');
  const gCard = $('gavelCard');
  const accent = fMeta ? fMeta.color : '#8e8e93';
  ov.style.setProperty('--gavel-accent', accent);
  ov.style.setProperty('--gavel-accent-2', fMeta?.secondary || accent);
  ov.classList.toggle('is-sold', isSold);
  ov.classList.toggle('is-unsold', !isSold);
  ov.classList.toggle('is-mine', Boolean(isMine));
  if (gCard) {
    gCard.style.setProperty('--gavel-accent', accent);
    gCard.classList.toggle('is-sold', isSold);
    gCard.classList.toggle('is-unsold', !isSold);
  }
  const crestWrap = $('gavelCrestWrap');
  if (crestWrap) {
    crestWrap.innerHTML = isSold && res.teamId ? renderFranchiseCrest(res.teamId, 'lg') : '';
    crestWrap.classList.toggle('hidden', !isSold);
  }
  $('gavelStatus').textContent = isMine ? 'Yours' : isSold ? 'Sold' : 'Unsold';
  $('gavelPlayer').textContent = res.player.name;
  const priceEl = $('gavelPrice');
  if (priceEl) {
    priceEl.textContent = isSold ? fmtLakhs(res.price) : '';
    priceEl.classList.toggle('hidden', !isSold);
  }
  const bidBits = [];
  if (isSold && res.bids > 1) bidBits.push(`${res.bids} bids`);
  if (isSold && res.rivals > 1) bidBits.push(`${res.rivals} franchises in`);
  $('gavelDetail').textContent = isSold
    ? `${isMine ? 'Welcome to ' : 'to '}${res.teamName}${bidBits.length ? ' · ' + bidBits.join(' · ') : ''}`
    : 'Moves to the accelerated round';
  ov.classList.remove('hidden', 'is-leaving');
  if (isSold) {
    launchSoldConfetti(fMeta?.color || '#1a73e8', fMeta?.secondary || '#f59e0b');
    if (isMine && navigator.vibrate) navigator.vibrate([18, 40, 70]);
  }
  setAuctioneerLine(
    isSold
      ? `Sold! ${res.player.name} goes to ${res.teamId} for ${fmtLakhs(res.price)}.`
      : `No takers. ${res.player.name} goes unsold.`,
    isSold ? 'sold' : 'normal'
  );
  clearTimeout(window.__gavelHide);
  clearTimeout(window.__gavelLeave);
  window.__gavelLeave = setTimeout(() => ov.classList.add('is-leaving'), isSold ? 2300 : 1500);
  window.__gavelHide = setTimeout(() => ov.classList.add('hidden'), isSold ? 2700 : 1900);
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
  // In the break after a set, a manager can step out of the arena into the trade desk.
  const midTrades = typeof window.midTradeView === 'function' && window.midTradeView();
  const inArena = (state.status === 'LIVE' || state.status === 'PAUSED') && !midTrades;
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
  $('viewTrades').classList.toggle('hidden', !(state.status === 'TRADE_WINDOW' || midTrades));
  $('viewSelectXI').classList.toggle('hidden', state.status !== 'SELECT_XI');
  $('viewRatings').classList.toggle('hidden', state.status !== 'ENDED');

  if (state.status === 'LOBBY') {
    $('hostLobbyControls').classList.toggle('hidden', !isHost);
    if ($('lobbyModeBadge')) $('lobbyModeBadge').textContent = 'Pick your franchise';
    if ($('lobbyModeSub')) $('lobbyModeSub').textContent = 'Tap a crest to claim it. Teams nobody claims are run by AI.';
    const isPub = state.settings.isPublic !== false;
    if ($('lobbyVisibility')) $('lobbyVisibility').textContent = isPub ? 'Public' : 'Private, code only';
    if ($('btnToggleVisibility')) $('btnToggleVisibility').textContent = isPub ? 'Public room' : 'Private room';
    $('lobbyPurse').textContent = `₹${state.settings.purseCr} Cr`;
    $('lobbyTimer').textContent = `${state.settings.timerSec}s`;
    $('lobbySquad').textContent = `${state.settings.minSquad}–${state.settings.maxSquad}`;
    const teamCount = Object.keys(state.teams || {}).length;
    if ($('lobbyTeams')) $('lobbyTeams').textContent = teamCount === 8 ? '8 · classic' : String(teamCount);
    if ($('lobbyPaddles')) $('lobbyPaddles').textContent = `${teamCount === 8 ? 'Eight' : 'Ten'} paddles, one trophy.`;
    document.querySelectorAll('.seg-teams-btn').forEach(b => {
      const on = Number(b.dataset.teams) === teamCount;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderLobby();
  } else if (state.status === 'LIVE' || state.status === 'PAUSED') {
    $('hostControlsBar').classList.toggle('hidden', !isHost);
    $('btnOpenHostSheet')?.classList.toggle('hidden', !isHost);
    const pauseBtn = $('btnPause');
    if (pauseBtn) {
      const paused = state.status === 'PAUSED';
      pauseBtn.dataset.state = paused ? 'paused' : 'live';
      pauseBtn.setAttribute('aria-label', paused ? 'Resume auction' : 'Pause auction');
      pauseBtn.dataset.tip = paused ? 'Resume' : 'Pause';
    }
    document.querySelectorAll('.hb-timer [data-timer]').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.timer) === Number(state.settings?.timerSec));
    });
    $('pauseBadge').classList.toggle('hidden', state.status !== 'PAUSED');
    $('unsoldCount').textContent = state.unsoldCount;
    const hts = $('hostTimerSelect');
    if (hts && state.settings?.timerSec) hts.value = String(state.settings.timerSec);
    $('btnUndoAccelLive')?.classList.toggle('hidden', !(isHost && state.hasPreAccelSnapshot));
    const relSel = $('hostReleaseTeamSelect');
    if (relSel) {
      const offlineOwned = Object.values(state.teams).filter(t => t.ownerSessionId && (!t.online || t.isBot));
      relSel.classList.toggle('hidden', !(isHost && offlineOwned.length > 0));
      relSel.innerHTML = '<option value="">Release an offline team</option>' +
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
  const myTeamId = state.participants[SESSION_ID]?.teamId || '';
  const teamsArr = Object.values(state.teams);
  const lobbyKey = myTeamId + '|' + teamsArr.map(t => `${t.id}:${t.ownerSessionId || ''}:${t.ownerName || ''}:${t.ownerPicture || ''}:${t.purseLakhs}`).join('|');
  if (lobbyKey === lastLobbyRenderKey) return;
  lastLobbyRenderKey = lobbyKey;

  const grid = $('franchiseGrid');
  grid.innerHTML = '';
  grid.dataset.count = String(Object.keys(state.teams || {}).length);
  if (!grid.dataset.revealed) {
    grid.dataset.revealed = '1';
    grid.classList.add('stagger-in');
    setTimeout(() => grid.classList.remove('stagger-in'), 1400);
  }
  teamsArr.forEach((t) => {
    const div = document.createElement('div');
    const isMine = t.id === myTeamId;
    const claimed = Boolean(t.ownerSessionId);
    div.className = `team-card ${isMine ? 'mine' : claimed ? 'claimed' : ''}`;
    div.style.setProperty('--team-color', t.color);
    div.innerHTML = `
      <div class="team-card-head">
        ${renderFranchiseCrest(t.id, 'lg')}
        <span class="team-code mono">${t.id}</span>
      </div>
      <h4>${t.name}</h4>
      <div class="lobby-team-stats">
        <span class="team-stat-lbl">Purse</span>
        <strong class="mono">${fmtLakhs(t.purseLakhs)}</strong>
      </div>
      <div class="team-claim-row ${isMine ? 'is-mine' : claimed ? 'is-claimed' : 'is-open'}">
        ${claimed ? renderAvatarHtml(t.ownerName, t.ownerPicture, 'mgr-avatar-sm') : ''}
        <span>${isMine ? `Your franchise · ${escapeHtml(t.ownerName)}` : claimed ? `Claimed by ${escapeHtml(t.ownerName)}` : 'Claim franchise'}</span>
        ${!claimed ? '<span class="claim-arrow" aria-hidden="true">&rsaquo;</span>' : ''}
      </div>
    `;
    div.onclick = () => {
      socket.emit('team:claim', { teamId: t.id }, (res) => {
        if (!res?.ok && res?.error) showToast(res.error, 'err');
      });
    };
    grid.appendChild(div);
  });
}

const bidUiMemory = { playerId: null, leader: null, outbidAt: 0 };
let tabFlashTimer = null;
const baseDocTitle = document.title;
function flashTabTitle(msg) {
  if (!document.hidden) return;
  clearInterval(tabFlashTimer);
  let on = false;
  const code = state?.code ? ` · Room ${state.code}` : '';
  tabFlashTimer = setInterval(() => {
    on = !on;
    document.title = on ? `${msg}!${code}` : baseDocTitle;
  }, 900);
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    clearInterval(tabFlashTimer);
    tabFlashTimer = null;
    document.title = baseDocTitle;
  }
});

function renderArena() {
  // 1) Franchises rail: rebuild ONLY when purse/squad/online/leader changes
  const teamsArr = Object.values(state.teams);
  const pursesKey = (state.highestBidder || '') + '|' + teamsArr.map(t =>
    `${t.id}:${t.purseLakhs}:${t.squad.length}:${t.overseasCount}:${t.online ? 1 : 0}:${t.isBot ? 1 : 0}:${t.ownerName || ''}`
  ).join('|');

  const myPurseTeam = state.participants[SESSION_ID]?.teamId || '';
  if (pursesKey + '|' + myPurseTeam !== lastPursesRenderKey) {
    lastPursesRenderKey = pursesKey + '|' + myPurseTeam;
    const list = $('teamPurseList');
    list.innerHTML = '';
    const ordered = [...teamsArr].sort((a, b) => (b.id === myPurseTeam) - (a.id === myPurseTeam));
    ordered.forEach(t => {
      const item = document.createElement('div');
      const isMe = t.id === myPurseTeam;
      item.className = `purse-item ${state.highestBidder === t.id ? 'leading' : ''} ${isMe ? 'is-me' : ''}`;
      const start = t.startingPurseLakhs || (state.settings.purseCr * 100) || 1;
      const pursePct = Math.max(0, Math.min(1, t.purseLakhs / start));
      const minSq = state.settings.minSquad || 18;
      const metMin = t.squad.length >= minSq;
      item.style.setProperty('--team-color', (FRANCHISE_MAP[t.id] || {}).color || 'var(--accent)');
      item.innerHTML = `
        <div class="purse-top">
          <div class="purse-id-group">
            ${renderFranchiseCrest(t.id, 'sm')}
            <div class="purse-id-text">
              <strong class="purse-code">${t.id}<span class="status-dot ${t.online || t.isBot ? 'on' : 'off'}"></span>${isMe ? '<span class="purse-you">You</span>' : ''}</strong>
              <span class="purse-owner">${escapeHtml(t.ownerName || 'Open')}</span>
            </div>
          </div>
          <div class="purse-money">
            <strong class="mono">${fmtLakhs(t.purseLakhs)}</strong>
            <span class="purse-sq mono ${metMin ? 'text-success' : ''}">${t.squad.length}/${state.settings.maxSquad} &middot; ${t.overseasCount}/${state.settings.maxOverseas} overseas</span>
          </div>
        </div>
        <div class="mini-bar purse-bar" title="${Math.round(pursePct * 100)}% of purse left"><div class="mini-bar-fill" style="transform:scaleX(${pursePct})"></div></div>
      `;
      item.onclick = () => openSquadModal(t);
      list.appendChild(item);
    });
  }

  const p = state.currentPlayer;
  if (p) {
    // 2) Player header + Scout note + Career stats: rebuild ONLY when active player or set changes
    const stagePlayerKey = `${p.id}|${state.currentIndex}|${state.totalInQueue}|${state.isAccelerated ? 1 : 0}|${state.soldCount}|${state.unsoldCount}`;
    if (stagePlayerKey !== lastStagePlayerKey) {
      lastStagePlayerKey = stagePlayerKey;
      document.querySelectorAll('#viewArena .player-hero, #viewArena .scout-brief-box, #viewArena .stats-panel').forEach(el => {
        el.classList.remove('lot-enter');
        void el.offsetWidth;
        el.classList.add('lot-enter');
      });
      $('setBadge').textContent = state.isAccelerated ? 'Accelerated Round' : (state.setNames[p.set] || `Set ${p.set}`);
      $('queueProgress').textContent = `${state.currentIndex + 1} / ${state.totalInQueue}`;
      if ($('arenaSoldCount')) $('arenaSoldCount').textContent = String(state.soldCount || 0);
      if ($('arenaUnsoldCount')) $('arenaUnsoldCount').textContent = String(state.unsoldCount || 0);
      $('playerName').textContent = p.name;
      $('playerOvr').textContent = p.ovr;
      $('playerForm').textContent = p.form;
      $('playerForm').className = `form-badge ${p.form}`;
      $('playerSub').textContent = `${p.country} ${p.overseas ? '(OS)' : '(IND)'} · ${p.role} · ${p.style} · Base ${fmtLakhs(p.basePrice)}`;

      if (p.retainedBy) {
        $('retainedTag').textContent = `Ex-${p.retainedBy} Retained · Unlocked`;
        $('retainedTag').classList.remove('hidden');
      } else {
        $('retainedTag').classList.add('hidden');
      }

      const capBadge = $('playerCapBadge');
      if (capBadge) {
        const capVal = p.captaincy || 60;
        const capLbl = p.captaincyLabel ? ` · ${p.captaincyLabel}` : '';
        capBadge.textContent = `Captaincy ${capVal}${capLbl}`;
      }

      $('playerTags').innerHTML = (p.tags || []).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
      $('playerInitials').textContent = p.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

      if (lastBioPlayer !== p.name) {
        lastBioPlayer = p.name;
        loadLiveBio(p.name);
      }

      renderScoutBrief(p);
      renderStats();
    }

    // 3) Live Bid Readout, Tape & Action Buttons (lightweight update on bids)
    const bidEl = $('currentBidText');
    const bidTxt = state.highestBidder ? fmtLakhs(state.currentBid) : fmtLakhs(p.basePrice);
    if (bidEl.textContent !== bidTxt) {
      bidEl.textContent = bidTxt;
      bidEl.classList.remove('bump');
      void bidEl.offsetWidth;
      bidEl.classList.add('bump');
    }
    const hbEl = $('highestBidderText');
    const hbKey = state.highestBidder ? `${state.highestBidder}|${state.teams[state.highestBidder].ownerName}` : '';
    if (hbEl.dataset.key !== hbKey) {
      hbEl.dataset.key = hbKey;
      hbEl.classList.toggle('is-open', !state.highestBidder);
      hbEl.innerHTML = state.highestBidder
        ? `${renderFranchiseCrest(state.highestBidder, 'xs')}<strong>${escapeHtml(state.highestBidder)}</strong><span>${escapeHtml(state.teams[state.highestBidder].ownerName || '')}</span>`
        : '<span>Awaiting opening paddle</span>';
    }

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

    const iLead = Boolean(myTeamId && state.highestBidder === myTeamId);
    const leaderId = state.highestBidder;
    const wasLeading = bidUiMemory.playerId === p.id && bidUiMemory.leader === myTeamId && myTeamId;
    if (wasLeading && leaderId && leaderId !== myTeamId) {
      bidUiMemory.outbidAt = Date.now();
      if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
      flashTabTitle(`Outbid by ${leaderId}`);
    }
    if (bidUiMemory.playerId !== p.id) bidUiMemory.outbidAt = 0;
    bidUiMemory.playerId = p.id;
    bidUiMemory.leader = leaderId || null;
    const recentlyOutbid = Boolean(myTeamId && leaderId && !iLead && bidUiMemory.outbidAt && Date.now() - bidUiMemory.outbidAt < 6000);

    let bidState = 'ready';
    if (!myTeam) bidState = 'watching';
    else if (isPermOut) bidState = 'out';
    else if (iLead) bidState = 'leading';
    else if (squadFull) bidState = 'full';
    else if (overLimit) bidState = 'os-full';
    else if (exceedsSafeMax) bidState = 'limit';
    else if (recentlyOutbid) bidState = 'outbid';
    btn.dataset.state = bidState;
    const kbd = ' <span class="kbd">Space</span>';
    btn.innerHTML = bidState === 'watching' ? 'Watching'
      : bidState === 'out' ? 'You’re out on this player'
      : bidState === 'leading' ? `<span class="bid-lead-dot" aria-hidden="true"></span>You’re leading · ${fmtLakhs(state.currentBid)}`
      : bidState === 'full' ? 'Squad full'
      : bidState === 'os-full' ? 'Overseas slots full'
      : bidState === 'limit' ? `<span class="bid-stack"><small>Over your safe limit</small><span>Max ${fmtLakhs(myTeam.maxAllowedBid)}</span></span>`
      : bidState === 'outbid' ? `<span class="bid-stack"><small>Outbid by ${escapeHtml(leaderId)}</small><span>Bid ${fmtLakhs(state.nextBid)}</span></span>`
      : isTempOut ? `Rejoin at ${fmtLakhs(state.nextBid)}${kbd}`
      : `Bid ${fmtLakhs(state.nextBid)}${kbd}`;
    btn.disabled = !myTeam || state.status !== 'LIVE' || state.phase !== 'BIDDING' || iLead || isPermOut || exceedsSafeMax || overLimit || squadFull;

    if (btnW) {
      btnW.innerHTML = isPermOut ? 'Out' : isTempOut ? 'Passed' : 'Pass';
      btnW.classList.toggle('withdrawn', isPermOut);
      btnW.classList.toggle('temp-withdrawn', isTempOut && !isPermOut);
      btnW.disabled = !myTeam || state.status !== 'LIVE' || state.phase !== 'BIDDING' || state.highestBidder === myTeamId || isPermOut;
      if (btnW.disabled) $('withdrawMenu')?.classList.add('hidden');
    }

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
      $('bidStatusMsg').textContent = 'You\u2019re watching. Claim an open team to bid.';
      $('maxAllowedMsg').textContent = '';
    } else {
      $('bidStatusMsg').textContent = isPermOut
        ? `You\u2019re out on ${p.name}. Bidding opens again on the next player.`
        : isTempOut
        ? `You passed on ${p.name}. Bid again to jump back in.`
        : state.highestBidder === myTeamId
        ? `${myTeamId} holds the paddle. Sit tight.`
        : exceedsSafeMax
        ? `Purse guard: ${fmtLakhs(myTeam.reservedLakhs)} held back for ${Math.max(0, myTeam.slotsToMin - 1)} more players to reach ${state.settings.minSquad || 18}`
        : `Bidding as ${myTeamId} \u00b7 ${fmtLakhs(myTeam.purseLakhs)} left`;
      $('maxAllowedMsg').textContent = `Safe max ${fmtLakhs(myTeam.maxAllowedBid)}`;
    }
  }

  updateTimerUI();

  // 4) Chat: rebuild ONLY when chat length or last message changes
  const chatLen = state.chat ? state.chat.length : 0;
  const lastMsg = chatLen ? state.chat[chatLen - 1] : null;
  const chatKey = `${chatLen}|${lastMsg ? (lastMsg.time + ':' + lastMsg.text) : ''}`;
  if (chatKey !== lastChatRenderKey) {
    lastChatRenderKey = chatKey;
    const chatBox = $('chatBox');
    chatBox.innerHTML = state.chat.map(c => {
      if (c.system) return `<div class="chat-msg sys">${escapeHtml(c.text)}</div>`;
      const isShortEmoji = /^[\p{Emoji}\u200d\ufe0f\s]{1,8}$/u.test(c.text);
      return `<div class="chat-msg ${isShortEmoji ? 'emoji-only' : ''}"><span class="who">[${escapeHtml(c.teamId)}] ${escapeHtml(c.sender)}:</span><span>${escapeHtml(c.text)}</span></div>`;
    }).join('');
    chatBox.scrollTop = chatBox.scrollHeight;
  }
  if (activeMobileView === 'chat') {
    lastSeenChatCount = chatLen;
    $('mnavChatDot')?.classList.add('hidden');
  } else if (chatLen > lastSeenChatCount) {
    $('mnavChatDot')?.classList.remove('hidden');
  }

  // 5) Latest Buys: clean horizontal scrollable flow strip (zero continuous GPU marquee drain!)
  const buys = state.latestBuys || [];
  $('latestBuysCount').textContent = `${state.soldCount || 0} sold`;
  const buysKey = buys.map(b => `${b.id}:${b.soldTo}:${b.soldPrice}`).join('|');

  if (buysKey !== lastBuysRenderKey) {
    lastBuysRenderKey = buysKey;
    const buysStrip = $('latestBuysStrip');
    if (buys.length === 0) {
      buysStrip.innerHTML = '<span class="muted tiny">No players sold yet — waiting for the first gavel.</span>';
    } else {
      buysStrip.innerHTML = `<div class="ticker-flow-row">${buys.map(b => {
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
              <span>${b.role} · OVR ${b.ovr}</span>
              <strong class="mono gold">${fmtLakhs(b.soldPrice)}</strong>
            </div>
          </div>
        `;
      }).join('')}</div>`;
    }
  }

  // 6) Upcoming in Set: clean horizontal flow strip
  const upcoming = state.upcomingInSet || [];
  $('upcomingSetCount').textContent = `${upcoming.length} to come`;
  const upKey = upcoming.map(u => u.id).join('|');

  if (upKey !== lastUpcomingRenderKey) {
    lastUpcomingRenderKey = upKey;
    const upStrip = $('upcomingSetStrip');
    if (upcoming.length === 0) {
      upStrip.innerHTML = '<span class="muted tiny">Last player of this set is currently on the block.</span>';
    } else {
      upStrip.innerHTML = `<div class="ticker-flow-row">${upcoming.map(u => `
        <div class="upcoming-chip clickable" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(u.name)}'))">
          <div class="upcoming-chip-top">
            <span>${escapeHtml(u.name)}</span>
            <span class="mono gold tiny">OVR ${u.ovr}</span>
          </div>
          <div class="upcoming-chip-sub">
            <span>${u.role} · ${escapeHtml(u.country)}${u.overseas ? ' · OS' : ''}</span>
            <span class="mono">Base ${fmtLakhs(u.basePrice)}</span>
          </div>
        </div>
      `).join('')}</div>`;
    }
  }
}

function updateTimerUI() {
  if (!state) return;
  updateAuctioneerCommentary();
  const max = state.settings.timerSec || 15;
  $('timerText').textContent = `${state.timeLeft}s`;
  $('timerText').classList.toggle('urgent', state.timeLeft <= 4);
  const ratio = Math.max(0, Math.min(1, state.timeLeft / max));
  $('timerBar').style.transform = `scaleX(${ratio})`;
  const ring = $('timerRingFill');
  if (ring) {
    ring.style.strokeDashoffset = String(100 - ratio * 100);
    ring.classList.toggle('urgent', state.timeLeft <= 4);
  }
}

function renderStats() {
  const p = state?.currentPlayer;
  if (!p || !p.stats) return;

  const st = p.stats[activeStatsTab] || p.stats.ipl;
  const cached = playerFullStatsClientCache.get(p.name);
  const live = cached?.liveStats;
  const badge = $('statsSourceBadge');
  if (badge) {
    badge.textContent = live?.source
      ? `Verified · ${live.source}`
      : 'Verified Career Stats';
  }

  const fmtVal = (v, suffix = '') => (v === null || v === undefined || v === '' || v === '—') ? '—' : `${v}${suffix}`;
  const hasBowled = (Number(st.wkts) > 0 || Number(st.overs) > 0 || p.role === 'BOWL' || p.role === 'AR');
  const fmtTitle = activeStatsTab === 'ipl'
    ? (st.season2026 ? `IPL Career · 2026: ${st.season2026}` : 'IPL Career')
    : activeStatsTab === 'intl'
    ? 'T20 International Career'
    : `${st.league || 'Domestic / T20'} Career`;

  const batBlock = `
    <div class="stat-group">
      <div class="stat-group-head">
        <span>Batting · ${escapeHtml(fmtTitle)}</span>
        <span class="mono">${fmtVal(st.matches)} Mat · ${fmtVal(st.innings ?? st.matches)} Inn</span>
      </div>
      <div class="stats-grid">
        <div class="stat-box"><div class="k">Runs</div><div class="v mono">${fmtVal(st.runs)}</div></div>
        <div class="stat-box"><div class="k">High Score</div><div class="v mono">${escapeHtml(fmtVal(st.hs))}</div></div>
        <div class="stat-box"><div class="k">Average</div><div class="v mono">${fmtVal(st.avg)}</div></div>
        <div class="stat-box"><div class="k">Strike Rate</div><div class="v mono">${fmtVal(st.sr)}</div></div>
        <div class="stat-box"><div class="k">50s / 100s</div><div class="v mono">${fmtVal(st.fifties ?? 0)} / ${fmtVal(st.hundreds ?? 0)}</div></div>
        <div class="stat-box"><div class="k">4s / 6s</div><div class="v mono">${fmtVal(st.fours ?? 0)} / ${fmtVal(st.sixes ?? 0)}</div></div>
      </div>
    </div>
  `;

  const bowlBlock = hasBowled ? `
    <div class="stat-group">
      <div class="stat-group-head">
        <span>Bowling · ${escapeHtml(activeStatsTab === 'ipl' ? 'IPL Career' : activeStatsTab === 'intl' ? 'T20I Career' : (st.league || 'T20 Career'))}</span>
        <span class="mono">${fmtVal(st.overs)} Overs</span>
      </div>
      <div class="stats-grid">
        <div class="stat-box"><div class="k">Wickets</div><div class="v mono">${fmtVal(st.wkts)}</div></div>
        <div class="stat-box"><div class="k">Economy</div><div class="v mono">${Number(st.econ) > 0 ? st.econ : '—'}</div></div>
        <div class="stat-box"><div class="k">Bowl Avg</div><div class="v mono">${Number(st.bowlAvg) > 0 ? st.bowlAvg : '—'}</div></div>
        <div class="stat-box"><div class="k">Bowl SR</div><div class="v mono">${Number(st.bowlSr) > 0 ? st.bowlSr : '—'}</div></div>
        <div class="stat-box"><div class="k">Best (BBI)</div><div class="v mono">${escapeHtml(fmtVal(st.bbi))}</div></div>
        <div class="stat-box"><div class="k">4W / 5W</div><div class="v mono">${fmtVal(st.fourW ?? 0)} / ${fmtVal(st.fiveW ?? 0)}</div></div>
      </div>
    </div>
  ` : `
    <div class="stat-group">
      <div class="stat-group-head">
        <span>Bowling</span>
        <span class="mono">0 Wkts · Specialist ${escapeHtml(p.role)}</span>
      </div>
    </div>
  `;

  // Show Bowling first for specialist bowlers; Batting + Bowling for All-Rounders & Batters
  $('statsContent').innerHTML = (p.role === 'BOWL')
    ? `${bowlBlock}${batBlock}`
    : `${batBlock}${bowlBlock}`;

  // Populate ultra-compact 3-Stat Android Quick Strip (zero-scroll on mobile!)
  const mq = $('mobileQuickStats');
  if (mq) {
    const ipl = p.stats.ipl || st;
    if (p.role === 'BOWL') {
      mq.innerHTML = `
        <div class="mqs-item"><span>IPL Wkts</span><strong class="mono">${fmtVal(ipl.wkts)}</strong></div>
        <div class="mqs-item"><span>Econ</span><strong class="mono">${Number(ipl.econ) > 0 ? ipl.econ : '—'}</strong></div>
        <div class="mqs-item"><span>Best</span><strong class="mono">${escapeHtml(fmtVal(ipl.bbi))}</strong></div>
        <div class="mqs-more">Stats &rsaquo;</div>
      `;
    } else if (p.role === 'AR') {
      mq.innerHTML = `
        <div class="mqs-item"><span>IPL Runs</span><strong class="mono">${fmtVal(ipl.runs)}</strong></div>
        <div class="mqs-item"><span>SR</span><strong class="mono">${fmtVal(ipl.sr)}</strong></div>
        <div class="mqs-item"><span>Wkts</span><strong class="mono">${fmtVal(ipl.wkts)}</strong></div>
        <div class="mqs-more">Stats &rsaquo;</div>
      `;
    } else {
      mq.innerHTML = `
        <div class="mqs-item"><span>IPL Runs</span><strong class="mono">${fmtVal(ipl.runs)}</strong></div>
        <div class="mqs-item"><span>SR</span><strong class="mono">${fmtVal(ipl.sr)}</strong></div>
        <div class="mqs-item"><span>Avg</span><strong class="mono">${fmtVal(ipl.avg)}</strong></div>
        <div class="mqs-more">Stats &rsaquo;</div>
      `;
    }
  }
}

async function loadLiveBio(name) {
  $('playerBio').textContent = 'Loading profile...';
  $('playerPhoto').classList.add('hidden');
  $('playerInitials').classList.remove('hidden');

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
  }
}

function metricBarClass(v) {
  if (v >= 84) return 'bar-high';
  if (v >= 74) return 'bar-mid';
  if (v >= 62) return 'bar-warn';
  return 'bar-low';
}

// v17: standings render lives in studio17.js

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
  const radarEl = $('squadModalRadar');
  if (radarEl) {
    const liveMetrics = computeLiveSquadMetrics(team);
    const spentPct = team.startingPurseLakhs ? Math.min(100, Math.round(((team.startingPurseLakhs - team.purseLakhs) / team.startingPurseLakhs) * 100)) : 0;
    radarEl.innerHTML = `
      <div class="squad-radar-inner">
        <div class="squad-radar-svg-wrap">${renderTeamRadarSvg(liveMetrics, team.color || '#1a73e8', 156)}</div>
        <div class="squad-radar-stats">
          <div class="srs-head">
            <strong>Live Squad Telemetry</strong>
            <button type="button" class="btn btn-outline btn-xs" onclick="exportLiveSquadCard('${team.id}')">Download PNG Card</button>
          </div>
          <div class="srs-bars">
            <div class="srs-row"><span>Purse Used</span><strong class="mono">${spentPct}%</strong></div>
            <div class="mini-bar"><div class="mini-bar-fill" style="transform:scaleX(${spentPct / 100});background:${team.color || 'var(--accent)'};"></div></div>
            <div class="srs-role-pills">
              <span class="ret-role-tag BAT">BAT ${bat}</span>
              <span class="ret-role-tag WK">WK ${wk}</span>
              <span class="ret-role-tag AR">AR ${ar}</span>
              <span class="ret-role-tag BOWL">BOWL ${bowl}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  $('squadModalBody').innerHTML = team.squad.length === 0
    ? '<p class="muted">No players signed yet.</p>'
    : team.squad.map(p => `
      <div class="reg-row clickable" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(p.name)}'))">
        <div><strong>${escapeHtml(p.name)}</strong> ${p.isRetained ? '<span class="spot-badge retained" style="margin-left:4px;">Retained</span>' : ''} <span class="muted">(${p.role} · ${p.country} · OVR ${p.ovr})</span></div>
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
const regFilter = { set: '', role: '', origin: '', status: '' };
$('regSearch').oninput = renderRegisterList;
$('regSort').onchange = renderRegisterList;
[['regSetTabs', 'set'], ['regRoleChips', 'role'], ['regOriginChips', 'origin'], ['regStatusChips', 'status']].forEach(([id, key]) => {
  $(id)?.querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      regFilter[key] = b.dataset[key] || '';
      $(id).querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
      renderRegisterList();
    };
  });
});

function registerSoldMap() {
  const map = new Map();
  if (!state?.teams) return map;
  Object.values(state.teams).forEach(t => t.squad.forEach(p => map.set(p.id, { teamId: t.id, price: p.soldPrice })));
  (state.unsoldIds || []).forEach(id => { if (!map.has(id)) map.set(id, { unsold: true }); });
  return map;
}

function renderRegisterList() {
  const q = $('regSearch').value.trim().toLowerCase();
  const inRoom = Boolean(state?.teams);
  $('regStatusChips')?.classList.toggle('hidden', !inRoom);
  const soldMap = registerSoldMap();
  const sort = $('regSort').value;
  const filtered = allPlayersCache.filter(p => {
    if (regFilter.set && String(p.set) !== regFilter.set) return false;
    if (regFilter.role && p.role !== regFilter.role) return false;
    if (regFilter.origin === 'OS' && !p.overseas) return false;
    if (regFilter.origin === 'IND' && p.overseas) return false;
    if (inRoom && regFilter.status) {
      const si = soldMap.get(p.id);
      if (regFilter.status === 'sold' && !(si && !si.unsold)) return false;
      if (regFilter.status === 'unsold' && !(si && si.unsold)) return false;
      if (regFilter.status === 'open' && si) return false;
    }
    if (q && !p.name.toLowerCase().includes(q) && !(p.retainedBy || '').toLowerCase().includes(q) && !p.country.toLowerCase().includes(q)) return false;
    return true;
  });
  filtered.sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name)
    : sort === 'base' ? (b.basePrice - a.basePrice) || (b.ovr - a.ovr)
    : sort === 'sold' ? ((soldMap.get(b.id)?.price || 0) - (soldMap.get(a.id)?.price || 0)) || (b.ovr - a.ovr)
    : (b.ovr - a.ovr));
  const total = allPlayersCache.length;
  if ($('regCountLine')) $('regCountLine').textContent = filtered.length === total ? `${total} players across 8 sets` : `${filtered.length} of ${total} players`;
  const shown = filtered.slice(0, 160);
  $('registerBody').innerHTML = shown.length ? shown.map(p => {
    const si = soldMap.get(p.id);
    const team = si && !si.unsold ? state.teams[si.teamId] : null;
    const status = team
      ? `<span class="reg-status sold"><span class="buy-team-tag" style="background:${team.color};color:${team.text}">${team.id}</span><strong class="mono">${fmtLakhs(si.price)}</strong></span>`
      : si && si.unsold ? '<span class="reg-status unsold">Unsold</span>'
      : `<span class="reg-status base mono">Base ${fmtLakhs(p.basePrice)}</span>`;
    return `
      <button type="button" class="reg-row" onclick="openPlayerDetail(decodeURIComponent('${encodeURIComponent(p.name)}'))">
        <span class="reg-ovr mono">${p.ovr}</span>
        <span class="reg-main">
          <strong>${escapeHtml(p.name)}${p.form === 'HOT' ? ' <i class="reg-hot" title="In form"></i>' : ''}</strong>
          <span>${escapeHtml(p.country)} &middot; ${p.role}${p.overseas ? ' &middot; Overseas' : ''} &middot; Set ${p.set}${p.retainedBy ? ` &middot; ex-${p.retainedBy}` : ''}</span>
        </span>
        <span class="reg-season">${escapeHtml(p.stats?.ipl?.season2026 || '')}</span>
        ${status}
      </button>`;
  }).join('') + (filtered.length > shown.length ? `<p class="reg-more">Showing the top ${shown.length}. Narrow the filters to see more.</p>` : '')
    : '<div class="empty-cta"><strong>No players match</strong><p>Try a different set or clear the search.</p></div>';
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

  // Build instant local Batting + Bowling career rows from data/players.js so stats are ALWAYS visible immediately
  let batRows = [];
  let bowlRows = [];
  let srcLabel = 'Verified Career Register';

  if (local && local.stats) {
    const fmts = [
      ['IPL', local.stats.ipl],
      ['T20I', local.stats.intl],
      [local.stats.domestic?.league || 'Domestic T20', local.stats.domestic]
    ];
    fmts.forEach(([fmtName, s]) => {
      if (!s) return;
      batRows.push({
        format: fmtName,
        matches: s.matches ?? 0,
        innings: s.innings ?? s.matches ?? 0,
        runs: s.runs ?? 0,
        hs: s.hs ?? '—',
        avg: s.avg ?? 0,
        sr: s.sr ?? 0,
        hundreds: s.hundreds ?? 0,
        fifties: s.fifties ?? 0,
        fours: s.fours ?? 0,
        sixes: s.sixes ?? 0
      });
      bowlRows.push({
        format: fmtName,
        matches: s.matches ?? 0,
        overs: s.overs ?? 0,
        wickets: s.wkts ?? 0,
        bbi: s.bbi ?? '—',
        econ: Number(s.econ) > 0 ? s.econ : '—',
        avg: Number(s.bowlAvg) > 0 ? s.bowlAvg : '—',
        sr: Number(s.bowlSr) > 0 ? s.bowlSr : '—',
        fourW: s.fourW ?? 0,
        fiveW: s.fiveW ?? 0
      });
    });
  }

  // If live Cricbuzz/ESPNcricinfo fetched extra formats (like ODI/Test), append them seamlessly
  if (liveStats && liveStats.source) {
    srcLabel = `Verified · ${liveStats.source}`;
  }

  const statsSection = `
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
                  <td><strong>${escapeHtml(r.runs)}</strong></td>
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
                <th>Format</th><th>M</th><th>Overs</th><th>Wkts</th><th>Best (BBI)</th><th>Econ</th><th>Avg</th><th>SR</th><th>4W</th><th>5W</th>
              </tr>
            </thead>
            <tbody>
              ${bowlRows.map(r => `
                <tr>
                  <td><strong>${escapeHtml(r.format)}</strong></td>
                  <td>${escapeHtml(r.matches)}</td>
                  <td>${escapeHtml(r.overs)}</td>
                  <td><strong>${escapeHtml(r.wickets)}</strong></td>
                  <td>${escapeHtml(r.bbi)}</td>
                  <td>${escapeHtml(r.econ)}</td>
                  <td>${escapeHtml(r.avg)}</td>
                  <td>${escapeHtml(r.sr)}</td>
                  <td>${escapeHtml(r.fourW)}</td>
                  <td>${escapeHtml(r.fiveW)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}
  `;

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
        <div class="player-meta-chips">
          ${local?.retainedBy ? `<span class="retained-tag">Ex-${local.retainedBy} Retained</span>` : ''}
          ${local?.captaincy ? `<span class="cap-meta-pill">Captaincy ${local.captaincy} · ${escapeHtml(local.captaincyLabel || '')}</span>` : ''}
        </div>
        ${local?.tags ? `<div class="tag-row">${local.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        <p class="bio-text">${escapeHtml(bio?.extract || (local?.stats?.ipl?.season2026 ? `IPL 2026: ${local.stats.ipl.season2026}` : 'Registered IPL Mega Auction player.'))}</p>
      </div>
    </div>
    ${statsSection}
  `;
}


// =========================================================
// POST-AUCTION STARTING XI (11) + 4 IMPACT + BATTING & BOWLING ORDER (v5.13)
// =========================================================
// v17: match sheet builder lives in studio17.js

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
// PRO-DESIGNER POST-AUCTION TRADE WINDOW UI (v8.0)
// =========================================================
$('btnCloseTrades').onclick = () => {
  if (confirm('Close the Trade Window and move all managers to Match Sheet selection?')) {
    socket.emit('host:closeTrades');
  }
};

window.inspectTeamById = (teamId) => {
  if (state?.teams?.[teamId]) openSquadModal(state.teams[teamId]);
};

// v17: trade desk lives in studio17.js

// ============================================================================
// ONLINE MANAGERS LIST & WITHDRAW HANDLER (v5.2)
// ============================================================================
function renderOnlineManagers() {
  if (!state || !state.participants) return;
  const all = Object.entries(state.participants).map(([sid, p]) => ({ sid, ...p }));
  const onKey = all.map(m => `${m.sid}:${m.name}:${m.teamId || ''}:${m.online ? 1 : 0}:${m.picture || ''}`).join('|');
  if (onKey === lastOnlineRenderKey) return;
  lastOnlineRenderKey = onKey;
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
        ${m.picture ? renderAvatarHtml(m.name, m.picture, 'mgr-avatar-sm') : ''}
        <span class="online-mgr-team" style="${badgeStyle}">${escapeHtml(m.teamId || 'Watching')}</span>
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


// ============================================================================
// ANDROID MATERIAL 3 MOBILE NAVIGATION & BOTTOM SHEETS (v9.3)
// ============================================================================
function setHostSheetOpen(open) {
  const bar = $('hostControlsBar');
  const bd = $('hostSheetBackdrop');
  if (!bar) return;
  bar.classList.toggle('mobile-open', open);
  bd?.classList.toggle('hidden', !open);
  if ($('mobileHostChevron')) $('mobileHostChevron').innerHTML = open ? '&#9652;' : '&#9662;';
}

$('btnOpenHostSheet')?.addEventListener('click', () => setHostSheetOpen(true));
$('btnCloseHostSheet')?.addEventListener('click', () => setHostSheetOpen(false));
$('hostSheetBackdrop')?.addEventListener('click', () => setHostSheetOpen(false));
$('btnMobileHostToggle')?.addEventListener('click', () => {
  const bar = $('hostControlsBar');
  if (!bar) return;
  setHostSheetOpen(!bar.classList.contains('mobile-open'));
});

// Close host sheet automatically after tapping a host action button on mobile
['btnPause', 'btnUndoBid', 'btnSkip', 'btnAccel', 'btnUndoAccelLive', 'btnFinish'].forEach(id => {
  $(id)?.addEventListener('click', () => setHostSheetOpen(false));
});

$('btnMobileStatsToggle')?.addEventListener('click', () => {
  if (window.innerWidth <= 768 && state?.currentPlayer?.name) {
    openPlayerDetail(state.currentPlayer.name);
    return;
  }
  const panel = $('stageStatsPanel');
  if (!panel) return;
  const open = panel.classList.toggle('mobile-open');
  if ($('mobileStatsChevron')) $('mobileStatsChevron').innerHTML = open ? '&#9652;' : '&#9662;';
});

// Mobile Home Screen Tabs (Play / Scout / Guide)
document.querySelectorAll('#mobileHomeTabs .mhome-tab').forEach(btn => {
  btn.onclick = () => {
    const tab = btn.dataset.mhome || 'play';
    $('viewLanding')?.setAttribute('data-mhome', tab);
    document.querySelectorAll('#mobileHomeTabs .mhome-tab').forEach(b => b.classList.toggle('active', b === btn));
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
});

// Mobile Play Mode Segmented Control (Join Room vs Host Room)
document.querySelectorAll('#mobilePlaySeg .seg-btn').forEach(btn => {
  btn.onclick = () => {
    const mode = btn.dataset.mplay || 'join';
    $('viewLanding')?.setAttribute('data-mplay', mode);
    document.querySelectorAll('#mobilePlaySeg .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
  };
});

// Mobile Trade Window Segmented Control (Build Offer vs Trade Ledger)
document.querySelectorAll('#mobileTradeSeg .seg-btn').forEach(btn => {
  btn.onclick = () => {
    const mode = btn.dataset.mtrade || 'build';
    $('viewTrades')?.setAttribute('data-mtrade', mode);
    document.querySelectorAll('#mobileTradeSeg .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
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


// ============================================================================
// MANAGER PAST GAMES + MOBILE PROFILE + CLICKABLE LOGO HOME (v10.2)
// ============================================================================
async function loadPastGames() {
  const box = $('pastGamesList');
  if (!box || !AUTH_TOKEN) return;
  try {
    const r = await fetch('/api/auth/past-games', {
      headers: { Authorization: `Bearer ${AUTH_TOKEN}` }
    });
    const d = await r.json();
    if (!d.ok) {
      box.innerHTML = '<div class="muted tiny">Sign in to view your past games.</div>';
      return;
    }
    const games = d.games || [];
    if (games.length === 0) {
      box.innerHTML = `
        <div class="empty-cta" style="grid-column:1 / -1;">
          <div class="empty-cta-art" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m14.5 12.5-8 8a2.12 2.12 0 0 1-3-3l8-8"/><path d="m16 16 6-6"/><path d="m8 8 6-6"/><path d="m9 7 8 8"/><path d="m21 11-8-8"/></svg></div>
          <strong>Start your first auction</strong>
          <p>Your rooms, ranks and squads will live here. A demo against nine AI franchises takes about ten minutes.</p>
          <div class="empty-cta-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('btnLandingQuickDemo')?.click()">Try the live demo</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.scrollTo({top:0,behavior:'smooth'})">Host a room</button>
          </div>
        </div>
      `;
      return;
    }
    box.innerHTML = games.map(g => {
      const dateStr = g.savedAt
        ? new Date(g.savedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
        : '';
      const statusLabel = g.status === 'ENDED' ? 'Completed' : g.status === 'PAUSED' ? 'Paused' : g.status === 'LIVE' ? 'Live' : g.status.replace('_', ' ');
      const statusCls = g.status === 'ENDED' ? 'done' : (g.status === 'LIVE' ? 'live' : 'active');
      const rankHtml = g.rank
        ? `<span class="pg-rank-pill mono">#${g.rank} &middot; ${g.overall}/100 (${g.grade})</span>`
        : `<span class="tiny muted">${g.squadCount}/25 players &middot; ${fmtLakhs(g.purseLakhs)} left</span>`;
      return `
        <button type="button" class="past-game-card" onclick="rejoinPastGame('${g.code}')">
          <div class="pg-top">
            <span class="mono pg-code">Room ${escapeHtml(g.code)}</span>
            <span class="pg-status ${statusCls}">${escapeHtml(statusLabel)}</span>
          </div>
          <div class="pg-mid">
            ${g.teamId ? renderFranchiseCrest(g.teamId, 'sm') : ''}
            <div class="pg-team-meta">
              <strong>${escapeHtml(g.teamName)}</strong>
              <span class="tiny muted">${g.isHost ? 'Host' : 'Manager'}${dateStr ? ` &middot; ${dateStr}` : ''}</span>
            </div>
          </div>
          <div class="pg-foot">
            ${rankHtml}
            <span class="pg-open-cta">${g.status === 'ENDED' ? 'View Standings' : 'Resume'} &rsaquo;</span>
          </div>
        </button>
      `;
    }).join('');
  } catch {
    box.innerHTML = '<div class="muted tiny">Could not load past games right now.</div>';
  }
}

window.rejoinPastGame = (code) => {
  if (!code || !AUTH_TOKEN) return;
  socket.emit('room:join', { token: AUTH_TOKEN, code }, (res) => {
    if (!res?.ok) return showToast(res?.error || 'Room is no longer available.', 'err');
    localStorage.setItem('ipl_auction_room', res.code);
    window.history.replaceState({}, '', `/room/${res.code}`);
    state = res.room;
    renderAll();
    showToast(`Opened Room ${res.code}`, 'ok');
  });
};

$('btnRefreshPastGames')?.addEventListener('click', loadPastGames);
$('btnMobileEditProfile')?.addEventListener('click', () => openProfileModal(false));
$('btnMobileSignOut')?.addEventListener('click', () => $('btnSignOut')?.click());

function goToHomePage() {
  if (!CURRENT_USER) return;
  if (state) {
    if (!confirm('Return to the Home page? Your room stays saved and you can rejoin anytime from Past Games.')) return;
    try { socket.emit('room:leave'); } catch {}
    localStorage.removeItem('ipl_auction_room');
    state = null;
    document.body.classList.remove('in-live-arena');
    ['viewLobby', 'viewArena', 'viewAccelNominate', 'viewTrades', 'viewSelectXI', 'viewRatings', 'roomPill', 'roomStatusBar', 'mobileBottomNav']
      .forEach(id => $(id)?.classList.add('hidden'));
    $('viewLanding')?.classList.remove('hidden');
    window.history.replaceState({}, '', '/room');
    renderHomeCommandCenter();
  } else {
    $('viewLanding')?.setAttribute('data-mhome', 'play');
    document.querySelectorAll('#mobileHomeTabs .mhome-tab').forEach(b => b.classList.toggle('active', b.dataset.mhome === 'play'));
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('btnBrandHome')?.addEventListener('click', goToHomePage);
$('btnBrandHome')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    goToHomePage();
  }
});


// ============================================================================
// v10.4 COMPETITION & NICHE BROADCAST MODULES
// 1) 1-Click Live Demo (Guest / Signed-In)
// 2) Broadcast Gavel Soundscape & Franchise Confetti Burst
// 3) Lightweight 5-Axis SVG Radar Chart
// 4) Shareable 1080x1350 Squad Card PNG Poster Exporter
// 5) PWA Service Worker + Install Prompt
// ============================================================================

function playBroadcastGavel(isSold) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    const now = audioCtx.currentTime;
    const knock = (t, freq, dur, gainVal, type = 'triangle') => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(55, freq * 0.45), t + dur);
      g.gain.setValueAtTime(gainVal, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur);
    };
    if (isSold) {
      // Double wooden gavel knock + bright broadcast triad
      knock(now, 190, 0.09, 0.24, 'triangle');
      knock(now + 0.12, 165, 0.11, 0.26, 'triangle');
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + 0.22 + idx * 0.045);
        g.gain.setValueAtTime(0.08, now + 0.22 + idx * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.72 + idx * 0.045);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now + 0.22 + idx * 0.045);
        osc.stop(now + 0.76 + idx * 0.045);
      });
    } else {
      knock(now, 145, 0.22, 0.18, 'sawtooth');
    }
  } catch {}
}

function launchSoldConfetti(primaryColor = '#1a73e8', secondaryColor = '#f59e0b') {
  const canvas = $('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width = window.innerWidth;
  const h = canvas.height = window.innerHeight;
  const palette = [primaryColor, secondaryColor, '#fde68a', '#ffffff', '#38bdf8'];
  const particles = Array.from({ length: 78 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 10;
    return {
      x: w / 2,
      y: h * 0.45,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4.5,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.25,
      color: palette[Math.floor(Math.random() * palette.length)],
      life: 1
    };
  });
  let frame = 0;
  function tick() {
    frame++;
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.life -= 0.015;
      if (p.life > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
        ctx.restore();
      }
    }
    if (alive && frame < 115) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, w, h);
  }
  requestAnimationFrame(tick);
}

// 5-Axis SVG Radar Chart
function renderTeamRadarSvg(m, color = '#1a73e8', size = 186) {
  const axes = [
    { label: 'BAT', val: Math.max(0, Math.min(100, Number(m.batting) || 0)) },
    { label: 'BOWL', val: Math.max(0, Math.min(100, Number(m.bowling) || 0)) },
    { label: 'CAP', val: Math.max(0, Math.min(100, Number(m.captaincy) || 0)) },
    { label: 'AR', val: Math.max(0, Math.min(100, Number(m.allRound) || 0)) },
    { label: 'DEPTH', val: Math.max(0, Math.min(100, Number(m.depth) || 0)) }
  ];
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.34;
  const pt = (idx, pct) => {
    const a = (-Math.PI / 2) + (idx * 2 * Math.PI / axes.length);
    const d = r * (pct / 100);
    return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
  };
  const rings = [33, 66, 100].map(level => {
    const pts = axes.map((_, i) => pt(i, level).map(n => n.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-width="1"/>`;
  }).join('');
  const spokes = axes.map((_, i) => {
    const [x, y] = pt(i, 100);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.14" stroke-width="1"/>`;
  }).join('');
  const polyPts = axes.map((a, i) => pt(i, a.val).map(n => n.toFixed(1)).join(',')).join(' ');
  const dots = axes.map((a, i) => {
    const [x, y] = pt(i, a.val);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${color}"/>`;
  }).join('');
  const labels = axes.map((a, i) => {
    const [x, y] = pt(i, 128);
    return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="currentColor" opacity="0.78">${a.label} ${a.val}</text>`;
  }).join('');

  return `<svg class="radar-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Franchise 5-axis radar chart">
    ${rings}${spokes}
    <polygon points="${polyPts}" fill="${color}" fill-opacity="0.24" stroke="${color}" stroke-width="2.2" stroke-linejoin="round"/>
    ${dots}${labels}
  </svg>`;
}

function computeLiveSquadMetrics(team) {
  const sq = team?.squad || [];
  if (sq.length === 0) return { batting: 0, bowling: 0, captaincy: 0, allRound: 0, depth: 0 };
  const avg = (arr) => arr.length ? arr.reduce((s, p) => s + (p.ovr || 75), 0) / arr.length : 0;
  const bats = sq.filter(p => p.role === 'BAT' || p.role === 'WK');
  const bowls = sq.filter(p => p.role === 'BOWL');
  const ars = sq.filter(p => p.role === 'AR');
  const bestCap = Math.max(...sq.map(p => p.captaincy || 60));
  return {
    batting: Math.min(99, Math.round(avg([...bats, ...ars].slice(0, 6)) * 0.9 + Math.min(14, bats.length * 2.5))),
    bowling: Math.min(99, Math.round(avg([...bowls, ...ars].slice(0, 6)) * 0.9 + Math.min(14, bowls.length * 2.5))),
    captaincy: Math.min(99, Math.round(bestCap)),
    allRound: Math.min(99, Math.round(avg(ars) * 0.7 + Math.min(34, ars.length * 10))),
    depth: Math.min(99, Math.round((sq.length / Math.max(18, state?.settings?.minSquad || 18)) * 88))
  };
}

// Shareable 1080x1350 PNG Squad Card Generator
function downloadSquadCardPng(card) {
  const W = 1080, H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return showToast('Canvas export not supported on this browser.', 'err');

  const accent = card.color || '#1a73e8';
  // Rich stadium background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#070d1d');
  bg.addColorStop(0.5, '#111b33');
  bg.addColorStop(1, '#090e1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Franchise color aurora glow
  const rad = ctx.createRadialGradient(200, 180, 40, 200, 180, 620);
  rad.addColorStop(0, accent + '66');
  rad.addColorStop(1, 'transparent');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  // Top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, 14);

  // Header brand
  ctx.fillStyle = '#fde68a';
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('IPL AUCTION STUDIO  ·  OFFICIAL SQUAD CARD', 64, 78);

  // Franchise Name + Manager
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 56px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${card.teamName} (${card.teamId})`, 64, 156);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  const subText = `${card.ownerName || 'Manager'}${card.captainName ? `  ·  Captain: ${card.captainName} (C)` : ''}`;
  ctx.fillText(subText, 64, 204);

  // Score & Grade Hero Strip
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.roundRect(64, 240, W - 128, 156, 24);
  ctx.fill();

  ctx.fillStyle = '#fde68a';
  ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(card.rankLabel || 'LIVE SQUAD', 100, 298);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 66px monospace';
  ctx.fillText(`${card.overall}/100`, 100, 368);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(W - 250, 272, 150, 92, 20);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(card.grade || 'A', W - 175, 333);
  ctx.textAlign = 'left';

  // Sub-scores
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Playing XII: ${card.playing12Rating}/100   ·   Squad Depth: ${card.squadDepthRating}/100   ·   ${card.squadCount}/25 Players`, 64, 444);

  // 5-Axis Stat Bars
  const bars = [
    ['BATTING', card.metrics.batting],
    ['BOWLING', card.metrics.bowling],
    ['CAPTAINCY', card.metrics.captaincy],
    ['ALL-ROUND', card.metrics.allRound],
    ['DEPTH', card.metrics.depth]
  ];
  let by = 486;
  bars.forEach(([lbl, val]) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(lbl, 64, by + 18);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(230, by + 2, 690, 18, 9);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(230, by + 2, Math.max(12, 690 * (Math.min(100, val) / 100)), 18, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px monospace';
    ctx.fillText(String(val), 942, by + 18);
    by += 42;
  });

  // Playing XII Roster Grid
  ctx.fillStyle = '#fde68a';
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('STARTING XI & IMPACT PLAYER', 64, 742);

  const roster = (card.players || []).slice(0, 12);
  roster.forEach((p, idx) => {
    const col = idx < 6 ? 0 : 1;
    const row = idx % 6;
    const x = 64 + col * 490;
    const y = 782 + row * 72;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(x, y, 462, 58, 14);
    ctx.fill();

    ctx.fillStyle = idx === 11 ? '#fde68a' : '#93c5fd';
    ctx.font = '800 20px monospace';
    ctx.fillText(idx === 11 ? 'IMP' : `#${idx + 1}`, x + 16, y + 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    const pname = (p.name || '').slice(0, 22);
    ctx.fillText(pname, x + 74, y + 36);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 19px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${p.role} · ${p.ovr}`, x + 444, y + 36);
    ctx.textAlign = 'left';
  });

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(64, H - 102, W - 128, 2);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('iplstudio.in  ·  Designed & Developed by T-10MPKI  ·  Made in India', 64, H - 52);

  const link = document.createElement('a');
  link.download = `ipl-studio-${card.teamId.toLowerCase()}-squad-card.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast(`Downloaded ${card.teamId} Squad Card PNG!`, 'ok');
}

window.exportRatingSquadCard = (teamId) => {
  const t = state?.ratings?.rankings?.find(x => x.teamId === teamId);
  if (!t) return;
  const players = [...(t.bestXI || [])];
  if (t.impactSub) players.push(t.impactSub);
  downloadSquadCardPng({
    teamId: t.teamId,
    teamName: t.teamName,
    color: t.color,
    ownerName: t.ownerName,
    captainName: t.captain?.name || '',
    rankLabel: `#${t.rank} OVERALL STANDINGS`,
    overall: t.overall,
    grade: t.grade,
    playing12Rating: t.playing12Rating,
    squadDepthRating: t.squadDepthRating,
    squadCount: t.squadCount,
    metrics: {
      batting: t.metrics.batting,
      bowling: t.metrics.bowling,
      captaincy: t.metrics.captaincy ?? 70,
      allRound: t.metrics.allRound,
      depth: t.squadDepthRating
    },
    players
  });
};

window.exportLiveSquadCard = (teamId) => {
  const t = state?.teams?.[teamId];
  if (!t) return;
  const m = computeLiveSquadMetrics(t);
  const overall = Math.round((m.batting + m.bowling + m.captaincy + m.allRound + m.depth) / 5);
  const grade = overall >= 88 ? 'S' : overall >= 80 ? 'A+' : overall >= 72 ? 'A' : overall >= 62 ? 'B+' : 'B';
  const sorted = [...(t.squad || [])].sort((a, b) => b.ovr - a.ovr);
  downloadSquadCardPng({
    teamId: t.id,
    teamName: t.name,
    color: t.color,
    ownerName: t.ownerName || 'Manager',
    captainName: sorted[0]?.name || '',
    rankLabel: `LIVE AUCTION SQUAD · ${fmtLakhs(t.purseLakhs)} LEFT`,
    overall,
    grade,
    playing12Rating: Math.round((m.batting + m.bowling + m.captaincy) / 3),
    squadDepthRating: m.depth,
    squadCount: t.squad.length,
    metrics: m,
    players: sorted.slice(0, 12)
  });
};

$('btnExportMyCard')?.addEventListener('click', () => {
  if (!state?.ratings?.rankings?.length) return;
  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const target = state.ratings.rankings.find(x => x.teamId === myTeamId) || state.ratings.rankings[0];
  if (target) window.exportRatingSquadCard(target.teamId);
});

// 1-Click Instant Live Demo (Works without Sign-In for Judges + Works Signed-In)
async function launchQuickDemo(btnEl) {
  const orig = btnEl?.innerHTML;
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Launching Live Auction...'; }
  try {
    if (!AUTH_TOKEN || !CURRENT_USER) {
      const r = await fetch('/api/auth/guest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error || 'Could not start guest session.');
      AUTH_TOKEN = d.token;
      CURRENT_USER = d.user;
      SESSION_ID = d.user.id;
      localStorage.setItem('ipl_auth_token', d.token);
      updateUserUI(d.user);
    }
    socket.emit('room:quickDemo', { token: AUTH_TOKEN, preferredTeam: CURRENT_USER?.favoriteTeam || 'RCB' }, (res) => {
      if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = orig; }
      if (!res?.ok) return showToast(res?.error || 'Could not launch demo.', 'err');
      state = res.room;
      window.history.replaceState({}, '', `/room/${res.code}`);
      renderAll();
      showToast('You\u2019re on the floor. Tap Bid or press Space to raise your paddle.', 'ok');
    });
  } catch (err) {
    if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = orig; }
    showToast(err.message || 'Could not launch demo.', 'err');
  }
}

$('btnGuestQuickDemo')?.addEventListener('click', (e) => launchQuickDemo(e.currentTarget));
$('btnLandingQuickDemo')?.addEventListener('click', (e) => launchQuickDemo(e.currentTarget));

// PWA Service Worker & Install App Button
let deferredInstallPrompt = null;
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  $('btnInstallPwa')?.classList.remove('hidden');
});
$('btnInstallPwa')?.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  $('btnInstallPwa')?.classList.add('hidden');
});


// ============================================================================
// v10.5 AUCTIONEER LIVE TICKER & COMMENTARY ENGINE
// ============================================================================
let lastAuctioneerMsg = '';

function setAuctioneerLine(text, tone = 'normal') {
  const wrap = $('auctioneerTicker');
  const line = $('auctioneerLine');
  if (!wrap || !line || !text) return;
  wrap.classList.toggle('is-war', tone === 'war');
  wrap.classList.toggle('is-urgent', tone === 'urgent');
  wrap.classList.toggle('is-sold', tone === 'sold');
  if (text === lastAuctioneerMsg) return;
  lastAuctioneerMsg = text;
  line.textContent = text;
  line.classList.remove('auct-anim');
  void line.offsetWidth;
  line.classList.add('auct-anim');
}

function updateAuctioneerCommentary() {
  if (!state) return;
  const p = state.currentPlayer;
  if (!p) return;

  if (state.status === 'PAUSED') {
    setAuctioneerLine('Clock paused by Host — managers hold your paddles.', 'normal');
    return;
  }

  const bid = state.currentBid || 0;
  const leader = state.highestBidder;
  const hist = state.bidHistory || [];
  const tLeft = Number(state.timeLeft ?? 15);

  if (!leader) {
    if (tLeft <= 4) {
      setAuctioneerLine(`Final call for ${p.name} at base ${fmtLakhs(p.basePrice)} — going unsold in ${tLeft}s!`, 'urgent');
    } else {
      setAuctioneerLine(`On the block: ${p.name} (${p.role}, OVR ${p.ovr}) — opening paddle at ${fmtLakhs(p.basePrice)}.`, 'normal');
    }
    return;
  }

  if (tLeft <= 2) {
    setAuctioneerLine(`GOING TWICE! ${fmtLakhs(bid)} to ${leader} for ${p.name} — final call!`, 'urgent');
    return;
  }
  if (tLeft <= 5) {
    setAuctioneerLine(`Going once at ${fmtLakhs(bid)} to ${leader} — any further advance?`, 'urgent');
    return;
  }

  // Detect 2-team bidding war or 3+ team scramble
  const recentTeams = Array.from(new Set(hist.slice(-6).map(b => b.teamId)));
  if (bid >= 1500) {
    setAuctioneerLine(`BLOCKBUSTER! Past ₹15 Cr — ${leader} leads at ${fmtLakhs(bid)} for ${p.name}!`, 'war');
  } else if (recentTeams.length >= 3) {
    setAuctioneerLine(`Multi-franchise scramble (${recentTeams.slice(0, 3).join(', ')}) — ${leader} surges to ${fmtLakhs(bid)}!`, 'war');
  } else if (hist.length >= 4 && recentTeams.length === 2) {
    setAuctioneerLine(`Bidding war between ${recentTeams[0]} and ${recentTeams[1]} — ${fmtLakhs(bid)} and climbing!`, 'war');
  } else if (hist.length === 1) {
    setAuctioneerLine(`${leader} opens the bidding for ${p.name} at ${fmtLakhs(bid)}!`, 'normal');
  } else {
    setAuctioneerLine(`${leader} raises the paddle to ${fmtLakhs(bid)} for ${p.name}.`, 'normal');
  }
}


// ============================================================================
// v10.6 PUBLIC / PRIVATE ROOMS & LIVE PUBLIC ROOMS DIRECTORY
// ============================================================================
document.querySelectorAll('.seg-teams-btn').forEach(btn => btn.addEventListener('click', () => {
  if (!state || state.status !== 'LOBBY') return;
  const teamCount = Number(btn.dataset.teams);
  if (Object.keys(state.teams || {}).length === teamCount) return;
  socket.emit('host:setTeamCount', { teamCount }, (res) => {
    if (!res?.ok) return showToast(res?.error || 'Could not change the number of teams.', 'err');
    showToast(res.teamCount === 8 ? 'Playing with the classic 8 franchises.' : 'Playing with all 10 franchises.', 'ok');
  });
}));

$('btnToggleVisibility')?.addEventListener('click', () => {
  if (!state) return;
  const nextPub = !(state.settings.isPublic !== false);
  socket.emit('host:setVisibility', { isPublic: nextPub }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast(res.isPublic ? 'Room is now PUBLIC on the Home Page!' : 'Room is now PRIVATE (invite code only).', 'ok');
  });
});

const SKELETON_CARDS = '<div class="sk-card" aria-hidden="true"><i class="sk-line w40"></i><i class="sk-line w80"></i><i class="sk-line w60"></i></div>'.repeat(3);
async function loadPublicRooms() {
  const box = $('publicRoomsList');
  if (!box) return;
  if (!box.querySelector('.public-room-card')) box.innerHTML = SKELETON_CARDS;
  try {
    const r = await fetch('/api/public-rooms');
    const d = await r.json();
    const list = d?.rooms || [];
    if (list.length === 0) {
      box.innerHTML = `
        <div class="empty-cta" style="grid-column:1 / -1;">
          <div class="empty-cta-art" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg></div>
          <strong>No public rooms right now</strong>
          <p>Open one yourself and it shows up here for everyone, or warm up against the AI.</p>
          <div class="empty-cta-actions">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.scrollTo({top:0,behavior:'smooth'})">Host a public room</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('btnLandingQuickDemo')?.click()">Try the live demo</button>
          </div>
        </div>
      `;
      return;
    }
    box.innerHTML = list.map(rm => {
      const isLive = rm.status === 'LIVE';
      const statusCls = isLive ? 'live' : (rm.status === 'LOBBY' ? 'open' : 'paused');
      const statusLbl = isLive ? 'Live bidding' : (rm.status === 'LOBBY' ? 'Open lobby' : 'Paused');
      const poolLbl = rm.poolMode === 'blitz60' ? '60 Blitz' : rm.poolMode === 'top120' ? 'Top 120' : '344 Pool';
      return `
        <div class="public-room-card">
          <div class="prc-top">
            <span class="prc-status ${statusCls}"><span class="prc-dot"></span>${statusLbl}</span>
            <span class="mono tiny muted">Room ${escapeHtml(rm.code)}</span>
          </div>
          <div class="prc-main">
            <strong>Hosted by ${escapeHtml(rm.hostName)}</strong>
            <p class="tiny muted">${rm.currentPlayer ? `On block: ${escapeHtml(rm.currentPlayer)} · ${rm.soldCount} sold` : `${rm.openTeams} open franchises · ₹${rm.purseCr} Cr · ${rm.timerSec}s · ${poolLbl}`}</p>
          </div>
          <div class="prc-foot">
            <span class="prc-players mono">${rm.onlineHumans} online · ${rm.claimedTeams}/${rm.teamCount || 10} claimed</span>
            <button type="button" class="btn btn-primary btn-xs" onclick="joinPublicRoom('${rm.code}')">Join &rsaquo;</button>
          </div>
        </div>
      `;
    }).join('');
  } catch {
    box.innerHTML = '<div class="muted tiny">Could not load public rooms right now.</div>';
  }
}

window.joinPublicRoom = (code) => {
  if (!code || !AUTH_TOKEN) return;
  socket.emit('room:join', { token: AUTH_TOKEN, code }, (res) => {
    if (!res?.ok) return showToast(res?.error || 'Could not join room.', 'err');
    localStorage.setItem('ipl_auction_room', res.code);
    window.history.replaceState({}, '', `/room/${res.code}`);
    state = res.room;
    renderAll();
    showToast(`Joined Public Room ${res.code}! Claim any open franchise.`, 'ok');
  });
};

$('btnRefreshPublicRooms')?.addEventListener('click', loadPublicRooms);

// Auto-refresh public rooms every 15s while on the Home page
setInterval(() => {
  if (!state && CURRENT_USER && !$('viewLanding')?.classList.contains('hidden')) {
    loadPublicRooms();
  }
}, 15000);


// v13: on wide screens the bid console + auctioneer line dock into the right-hand podium.
(function dockBidConsole() {
  const dock = document.getElementById('bidDock');
  const stage = document.querySelector('#viewArena .player-stage');
  const panel = document.querySelector('#viewArena .bid-panel');
  const ticker = document.getElementById('auctioneerTicker');
  if (!dock || !stage || !panel || !ticker) return;
  const mq = window.matchMedia('(min-width: 1100px)');
  // v15: on phones the console sits in a dock at the foot of the arena, so bidding works from every tab.
  const mqPhone = window.matchMedia('(max-width: 768px)');
  const phoneDock = document.getElementById('mobileBidDock');
  const apply = () => {
    if (mq.matches) { if (panel.parentElement !== dock) dock.append(ticker, panel); }
    else if (mqPhone.matches && phoneDock) {
      if (ticker.parentElement !== stage) stage.append(ticker);
      if (panel.parentElement !== phoneDock) phoneDock.append(panel);
    }
    else if (panel.parentElement !== stage) stage.append(ticker, panel);
  };
  [mq, mqPhone].forEach(m => { if (m.addEventListener) m.addEventListener('change', apply); else m.addListener(apply); });
  apply();
})();


// v14: gentle scroll reveals for marketing sections (content stays visible if JS or IO is unavailable).
(function initReveal() {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
})();

// v15: phone app bar + menu sheet. It reads the existing header controls and calls them,
// so desktop behaviour is untouched and there is one source of truth for every action.
(function mobileChrome() {
  const sheet = $('mSheet'), backdrop = $('mSheetBackdrop'), menuBtn = $('mBtnMenu');
  if (!sheet || !backdrop || !menuBtn) return;
  const STATUS_LABEL = {
    LOBBY: 'Lobby', LIVE: 'Live', PAUSED: 'Paused', ACCEL_NOMINATE: 'Accelerated round',
    TRADE_WINDOW: 'Trade window', SELECT_XI: 'Match sheet', ENDED: 'Final standings'
  };
  const HOME_LABEL = { play: 'Play', rooms: 'Live rooms', profile: 'Profile' };
  const isShown = (id) => { const el = $(id); return !!el && !el.classList.contains('hidden'); };
  const onlineNow = () => Number($('onlineCount')?.textContent || 0);

  const SCREENS = ['viewAuth', 'viewLanding', 'viewLobby', 'viewArena', 'viewAccelNominate', 'viewTrades', 'viewSelectXI', 'viewRatings'];
  let lastScreen = null;
  function sync() {
    // A new screen always starts at the top, whatever the previous one was scrolled to.
    const screen = SCREENS.find(isShown) || null;
    if (screen !== lastScreen) {
      if (lastScreen !== null) window.scrollTo({ top: 0, behavior: 'instant' });
      lastScreen = screen;
    }
    const inRoom = !!state && isShown('roomPill');
    const onHome = !inRoom && isShown('viewLanding');
    const status = inRoom ? state.status : '';
    let main = 'IPL Auction Studio';
    let sub = 'Season 2027';
    if (inRoom) {
      main = `Room ${state.code}`;
      sub = `${STATUS_LABEL[status] || 'In the room'} · ${onlineNow()} online`;
    } else if (onHome) {
      main = HOME_LABEL[$('viewLanding').getAttribute('data-mhome') || 'play'] || 'Home';
      sub = 'IPL Auction Studio';
    }
    $('mNavMain').textContent = main;
    $('mNavSub').textContent = sub;

    const body = document.body.classList;
    body.toggle('m-live', status === 'LIVE');
    body.toggle('m-home', onHome);
    body.toggle('m-lobby-host', inRoom && status === 'LOBBY' && isShown('hostLobbyControls'));
    body.toggle('m-offline', !!$('connBadge')?.classList.contains('offline'));
    $('mBtnShare').classList.toggle('hidden', !inRoom);

    const hasUser = isShown('userPill');
    const pillAvatar = $('userPillAvatar');
    [$('mNavAvatar'), $('mSheetAvatar')].forEach(el => {
      if (!el) return;
      if (hasUser && pillAvatar) el.innerHTML = pillAvatar.innerHTML;
      el.classList.toggle('has-user', hasUser);
    });
    $('mRowProfile').classList.toggle('hidden', !hasUser);
    $('mSheetName').textContent = $('userPillName')?.textContent || 'Manager';

    $('mRoomCard').classList.toggle('hidden', !inRoom);
    if (inRoom) {
      $('mRoomCode').textContent = state.code;
      $('mRoomStatus').textContent = STATUS_LABEL[status] || 'Room';
      $('mRoomStatus').dataset.status = status;
      $('mOnlineCount').textContent = `${onlineNow()} online`;
      $('mOnlineList').innerHTML = $('onlineManagersList')?.innerHTML || '';
    }
    $('mRowLeave').classList.toggle('hidden', !inRoom);
    $('mRowSignOut').classList.toggle('hidden', !hasUser);
    $('mGroupExit').classList.toggle('hidden', !inRoom && !hasUser);
    $('mRowInstall').classList.toggle('hidden', !isShown('btnInstallPwa'));

    const pref = themePref();
    sheet.querySelectorAll('[data-theme-pick]').forEach(b => {
      const on = b.dataset.themePick === pref;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $('mSoundToggle').checked = !!soundEnabled;
    refreshGreeting();
  }

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; sync(); });
  };
  const watcher = new MutationObserver(schedule);
  ['viewAuth', 'viewLanding', 'viewLobby', 'viewArena', 'viewAccelNominate', 'viewTrades', 'viewSelectXI',
    'viewRatings', 'roomPill', 'userPill', 'btnInstallPwa', 'connBadge', 'pauseBadge', 'hostLobbyControls']
    .forEach(id => { const el = $(id); if (el) watcher.observe(el, { attributes: true, attributeFilter: ['class', 'data-mhome'] }); });
  ['onlineManagersList', 'onlineCount', 'roomCodeText', 'userPillName', 'userPillAvatar', 'homeGreeting']
    .forEach(id => { const el = $(id); if (el) watcher.observe(el, { childList: true, subtree: true, characterData: true }); });
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Sheet open / close
  let returnFocus = null;
  function openSheet() {
    sync();
    returnFocus = document.activeElement;
    backdrop.hidden = false;
    sheet.hidden = false;
    sheet.style.transform = '';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      backdrop.classList.add('open');
      sheet.classList.add('open');
    }));
    menuBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('m-sheet-open');
    sheet.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheet.hidden || !sheet.classList.contains('open')) return;
    sheet.classList.remove('open');
    backdrop.classList.remove('open');
    sheet.style.transform = '';
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('m-sheet-open');
    const finish = () => { if (!sheet.classList.contains('open')) { sheet.hidden = true; backdrop.hidden = true; } };
    setTimeout(finish, 420);
    returnFocus?.focus?.({ preventScroll: true });
  }
  sheet.tabIndex = -1;
  menuBtn.addEventListener('click', openSheet);
  backdrop.addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  const mqPhone = window.matchMedia('(max-width: 768px)');
  const onResize = () => closeSheet();
  if (mqPhone.addEventListener) mqPhone.addEventListener('change', onResize); else mqPhone.addListener(onResize);

  // Swipe the grabber down to dismiss.
  const grab = sheet.querySelector('.m-sheet-grab');
  let dragFrom = null, dragDy = 0;
  grab.addEventListener('pointerdown', (e) => {
    dragFrom = e.clientY; dragDy = 0;
    sheet.classList.add('dragging');
    grab.setPointerCapture?.(e.pointerId);
  });
  grab.addEventListener('pointermove', (e) => {
    if (dragFrom == null) return;
    dragDy = Math.max(0, e.clientY - dragFrom);
    sheet.style.transform = `translateY(${dragDy}px)`;
  });
  const endDrag = () => {
    if (dragFrom == null) return;
    dragFrom = null;
    sheet.classList.remove('dragging');
    if (dragDy > 90) closeSheet(); else sheet.style.transform = '';
  };
  grab.addEventListener('pointerup', endDrag);
  grab.addEventListener('pointercancel', endDrag);

  // Rows: close first, then run the original control so its own dialogs open on a clean screen.
  const thenRun = (fn) => () => { closeSheet(); setTimeout(fn, 200); };
  $('mRowProfile').addEventListener('click', thenRun(() => $('btnOpenProfile')?.click()));
  $('mRowRules').addEventListener('click', thenRun(() => $('btnRules')?.click()));
  $('mRowRegister').addEventListener('click', thenRun(() => $('btnRegister')?.click()));
  $('mRowInstall').addEventListener('click', thenRun(() => $('btnInstallPwa')?.click()));
  $('mRowLeave').addEventListener('click', thenRun(() => $('btnLogout')?.click()));
  $('mRowSignOut').addEventListener('click', thenRun(() => $('btnSignOut')?.click()));

  async function shareInvite() {
    if (!state) return;
    const url = `${window.location.origin}/room/${state.code}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'IPL Auction Studio', text: `Join my auction room ${state.code}`, url });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    $('btnCopyLink')?.click();
  }
  $('mBtnShare').addEventListener('click', shareInvite);
  $('mBtnInvite').addEventListener('click', shareInvite);
  $('mBtnCopyCode').addEventListener('click', () => {
    if (!state) return;
    navigator.clipboard?.writeText(state.code);
    showToast(`Room code ${state.code} copied`, 'ok');
  });

  sheet.querySelectorAll('[data-theme-pick]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.themePick !== themePref()) $('btnTheme').onclick({ revealFrom: b.getBoundingClientRect(), pick: b.dataset.themePick });
  }));
  document.addEventListener('themepref', schedule);
  $('mSoundToggle').addEventListener('change', (e) => {
    if (e.target.checked !== soundEnabled) $('btnSound')?.click();
  });

  sync();
})();

// v16: desktop navigation. A global bar with a sliding highlight that follows the pointer and
// the section you are reading, plus a room bar that shows where the auction is and who is here.
(function desktopNav() {
  const nav = $('dNav');
  const bar = $('roomStatusBar');
  if (!nav || !bar) return;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = [...nav.querySelectorAll('.d-nav-link')];
  const thumb = nav.querySelector('.d-nav-thumb');
  const SECTION = { play: '.launch-studio-band', rooms: '#homeSecPublicRooms', history: '#homeSecProfile' };
  const isShown = (id) => { const el = $(id); return !!el && !el.classList.contains('hidden'); };
  let activeKey = null;
  let hoverKey = null;

  function placeThumb() {
    const key = hoverKey || activeKey;
    const link = key && links.find(l => l.dataset.dnav === key && l.offsetParent);
    if (!link) { nav.classList.remove('has-thumb'); return; }
    nav.style.setProperty('--tx', `${link.offsetLeft}px`);
    nav.style.setProperty('--tw', `${link.offsetWidth}px`);
    nav.classList.add('has-thumb');
    nav.classList.toggle('thumb-hover', !!hoverKey && hoverKey !== activeKey);
  }
  function setActive(key) {
    if (key === activeKey) return;
    activeKey = key;
    links.forEach(l => l.classList.toggle('active', l.dataset.dnav === key));
    placeThumb();
  }
  links.forEach(link => {
    link.addEventListener('pointerenter', () => { hoverKey = link.dataset.dnav; placeThumb(); });
    link.addEventListener('focus', () => { hoverKey = link.dataset.dnav; placeThumb(); });
    link.addEventListener('blur', () => { hoverKey = null; placeThumb(); });
    link.addEventListener('click', () => {
      const key = link.dataset.dnav;
      if (key === 'rules') return $('btnRules')?.click();
      if (key === 'players') return $('btnRegister')?.click();
      const target = document.querySelector(SECTION[key]);
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });
  nav.addEventListener('pointerleave', () => { hoverKey = null; placeThumb(); });

  // Which links make sense depends on where you are.
  function syncLinks() {
    const inRoom = !!state && isShown('roomPill');
    const onHome = !inRoom && isShown('viewLanding');
    nav.dataset.context = inRoom ? 'room' : onHome ? 'home' : 'out';
    if (!onHome) setActive(null);
    requestAnimationFrame(placeThumb);
  }

  // Scroll spy for the home sections.
  const spy = () => {
    if (nav.dataset.context !== 'home') return;
    const line = window.innerHeight * 0.35;
    let current = null;
    Object.entries(SECTION).forEach(([key, sel]) => {
      const el = document.querySelector(sel);
      if (!el || !el.offsetParent) return;
      const r = el.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) current = key;
    });
    setActive(current);
  };
  let spyQueued = false;
  window.addEventListener('scroll', () => {
    document.body.classList.toggle('d-scrolled', window.scrollY > 4);
    if (spyQueued) return;
    spyQueued = true;
    requestAnimationFrame(() => { spyQueued = false; spy(); });
  }, { passive: true });
  window.addEventListener('resize', () => requestAnimationFrame(placeThumb));

  // Room bar
  const STATUS = {
    LOBBY: ['Lobby', 0], LIVE: ['Live', 1], PAUSED: ['Paused', 1], ACCEL_NOMINATE: ['Accelerated round', 1],
    TRADE_WINDOW: ['Trade window', 2], SELECT_XI: ['Match sheet', 3], ENDED: ['Final standings', 4]
  };
  const stepsWrap = $('rbStepsWrap');
  const steps = [...stepsWrap.querySelectorAll('li')];
  function placeStep(index) {
    const li = steps[index];
    if (!li) return;
    stepsWrap.style.setProperty('--sx', `${li.offsetLeft}px`);
    stepsWrap.style.setProperty('--sw', `${li.offsetWidth}px`);
    steps.forEach((s, i) => {
      s.classList.toggle('done', i < index);
      s.classList.toggle('current', i === index);
      if (i === index) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
    });
  }
  let presenceKey = '';
  function syncRoomBar() {
    if (!state || bar.classList.contains('hidden')) return;
    const [label, step] = STATUS[state.status] || ['In the room', 0];
    $('rbCode').textContent = state.code;
    $('rbStatusText').textContent = label;
    $('rbStatus').dataset.status = state.status;
    placeStep(step);

    const people = Object.values(state.participants || {}).filter(p => p.online);
    const key = people.map(p => `${p.name}:${p.teamId || ''}:${p.picture || ''}`).join('|');
    if (key !== presenceKey) {
      presenceKey = key;
      const shown = people.slice(0, 5);
      $('rbStack').innerHTML = shown.map((p, i) => {
        const team = p.teamId && state.teams?.[p.teamId];
        const ring = team ? team.color : 'var(--fill-strong, #c7c7cc)';
        const face = p.picture
          ? `<img src="${escapeHtml(p.picture)}" alt="" />`
          : escapeHtml(getInitials(p.name));
        return `<span class="rb-face" style="--ring:${ring};--i:${i}">${face}</span>`;
      }).join('') + (people.length > shown.length ? `<span class="rb-face rb-more" style="--i:${shown.length}">+${people.length - shown.length}</span>` : '');
    }
  }

  $('rbCopy').addEventListener('click', () => {
    if (!state) return;
    navigator.clipboard?.writeText(state.code);
    const btn = $('rbCopy');
    btn.classList.add('copied');
    setTimeout(() => btn.classList.remove('copied'), 1600);
    showToast(`Room code ${state.code} copied`, 'ok');
  });
  $('rbInvite').addEventListener('click', () => $('btnCopyLink')?.click());
  $('rbLeave').addEventListener('click', () => $('btnLogout')?.click());

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; syncLinks(); syncRoomBar(); spy(); });
  };
  const watcher = new MutationObserver(schedule);
  ['viewAuth', 'viewLanding', 'viewLobby', 'viewArena', 'viewAccelNominate', 'viewTrades', 'viewSelectXI',
    'viewRatings', 'roomPill', 'roomStatusBar', 'pauseBadge']
    .forEach(id => { const el = $(id); if (el) watcher.observe(el, { attributes: true, attributeFilter: ['class'] }); });
  ['onlineManagersList', 'onlineCount', 'roomCodeText'].forEach(id => {
    const el = $(id); if (el) watcher.observe(el, { childList: true, subtree: true, characterData: true });
  });
  if (document.fonts?.ready) document.fonts.ready.then(schedule);
  schedule();
})();

// v16: numbers in the home stats count up the first time they come into view.
(function countUpStats() {
  const bar = document.querySelector('.banner-telemetry-bar');
  if (!bar || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cells = [...bar.querySelectorAll('.bt-item strong')];
  const originals = cells.map(c => c.textContent);
  const run = () => {
    const start = performance.now();
    const duration = 1400;
    const ease = (t) => 1 - Math.pow(1 - t, 4);
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      cells.forEach((c, i) => {
        c.textContent = originals[i].replace(/\d+/g, (n) => String(Math.round(Number(n) * ease(t))));
      });
      if (t < 1) requestAnimationFrame(tick);
      else cells.forEach((c, i) => { c.textContent = originals[i]; });
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); run(); }
  }, { threshold: 0.4 });
  io.observe(bar);
})();
