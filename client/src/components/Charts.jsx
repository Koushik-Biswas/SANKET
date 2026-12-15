// Lightweight SVG charts (no chart dependency)
export function RainStageChart({ rain = [], stage = [], hour = 0, color = '#22d3b5' }) {
  const W = 560, H = 200, P = 30, n = rain.length || 1;
  const bw = (W - P * 2) / n;
  const maxR = Math.max(60, ...rain), maxS = Math.max(2.2, ...stage);
  const sx = (i) => P + bw * i + bw / 2;
  const ry = (v) => H - P - (v / maxR) * (H - P * 2);
  const sy = (v) => H - P - (v / maxS) * (H - P * 2);
  const line = stage.map((v, i) => `${i ? 'L' : 'M'}${sx(i)},${sy(v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Rainfall and river stage">
      {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={P} x2={W - P} y1={H - P - f * (H - P * 2)} y2={H - P - f * (H - P * 2)} className="grid" />)}
      {rain.map((v, i) => (
        <rect key={i} x={P + bw * i + 2} y={ry(v)} width={bw - 4} height={H - P - ry(v)} rx="2"
          className={`bar ${i === hour ? 'bar-now' : ''} ${i > hour ? 'bar-future' : ''}`} style={{ animationDelay: `${i * 25}ms` }}>
          <title>{`h${i}: ${v} mm/h`}</title>
        </rect>
      ))}
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" className="draw" />
      {stage.map((v, i) => <circle key={i} cx={sx(i)} cy={sy(v)} r={i === hour ? 5 : 2.5} fill={i === hour ? '#fff' : color}><title>{`stage index ${v}`}</title></circle>)}
      <line x1={sx(hour)} x2={sx(hour)} y1={P / 2} y2={H - P} className="now-line" />
      <text x={P} y={14} className="axis">mm/h</text>
      <text x={W - P} y={14} className="axis" textAnchor="end">stage index</text>
      {[0, 6, 12, 18, 24].map((h) => <text key={h} x={sx(h)} y={H - 10} className="axis" textAnchor="middle">h{h}</text>)}
    </svg>
  );
}

export function Gauge({ value = 0, label }) {
  const r = 34, c = 2 * Math.PI * r, v = Math.max(0, Math.min(1, value));
  const col = v > 0.62 ? 'var(--evac)' : v > 0.42 ? 'var(--warn)' : v > 0.22 ? 'var(--watch)' : 'var(--ok)';
  return (
    <div className="gauge">
      <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r={r} className="g-track" />
        <circle cx="40" cy="40" r={r} stroke={col} className="g-val" strokeDasharray={c} strokeDashoffset={c * (1 - v)} /></svg>
      <div className="g-txt"><b>{Math.round(v * 100)}</b><span>{label}</span></div>
    </div>
  );
}
