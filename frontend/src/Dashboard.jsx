import { useEffect, useState } from 'react';

/* ── SVG Bar Chart (no lib) ── */
function BarChart({ data }) {
  if (!data || Object.keys(data).length === 0) return <p style={{ color: 'var(--text-3)', fontSize: '0.85rem' }}>No data</p>;

  const entries = Object.entries(data)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-30); // last 30 days

  const maxVal = Math.max(...entries.map(([, v]) => v), 1);
  const W = 640, H = 140, PAD = { top: 10, right: 10, bottom: 36, left: 32 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;
  const barW = Math.max(4, (chartW / entries.length) - 3);

  const yTick = v => PAD.top + chartH - (v / maxVal) * chartH;
  const xPos = i => PAD.left + (i / entries.length) * chartW + (chartW / entries.length - barW) / 2;

  return (
    <div className="bar-chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: W, height: H, display: 'block' }}>
        {/* Y grid */}
        {[0, 0.25, 0.5, 0.75, 1].map(f => {
          const y = yTick(f * maxVal);
          return (
            <g key={f}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="rgba(99,120,180,0.12)" strokeWidth={1} />
              <text x={PAD.left - 6} y={y + 4} textAnchor="end" fontSize={9} fill="#64748b">{Math.round(f * maxVal)}</text>
            </g>
          );
        })}
        {/* Bars */}
        {entries.map(([date, val], i) => {
          const x = xPos(i);
          const barH = (val / maxVal) * chartH;
          const y = PAD.top + chartH - barH;
          const showLabel = entries.length <= 15 || i % Math.ceil(entries.length / 10) === 0;
          return (
            <g key={date}>
              <defs>
                <linearGradient id={`bg${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>
              </defs>
              <rect x={x} y={y} width={barW} height={barH} fill={`url(#bg${i})`} rx={2} opacity={0.85} />
              {showLabel && (
                <text x={x + barW / 2} y={H - 4} textAnchor="middle" fontSize={8} fill="#64748b" transform={`rotate(-35,${x + barW / 2},${H - 4})`}>
                  {date.slice(5)}
                </text>
              )}
            </g>
          );
        })}
        {/* X axis */}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + chartH} y2={PAD.top + chartH} stroke="rgba(99,120,180,0.25)" strokeWidth={1} />
      </svg>
    </div>
  );
}

/* ── Contributor row ── */
function ContributorRow({ contributor, max }) {
  const pct = max > 0 ? (contributor.count / max) * 100 : 0;
  const initials = contributor.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className="contributor-row">
      <div className="contributor-avatar">{initials}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="contributor-name">{contributor.name}</div>
        <div className="contributor-sub">{contributor.email}</div>
        <div className="contributor-bar-wrap" style={{ marginTop: 4 }}>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
        </div>
      </div>
      <span className="badge badge-blue" style={{ flexShrink: 0 }}>{contributor.count}</span>
    </div>
  );
}

/* ── Language dot ── */
const LANG_COLORS = { js: '#f7df1e', ts: '#3178c6', jsx: '#61dafb', tsx: '#61dafb', py: '#3572A5', go: '#00add8', java: '#b07219', rs: '#dea584', css: '#563d7c', html: '#e34c26' };

export default function Dashboard({ repoName }) {
  const [insights, setInsights] = useState(null);
  const [summary, setSummary]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  useEffect(() => {
    if (!repoName) return;
    let cancelled = false;
    setLoading(true); setError(null);

    Promise.all([
      fetch(`/api/repo/insights?name=${encodeURIComponent(repoName)}`).then(r => r.json()),
      fetch(`/api/repo/summary?name=${encodeURIComponent(repoName)}`).then(r => r.json()),
    ]).then(([ins, sum]) => {
      if (cancelled) return;
      if (ins.error) throw new Error(ins.error);
      setInsights(ins); setSummary(sum);
    }).catch(e => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [repoName]);

  if (loading) return <div className="state-center"><div className="spinner" /><span>Loading analytics…</span></div>;
  if (error)   return <div className="state-center"><div className="error-badge">⚠ {error}</div></div>;
  if (!insights || !summary) return null;

  const topContributors = insights.contributors.slice(0, 8);
  const maxCommits = topContributors[0]?.count || 1;
  const hotspots = Object.entries(insights.hotspots || {}).slice(0, 10);

  return (
    <div className="dashboard">
      {/* Stat cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card-label">Total Commits</div>
          <div className="stat-card-value" style={{ color: 'var(--accent)' }}>{insights.totalCommits.toLocaleString()}</div>
          <div className="stat-card-sub">across all branches</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Contributors</div>
          <div className="stat-card-value" style={{ color: 'var(--accent-2)' }}>{insights.contributors.length}</div>
          <div className="stat-card-sub">unique authors</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Unique Files</div>
          <div className="stat-card-value" style={{ color: 'var(--green)' }}>{summary.totalUniqueFiles.toLocaleString()}</div>
          <div className="stat-card-sub">ever touched</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Peak Day</div>
          <div className="stat-card-value" style={{ fontSize: '1.2rem', paddingTop: 4, color: 'var(--amber)' }}>{insights.peakDay || '—'}</div>
          <div className="stat-card-sub">{insights.peakDay ? `${insights.commitsByDate[insights.peakDay]} commits` : 'no data'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Project Type</div>
          <div className="stat-card-value" style={{ fontSize: '1.1rem', paddingTop: 6 }}>{summary.projectType}</div>
          <div className="stat-card-sub" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {summary.detectedLanguages.map(l => (
              <span key={l} style={{ display:'flex', alignItems:'center', gap:3 }}>
                <span style={{ width:8, height:8, borderRadius:'50%', background: LANG_COLORS[l] || 'var(--text-2)', display:'inline-block' }} />
                {l}
              </span>
            ))}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Top Contributor</div>
          <div className="stat-card-value" style={{ fontSize: '1rem', paddingTop: 6 }}>{insights.mostActiveContributor?.name || '—'}</div>
          <div className="stat-card-sub">{insights.mostActiveContributor?.count} commits</div>
        </div>
      </div>

      {/* Commits over time */}
      <div className="card">
        <div className="card-header"><h3>📈 Commits Over Time</h3></div>
        <div className="card-body">
          <BarChart data={insights.commitsByDate} />
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Contributors */}
        <div className="card">
          <div className="card-header"><h3>👥 Contributors</h3></div>
          <div className="card-body">
            <div className="contributors-list">
              {topContributors.map((c, i) => (
                <ContributorRow key={c.email} contributor={c} max={maxCommits} rank={i + 1} />
              ))}
            </div>
          </div>
        </div>

        {/* Hotspot table */}
        <div className="card">
          <div className="card-header"><h3>🔥 Hotspot Files</h3><span style={{ marginLeft:'auto', color:'var(--text-3)', fontSize:'0.78rem' }}>most-changed</span></div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="data-table">
              <thead>
                <tr><th>#</th><th>File</th><th>Changes</th></tr>
              </thead>
              <tbody>
                {hotspots.map(([file, count], i) => (
                  <tr key={file}>
                    <td style={{ color: 'var(--text-3)', width: 32 }}>{i + 1}</td>
                    <td className="mono" style={{ fontSize: '0.78rem', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={file}>{file}</td>
                    <td><span className="badge badge-red">{count}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Active directories */}
      {summary.activeDirectories?.length > 0 && (
        <div className="card">
          <div className="card-header"><h3>📁 Active Directories</h3></div>
          <div className="card-body" style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {summary.activeDirectories.map(d => (
              <span key={d} className="badge badge-blue" style={{ fontSize:'0.85rem', padding:'4px 12px' }}>{d}/</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
