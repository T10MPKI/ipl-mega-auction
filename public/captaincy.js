// Captaincy model shared by the server (require) and the browser (window.IPLCaptaincy).
// The armband adds or removes Playing XII points, so the server's standings and the
// match sheet's live preview always agree.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.IPLCaptaincy = api;
})(typeof self !== 'undefined' ? self : this, function () {
  // Centred so an ordinary armband adds about +2 and a poor one costs about -2;
  // the best and worst pair in one XI are usually 5-7 XII points apart.
  const LEAD_PIVOT = 80;          // leadership rating that adds nothing
  const LEAD_STEP = 6;            // every 6 leadership points above or below the pivot = 1 XII point
  const VICE_PIVOT = 78;
  const VICE_STEP = 12;
  const GROUP_MIN = 88;           // other senior leaders in the XI
  const GROUP_EACH = 0.25;
  const GROUP_MAX = 0.75;
  const FORM = { HOT: 0.4, RISING: 0.15, STEADY: 0 };
  const ROLE = { AR: 0.4, WK: 0.3, BAT: 0.1, BOWL: 0 };
  const PLACE_FLOOR = 80;         // a captain below OVR 80 has to justify his spot
  const NO_CAPTAIN = -4;
  const MIN_TOTAL = -4;
  const MAX_TOTAL = 5;

  const r1 = (n) => Math.round(n * 10) / 10;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const idOf = (p) => Number(p && (p.id ?? p));
  const lead = (p) => (p ? (Number(p.captaincy) || 60) : 0);

  function tierOf(l) {
    return l >= 90 ? 'Elite' : l >= 80 ? 'Proven' : l >= 68 ? 'Capable' : 'Untested';
  }

  function captainParts(p) {
    return {
      leadership: r1((lead(p) - LEAD_PIVOT) / LEAD_STEP),
      form: FORM[p.form] || 0,
      role: ROLE[p.role] || 0,
      place: p.ovr < PLACE_FLOOR ? -r1(Math.min(1.5, (PLACE_FLOOR - p.ovr) * 0.12)) : 0
    };
  }

  function viceParts(p) {
    return p ? r1(clamp((lead(p) - VICE_PIVOT) / VICE_STEP, -0.6, 1)) : 0;
  }

  // xi: players in the starting XI. capId / vcId: chosen captain and vice-captain.
  function evaluate(xi, capId, vcId) {
    const list = xi || [];
    const cap = list.find(p => idOf(p) === Number(capId)) || null;
    const vc = list.find(p => idOf(p) === Number(vcId) && idOf(p) !== Number(capId)) || null;
    const parts = cap ? captainParts(cap) : null;
    const capPts = cap ? r1(parts.leadership + parts.form + parts.role + parts.place) : NO_CAPTAIN;
    const vcPts = viceParts(vc);
    const group = list.filter(p => idOf(p) !== idOf(cap) && idOf(p) !== idOf(vc) && lead(p) >= GROUP_MIN);
    const groupPts = r1(Math.min(GROUP_MAX, group.length * GROUP_EACH));
    return {
      captain: cap, vice: vc, parts, capPts, vcPts, groupPts,
      group: group.map(p => p.name),
      total: r1(clamp(capPts + vcPts + groupPts, MIN_TOTAL, MAX_TOTAL)),
      tier: cap ? tierOf(lead(cap)) : 'None'
    };
  }

  // The best captain and vice-captain pair available in this XI.
  function best(xi) {
    const list = xi || [];
    let top = null;
    for (const c of list) {
      for (const v of list) {
        if (idOf(v) === idOf(c)) continue;
        const e = evaluate(list, idOf(c), idOf(v));
        if (!top || e.total > top.total) top = e;
      }
    }
    if (!top && list[0]) top = evaluate(list, idOf(list[0]), null);
    return top;
  }

  const slim = (p) => p ? {
    id: idOf(p), name: p.name, role: p.role, ovr: p.ovr, form: p.form || 'STEADY',
    lead: lead(p), label: p.captaincyLabel || '', overseas: Boolean(p.overseas)
  } : null;

  // Chosen pair, the ideal pair and how many XII points the choice leaves on the table.
  function review(xi, capId, vcId) {
    const chosen = evaluate(xi, capId, vcId);
    const opt = best(xi);
    const missed = opt ? r1(Math.max(0, opt.total - chosen.total)) : 0;
    return {
      captain: slim(chosen.captain), vice: slim(chosen.vice),
      parts: chosen.parts, capPts: chosen.capPts, vcPts: chosen.vcPts,
      groupPts: chosen.groupPts, group: chosen.group, total: chosen.total, tier: chosen.tier,
      best: opt ? { captain: slim(opt.captain), vice: slim(opt.vice), total: opt.total } : null,
      missed
    };
  }

  return {
    evaluate, best, review, tierOf, lead, captainParts, viceParts,
    constants: { LEAD_PIVOT, LEAD_STEP, VICE_PIVOT, VICE_STEP, GROUP_MIN, GROUP_EACH, GROUP_MAX, FORM, ROLE, PLACE_FLOOR, NO_CAPTAIN, MIN_TOTAL, MAX_TOTAL }
  };
});
