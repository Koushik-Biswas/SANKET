import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.12 });
    ref.current?.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

const MODULES = [
  ['Watch', 'Ingest weather, satellite, river, sensor and field data with timestamps, freshness and quality flags.', 'Data operator'],
  ['Hill', 'Landslide susceptibility plus rainfall-driven slope-instability indicators.', 'Geologist / DDMA'],
  ['River', 'SCS-CN rainfall-runoff, routing, flood scenarios and village exposure.', 'Hydrology analyst'],
  ['Route', 'Shelter capacity checks and hazard-aware routes that avoid closed or exposed roads.', 'Control room / citizen'],
  ['Alert', 'Watch / Warning / Evacuate tiers, CAP-compatible drafts, approval and audit trail.', 'Authorised officer'],
  ['Ground', 'Consent-based volunteer reports with location, time and verification status.', 'Community volunteers'],
];
const FLOW = ['Acquire', 'Validate', 'Model', 'Localize', 'Decide', 'Act', 'Approve', 'Learn'];
const LAYERS = [
  ['Sources', ['Satellite & GIS', 'Weather & River', 'IoT / GNSS', 'Field reports'], 'l1'],
  ['Platform', ['Ingestion & quality gate', 'Geospatial + time-series store'], 'l2'],
  ['Models', ['Rainfall nowcast', 'Hydrology', 'Flood inundation', 'Landslide'], 'l3'],
  ['Decision', ['Risk fusion & alert decision', 'Evacuation routing'], 'l4'],
  ['Delivery', ['Control room', 'Citizen PWA', 'CAP / SMS / voice'], 'l5'],
];

export default function Landing() {
  const ref = useReveal();
  return (
    <main ref={ref} className="landing">
      <section className="hero">
        <div className="rain" aria-hidden>{Array.from({ length: 60 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.13) % 2}s`, animationDuration: `${0.7 + (i % 5) * 0.15}s` }} />)}</div>
        <svg className="hero-hills" viewBox="0 0 1440 400" preserveAspectRatio="none" aria-hidden>
          <path d="M0 260 L180 120 L320 210 L520 60 L700 200 L880 110 L1060 230 L1260 140 L1440 220 L1440 400 L0 400Z" className="h1" />
          <path d="M0 320 L240 220 L460 300 L700 230 L940 310 L1180 240 L1440 300 L1440 400 L0 400Z" className="h2" />
          <path d="M0 370 C300 330 500 390 760 350 S1200 330 1440 360" className="hero-river" />
        </svg>
        <div className="hero-inner">
          <p className="eyebrow fade d1">SIH26192 · Darjeeling · Siliguri · Jalpaiguri</p>
          <h1 className="fade d2">Know which village.<br /><span className="grad">Before the water does.</span></h1>
          <p className="lede fade d3">SANKET joins rainfall and upstream signals to catchment response, slope and flood exposure, safe shelters, safer routes and authorised multilingual alerts. One traceable workflow, from observation to action.</p>
          <div className="cta fade d4">
            <Link to="/dashboard" className="btn primary">Open command centre →</Link>
            <Link to="/citizen" className="btn ghost">Citizen PWA</Link>
          </div>
          <div className="stats fade d5">
            <div><b>2</b><span>pilot corridors</span></div>
            <div><b>6</b><span>platform modules</span></div>
            <div><b>3</b><span>alert tiers, human approved</span></div>
            <div><b>3</b><span>operating modes</span></div>
          </div>
        </div>
      </section>

      <section className="sec">
        <p className="kicker reveal">The practical gap</p>
        <h2 className="reveal">District warnings are vital. Local action needs more.</h2>
        <div className="gap-grid">
          {[['Too broad', 'Risk aggregated to villages, wards and road segments.'], ['Fragmented signals', 'Hill, plain and upstream feeds in one timestamped layer.'], ['No destination', 'Verified shelter capacity and hazard-aware routing.'], ['Poor connectivity', 'Offline-first PWA with last-sync timestamps.'], ['False confidence', 'Freshness, uncertainty and fallback modes always visible.']].map(([t, d], i) => (
            <div className="card glass reveal" key={t} style={{ transitionDelay: `${i * 70}ms` }}><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </section>

      <section className="sec">
        <p className="kicker reveal">Architecture</p>
        <h2 className="reveal">Modular services, one auditable decision layer</h2>
        <div className="arch">
          {LAYERS.map(([name, items, cls], i) => (
            <div className={`arch-row reveal ${cls}`} key={name} style={{ transitionDelay: `${i * 90}ms` }}>
              <span className="arch-name">{name}</span>
              <div className="arch-items">{items.map((it) => <div key={it} className="arch-box">{it}</div>)}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="sec">
        <p className="kicker reveal">What SANKET builds</p>
        <h2 className="reveal">Six modules</h2>
        <div className="mod-grid">
          {MODULES.map(([n, d, u], i) => (
            <div className="card mod reveal" key={n} style={{ transitionDelay: `${i * 60}ms` }}>
              <span className="mod-n">0{i + 1}</span><h3>SANKET {n}</h3><p>{d}</p><small>{u}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="sec">
        <p className="kicker reveal">End-to-end workflow</p>
        <h2 className="reveal">From observation to a reviewed warning</h2>
        <div className="flow reveal">{FLOW.map((f, i) => <div className="flow-step" key={f} style={{ animationDelay: `${i * 0.25}s` }}><b>{i + 1}</b>{f}</div>)}</div>
        <div className="tiers">
          {[['Watch', 'Signals rising. Internal, auto-generated. Not a public order.', 'watch'], ['Warning', 'A location may be affected. Duty officer review before sending.', 'warn'], ['Evacuate', 'Immediate movement recommended. Only an authorised authority issues it.', 'evac']].map(([t, d, c]) => (
            <div className={`tier reveal ${c}`} key={t}><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </section>

      <section className="sec">
        <p className="kicker reveal">Timeline</p>
        <h2 className="reveal">Six-month pilot, monsoon 2027 conditional</h2>
        <div className="timeline">
          {[['Dec 2026', 'Scope, permissions, GIS inventory'], ['Jan-Feb 2027', 'Data pipelines and baseline models'], ['Mar 2027', 'Integrated working prototype'], ['Apr-May 2027', 'Shadow-mode validation and drills'], ['Jun-Sep 2027', 'Limited-area pilot, only if approved']].map(([d, t], i) => (
            <div className="t-item reveal" key={d} style={{ transitionDelay: `${i * 80}ms` }}><span>{d}</span><p>{t}</p></div>
          ))}
        </div>
      </section>

      <section className="sec final reveal">
        <h2>See the decision layer work.</h2>
        <p>Replay a synthetic heavy-rain or upstream-surge event, watch village risk climb, reroute around a closed bridge and approve a CAP draft.</p>
        <Link to="/dashboard" className="btn primary">Launch the command centre →</Link>
        <p className="fine">Prototype dossier build. All hazard values are synthetic. SANKET does not issue public evacuation orders; only competent authorities can. Map data concepts © OpenStreetMap contributors (ODbL) where used.</p>
      </section>
    </main>
  );
}
