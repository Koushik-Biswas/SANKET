import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { connect, db, storeMode } from './store.js';
import { corridors, villages, shelters, nodes, sources } from './seed.js';
import { SCENARIOS, assess, edgeStates, routeFrom, allocate, draftMessages, capXml } from './engine.js';

const app = express();
app.use(cors());
// Lazy DB connect (works for both long-running server and serverless)
let ready;
app.use((req, res, next) => { ready ??= connect(process.env.MONGO_URI); ready.then(() => next(), next); });
app.use(express.json({ limit: '1mb' }));

// Role-based access (prototype): role sent in x-role header.
const ROLES = ['viewer', 'volunteer', 'operator', 'approver', 'admin'];
const roleOf = (req) => (ROLES.includes(req.get('x-role')) ? req.get('x-role') : 'viewer');
const need = (...allowed) => (req, res, next) => (allowed.includes(roleOf(req)) ? next() : res.status(403).json({ error: `Role '${roleOf(req)}' not permitted` }));
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Simulated feed freshness state (operators can mark feeds stale to test degraded mode)
const feedState = Object.fromEntries(sources.map((s) => [s.id, { stale: false }]));
const manualClosures = new Set();
const staleCount = () => Object.values(feedState).filter((f) => f.stale).length;
const scnOf = (q) => (SCENARIOS[q.scenario] ? q.scenario : 'heavy');
const hourOf = (q) => Math.max(0, Math.min(24, parseInt(q.hour ?? '8', 10) || 0));

const api = express.Router();
api.get('/health', (req, res) => res.json({ ok: true, store: storeMode(), time: new Date().toISOString(), synthetic: true }));
api.get('/meta', (req, res) => res.json({ corridors, villages, shelters, nodes, scenarios: Object.fromEntries(Object.entries(SCENARIOS).map(([k, v]) => [k, v.label])), roles: ROLES }));

api.get('/sources', (req, res) => {
  const now = Date.now();
  res.json(sources.map((s) => ({ ...s, stale: feedState[s.id].stale, lastUpdate: new Date(now - (feedState[s.id].stale ? 6 * 3600e3 : s.latencyMin * 60e3 * 0.5)).toISOString(), quality: feedState[s.id].stale ? 'STALE' : 'OK' })));
});
api.post('/sources/:id/toggle', need('operator', 'admin'), wrap(async (req, res) => {
  const f = feedState[req.params.id]; if (!f) return res.status(404).json({ error: 'Unknown source' });
  f.stale = !f.stale; await db.audit({ action: 'feed-toggle', actor: roleOf(req), role: roleOf(req), detail: `${req.params.id} -> ${f.stale ? 'stale' : 'fresh'}` });
  res.json({ id: req.params.id, stale: f.stale });
}));

api.get('/assessment', (req, res) => {
  const a = assess(scnOf(req.query), hourOf(req.query), staleCount());
  res.json({ ...a, edges: edgeStates(a, [...manualClosures]), allocation: allocate(a, [...manualClosures]) });
});

api.get('/route/:villageId', (req, res) => {
  const a = assess(scnOf(req.query), hourOf(req.query), staleCount());
  const r = routeFrom(req.params.villageId, a, [...manualClosures]);
  if (r.error) return res.status(404).json(r);
  res.json({ ...r, generatedAt: new Date().toISOString(), note: 'Synthetic route. Follow local officials.' });
});

api.post('/closures/:edgeId', need('operator', 'admin'), wrap(async (req, res) => {
  const id = req.params.edgeId; manualClosures.has(id) ? manualClosures.delete(id) : manualClosures.add(id);
  await db.audit({ action: 'road-closure', actor: roleOf(req), role: roleOf(req), detail: `${id} ${manualClosures.has(id) ? 'closed' : 'reopened'}` });
  res.json({ closures: [...manualClosures] });
}));

// Generate drafts for every village at Watch or above (duplicate-alert protection)
api.post('/alerts/generate', need('operator', 'approver', 'admin'), wrap(async (req, res) => {
  const scn = scnOf(req.body || {}), hour = hourOf(req.body || {});
  const a = assess(scn, hour, staleCount());
  if (a.mode === 'restricted') return res.status(409).json({ error: 'Restricted mode: data too stale to support a live claim. No drafts generated.' });
  const created = [];
  for (const v of a.villages.filter((x) => x.tier !== 'Normal')) {
    if (await db.findOpenAlert(v.id, v.tier)) continue;
    const r = routeFrom(v.id, a, [...manualClosures]);
    const shelter = r.shelter?.name || null;
    const alert = { id: uid(), villageId: v.id, village: v.name, corridor: v.corridor, tier: v.tier, probability: v.probability, risk: v.risk,
      confidence: a.confidence, shelter, scenario: scn, hour, status: v.tier === 'Watch' ? 'internal' : 'draft', messages: draftMessages(v.tier, v.name, shelter), createdAt: new Date() };
    created.push(await db.addAlert(alert));
  }
  await db.audit({ action: 'alerts-generated', actor: roleOf(req), role: roleOf(req), detail: `${created.length} drafts | ${scn} h${hour}` });
  res.json({ created: created.length, alerts: created });
}));
api.get('/alerts', wrap(async (req, res) => res.json(await db.listAlerts())));
api.post('/alerts/:id/review', need('approver', 'admin'), wrap(async (req, res) => {
  const { decision, note } = req.body || {};
  if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'decision must be approved|rejected' });
  const al = await db.getAlert(req.params.id); if (!al) return res.status(404).json({ error: 'Not found' });
  if (al.status !== 'draft') return res.status(409).json({ error: `Alert already ${al.status}` });
  const upd = await db.updateAlert(req.params.id, { status: decision, reviewer: roleOf(req), note: note || '' });
  await db.audit({ action: `alert-${decision}`, actor: roleOf(req), role: roleOf(req), detail: `${al.tier} ${al.village}${note ? ' | ' + note : ''}` });
  res.json(upd);
}));
api.get('/alerts/:id/cap', wrap(async (req, res) => {
  const al = await db.getAlert(req.params.id); if (!al) return res.status(404).json({ error: 'Not found' });
  res.type('application/xml').send(capXml(al));
}));

api.get('/reports', wrap(async (req, res) => res.json(await db.listReports())));
api.post('/reports', need('volunteer', 'operator', 'admin'), wrap(async (req, res) => {
  const { type, description, village, consent, volunteer } = req.body || {};
  if (!type || !description) return res.status(400).json({ error: 'type and description required' });
  const v = villages.find((x) => x.id === village);
  const r = await db.addReport({ id: uid(), type, description: String(description).slice(0, 500), village: v?.name || 'Unspecified', x: v?.x, y: v?.y,
    volunteer: volunteer || 'Volunteer', consent: !!consent, status: 'unverified', at: new Date() });
  await db.audit({ action: 'field-report', actor: roleOf(req), role: roleOf(req), detail: `${type} @ ${r.village}` });
  res.status(201).json(r);
}));
api.post('/reports/:id/verify', need('operator', 'admin'), wrap(async (req, res) => {
  const r = await db.updateReport(req.params.id, { status: 'verified' }); if (!r) return res.status(404).json({ error: 'Not found' });
  await db.audit({ action: 'report-verified', actor: roleOf(req), role: roleOf(req), detail: r.village }); res.json(r);
}));
api.get('/audit', wrap(async (req, res) => res.json(await db.listAudit())));

app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Serve built client in production
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Internal error' }); });

export default app;
