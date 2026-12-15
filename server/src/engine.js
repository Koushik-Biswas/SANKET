// SANKET scenario engine: synthetic rainfall -> SCS-CN runoff -> linear-reservoir routing ->
// river stage index -> village risk fusion -> alert tier -> risk-weighted routing.
// Every output is labelled synthetic; this is NOT a calibrated forecast model.
import { corridors, villages, shelters, nodes, edges } from './seed.js';

export const SCENARIOS = {
  normal: { label: 'Normal monsoon', peak: 12, spread: 4, glof: false },
  heavy: { label: 'Heavy rainfall', peak: 52, spread: 2.6, glof: false },
  extreme: { label: 'Extreme cloudburst', peak: 85, spread: 2.0, glof: false },
  glof: { label: 'Upstream surge (GLOF / release)', peak: 8, spread: 4, glof: true },
};
const HOURS = 25;

function rainSeries(scn, corridor) {
  const s = SCENARIOS[scn] || SCENARIOS.heavy;
  const shift = corridor === 'B' ? 1.5 : 0;
  const scale = corridor === 'B' ? 0.85 : 1;
  return Array.from({ length: HOURS }, (_, h) => {
    const g = Math.exp(-((h - 6 - shift) ** 2) / (2 * s.spread ** 2));
    const noise = (Math.sin(h * 2.3 + (corridor === 'B' ? 1 : 0)) + 1) * 0.6;
    return +Math.max(0, s.peak * scale * g + noise).toFixed(1);
  });
}

// SCS Curve Number: cumulative runoff (mm), incremental per hour
function scsRunoff(rain, cn) {
  const S = 25400 / cn - 254, Ia = 0.2 * S;
  let P = 0, prevQ = 0;
  return rain.map((r) => {
    P += r;
    const Q = P > Ia ? (P - Ia) ** 2 / (P - Ia + S) : 0;
    const inc = Q - prevQ; prevQ = Q; return inc;
  });
}

function route(runoff, lag, glof, corridor) {
  const k = 1 / lag; let store = 0;
  return runoff.map((q, h) => {
    store += q; const out = store * k; store -= out;
    let stage = 0.4 + out * 0.09;
    if (glof && corridor === 'B' && h >= 5) stage += 1.6 * Math.exp(-((h - 9) ** 2) / 10);
    return +stage.toFixed(2);
  });
}

export function corridorSeries(scn) {
  const out = {};
  for (const c of corridors) {
    const rain = rainSeries(scn, c.id);
    const runoff = scsRunoff(rain, c.cn);
    const stage = route(runoff, c.lag, SCENARIOS[scn]?.glof, c.id);
    out[c.id] = { rain, runoff: runoff.map((v) => +v.toFixed(2)), stage };
  }
  return out;
}

const logistic = (x) => 1 / (1 + Math.exp(-x));
const maxPop = Math.max(...villages.map((v) => v.pop));

export function tierOf(risk, prevTier) {
  // hysteresis: need to drop 0.05 below a threshold to downgrade
  const up = { Watch: 0.22, Warning: 0.42, Evacuate: 0.62 };
  const order = ['Normal', 'Watch', 'Warning', 'Evacuate'];
  let t = 'Normal';
  for (const k of ['Watch', 'Warning', 'Evacuate']) if (risk >= up[k]) t = k;
  if (prevTier && order.indexOf(prevTier) > order.indexOf(t)) {
    const thr = up[prevTier]; if (risk >= thr - 0.05) t = prevTier;
  }
  return t;
}

export function assess(scn, hour, staleSources = 0) {
  const series = corridorSeries(scn);
  const h = Math.max(0, Math.min(HOURS - 1, hour));
  const confidence = staleSources >= 3 ? 'LOW' : staleSources >= 1 ? 'MEDIUM' : 'HIGH';
  const mode = staleSources >= 4 ? 'restricted' : staleSources >= 1 ? 'degraded' : 'full fusion';
  const vs = villages.map((v) => {
    const s = series[v.corridor];
    const rain3 = s.rain.slice(Math.max(0, h - 2), h + 1).reduce((a, b) => a + b, 0);
    const stage = s.stage[h];
    const pFlood = logistic((stage - 1.0) * 5) * v.floodplain;
    const pSlide = logistic((rain3 - 90) / 18) * v.slope;
    const probability = Math.min(0.99, 1 - (1 - pFlood) * (1 - pSlide));
    const impact = 0.55 + 0.45 * ((v.pop / maxPop) * 0.7 + Math.min(1, v.schools / 4) * 0.3);
    const risk = +(probability * impact).toFixed(3);
    let prev = null;
    if (h > 0) { prev = tierOf(villageRiskAt(v, series, h - 1)); }
    return { ...v, probability: +probability.toFixed(3), impact: +impact.toFixed(2), risk, tier: tierOf(risk, prev),
      hazard: pFlood >= pSlide ? 'flood' : 'landslide', depthEstM: +(Math.max(0, stage - 1.1) * v.floodplain * 1.4).toFixed(2), confidence };
  });
  return { scenario: scn, scenarioLabel: SCENARIOS[scn]?.label, hour: h, hours: HOURS, mode, confidence, series, villages: vs, synthetic: true };
}

function villageRiskAt(v, series, h) {
  const s = series[v.corridor];
  const rain3 = s.rain.slice(Math.max(0, h - 2), h + 1).reduce((a, b) => a + b, 0);
  const pF = logistic((s.stage[h] - 1.0) * 5) * v.floodplain;
  const pS = logistic((rain3 - 90) / 18) * v.slope;
  const p = 1 - (1 - pF) * (1 - pS);
  const impact = 0.55 + 0.45 * ((v.pop / maxPop) * 0.7 + Math.min(1, v.schools / 4) * 0.3);
  return p * impact;
}

const dist = (a, b) => Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);

export function edgeStates(assessment, manualClosures = []) {
  const byNode = {}; assessment.villages.forEach((v) => (byNode[v.node] = v));
  const stA = assessment.series.A.stage[assessment.hour], stB = assessment.series.B.stage[assessment.hour];
  return edges.map(([id, a, b, label, crossing]) => {
    const ra = byNode[a]?.risk || 0, rb = byNode[b]?.risk || 0;
    const hazard = Math.max(ra, rb);
    const stage = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'].includes(a) ? stA : stB;
    let status = 'open', reason = '';
    if (manualClosures.includes(id)) { status = 'closed'; reason = 'Confirmed closure (manual)'; }
    else if (crossing && stage > 1.55) { status = 'closed'; reason = 'River crossing above safety threshold'; }
    else if (hazard > 0.55) { status = 'hazard'; reason = 'High exposure segment'; }
    const km = dist(a, b) / 20;
    const cost = status === 'closed' ? Infinity : km * (1 + hazard * 4 + (status === 'hazard' ? 3 : 0));
    return { id, from: a, to: b, label, crossing, status, reason, km: +km.toFixed(1), cost, hazard: +hazard.toFixed(2) };
  });
}

export function routeFrom(villageId, assessment, manualClosures = [], load = {}) {
  const v = villages.find((x) => x.id === villageId);
  if (!v) return { error: 'Unknown village' };
  const es = edgeStates(assessment, manualClosures);
  const adj = {}; Object.keys(nodes).forEach((n) => (adj[n] = []));
  es.forEach((e) => { if (e.cost !== Infinity) { adj[e.from].push([e.to, e.cost, e]); adj[e.to].push([e.from, e.cost, e]); } });
  // Dijkstra
  const d = {}, prev = {}, seen = new Set();
  Object.keys(nodes).forEach((n) => (d[n] = Infinity)); d[v.node] = 0;
  while (true) {
    let u = null; for (const n in d) if (!seen.has(n) && (u === null || d[n] < d[u])) u = n;
    if (u === null || d[u] === Infinity) break; seen.add(u);
    for (const [w, c, e] of adj[u]) if (d[u] + c < d[w]) { d[w] = d[u] + c; prev[w] = [u, e]; }
  }
  const candidates = shelters
    .map((s) => ({ ...s, cost: d[s.node], remaining: s.capacity - (load[s.id] || 0) }))
    .filter((s) => s.cost !== Infinity && s.remaining >= v.pop * 0.3)
    .sort((a, b) => a.cost - b.cost);
  if (!candidates.length) return { village: v.name, safeRouteAvailable: false, message: 'No safe route available to a shelter with capacity. Escalate to control room.', edges: es };
  const best = candidates[0]; const path = []; const used = []; let cur = best.node;
  while (cur !== v.node) { path.unshift(cur); const [p, e] = prev[cur]; used.unshift(e); cur = p; }
  path.unshift(v.node);
  return { village: v.name, safeRouteAvailable: true, shelter: best, path, segments: used.map((e) => ({ id: e.id, label: e.label, km: e.km, status: e.status })),
    totalKm: +used.reduce((a, e) => a + e.km, 0).toFixed(1), alternatives: candidates.slice(1, 3).map((c) => c.name), edges: es };
}

// Greedy capacity-aware allocation (stand-in for min-cost flow / OR-Tools)
export function allocate(assessment, manualClosures = []) {
  const load = {}; const plan = [];
  [...assessment.villages].filter((v) => v.tier === 'Warning' || v.tier === 'Evacuate').sort((a, b) => b.risk - a.risk).forEach((v) => {
    const r = routeFrom(v.id, assessment, manualClosures, load);
    const demand = Math.round(v.pop * 0.3);
    if (r.safeRouteAvailable) load[r.shelter.id] = (load[r.shelter.id] || 0) + demand;
    plan.push({ village: v.name, demand, shelter: r.shelter?.name || null, km: r.totalKm || null, ok: r.safeRouteAvailable });
  });
  return { plan, load };
}

const TEMPLATES = {
  en: (t, v, s) => `[${t.toUpperCase()} - DRAFT] ${v}: ${t === 'Evacuate' ? 'Move now to' : t === 'Warning' ? 'Prepare to move to' : 'Stay alert. Nearest shelter:'} ${s}. Follow official instructions.`,
  bn: (t, v, s) => `[খসড়া সতর্কতা] ${v}: বন্যা/ভূমিধসের ঝুঁকি। নিকটতম আশ্রয়: ${s}। সরকারি নির্দেশ মেনে চলুন।`,
  hi: (t, v, s) => `[मसौदा चेतावनी] ${v}: बाढ़/भूस्खलन का खतरा। निकटतम आश्रय: ${s}। आधिकारिक निर्देशों का पालन करें।`,
  ne: (t, v, s) => `[मस्यौदा चेतावनी] ${v}: बाढी/पहिरोको जोखिम। नजिकको आश्रय: ${s}। आधिकारिक निर्देशन पालना गर्नुहोस्।`,
};

export function draftMessages(tier, village, shelter) {
  const o = {}; for (const k in TEMPLATES) o[k] = TEMPLATES[k](tier, village, shelter || 'see officials'); return o;
}

export function capXml(alert) {
  const sev = { Watch: 'Moderate', Warning: 'Severe', Evacuate: 'Extreme' }[alert.tier] || 'Minor';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>SANKET-${alert.id}</identifier>
  <sender>sanket-prototype@example.invalid</sender>
  <sent>${new Date(alert.createdAt).toISOString()}</sent>
  <status>Exercise</status>
  <msgType>Alert</msgType>
  <scope>Restricted</scope>
  <note>Prototype draft. Not an official warning. Synthetic data.</note>
  <info>
    <language>en-IN</language>
    <category>Met</category>
    <event>Flash flood / landslide ${esc(alert.tier)}</event>
    <urgency>${alert.tier === 'Evacuate' ? 'Immediate' : 'Expected'}</urgency>
    <severity>${sev}</severity>
    <certainty>${alert.probability > 0.6 ? 'Likely' : 'Possible'}</certainty>
    <headline>${esc(alert.messages.en)}</headline>
    <area><areaDesc>${esc(alert.village)}</areaDesc></area>
  </info>
</alert>`;
}
