import { useCallback, useEffect, useRef, useState } from 'react';
import { api, getRole, setRole } from '../api.js';
import MapView, { TIER_COL } from '../components/MapView.jsx';
import { RainStageChart, Gauge } from '../components/Charts.jsx';

function Toast({ t }) { return t ? <div className={`toast ${t.bad ? 'bad' : ''}`}>{t.msg}</div> : null; }

export default function Dashboard() {
  const [meta, setMeta] = useState(null);
  const [scenario, setScenario] = useState('heavy');
  const [hour, setHour] = useState(8);
  const [playing, setPlaying] = useState(false);
  const [a, setA] = useState(null);
  const [sel, setSel] = useState('dudhia');
  const [route, setRoute] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [sources, setSources] = useState([]);
  const [audit, setAudit] = useState([]);
  const [reports, setReports] = useState([]);
  const [tab, setTab] = useState('alerts');
  const [role, setR] = useState(getRole());
  const [toast, setToast] = useState(null);
  const [cap, setCap] = useState(null);
  const [lang, setLang] = useState('en');
  const [form, setForm] = useState({ type: 'Water rising', description: '', village: 'dudhia', consent: true });
  const tRef = useRef();

  const notify = (msg, bad) => { setToast({ msg, bad }); clearTimeout(tRef.current); tRef.current = setTimeout(() => setToast(null), 2800); };
  const safe = (p) => p.catch((e) => notify(e.message, true));

  const loadSide = useCallback(() => Promise.all([api.get('/alerts').then(setAlerts), api.get('/sources').then(setSources), api.get('/audit').then(setAudit), api.get('/reports').then(setReports)]).catch((e) => notify(e.message, true)), []);
  const loadA = useCallback(() => api.get(`/assessment?scenario=${scenario}&hour=${hour}`).then(setA).catch((e) => notify(e.message, true)), [scenario, hour]);

  useEffect(() => { safe(api.get('/meta').then(setMeta)); loadSide(); }, [loadSide]);
  useEffect(() => { loadA(); }, [loadA]);
  useEffect(() => { if (sel) api.get(`/route/${sel}?scenario=${scenario}&hour=${hour}`).then(setRoute).catch(() => setRoute(null)); }, [sel, scenario, hour, a]);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setHour((h) => (h >= 24 ? (setPlaying(false), 24) : h + 1)), 700);
    return () => clearInterval(id);
  }, [playing]);

  const changeRole = (r) => { setRole(r); setR(r); notify(`Acting as ${r}`); };
  const generate = () => safe(api.post('/alerts/generate', { scenario, hour }).then((r) => { notify(`${r.created} new draft(s) generated`); setTab('alerts'); loadSide(); }));
  const review = (id, decision) => safe(api.post(`/alerts/${id}/review`, { decision }).then(() => { notify(`Alert ${decision}`); loadSide(); }));
  const toggleFeed = (id) => safe(api.post(`/sources/${id}/toggle`).then(() => { loadSide(); loadA(); }));
  const toggleEdge = (e) => safe(api.post(`/closures/${e.id}`).then(() => { notify(`${e.label} toggled`); loadA(); loadSide(); }));
  const showCap = (id) => safe(api.get(`/alerts/${id}/cap`).then(setCap));
  const submitReport = (ev) => { ev.preventDefault(); safe(api.post('/reports', form).then(() => { notify('Report submitted'); setForm({ ...form, description: '' }); loadSide(); })); };
  const verify = (id) => safe(api.post(`/reports/${id}/verify`).then(() => loadSide()));

  const vs = a?.villages || [];
  const top = [...vs].sort((x, y) => y.risk - x.risk);
  const selV = vs.find((v) => v.id === sel);
  const counts = ['Watch', 'Warning', 'Evacuate'].map((t) => vs.filter((v) => v.tier === t).length);
  const peakStage = a ? Math.max(a.series.A.stage[a.hour], a.series.B.stage[a.hour]) : 0;
  const trend = a ? (a.series.B.stage[Math.min(24, a.hour + 1)] > a.series.B.stage[a.hour] ? 'RISING' : 'FALLING') : '-';
  const selSeries = a && selV ? a.series[selV.corridor] : a?.series.A;

  return (
    <main className="dash">
      <div className="banner">SYNTHETIC DEMO · Scenario replay engine, not a live forecast. Public evacuation orders stay with authorised agencies.</div>
      <div className="toolbar">
        <div className="seg">{meta && Object.entries(meta.scenarios).map(([k, l]) => <button key={k} className={scenario === k ? 'on' : ''} onClick={() => setScenario(k)}>{l}</button>)}</div>
        <div className="timebox">
          <button className="btn tiny" onClick={() => { if (hour >= 24) setHour(0); setPlaying((p) => !p); }}>{playing ? '❚❚ Pause' : '▶ Replay'}</button>
          <input type="range" min="0" max="24" value={hour} onChange={(e) => setHour(+e.target.value)} aria-label="Scenario hour" />
          <span className="hour">h{String(hour).padStart(2, '0')}</span>
        </div>
        <label className="role">Role
          <select value={role} onChange={(e) => changeRole(e.target.value)}>{(meta?.roles || ['viewer', 'volunteer', 'operator', 'approver', 'admin']).map((r) => <option key={r}>{r}</option>)}</select>
        </label>
      </div>

      <div className="kpis">
        <div className="kpi"><span>Operating mode</span><b className={a?.mode === 'full fusion' ? 'ok' : 'warn'}>{a?.mode || '-'}</b><small>Data confidence {a?.confidence}</small></div>
        <div className="kpi"><span>Villages at Watch / Warning / Evacuate</span><b><i style={{ color: TIER_COL.Watch }}>{counts[0]}</i> / <i style={{ color: TIER_COL.Warning }}>{counts[1]}</i> / <i style={{ color: TIER_COL.Evacuate }}>{counts[2]}</i></b><small>of {vs.length} pilot settlements</small></div>
        <div className="kpi"><span>Peak river stage index</span><b>{peakStage.toFixed(2)}</b><small>Upstream trend <em className={trend === 'RISING' ? 'up' : ''}>{trend}</em></small></div>
        <div className="kpi"><span>Roads closed / hazardous</span><b>{a?.edges.filter((e) => e.status === 'closed').length ?? 0} / {a?.edges.filter((e) => e.status === 'hazard').length ?? 0}</b><small>click a road on the map to toggle</small></div>
      </div>

      <div className="grid-main">
        <section className="panel map-panel">
          <div className="p-title"><h3>District risk map</h3><div className="legend">{Object.entries(TIER_COL).map(([k, c]) => <span key={k}><i style={{ background: c }} />{k}</span>)}<span><i className="lg-route" />Route</span></div></div>
          <MapView meta={meta} assessment={a} route={route} selected={sel} onSelect={setSel} onEdge={toggleEdge} />
        </section>
        <aside className="panel side">
          <h3>{selV?.name || 'Select a village'}</h3>
          {selV && <>
            <div className="gauges"><Gauge value={selV.risk} label="risk" /><Gauge value={selV.probability} label="probability" /><Gauge value={selV.impact - 0.4} label="impact" /></div>
            <div className="facts">
              <div><span>Tier</span><b style={{ color: TIER_COL[selV.tier] }}>{selV.tier}</b></div>
              <div><span>Dominant hazard</span><b>{selV.hazard}</b></div>
              <div><span>Est. depth</span><b>{selV.depthEstM} m</b></div>
              <div><span>Population (prov.)</span><b>{selV.pop.toLocaleString()}</b></div>
            </div>
            <div className={`route-box ${route?.safeRouteAvailable ? '' : 'bad'}`}>
              {route?.safeRouteAvailable ? <>
                <small>RECOMMENDED SHELTER</small><b>{route.shelter.name}</b>
                <p>{route.totalKm} km · capacity {route.shelter.status} · {route.shelter.remaining} places</p>
                <div className="chips">{route.segments.map((s) => <span key={s.id} className={`chip ${s.status}`}>{s.label}</span>)}</div>
              </> : <><b>No safe route available</b><p>{route?.message}</p></>}
            </div>
          </>}
          <button className="btn primary full" onClick={generate}>Generate alert drafts for h{hour}</button>
        </aside>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="p-title"><h3>Rainfall → river response · Corridor {selV?.corridor || 'A'}</h3><small>SCS-CN runoff + linear reservoir · synthetic</small></div>
          {selSeries && <RainStageChart rain={selSeries.rain} stage={selSeries.stage} hour={hour} />}
        </section>
        <section className="panel">
          <div className="p-title"><h3>Village risk ranking</h3><small>risk = calibrated probability × normalised impact</small></div>
          <div className="rank">{top.map((v) => (
            <button key={v.id} className={`rank-row ${sel === v.id ? 'sel' : ''}`} onClick={() => setSel(v.id)}>
              <span>{v.name}</span><div className="bar-bg"><div className="bar-fill" style={{ width: `${Math.min(100, v.risk * 100)}%`, background: TIER_COL[v.tier] }} /></div><em style={{ color: TIER_COL[v.tier] }}>{v.tier}</em>
            </button>))}
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="tabs">{[['alerts', `Alerts (${alerts.length})`], ['shelters', 'Shelter allocation'], ['sources', 'Data sources'], ['ground', `Field reports (${reports.length})`], ['audit', 'Audit log']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

        {tab === 'alerts' && <div className="tab-body">
          <div className="row-end"><select value={lang} onChange={(e) => setLang(e.target.value)}>{['en', 'bn', 'hi', 'ne'].map((l) => <option key={l}>{l}</option>)}</select></div>
          {!alerts.length && <p className="muted">No drafts yet. Move the replay to a rainy hour and press “Generate alert drafts”.</p>}
          <div className="alert-list">{alerts.map((al) => (
            <div className="alert-card" key={al.id} style={{ '--c': TIER_COL[al.tier] }}>
              <div className="ac-head"><b>{al.tier}</b><span>{al.village}</span><em className={`st ${al.status}`}>{al.status}</em></div>
              <p>{al.messages?.[lang]}</p>
              <small>p={al.probability} · risk {al.risk} · conf {al.confidence} · {al.scenario} h{al.hour} {al.reviewer ? `· reviewed by ${al.reviewer}` : ''}</small>
              <div className="ac-actions">
                {al.status === 'draft' && <><button className="btn tiny ok" onClick={() => review(al.id, 'approved')}>Approve</button><button className="btn tiny" onClick={() => review(al.id, 'rejected')}>Reject</button></>}
                <button className="btn tiny ghost" onClick={() => showCap(al.id)}>CAP XML</button>
              </div>
            </div>))}
          </div>
        </div>}

        {tab === 'shelters' && <div className="tab-body"><table><thead><tr><th>Village</th><th>Demand (30%)</th><th>Allocated shelter</th><th>Route km</th></tr></thead>
          <tbody>{(a?.allocation.plan || []).map((p) => <tr key={p.village}><td>{p.village}</td><td>{p.demand}</td><td className={p.ok ? '' : 'bad'}>{p.shelter || 'No safe route'}</td><td>{p.km ?? '-'}</td></tr>)}
            {!a?.allocation.plan.length && <tr><td colSpan="4" className="muted">No villages at Warning or above at this hour.</td></tr>}</tbody></table>
          <div className="shelters">{meta?.shelters.map((s) => { const used = a?.allocation.load[s.id] || 0; return (
            <div key={s.id} className="sh"><b>{s.name}</b><small>{s.status} · {s.accessible ? 'accessible' : 'limited access'}</small><div className="bar-bg"><div className="bar-fill" style={{ width: `${Math.min(100, (used / s.capacity) * 100)}%` }} /></div><small>{used} / {s.capacity}</small></div>); })}</div>
        </div>}

        {tab === 'sources' && <div className="tab-body"><table><thead><tr><th>Source</th><th>Resolution</th><th>Access</th><th>Last update</th><th>Quality</th><th /></tr></thead>
          <tbody>{sources.map((s) => <tr key={s.id}><td>{s.name} <small className="muted">[{s.ref}]</small></td><td>{s.resolution}</td><td>{s.access}</td><td>{new Date(s.lastUpdate).toLocaleString()}</td><td><span className={`q ${s.quality}`}>{s.quality}</span></td><td><button className="btn tiny ghost" onClick={() => toggleFeed(s.id)}>{s.stale ? 'Mark fresh' : 'Simulate stale'}</button></td></tr>)}</tbody></table>
          <p className="muted">1+ stale feed → degraded mode; 4+ → restricted mode (draft generation blocked). A 10 km rainfall grid is never presented as 30 m observation.</p>
        </div>}

        {tab === 'ground' && <div className="tab-body ground">
          <form onSubmit={submitReport} className="rep-form">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['Water rising', 'Road blocked', 'Landslide', 'Bridge damage', 'Shelter status'].map((t) => <option key={t}>{t}</option>)}</select>
            <select value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })}>{meta?.villages.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
            <input placeholder="What do you observe?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required maxLength={500} />
            <label className="chk"><input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} /> Location consent</label>
            <button className="btn primary">Submit</button>
          </form>
          {reports.map((r) => <div className="rep" key={r.id}><b>{r.type}</b> · {r.village} <em className={`st ${r.status}`}>{r.status}</em><p>{r.description}</p>{r.status !== 'verified' && <button className="btn tiny ghost" onClick={() => verify(r.id)}>Verify</button>}</div>)}
        </div>}

        {tab === 'audit' && <div className="tab-body"><table><thead><tr><th>Time</th><th>Action</th><th>Role</th><th>Detail</th></tr></thead>
          <tbody>{audit.map((e, i) => <tr key={i}><td>{new Date(e.at).toLocaleTimeString()}</td><td>{e.action}</td><td>{e.role}</td><td>{e.detail}</td></tr>)}
            {!audit.length && <tr><td colSpan="4" className="muted">No actions recorded yet.</td></tr>}</tbody></table></div>}
      </section>

      {cap && <div className="modal" onClick={() => setCap(null)}><div className="modal-box" onClick={(e) => e.stopPropagation()}><div className="p-title"><h3>CAP 1.2 payload (exercise)</h3><button className="btn tiny" onClick={() => setCap(null)}>Close</button></div><pre>{cap}</pre></div></div>}
      <Toast t={toast} />
    </main>
  );
}
