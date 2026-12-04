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
    isPublic: ($('createVisibility')?.value || 'public') === 'public'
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
(function initTheme() {
  const saved = localStorage.getItem('ipl_auction_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  syncThemeMeta(saved);
  const btn = $('btnTheme');
  if (btn) btn.innerHTML = saved === 'dark' ? SVG_SUN : SVG_MOON;
})();

$('btnTheme').onclick = (ev) => {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  const apply = () => {
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('ipl_auction_theme', next);
    syncThemeMeta(next);
    $('btnTheme').innerHTML = next === 'dark' ? SVG_SUN : SVG_MOON;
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
  const fMeta = (isSold && FRANCHISE_MAP[res.teamId]) ? FRANCHISE_MAP[res.teamId] : null;
  const gCard = $('gavelCard');
  if (gCard) {
    gCard.style.setProperty('--gavel-accent', fMeta ? fMeta.color : '#64748b');
    gCard.classList.toggle('is-sold', isSold);
    gCard.classList.toggle('is-unsold', !isSold);
  }
  const crestWrap = $('gavelCrestWrap');
  if (crestWrap) {
    crestWrap.innerHTML = isSold && res.teamId ? renderFranchiseCrest(res.teamId, 'lg') : '';
    crestWrap.classList.toggle('hidden', !isSold);
  }
  $('gavelStatus').textContent = isSold ? 'SOLD!' : 'UNSOLD';
  $('gavelPlayer').textContent = res.player.name;
  $('gavelDetail').textContent = isSold
    ? `to ${res.teamName} (${res.teamId}) for ${fmtLakhs(res.price)}`
    : 'Moved to Accelerated Round Pool';
  $('gavelOverlay').classList.remove('hidden');
  if (isSold) {
    launchSoldConfetti(fMeta?.color || '#1a73e8', fMeta?.secondary || '#f59e0b');
  }
  setAuctioneerLine(
    isSold
      ? `HAMMER DOWN! ${res.player.name} SOLD to ${res.teamId} for ${fmtLakhs(res.price)}!`
      : `No takers — ${res.player.name} goes UNSOLD to the Accelerated pool.`,
    isSold ? 'sold' : 'normal'
  );
  setTimeout(() => $('gavelOverlay').classList.add('hidden'), 2400);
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
    if ($('lobbyModeBadge')) $('lobbyModeBadge').textContent = 'Franchise Selection · Mega Auction';
    if ($('lobbyModeSub')) $('lobbyModeSub').textContent = 'Select an IPL franchise crest below. Unclaimed teams can be managed automatically.';
    const isPub = state.settings.isPublic !== false;
    if ($('lobbyVisibility')) $('lobbyVisibility').textContent = isPub ? 'Public (Open)' : 'Private (Code Only)';
    if ($('btnToggleVisibility')) $('btnToggleVisibility').textContent = isPub ? 'Public Room' : 'Private Room';
    $('lobbyPurse').textContent = `₹${state.settings.purseCr} Cr`;
    $('lobbyTimer').textContent = `${state.settings.timerSec}s`;
    $('lobbySquad').textContent = `${state.settings.minSquad}–${state.settings.maxSquad}`;
    renderLobby();
  } else if (state.status === 'LIVE' || state.status === 'PAUSED') {
    $('hostControlsBar').classList.toggle('hidden', !isHost);
    $('btnOpenHostSheet')?.classList.toggle('hidden', !isHost);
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
  const myTeamId = state.participants[SESSION_ID]?.teamId || '';
  const teamsArr = Object.values(state.teams);
  const lobbyKey = myTeamId + '|' + teamsArr.map(t => `${t.id}:${t.ownerSessionId || ''}:${t.ownerName || ''}:${t.ownerPicture || ''}:${t.purseLakhs}`).join('|');
  if (lobbyKey === lastLobbyRenderKey) return;
  lastLobbyRenderKey = lobbyKey;

  const grid = $('franchiseGrid');
  grid.innerHTML = '';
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

function renderArena() {
  // 1) Franchises rail: rebuild ONLY when purse/squad/online/leader changes
  const teamsArr = Object.values(state.teams);
  const pursesKey = (state.highestBidder || '') + '|' + teamsArr.map(t =>
    `${t.id}:${t.purseLakhs}:${t.squad.length}:${t.overseasCount}:${t.online ? 1 : 0}:${t.isBot ? 1 : 0}:${t.ownerName || ''}`
  ).join('|');

  if (pursesKey !== lastPursesRenderKey) {
    lastPursesRenderKey = pursesKey;
    const list = $('teamPurseList');
    list.innerHTML = '';
    teamsArr.forEach(t => {
      const item = document.createElement('div');
      item.className = `purse-item ${state.highestBidder === t.id ? 'leading' : ''}`;
      const pct = Math.min(100, Math.round((t.squad.length / state.settings.maxSquad) * 100));
      const minSq = state.settings.minSquad || 18;
      const metMin = t.squad.length >= minSq;
      item.style.setProperty('--team-color', (FRANCHISE_MAP[t.id] || {}).color || 'var(--accent)');
      item.innerHTML = `
        <div class="purse-top">
          <div class="purse-id-group">
            ${renderFranchiseCrest(t.id, 'sm')}
            <div class="purse-id-text">
              <strong class="purse-code">${t.id}<span class="status-dot ${t.online || t.isBot ? 'on' : 'off'}"></span></strong>
              <span class="purse-owner">${escapeHtml(t.ownerName || 'Open')}</span>
            </div>
          </div>
          <div class="purse-money">
            <strong class="mono">${fmtLakhs(t.purseLakhs)}</strong>
            <span class="purse-sq mono ${metMin ? 'text-success' : ''}">${t.squad.length}/${state.settings.maxSquad} &middot; OS ${t.overseasCount}/${state.settings.maxOverseas}</span>
          </div>
        </div>
        <div class="mini-bar"><div class="mini-bar-fill" style="transform:scaleX(${pct / 100})"></div></div>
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

    btn.innerHTML = isPermOut
      ? 'You\u2019re out on this player'
      : exceedsSafeMax
      ? `Purse guard \u00b7 max ${fmtLakhs(myTeam.maxAllowedBid)}`
      : isTempOut
      ? `Rejoin at ${fmtLakhs(state.nextBid)} <span class="kbd">Space</span>`
      : `Bid ${fmtLakhs(state.nextBid)} <span class="kbd">Space</span>`;
    btn.disabled = !myTeam || state.status !== 'LIVE' || state.phase !== 'BIDDING' || state.highestBidder === myTeamId || isPermOut || exceedsSafeMax || overLimit || squadFull;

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
        : `Bidding as ${myTeamId} · Purse: ${fmtLakhs(myTeam.purseLakhs)}`;
      $('maxAllowedMsg').textContent = `Safe Max Bid: ${fmtLakhs(myTeam.maxAllowedBid)}`;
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
  $('latestBuysCount').textContent = `${state.soldCount || 0} SOLD`;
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
  $('upcomingSetCount').textContent = `${upcoming.length} REMAINING`;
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

function renderRatings() {
  const r = state.ratings;
  if (!r) return;
  const isHost = state.hostSessionId === SESSION_ID;
  const published = Boolean(state.ratingsPublished);

  $('ratingsWaitCard')?.classList.toggle('hidden', published || isHost);
  $('hostPublishBanner')?.classList.toggle('hidden', published || !isHost);
  $('ratingsMainContent')?.classList.toggle('hidden', !published && !isHost);
  if (!published && !isHost) return;

  const rKey = `${activeRatingSort}|${isHost ? 1 : 0}|${published ? 1 : 0}|${r.hostReordered ? 1 : 0}|` +
    r.rankings.map(t => `${t.teamId}:${t.overall}:${t.playing12Rating}:${t.squadDepthRating}:${t.ownerName}:${t.ownerPicture || ''}`).join('|') +
    `|${(r.playing12Order || []).join(',')}|${(r.squadOrder || []).join(',')}`;
  if (rKey === lastRatingsRenderKey) return;
  lastRatingsRenderKey = rKey;

  // Update 3-Leaderboard Tab Active States
  document.querySelectorAll('#ratingSortPills .filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.rsort === activeRatingSort);
  });

  // Resolve exact ordered list for the active leaderboard (Combined, Playing XII, or Full Squad Depth)
  const byId = new Map(r.rankings.map(t => [t.teamId, t]));
  let list = [...r.rankings];
  if (activeRatingSort === 'playing12') {
    if (Array.isArray(r.playing12Order) && r.playing12Order.length === r.rankings.length) {
      list = r.playing12Order.map(id => byId.get(id)).filter(Boolean);
    } else {
      list.sort((a, b) => b.playing12Rating - a.playing12Rating || b.overall - a.overall);
    }
  } else if (activeRatingSort === 'squad') {
    if (Array.isArray(r.squadOrder) && r.squadOrder.length === r.rankings.length) {
      list = r.squadOrder.map(id => byId.get(id)).filter(Boolean);
    } else {
      list.sort((a, b) => b.squadDepthRating - a.squadDepthRating || b.overall - a.overall);
    }
  }

  const boardMeta = activeRatingSort === 'playing12'
    ? { label: 'Playing XII Score', scoreKey: 'playing12Rating', gradeKey: 'playing12Grade', medals: ['#1 Top Playing XII', '#2 Playing XII', '#3 Playing XII'] }
    : activeRatingSort === 'squad'
    ? { label: 'Full Squad Depth', scoreKey: 'squadDepthRating', gradeKey: 'squadGrade', medals: ['#1 Deepest Squad', '#2 Squad Depth', '#3 Squad Depth'] }
    : { label: 'Combined Rating', scoreKey: 'overall', gradeKey: 'grade', medals: ['1st · Champion', '2nd · Runner-Up', '3rd · Contender'] };

  // Render Top 3 Championship Podium (with Franchise Crest + Manager Profile Picture!)
  const podiumEl = $('ratingsPodium');
  if (podiumEl) {
    const top3 = list.slice(0, 3);
    if (top3.length >= 2) {
      podiumEl.classList.remove('hidden');
      podiumEl.innerHTML = top3.map((t, i) => `
        <div class="podium-card podium-${i + 1}" >
          <div class="podium-stripe" style="background:${t.color || 'var(--accent)'}"></div>
          <div class="podium-top-row">
            <span class="podium-medal">${boardMeta.medals[i]}</span>
            ${renderFranchiseCrest(t.teamId, 'sm')}
          </div>
          <div>
            <h3 style="font-size:17.5px;font-weight:800;letter-spacing:-0.015em;">${escapeHtml(t.teamName)}</h3>
            <div class="podium-owner-row">
              ${renderAvatarHtml(t.ownerName, t.ownerPicture, 'mgr-avatar-sm')}
              <div class="podium-owner-meta">
                <strong>${escapeHtml(t.ownerName)}</strong>
                <span>${t.captain ? `Captain: ${escapeHtml(t.captain.name)} (C)` : (t.ownerTagline ? escapeHtml(t.ownerTagline) : t.teamId)}</span>
              </div>
            </div>
          </div>
          <div class="podium-score-row">
            <div class="podium-big-score mono">${t[boardMeta.scoreKey]}<span>/100</span></div>
            <span class="podium-grade-pill">Grade ${t[boardMeta.gradeKey]}</span>
          </div>
          <div class="podium-split">
            <div class="podium-mini">Playing XII<strong class="mono">${t.playing12Rating}/100 (${t.playing12Grade})</strong></div>
            <div class="podium-mini">Squad Depth<strong class="mono">${t.squadDepthRating}/100 (${t.squadGrade})</strong></div>
          </div>
        </div>
      `).join('');
    } else {
      podiumEl.classList.add('hidden');
    }
  }

  const aw = r.awards;
  $('awardsGrid').innerHTML = `
    <div class="award-card">
      <div class="award-ico amber"><svg class="ico" viewBox="0 0 24 24"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg></div>
      <div><div class="muted tiny">Overall Champion</div><h3>${aw.champion ? `${aw.champion.teamId} (${aw.champion.overall}/100)` : '—'}</h3></div>
    </div>
    <div class="award-card">
      <div class="award-ico"><svg class="ico" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></div>
      <div><div class="muted tiny">Top Playing XII</div><h3>${aw.bestPlaying12Team ? `${aw.bestPlaying12Team.teamId} (${aw.bestPlaying12Team.score}/100)` : '—'}</h3></div>
    </div>
    <div class="award-card">
      <div class="award-ico green"><svg class="ico" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
      <div><div class="muted tiny">Top Squad Depth</div><h3>${aw.bestBenchTeam ? `${aw.bestBenchTeam.teamId} (${aw.bestBenchTeam.score}/100)` : '—'}</h3></div>
    </div>
    <div class="award-card">
      <div class="award-ico amber"><svg class="ico" viewBox="0 0 24 24"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
      <div><div class="muted tiny">Highest Signing</div><h3>${aw.mostExpensive ? `${escapeHtml(aw.mostExpensive.name)} · ${fmtLakhs(aw.mostExpensive.price)} (${aw.mostExpensive.teamId})` : '—'}</h3></div>
    </div>
    <div class="award-card">
      <div class="award-ico green"><svg class="ico" viewBox="0 0 24 24"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg></div>
      <div><div class="muted tiny">Best Value Steal</div><h3>${aw.bestSteal ? `${escapeHtml(aw.bestSteal.name)} · ${fmtLakhs(aw.bestSteal.price)} (${aw.bestSteal.teamId})` : '—'}</h3></div>
    </div>
  `;

  const canEditOrder = isHost && !published;
  $('btnResetAIRankings')?.classList.toggle('hidden', !(canEditOrder && r.hostReordered));
  if ($('rankingsCountLabel')) {
    const sortTitle = activeRatingSort === 'playing12' ? `Playing XII Leaderboard · ${list.length} Franchises`
      : activeRatingSort === 'squad' ? `Full Squad & Bench Depth Leaderboard · ${list.length} Franchises`
      : `Combined Overall Standings (60% XII + 40% Squad) · ${list.length} Franchises`;
    $('rankingsCountLabel').textContent = sortTitle;
  }

  $('rankingsList').innerHTML = list.map((t, idx) => {
    const bc = t.backupChecklist || {};
    const displayRank = idx + 1;
    const rankPad = String(displayRank).padStart(2, '0');
    const minReq = t.minSquadRequired || 18;
    const rep = t.aiReport || null;
    const cap = t.captain || null;
    const capMetric = t.metrics.captaincy ?? 70;
    // Host can customize order on all 3 leaderboards ONLY before publishing; locked once published
    const reorderBtns = canEditOrder ? `
      <span class="host-reorder-ctrls">
        <button type="button" class="btn btn-secondary btn-xs" onclick="hostMoveRank('${t.teamId}', 'up', '${activeRatingSort}')" ${idx === 0 ? 'disabled' : ''} title="Move up">&uarr;</button>
        <button type="button" class="btn btn-secondary btn-xs" onclick="hostMoveRank('${t.teamId}', 'down', '${activeRatingSort}')" ${idx === list.length - 1 ? 'disabled' : ''} title="Move down">&darr;</button>
      </span>
    ` : '';

    return `
    <article class="rank-card ${displayRank === 1 ? 'champ' : ''}" >
      <div class="rank-accent-bar" style="background:${t.color || 'var(--accent)'}"></div>
      <div class="rank-head">
        <div class="rank-title-wrap">
          <div class="rank-num-badge mono">${rankPad}</div>
          ${renderFranchiseCrest(t.teamId, 'md')}
          <div>
            <div class="rank-title-row">
              <h3>${escapeHtml(t.teamName)} (${t.teamId})</h3>
              ${cap ? `<span class="cap-tag-inline">Captain: ${escapeHtml(cap.name)} (C)</span>` : ''}
              ${reorderBtns}
            </div>
            <div class="rank-owner-row">
              ${renderAvatarHtml(t.ownerName, t.ownerPicture, 'mgr-avatar-md')}
              <div class="rank-owner-meta">
                <strong>${escapeHtml(t.ownerName)}</strong>
                <span>${t.ownerTagline ? escapeHtml(t.ownerTagline) : `${t.squadCount}/25 Players · OS ${t.overseasCount}/8 · Spent ${fmtLakhs(t.spentLakhs)}`}</span>
              </div>
            </div>
            <div class="rank-meta-pills">
              <span class="rank-meta-chip mono">${t.squadCount}/25 Players</span>
              <span class="rank-meta-chip">BAT ${t.roleSplit.BAT} · WK ${t.roleSplit.WK} · AR ${t.roleSplit.AR} · BOWL ${t.roleSplit.BOWL}</span>
              <span class="rank-meta-chip">OS ${t.overseasCount}/8</span>
              <span class="rank-meta-chip mono">Spent ${fmtLakhs(t.spentLakhs)}</span>
            </div>
          </div>
        </div>
        <div class="dual-rating-boxes">
          <div class="rating-box ${activeRatingSort === 'combined' ? 'primary' : ''}">
            <span class="rbox-lbl">Combined (60/40)</span>
            <div class="rbox-val"><strong class="mono">${t.overall}/100</strong> <span class="rbox-grade">${t.grade}</span></div>
            <small class="tiny muted">Rank #${t.rank} of ${list.length}</small>
          </div>
          <div class="rating-box ${activeRatingSort === 'playing12' ? 'primary' : ''}">
            <span class="rbox-lbl">Playing XII</span>
            <div class="rbox-val"><strong class="mono">${t.playing12Rating}/100</strong> <span class="rbox-grade">${t.playing12Grade}</span></div>
            <small class="tiny muted">XII Rank #${t.playing12Rank}</small>
          </div>
          <div class="rating-box ${activeRatingSort === 'squad' ? 'primary' : ''}">
            <span class="rbox-lbl">Full Squad Depth</span>
            <div class="rbox-val"><strong class="mono">${t.squadDepthRating}/100</strong> <span class="rbox-grade">${t.squadGrade}</span></div>
            <small class="tiny muted">Squad Rank #${t.squadRank}</small>
          </div>
        </div>
      </div>

      <button type="button" class="rank-expand-toggle" onclick="toggleRankCardExpand(this)" aria-expanded="false">
        <span>Full Scouting Report, XI &amp; Metrics</span>
        <span class="rank-expand-chev">&#9662;</span>
      </button>

      <div class="rank-details-body">
      <div class="rank-analytics-split">
        <div class="rank-radar-box">
          ${renderTeamRadarSvg({
            batting: t.metrics.batting,
            bowling: t.metrics.bowling,
            captaincy: capMetric,
            allRound: t.metrics.allRound,
            depth: t.squadDepthRating
          }, t.color || '#1a73e8')}
          <button type="button" class="btn btn-outline btn-xs" style="margin-top:8px;width:100%;" onclick="exportRatingSquadCard('${t.teamId}')">Download Squad Card (PNG)</button>
        </div>
        <div class="metrics-grid">
        ${Object.entries({
          'XII Batting': t.metrics.batting,
          'XII Bowling': t.metrics.bowling,
          'Captaincy': capMetric,
          'All-Round': t.metrics.allRound,
          'Balance': t.metrics.balance,
          'Recent Form': t.metrics.formStars,
          'Backup Cover': t.metrics.backupCoverage,
          'Bench Quality': t.metrics.benchQuality,
          'Purse Value': t.metrics.value
        }).map(([k, v]) => `
          <div class="metric-tile">
            <div class="metric-tile-top"><span>${k}</span><strong class="mono">${v}</strong></div>
            <div class="bar-bg"><div class="bar-fg ${metricBarClass(v)}" style="width:${v}%"></div></div>
          </div>
        `).join('')}
        </div>
      </div>

      ${(t.strengths?.length || t.gaps?.length) ? `
        <div class="sg-grid">
          <div class="sg-box strengths">
            <div class="sg-title">Key Strengths</div>
            <ul>${(t.strengths || []).slice(0, 3).map(s => `<li>&bull; ${escapeHtml(s)}</li>`).join('')}</ul>
          </div>
          <div class="sg-box gaps">
            <div class="sg-title">Watchouts &amp; Gaps</div>
            <ul>${(t.gaps || []).slice(0, 3).map(g => `<li>&bull; ${escapeHtml(g)}</li>`).join('')}</ul>
          </div>
        </div>
      ` : ''}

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
            <span class="eval-report-title">Scouting Report &middot; #${displayRank} (${t[boardMeta.scoreKey]}/100, Grade ${t[boardMeta.gradeKey]})</span>
            <span class="eval-formula-pill mono">60% XII (${t.playing12Rating}) + 40% Squad (${t.squadDepthRating}) = ${t.overall}</span>
          </div>
          <div class="eval-report-body">
            <p class="eval-lead">${escapeHtml(rep.headline)}</p>
            <div class="eval-pillars-grid">
              <div class="eval-subblock">
                <div class="eval-subblock-head"><span>Batting Order</span><span class="mono">${t.metrics.batting}/100</span></div>
                <p>${escapeHtml(rep.batting)}</p>
              </div>
              <div class="eval-subblock">
                <div class="eval-subblock-head"><span>Bowling &amp; Phases</span><span class="mono">${t.metrics.bowling}/100</span></div>
                <p>${escapeHtml(rep.bowling)}</p>
              </div>
              ${rep.captaincy ? `
                <div class="eval-subblock">
                  <div class="eval-subblock-head"><span>Captaincy &amp; Leadership</span><span class="mono">${capMetric}/100</span></div>
                  <p>${escapeHtml(rep.captaincy)}</p>
                </div>
              ` : ''}
              <div class="eval-subblock">
                <div class="eval-subblock-head"><span>Squad Depth &amp; Value</span><span class="mono">${t.squadDepthRating}/100</span></div>
                <p>${escapeHtml(rep.depth)}</p>
              </div>
            </div>
            <div class="eval-takeaway"><strong>Verdict:</strong> ${escapeHtml(rep.takeaway)}</div>
          </div>
        </div>
      ` : (t.aiExplanation ? `
        <div class="eval-report-box">
          <div class="eval-report-head">
            <span class="eval-report-title">Scouting Report &middot; #${displayRank} (${t[boardMeta.scoreKey]}/100, Grade ${t[boardMeta.gradeKey]})</span>
          </div>
          <div class="eval-report-body"><p class="eval-lead">${escapeHtml(t.aiExplanation)}</p></div>
        </div>
      ` : '')}

      <div style="margin-top:16px;"><strong class="tiny muted">Batting Order (#1–#${t.bestXI.length}) &amp; Impact Players (${(t.impactSubs || []).length})</strong></div>
      <div class="xi-grid">
        ${t.bestXI.map((p, bi) => {
          const isCap = cap && cap.id === p.id;
          return `<span class="xi-chip ${isCap ? 'cap-chip' : ''}"><strong class="mono">#${bi + 1}</strong> ${escapeHtml(p.name)}${isCap ? ' (C)' : ''} &middot; ${p.role}${p.overseas ? ' OS' : ''} &middot; <strong class="mono">${p.ovr}</strong></span>`;
        }).join('')}
        ${(t.impactSubs && t.impactSubs.length ? t.impactSubs : (t.impactSub ? [t.impactSub] : [])).map(p => `<span class="xi-chip impact-chip">IMP ${escapeHtml(p.name)} &middot; ${p.role}${p.overseas ? ' OS' : ''} &middot; <strong class="mono">${p.ovr}</strong></span>`).join('')}
      </div>
      ${t.bowlingPlan ? `
        <div class="bowl-phase-summary">
          <span class="bowl-phase-tag"><strong>Powerplay (1–6):</strong> ${(t.bowlingPlan.powerplay || []).map(b => escapeHtml(b.name)).join(', ') || '—'}</span>
          <span class="bowl-phase-tag"><strong>Middle (7–15):</strong> ${(t.bowlingPlan.middle || []).map(b => escapeHtml(b.name)).join(', ') || '—'}</span>
          <span class="bowl-phase-tag"><strong>Death (16–20):</strong> ${(t.bowlingPlan.death || []).map(b => escapeHtml(b.name)).join(', ') || '—'}</span>
        </div>
      ` : ''}

      ${t.bench && t.bench.length ? `
        <div style="margin-top:12px;"><strong class="tiny muted">Bench Reserves (${t.bench.length})</strong></div>
        <div class="xi-grid">
          ${t.bench.map(p => `<span class="xi-chip">${escapeHtml(p.name)} &middot; ${p.role}${p.overseas ? ' OS' : ''} &middot; <strong class="mono">${p.ovr}</strong></span>`).join('')}
        </div>
      ` : ''}
      </div>
    </article>
  `;
  }).join('');
}


document.querySelectorAll('#ratingSortPills .filter-pill').forEach(btn => {
  btn.onclick = () => {
    activeRatingSort = btn.dataset.rsort || 'combined';
    renderRatings();
  };
});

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
          ${p.retainedBy ? `<span class="tag">Ex-${p.retainedBy}</span>` : ''}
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
  if (!confirm('Publish the final standings to all managers now? Once published, rankings are permanently locked and cannot be edited.')) return;
  socket.emit('host:publishRatings', {}, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast('Final standings published and permanently locked!', 'ok');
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
      ${t.xiLocked ? 'Locked' : 'Selecting'} &middot; ${t.id} (${escapeHtml(t.ownerName || 'Bot')})
    </span>
  `).join('');

  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  if (!myTeam || myTeam.squad.length === 0) {
    $('xiBuilderWrap').innerHTML = '<p class="muted">Waiting for franchise managers to lock in their Match Sheets...</p>';
    return;
  }

  $('xiTeamTitle').textContent = `${myTeam.name} (${myTeam.id}) — Match Sheet`;
  const reqXI = Math.min(11, myTeam.squad.length);
  const reqImp = Math.min(4, Math.max(0, myTeam.squad.length - reqXI));

  const xiSet = new Set(pickedXIOrder);
  if (pickedCaptainId !== null && !xiSet.has(pickedCaptainId)) {
    pickedCaptainId = null;
  }

  if (myTeam.xiLocked) {
    const capName = myTeam.captain?.name ? ` · Captain: ${myTeam.captain.name} (C)` : '';
    $('xiCounters').textContent = `Match Sheet locked in${capName}. Waiting for other managers...`;
    $('btnLockXI').disabled = true;
    $('btnLockXI').textContent = 'Match Sheet Locked In';
  } else {
    const chosenXI = pickedXIOrder.map(id => myTeam.squad.find(p => p.id === id)).filter(Boolean);
    const chosenImp = myTeam.squad.filter(p => pickedImpactIds.has(p.id));
    const ovInXI = chosenXI.filter(p => p.overseas).length;
    const capObj = chosenXI.find(p => p.id === pickedCaptainId);
    const capText = capObj ? `${capObj.name} (C)` : 'Not selected';
    $('xiCounters').textContent = `Starting XI: ${chosenXI.length}/${reqXI} · Impact: ${chosenImp.length}/${reqImp} · Overseas: ${ovInXI}/4 · Captain: ${capText}`;
    $('modePickXI').textContent = `1. Starting XI (${chosenXI.length}/${reqXI})`;
    $('modePickImpact').textContent = `2. Impact Players (${chosenImp.length}/${reqImp})`;
    $('modeOrderPlan').textContent = capObj ? `3. Captain (${capObj.name.split(' ').slice(-1)[0]}) & Order` : '3. Captain, Batting & Bowling';

    const ready = chosenXI.length === reqXI && chosenImp.length === reqImp && Boolean(capObj);
    $('btnLockXI').disabled = !ready;
    if (chosenXI.length < reqXI || chosenImp.length < reqImp) {
      $('btnLockXI').textContent = `Select ${reqXI - chosenXI.length} Starters & ${reqImp - chosenImp.length} Impact`;
    } else if (!capObj) {
      $('btnLockXI').textContent = 'Select a Captain (C) in Tab 3 to Lock In';
    } else {
      $('btnLockXI').textContent = `Lock In Match Sheet (Captain: ${capObj.name})`;
    }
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
    const isCap = myTeam.xiLocked
      ? (myTeam.captain?.id === p.id)
      : (pickedCaptainId === p.id);
    const cls = isXI ? 'selected' : isImp ? 'impact-selected' : '';
    const badge = isXI ? `#${xiIdx + 1}${isCap ? ' · (C)' : ' XI'}` : isImp ? 'Impact' : '+ Add';
    return `
      <div class="xi-pick-card ${cls}" data-pid="${p.id}">
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <div class="tiny muted">${p.role} · ${escapeHtml(p.country)}${p.overseas ? ' (OS)' : ''} · Cap ${p.captaincy || 60}</div>
        </div>
        <div style="text-align:right">
          <div class="mono"><strong>OVR ${p.ovr}</strong></div>
          <div class="tiny muted">${badge}</div>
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
            if (pickedCaptainId === pid) pickedCaptainId = null;
          } else {
            if (pickedImpactIds.has(pid)) pickedImpactIds.delete(pid);
            if (pickedXIOrder.length >= reqXI) {
              showToast(`Starting XI is full (${reqXI}/11). Switch to Tab 2 for Impact Players or Tab 3 for Captain & Order.`, 'info');
              return;
            }
            const curOv = myTeam.squad.filter(x => xiSet.has(x.id) && x.overseas).length;
            const indAvail = myTeam.squad.filter(x => !x.overseas).length;
            const maxOv = Math.max(4, reqXI - indAvail);
            if (player.overseas && curOv >= maxOv) {
              showToast('Maximum 4 Overseas players allowed in your Starting XI.', 'err');
              return;
            }
            pickedXIOrder.push(pid);
            if (pickedXIOrder.length === reqXI) {
              setXIPickMode('impact');
              showToast('Starting XI complete. Now select 4 Impact Players.', 'ok');
              return;
            }
          }
        } else if (xiPickMode === 'impact') {
          if (pickedImpactIds.has(pid)) {
            pickedImpactIds.delete(pid);
          } else {
            if (xiSet.has(pid)) {
              showToast('Already in Starting XI — remove from Tab 1 first.', 'err');
              return;
            }
            if (pickedImpactIds.size >= reqImp) {
              showToast(`Maximum ${reqImp} Impact Players allowed.`, 'err');
              return;
            }
            const ovInXI = myTeam.squad.filter(x => xiSet.has(x.id) && x.overseas).length;
            if (player.overseas && ovInXI >= 4) {
              showToast('IPL Rule: With 4 Overseas in Starting XI, all Impact Players must be Indian.', 'err');
              return;
            }
            pickedImpactIds.add(pid);
            if (pickedImpactIds.size === reqImp) {
              setXIPickMode('order');
              showToast('Now appoint your Captain (C), Batting Order, and Bowling Phases.', 'ok');
              return;
            }
          }
        }
        renderSelectXI();
      };
    });
  }

  // Render Tab 3: Captain (C), Batting Order (#1-#11) & Bowling Phases (PP / MID / DEATH)
  const batListEl = $('xiBattingOrderList');
  const bowlListEl = $('xiBowlingOrderList');
  if (batListEl && bowlListEl) {
    const activeXI = myTeam.xiLocked
      ? (myTeam.selectedXI || [])
      : pickedXIOrder.map(id => myTeam.squad.find(p => p.id === id)).filter(Boolean);
    const activeImp = myTeam.xiLocked
      ? (myTeam.selectedImpactSubs || [])
      : myTeam.squad.filter(p => pickedImpactIds.has(p.id));
    const currentCapId = myTeam.xiLocked ? myTeam.captain?.id : pickedCaptainId;

    if (activeXI.length === 0) {
      batListEl.innerHTML = '<p class="muted tiny">Pick your Starting XI in Tab 1 first.</p>';
    } else {
      batListEl.innerHTML = activeXI.map((p, idx) => {
        const isCap = currentCapId === p.id;
        return `
          <div class="xi-order-row">
            <div class="xi-order-left">
              <span class="bat-pos-badge">${getBatPosLabel(idx)}</span>
              <strong>${escapeHtml(p.name)}</strong>
              <span class="tiny muted">${p.role} &middot; Cap ${p.captaincy || 60}</span>
              ${isCap ? '<span class="cap-tag-inline">Captain</span>' : ''}
            </div>
            ${!myTeam.xiLocked ? `
              <div class="xi-order-btns">
                <button type="button" class="cap-pick-btn ${isCap ? 'active' : ''}" onclick="setCaptain(${p.id})" title="Appoint Captain (Leadership ${p.captaincy || 60})">C</button>
                <button type="button" class="btn btn-secondary btn-xs" onclick="moveBatOrder(${idx}, -1)" ${idx === 0 ? 'disabled' : ''}>&uarr;</button>
                <button type="button" class="btn btn-secondary btn-xs" onclick="moveBatOrder(${idx}, 1)" ${idx === activeXI.length - 1 ? 'disabled' : ''}>&darr;</button>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    const bowlCandidates = [...activeXI, ...activeImp].filter(p => p.role === 'BOWL' || p.role === 'AR');
    const displayBowl = bowlCandidates.length > 0 ? bowlCandidates : activeXI;
    if (displayBowl.length === 0) {
      bowlListEl.innerHTML = '<p class="muted tiny">Pick your Starting XI &amp; Impact Players first.</p>';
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
              <span class="tiny muted">${p.role} &middot; OVR ${p.ovr}</span>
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

window.setCaptain = (pid) => {
  pickedCaptainId = Number(pid);
  renderSelectXI();
};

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
  pickedCaptainId = null;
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

  // Auto-appoint highest captaincy-rated player in the Starting XI
  const bestCap = [...xiObjs].sort((a, b) => ((b.captaincy || 60) - (a.captaincy || 60)) || (b.ovr - a.ovr))[0];
  pickedCaptainId = bestCap ? bestCap.id : null;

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
  pickedCaptainId = null;
  pickedBowlingPlan = { powerplay: new Set(), middle: new Set(), death: new Set() };
  setXIPickMode('xi');
};

$('btnLockXI').onclick = () => {
  if (!pickedCaptainId) {
    setXIPickMode('order');
    showToast('Please appoint a Captain (C) in Tab 3 before locking in.', 'err');
    return;
  }
  socket.emit('team:submitXI', {
    xiIds: pickedXIOrder,
    impactSubIds: Array.from(pickedImpactIds),
    captainId: pickedCaptainId,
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
    showToast('Match Sheet, Captain, and Bowling Plan locked in.', 'ok');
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

function renderTradeDealPreview() {
  const box = $('tradeDealPreview');
  if (!box || !state) return;

  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;
  const targetId = $('tradeTargetTeam')?.value;
  const targetTeam = targetId ? state.teams[targetId] : null;

  if (!myTeam || !targetTeam) {
    box.innerHTML = '<div class="muted tiny">Claim a franchise and select a target team to preview the trade breakdown.</div>';
    return;
  }

  const reqPid = Number($('tradeRequestPlayer')?.value || 0);
  const offPid = Number($('tradeOfferPlayer')?.value || 0);
  const cash = Math.max(0, Math.round(Number($('tradeCashLakhs')?.value) || 0));

  const reqP = targetTeam.squad.find(p => p.id === reqPid) || null;
  const offP = offPid ? myTeam.squad.find(p => p.id === offPid) : null;

  const newMyPurse = myTeam.purseLakhs - cash;
  const newTargetPurse = targetTeam.purseLakhs + cash;
  const purseWarn = cash > myTeam.purseLakhs;

  box.innerHTML = `
    <div class="deal-preview-grid">
      <div class="deal-side">
        <div class="deal-side-head">
          <span>You Send</span>
          <span class="buy-team-tag" style="background:${myTeam.color};color:${myTeam.text}">${myTeam.id}</span>
        </div>
        ${offP ? `
          <div class="deal-player-name">${escapeHtml(offP.name)}</div>
          <div class="deal-player-meta">
            <span>${offP.role}${offP.overseas ? ' · OS' : ' · IND'}</span>
            <strong class="mono">OVR ${offP.ovr}</strong>
          </div>
        ` : `<div class="deal-player-name" style="color:var(--muted);">No Player (All-Cash)</div>`}
        ${cash > 0 ? `<span class="deal-cash-badge mono">+ ${fmtLakhs(cash)} Cash</span>` : ''}
      </div>

      <div class="deal-swap-arrow" aria-hidden="true">&#8644;</div>

      <div class="deal-side">
        <div class="deal-side-head">
          <span>You Receive</span>
          <span class="buy-team-tag" style="background:${targetTeam.color};color:${targetTeam.text}">${targetTeam.id}</span>
        </div>
        ${reqP ? `
          <div class="deal-player-name">${escapeHtml(reqP.name)}</div>
          <div class="deal-player-meta">
            <span>${reqP.role}${reqP.overseas ? ' · OS' : ' · IND'}</span>
            <strong class="mono">OVR ${reqP.ovr}</strong>
            <span class="mono">Bought ${fmtLakhs(reqP.soldPrice)}</span>
          </div>
        ` : `<div class="deal-player-name" style="color:var(--muted);">Select a player</div>`}
      </div>
    </div>
    <div class="deal-preview-foot">
      <span>${myTeam.id} Purse after deal: <strong class="mono ${purseWarn ? 'text-danger' : ''}">${fmtLakhs(Math.max(0, newMyPurse))}</strong>${purseWarn ? ' (Exceeds Purse!)' : ''}</span>
      <span>${targetTeam.id} Purse after deal: <strong class="mono">${fmtLakhs(newTargetPurse)}</strong></span>
    </div>
  `;
}

function renderTradeWindow() {
  if (!state) return;
  if ($('tradeWindowEyebrow')) $('tradeWindowEyebrow').textContent = 'Post-Auction Desk';
  if ($('tradeWindowTitle')) $('tradeWindowTitle').textContent = 'Post-Auction Trade Window';
  if ($('tradeWindowSub')) $('tradeWindowSub').textContent = 'Swap players, make all-cash bids from remaining purse, or bundle player + cash before locking Match Sheets.';
  if ($('tradeRulesNote')) $('tradeRulesNote').textContent = 'All deals validate the 18-player minimum, 25-player cap, 8-overseas limit, and available purse.';
  if ($('btnCloseTrades')) $('btnCloseTrades').textContent = 'Proceed to Match Sheet ›';

  const myTeamId = state.participants[SESSION_ID]?.teamId;
  const myTeam = myTeamId ? state.teams[myTeamId] : null;

  if (myTeam) {
    $('tradeMyPurseInfo').innerHTML = `
      <span class="buy-team-tag" style="background:${myTeam.color};color:${myTeam.text};margin-right:6px;">${myTeam.id}</span>
      <span class="trade-stat-pill accent mono">Purse ${fmtLakhs(myTeam.purseLakhs)}</span>
      <span class="trade-stat-pill mono">Squad ${myTeam.squad.length}/25</span>
      <span class="trade-stat-pill mono">OS ${myTeam.overseasCount}/8</span>
    `;
  } else {
    $('tradeMyPurseInfo').textContent = 'Spectator mode — viewing live franchise trades.';
  }

  // Quick Squad Inspector chips for every active franchise
  const qBar = $('tradeTeamQuickBar');
  if (qBar) {
    const activeTeams = Object.values(state.teams).filter(t => t.squad.length > 0);
    qBar.innerHTML = activeTeams.map(t => `
      <button type="button" class="trade-inspect-chip" onclick="inspectTeamById('${t.id}')" title="Inspect ${escapeHtml(t.name)} squad">
        ${renderFranchiseCrest(t.id, 'xs')}
        <span class="buy-team-tag" style="background:${t.color};color:${t.text}">${t.id}</span>
        <span class="mono">${fmtLakhs(t.purseLakhs)}</span>
      </button>
    `).join('');
  }

  // Populate Target Franchise dropdown
  const otherTeams = Object.values(state.teams).filter(t => t.id !== myTeamId && t.squad.length > 0);
  const targetSel = $('tradeTargetTeam');
  const prevTarget = targetSel.value;
  targetSel.innerHTML = otherTeams.map(t => `<option value="${t.id}" ${t.id === prevTarget ? 'selected' : ''}>${t.id} — ${t.name} (${t.squad.length} players, ${fmtLakhs(t.purseLakhs)})</option>`).join('');

  populateTradePlayers();

  // Filter Pills & Ledger Count
  const allTrades = (state.trades || []).slice().reverse();
  if ($('tradeLedgerCount')) {
    const doneCnt = allTrades.filter(tr => tr.status === 'ACCEPTED').length;
    $('tradeLedgerCount').textContent = `${allTrades.length} Deal${allTrades.length === 1 ? '' : 's'} · ${doneCnt} Done`;
  }
  const mLedgerBtn = document.querySelector('#mobileTradeSeg [data-mtrade="ledger"]');
  if (mLedgerBtn) {
    const pendCnt = allTrades.filter(tr => tr.status === 'PENDING').length;
    mLedgerBtn.textContent = pendCnt > 0 ? `Trade Ledger (${pendCnt} Pending)` : `Trade Ledger (${allTrades.length})`;
  }
  document.querySelectorAll('#tradeFilterPills .filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tfilter === activeTradeFilter);
  });

  const filteredTrades = allTrades.filter(tr => {
    if (activeTradeFilter === 'PENDING') return tr.status === 'PENDING';
    if (activeTradeFilter === 'ACCEPTED') return tr.status === 'ACCEPTED';
    return true;
  });

  const feed = $('tradeFeedList');
  if (filteredTrades.length === 0) {
    feed.innerHTML = `
      <div class="empty-state-box">
        <strong>${activeTradeFilter === 'ALL' ? 'No trade proposals yet' : `No ${activeTradeFilter.toLowerCase()} trades`}</strong>
        <p class="muted tiny">Build a player swap or all-cash offer on the left to negotiate with another franchise.</p>
      </div>
    `;
  } else {
    feed.innerHTML = filteredTrades.map(tr => {
      const isIncoming = tr.status === 'PENDING' && tr.toTeam === myTeamId;
      const isOutgoing = tr.status === 'PENDING' && tr.fromTeam === myTeamId;
      const fromT = state.teams[tr.fromTeam];
      const toT = state.teams[tr.toTeam];
      const fromStyle = fromT ? `background:${fromT.color};color:${fromT.text}` : '';
      const toStyle = toT ? `background:${toT.color};color:${toT.text}` : '';
      const offerHtml = tr.offerPlayerName
        ? `<strong>${escapeHtml(tr.offerPlayerName)}</strong>${tr.cashLakhs > 0 ? `<div class="tiny mono gold" style="margin-top:2px;">+ ${fmtLakhs(tr.cashLakhs)} Cash</div>` : ''}`
        : `<strong class="mono gold">${fmtLakhs(tr.cashLakhs)}</strong><div class="tiny muted">All-Cash Offer</div>`;
      const stLower = tr.status.toLowerCase();
      return `
        <div class="trade-item ${stLower}">
          <div class="trade-item-top">
            <span class="trade-teams-pair">
              <span class="buy-team-tag" style="${fromStyle}">${tr.fromTeam}</span>
              <span class="muted">&#8644;</span>
              <span class="buy-team-tag" style="${toStyle}">${tr.toTeam}</span>
              ${tr.createdAt ? `<span class="tiny muted mono">${escapeHtml(tr.createdAt)}</span>` : ''}
            </span>
            <span class="trade-status-badge ${stLower}">${tr.status}</span>
          </div>
          <div class="trade-legs-grid">
            <div class="trade-leg-box">
              <span class="trade-leg-lbl">${tr.fromTeam} Sends</span>
              ${offerHtml}
            </div>
            <div class="muted" style="text-align:center;font-weight:700;">&rarr;</div>
            <div class="trade-leg-box">
              <span class="trade-leg-lbl">${tr.toTeam} Sends</span>
              <strong>${escapeHtml(tr.requestPlayerName || 'Player')}</strong>
            </div>
          </div>
          ${isIncoming ? `
            <div class="trade-item-actions">
              <button class="btn btn-primary btn-xs" onclick="respondTrade('${tr.id}', true)">Accept Trade</button>
              <button class="btn btn-danger btn-xs" onclick="respondTrade('${tr.id}', false)">Decline</button>
            </div>
          ` : ''}
          ${isOutgoing ? `
            <div class="trade-item-actions">
              <button class="btn btn-secondary btn-xs" onclick="respondTrade('${tr.id}', false)">Cancel Offer</button>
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
    ? targetTeam.squad.map(p => `<option value="${p.id}" ${String(p.id) === prevReq ? 'selected' : ''}>${escapeHtml(p.name)} (${p.role}${p.overseas ? ' · OS' : ''} · OVR ${p.ovr} · ${fmtLakhs(p.soldPrice)})</option>`).join('')
    : '<option value="">No players</option>';

  const offSel = $('tradeOfferPlayer');
  const prevOff = offSel.value;
  offSel.innerHTML = '<option value="">None (All-Cash Trade using remaining purse)</option>' +
    (myTeam ? myTeam.squad.map(p => `<option value="${p.id}" ${String(p.id) === prevOff ? 'selected' : ''}>${escapeHtml(p.name)} (${p.role}${p.overseas ? ' · OS' : ''} · OVR ${p.ovr})</option>`).join('') : '');

  renderTradeDealPreview();
}

$('tradeTargetTeam').onchange = populateTradePlayers;
$('tradeRequestPlayer').onchange = renderTradeDealPreview;
$('tradeOfferPlayer').onchange = renderTradeDealPreview;
$('tradeCashLakhs').oninput = renderTradeDealPreview;

document.querySelectorAll('.cash-chip').forEach(btn => {
  btn.onclick = () => {
    const add = Number(btn.dataset.addCash) || 0;
    const input = $('tradeCashLakhs');
    if (!input) return;
    if (add === 0) input.value = '0';
    else input.value = String((Number(input.value) || 0) + add);
    renderTradeDealPreview();
  };
});

document.querySelectorAll('#tradeFilterPills .filter-pill').forEach(btn => {
  btn.onclick = () => {
    activeTradeFilter = btn.dataset.tfilter || 'ALL';
    renderTradeWindow();
  };
});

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
    renderTradeDealPreview();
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

// Mobile Final Standings Accordion Expand/Collapse
window.toggleRankCardExpand = (btn) => {
  const card = btn?.closest('.rank-card');
  if (!card) return;
  const expanded = card.classList.toggle('mobile-expanded');
  btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  const chev = btn.querySelector('.rank-expand-chev');
  if (chev) chev.innerHTML = expanded ? '&#9652;' : '&#9662;';
};


// Host Final Rankings Reorder & Reset (locked permanently after publish)
window.hostMoveRank = (teamId, direction, category = 'combined') => {
  if (state?.ratingsPublished) {
    return showToast('Final standings are published and permanently locked.', 'err');
  }
  socket.emit('host:reorderRankings', { teamId, direction, category }, (res) => {
    if (!res?.ok && res?.error) showToast(res.error, 'err');
  });
};

$('btnResetAIRankings')?.addEventListener('click', () => {
  if (state?.ratingsPublished) {
    return showToast('Final standings are published and permanently locked.', 'err');
  }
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
        <div class="empty-state-box" style="grid-column:1 / -1;">
          <strong>No past games yet</strong>
          <p class="muted tiny">Host or join a room to start building your manager history.</p>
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
$('btnToggleVisibility')?.addEventListener('click', () => {
  if (!state) return;
  const nextPub = !(state.settings.isPublic !== false);
  socket.emit('host:setVisibility', { isPublic: nextPub }, (res) => {
    if (!res?.ok && res?.error) return showToast(res.error, 'err');
    showToast(res.isPublic ? 'Room is now PUBLIC on the Home Page!' : 'Room is now PRIVATE (invite code only).', 'ok');
  });
});

async function loadPublicRooms() {
  const box = $('publicRoomsList');
  if (!box) return;
  try {
    const r = await fetch('/api/public-rooms');
    const d = await r.json();
    const list = d?.rooms || [];
    if (list.length === 0) {
      box.innerHTML = `
        <div class="empty-state-box" style="grid-column:1 / -1;">
          <strong>No live public rooms right now</strong>
          <p class="muted tiny">Create a Public room above and other players will see it here instantly, or launch a 1-Click Live Demo vs 9 AI Bots.</p>
        </div>
      `;
      return;
    }
    box.innerHTML = list.map(rm => {
      const isLive = rm.status === 'LIVE';
      const statusCls = isLive ? 'live' : (rm.status === 'LOBBY' ? 'open' : 'paused');
      const statusLbl = isLive ? 'LIVE BIDDING' : (rm.status === 'LOBBY' ? 'OPEN LOBBY' : 'PAUSED');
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
            <span class="prc-players mono">${rm.onlineHumans} online · ${rm.claimedTeams}/10 claimed</span>
            <button type="button" class="btn btn-primary btn-xs" onclick="joinPublicRoom('${rm.code}')">Join Room &rsaquo;</button>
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

    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    sheet.querySelectorAll('[data-theme-pick]').forEach(b => {
      const on = b.dataset.themePick === theme;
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
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    if (b.dataset.themePick !== current) $('btnTheme').onclick({ revealFrom: b.getBoundingClientRect() });
  }));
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
