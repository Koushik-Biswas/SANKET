import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { TIER_COL } from '../components/MapView.jsx';

const LANGS = { en: 'English', bn: 'বাংলা', hi: 'हिन्दी', ne: 'नेपाली' };
const MSG = {
  en: (t, s) => (t === 'Normal' ? 'No active alert for your village.' : `${t}: flood / landslide risk. Nearest safe shelter: ${s}. Follow official instructions.`),
  bn: (t, s) => (t === 'Normal' ? 'আপনার গ্রামে কোনো সতর্কতা নেই।' : `ঝুঁকি: বন্যা / ভূমিধস। নিকটতম আশ্রয়: ${s}। সরকারি নির্দেশ মেনে চলুন।`),
  hi: (t, s) => (t === 'Normal' ? 'आपके गांव के लिए कोई चेतावनी नहीं।' : `खतरा: बाढ़ / भूस्खलन। निकटतम आश्रय: ${s}। आधिकारिक निर्देशों का पालन करें।`),
  ne: (t, s) => (t === 'Normal' ? 'तपाईंको गाउँमा कुनै चेतावनी छैन।' : `जोखिम: बाढी / पहिरो। नजिकको आश्रय: ${s}। आधिकारिक निर्देशन पालना गर्नुहोस्।`),
};

export default function Citizen() {
  const [meta, setMeta] = useState(null);
  const [village, setVillage] = useState(localStorage.getItem('sanket-v') || 'dudhia');
  const [lang, setLang] = useState('en');
  const [data, setData] = useState(() => JSON.parse(localStorage.getItem('sanket-cache') || 'null'));
  const [offline, setOffline] = useState(false);

  useEffect(() => { api.get('/meta').then(setMeta).catch(() => setOffline(true)); }, []);
  useEffect(() => {
    localStorage.setItem('sanket-v', village);
    Promise.all([api.get('/assessment?scenario=heavy&hour=9'), api.get(`/route/${village}?scenario=heavy&hour=9`)])
      .then(([a, r]) => {
        const v = a.villages.find((x) => x.id === village);
        const d = { v, r, syncedAt: new Date().toISOString() };
        setData(d); setOffline(false); localStorage.setItem('sanket-cache', JSON.stringify(d));
      })
      .catch(() => setOffline(true));
  }, [village]);

  const v = data?.v, r = data?.r;
  const speak = () => {
    if (!('speechSynthesis' in window) || !v) return;
    const u = new SpeechSynthesisUtterance(MSG[lang](v.tier, r?.shelter?.name || '-'));
    u.lang = { en: 'en-IN', bn: 'bn-IN', hi: 'hi-IN', ne: 'ne-NP' }[lang]; speechSynthesis.speak(u);
  };

  return (
    <main className="citizen">
      <div className="banner">DEMO ONLY · Synthetic scenario. No live GPS, alert channel or official warning is connected.</div>
      <div className="phone">
        <div className="notch" />
        <div className="phone-body">
          <div className="p-head"><b>SANKET</b>
            <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">{Object.entries(LANGS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </div>
          <label className="p-lbl">My village / ward
            <select value={village} onChange={(e) => setVillage(e.target.value)}>
              {(meta?.villages || []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              {!meta && <option value={village}>{village}</option>}
            </select>
          </label>
          {v ? (
            <>
              <div className="p-alert" style={{ '--c': TIER_COL[v.tier] }}>
                <small>{v.tier === 'Normal' ? 'ALL CLEAR' : `${v.tier.toUpperCase()} · DEMO`}</small>
                <h3>{v.tier === 'Normal' ? 'No active alert' : v.hazard === 'flood' ? 'Flood risk rising' : 'Landslide risk rising'}</h3>
                <p>{MSG[lang](v.tier, r?.shelter?.name || '-')}</p>
                <button className="btn tiny" onClick={speak}>🔊 Listen</button>
              </div>
              <h4>Suggested safe shelter</h4>
              <div className="p-card">{r?.safeRouteAvailable ? <>{r.shelter.name}<br /><small>Capacity: {r.shelter.status} · {r.shelter.remaining} places · {r.totalKm} km</small></> : <span className="bad">No safe route available. Contact local officials.</span>}</div>
              <h4>Evacuation route</h4>
              <ol className="p-route">{(r?.segments || []).map((s) => <li key={s.id} className={s.status}>{s.label} <small>{s.km} km</small></li>)}</ol>
            </>
          ) : <div className="p-card">Loading…</div>}
          <p className="p-sync">{offline ? '⚠ Offline · showing cached data' : '● Online'} · last synced {data ? new Date(data.syncedAt).toLocaleTimeString() : '-'}</p>
        </div>
      </div>
      <ul className="behaviours">
        {['Consent-based GPS location', 'Village / ward warning', 'Named shelter recommendation', 'Hazard-aware route', 'Offline-cached latest data', 'Local-language text and audio', 'Clear stale-data warning'].map((b, i) => <li key={b} style={{ animationDelay: `${i * 0.08}s` }}>{b}</li>)}
      </ul>
    </main>
  );
}
