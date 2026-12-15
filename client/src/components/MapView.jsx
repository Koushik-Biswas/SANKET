const TIER_COL = { Normal: '#34d399', Watch: '#facc15', Warning: '#fb923c', Evacuate: '#f43f5e' };
export { TIER_COL };

export default function MapView({ meta, assessment, route, selected, onSelect, onEdge }) {
  if (!meta || !assessment) return <div className="map skeleton" />;
  const N = meta.nodes;
  const onPath = new Set((route?.segments || []).map((s) => s.id));
  return (
    <svg viewBox="0 0 1000 540" className="map" role="img" aria-label="Schematic pilot corridor map">
      <defs>
        <radialGradient id="pulse"><stop offset="0" stopColor="#f43f5e" stopOpacity=".55" /><stop offset="1" stopColor="#f43f5e" stopOpacity="0" /></radialGradient>
        <linearGradient id="river" x1="0" x2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#22d3b5" /></linearGradient>
      </defs>
      <path d="M20 40 L470 40 L520 520 L20 520Z" className="zone-hill" />
      <path d="M520 40 L980 40 L980 520 L540 520Z" className="zone-plain" />
      <text x="34" y="66" className="zone-lbl">CORRIDOR A · BALASON (hill → plain)</text>
      <text x="560" y="66" className="zone-lbl">CORRIDOR B · DOOARS (floodplain)</text>
      <path d="M60 80 C160 170 250 240 300 300 S420 430 500 520" className="river" />
      <path d="M560 60 C640 150 720 230 770 300 S880 420 960 520" className="river" />
      <path d="M520 120 C580 240 620 330 640 380 S600 470 580 520" className="river thin" />
      {assessment.edges.map((e) => {
        const [x1, y1] = N[e.from], [x2, y2] = N[e.to];
        return (
          <g key={e.id} className="edge-g" onClick={() => onEdge?.(e)}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} className={`edge ${e.status} ${onPath.has(e.id) ? 'on-path' : ''}`} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} className="edge-hit"><title>{`${e.label} · ${e.status}${e.reason ? ' · ' + e.reason : ''} (click to toggle closure)`}</title></line>
            {e.status === 'closed' && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 5} className="closed-x" textAnchor="middle">✕</text>}
          </g>
        );
      })}
      {meta.shelters.map((s) => (
        <g key={s.id} transform={`translate(${s.x},${s.y})`}>
          <rect x="-11" y="-11" width="22" height="22" rx="6" className={`shelter ${s.status}`} />
          <text y="5" textAnchor="middle" className="shelter-i">⌂</text>
          <text y="28" textAnchor="middle" className="lbl small">{s.name.split('|')[0].trim()}</text>
        </g>
      ))}
      {assessment.villages.map((v) => {
        const r = 10 + v.risk * 26;
        return (
          <g key={v.id} transform={`translate(${v.x},${v.y})`} className="village" onClick={() => onSelect?.(v.id)}>
            {v.tier === 'Evacuate' && <circle r={r + 18} fill="url(#pulse)" className="pulse" />}
            <circle r={r} fill={TIER_COL[v.tier]} fillOpacity=".22" stroke={TIER_COL[v.tier]} strokeWidth={selected === v.id ? 3 : 1.5} className="v-ring" />
            <circle r="5" fill={TIER_COL[v.tier]} />
            <text y={-r - 6} textAnchor="middle" className="lbl">{v.name.split('(')[0].trim()}</text>
            <title>{`${v.name}\n${v.tier} · risk ${v.risk} · p=${v.probability} · ${v.hazard}`}</title>
          </g>
        );
      })}
      <text x="980" y="532" textAnchor="end" className="map-note">Schematic only · synthetic hazard · not for navigation</text>
    </svg>
  );
}
