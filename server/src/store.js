// Persistence: MongoDB via Mongoose when MONGO_URI is set; in-memory otherwise (demo mode).
import mongoose from 'mongoose';

const opts = { versionKey: false, timestamps: true };
const Alert = mongoose.model('Alert', new mongoose.Schema({
  id: { type: String, unique: true }, villageId: String, village: String, corridor: String, tier: String,
  probability: Number, risk: Number, confidence: String, shelter: String, scenario: String, hour: Number,
  status: { type: String, default: 'draft' }, messages: Object, reviewer: String, note: String, createdAt: Date,
}, opts));
const Audit = mongoose.model('Audit', new mongoose.Schema({ action: String, actor: String, role: String, detail: String, at: Date }, opts));
const Report = mongoose.model('Report', new mongoose.Schema({
  id: String, type: String, description: String, x: Number, y: Number, village: String, volunteer: String,
  consent: Boolean, status: { type: String, default: 'unverified' }, at: Date,
}, opts));

let useMongo = false;
const mem = { alerts: [], audit: [], reports: [] };

export async function connect(uri) {
  if (!uri) { console.log('[store] No MONGO_URI - using in-memory demo store'); return; }
  try { await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000 }); useMongo = true; console.log('[store] MongoDB connected'); }
  catch (e) { console.warn('[store] MongoDB unavailable, falling back to memory:', e.message); }
}
export const storeMode = () => (useMongo ? 'mongodb' : 'memory');
const clean = (d) => { if (!d) return d; const o = d.toObject ? d.toObject() : d; delete o._id; return o; };

export const db = {
  async listAlerts() { return useMongo ? (await Alert.find().sort({ createdAt: -1 }).limit(200)).map(clean) : [...mem.alerts].reverse(); },
  async getAlert(id) { return useMongo ? clean(await Alert.findOne({ id })) : mem.alerts.find((a) => a.id === id); },
  async addAlert(a) { if (useMongo) return clean(await Alert.create(a)); mem.alerts.push(a); return a; },
  async updateAlert(id, patch) {
    if (useMongo) return clean(await Alert.findOneAndUpdate({ id }, patch, { new: true }));
    const a = mem.alerts.find((x) => x.id === id); if (a) Object.assign(a, patch); return a;
  },
  async findOpenAlert(villageId, tier) {
    const q = (a) => a.villageId === villageId && a.tier === tier && a.status === 'draft';
    return useMongo ? clean(await Alert.findOne({ villageId, tier, status: 'draft' })) : mem.alerts.find(q);
  },
  async audit(entry) { const e = { ...entry, at: new Date() }; if (useMongo) await Audit.create(e); else mem.audit.push(e); return e; },
  async listAudit() { return useMongo ? (await Audit.find().sort({ at: -1 }).limit(100)).map(clean) : [...mem.audit].reverse().slice(0, 100); },
  async addReport(r) { if (useMongo) return clean(await Report.create(r)); mem.reports.push(r); return r; },
  async listReports() { return useMongo ? (await Report.find().sort({ at: -1 }).limit(100)).map(clean) : [...mem.reports].reverse(); },
  async updateReport(id, patch) {
    if (useMongo) return clean(await Report.findOneAndUpdate({ id }, patch, { new: true }));
    const r = mem.reports.find((x) => x.id === id); if (r) Object.assign(r, patch); return r;
  },
};
