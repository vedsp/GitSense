import { useEffect, useState, useRef } from 'react';
import gsap from 'gsap';

function BarChart({ data }) {
  if (!data || Object.keys(data).length === 0) return <p className="text-muted small">No data</p>;

  const entries = Object.entries(data)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-30);

  const maxVal = Math.max(...entries.map(([, v]) => v), 1);
  const W = 640, H = 140, PAD = { top: 10, right: 10, bottom: 20, left: 32 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;
  const barW = Math.max(4, (chartW / entries.length) - 3);

  const yTick = v => PAD.top + chartH - (v / maxVal) * chartH;
  const xPos = i => PAD.left + (i / entries.length) * chartW + (chartW / entries.length - barW) / 2;

  return (
    <div className="table-responsive w-100 pb-2">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: '400px', height: H, display: 'block' }}>
        {[0, 0.5, 1].map(f => {
          const y = yTick(f * maxVal);
          return (
            <g key={f}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="var(--border-color)" strokeWidth={1} />
              <text x={PAD.left - 6} y={y + 4} textAnchor="end" fontSize={9} fill="var(--text-muted)">{Math.round(f * maxVal)}</text>
            </g>
          );
        })}
        {entries.map(([date, val], i) => {
          const x = xPos(i);
          const barH = (val / maxVal) * chartH;
          const y = PAD.top + chartH - barH;
          return (
            <g key={date}>
              <rect x={x} y={y} width={barW} height={barH} fill="var(--git-accent)" rx={2} opacity={0.85} />
            </g>
          );
        })}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + chartH} y2={PAD.top + chartH} stroke="var(--border-color)" strokeWidth={1} />
      </svg>
    </div>
  );
}

const LANG_COLORS = { js: '#f7df1e', ts: '#3178c6', jsx: '#61dafb', tsx: '#61dafb', py: '#3572A5', go: '#00add8', java: '#b07219', rs: '#dea584', css: '#563d7c', html: '#e34c26' };

export default function Dashboard({ repoName }) {
  const [insights, setInsights] = useState(null);
  const [summary, setSummary]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  const containerRef = useRef(null);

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

  useEffect(() => {
    if (!loading && !error && containerRef.current) {
      const cards = containerRef.current.querySelectorAll('.gsap-card');
      gsap.fromTo(cards, 
        { autoAlpha: 0, y: 15 }, 
        { autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.4, ease: "power2.out" }
      );
    }
  }, [loading, error, insights]);

  if (loading) return <div className="d-flex justify-content-center align-items-center h-100 text-muted w-100 min-vh-50"><div className="spinner-border spinner-border-sm me-2" /> Loading analytics...</div>;
  if (error)   return <div className="alert alert-danger mx-3 my-3">⚠ {error}</div>;
  if (!insights || !summary) return null;

  const topContributors = insights.contributors.slice(0, 8);
  const hotspots = Object.entries(insights.hotspots || {}).slice(0, 10);

  return (
    <div ref={containerRef}>
      <h4 className="mb-4 text-light fw-bold">Dashboard</h4>
      
      <div className="row g-3 mb-4">
        {/* Stat Cards... */}
        <div className="col-md-4 col-sm-6">
          <div className="card gsap-card p-3 h-100">
            <div className="text-uppercase text-muted fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>Total Commits</div>
            <div className="fs-3 fw-bold text-light mt-1">{insights.totalCommits.toLocaleString()}</div>
            <div className="small text-muted mt-1 opacity-75">across all branches</div>
          </div>
        </div>
        <div className="col-md-4 col-sm-6">
          <div className="card gsap-card p-3 h-100">
            <div className="text-uppercase text-muted fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>Contributors</div>
            <div className="fs-3 fw-bold text-light mt-1">{insights.contributors.length}</div>
            <div className="small text-muted mt-1 opacity-75">unique authors</div>
          </div>
        </div>
        <div className="col-md-4 col-sm-6">
          <div className="card gsap-card p-3 h-100">
            <div className="text-uppercase text-muted fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>Unique Files</div>
            <div className="fs-3 fw-bold text-light mt-1">{summary.totalUniqueFiles.toLocaleString()}</div>
            <div className="small text-muted mt-1 opacity-75">ever touched</div>
          </div>
        </div>
      </div>

      <div className="card gsap-card mb-4 overflow-hidden glow-on-hover">
        <div className="card-header border-0 d-flex justify-content-between align-items-center bg-dark py-3">
          <h5 className="m-0 fw-bold text-light d-flex align-items-center">
            <span className="me-2">🚀</span> Where Should I Start?
          </h5>
          <span className="badge badge-insight px-3 py-2">DeepInsights Engine Active</span>
        </div>
        <div className="card-body p-0 border-top border-secondary">
          <div className="row g-0">
            {insights.recommendedFiles?.map((file, idx) => (
              <div key={file.path} className="col-md-4 border-end border-secondary last-child-border-0">
                <div className="p-4 suggestion-card h-100">
                  <div className="d-flex align-items-center mb-2">
                    <span className="badge bg-dark border border-secondary text-muted me-2">#{idx+1}</span>
                    <span className="text-accent fw-bold small mono text-truncate">{file.path.split('/').pop()}</span>
                  </div>
                  <p className="text-muted small mb-3 text-truncate-2" title={file.path}>{file.path}</p>
                  <div className="d-flex flex-wrap gap-2">
                    <span className="badge bg-dark border border-secondary text-light small px-2 py-1" style={{ fontSize: '10px', fontWeight: '500' }}>
                       Activity: {(file.startingScore * 100).toFixed(0)}%
                    </span>
                    <span className="badge bg-dark border border-secondary text-light small px-2 py-1" style={{ fontSize: '10px', fontWeight: '500' }}>
                       {file.diversity} Authors
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="p-2 bg-black opacity-50 text-center small text-muted">
          Based on high-frequency coupling, author diversity, and recent churn.
        </div>
      </div>

      <div className="card gsap-card mb-4">
        <div className="card-header">
          📈 Commits Over Time
        </div>
        <div className="card-body">
          <BarChart data={insights.commitsByDate} />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card gsap-card h-100">
            <div className="card-header">
              👥 Contributors
            </div>
            <ul className="list-group list-group-flush">
              {topContributors.map(c => {
                const initials = c.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
                return (
                  <li key={c.email} className="list-group-item d-flex align-items-center p-3 border-bottom-0" style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <div className="rounded-circle d-flex align-items-center justify-content-center fw-bold me-3 text-dark bg-secondary" style={{ width: 36, height: 36, fontSize: '0.8rem' }}>
                      {initials}
                    </div>
                    <div className="flex-grow-1">
                      <div className="fw-bold">{c.name}</div>
                      <div className="text-muted small">{c.email}</div>
                    </div>
                    <div className="ms-2 badge bg-primary">
                      {c.count} commits
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card gsap-card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <span>🔥 Hotspot Files</span>
              <span className="small text-muted fw-normal">Most modified files</span>
            </div>
            <div className="table-responsive m-0">
              <table className="table table-dark table-striped mb-0" style={{ border: 'none', borderRadius: 0 }}>
                <thead>
                  <tr>
                    <th className="border-top-0 border-start-0" style={{ width: '40px' }}>#</th>
                    <th className="border-top-0">File Path</th>
                    <th className="border-top-0 border-end-0 text-end">Changes</th>
                  </tr>
                </thead>
                <tbody>
                  {hotspots.map(([file, count], i) => (
                    <tr key={file}>
                      <td className="text-muted border-start-0">{i + 1}</td>
                      <td className="mono text-truncate" style={{ maxWidth: '200px' }} title={file}>{file}</td>
                      <td className="text-end border-end-0">
                        <span className="badge bg-danger" style={{ backgroundColor: 'var(--git-red)' }}>{count}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
