import { useEffect, useState, useRef } from 'react';
import gsap from 'gsap';

const LANG_COLORS = { 
  javascript: '#f7df1e', typescript: '#3178c6', python: '#3572A5', go: '#00add8', 
  java: '#b07219', rust: '#dea584', css: '#563d7c', html: '#e34c26', 
  markdown: '#083fa1', json: '#f1e05a', yaml: '#cb171e', shell: '#89e051'
};

const AVATAR_COLORS = ['#ff5f57', '#238636', '#2f81f7', '#d29922', '#a371f7', '#f778ba', '#39d353', '#58a6ff', '#bc8cff'];

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getHeatColor(factor) {
  // factor 0 to 1: cool blue to hot red
  const r = Math.floor(47 + (248 - 47) * factor);
  const g = Math.floor(129 + (81 - 129) * factor);
  const b = Math.floor(247 + (73 - 247) * factor);
  return `rgb(${r}, ${g}, ${b})`;
}

export default function FileExplorer({ repoName }) {
  const [fileStats, setFileStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState('all');

  const containerRef = useRef(null);

  useEffect(() => {
    if (!repoName) return;
    let cancelled = false;
    setLoading(true);

    fetch(`/api/repo/insights?name=${encodeURIComponent(repoName)}`)
      .then(r => r.json())
      .then(data => {
        if (cancelled) return;
        if (data.error) throw new Error(data.error);
        setFileStats(data.fileStats || []);
      })
      .catch(e => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [repoName]);

  useEffect(() => {
    if (!loading && !error && containerRef.current) {
      gsap.fromTo(containerRef.current.querySelectorAll('.file-row'), 
        { opacity: 0, y: 15 }, 
        { opacity: 1, y: 0, stagger: 0.02, duration: 0.4, ease: 'back.out(1.2)' }
      );
    }
  }, [loading, error, search, langFilter]);

  if (loading) return (
    <div className="d-flex flex-column align-items-center justify-content-center h-100 opacity-75">
      <div className="spinner-border text-primary mb-3" role="status" />
      <div className="mono small text-muted">Analyzing file patterns...</div>
    </div>
  );
  
  if (error) return <div className="alert alert-danger m-4 glass-panel border-danger text-danger">{error}</div>;

  const languages = Array.from(new Set(fileStats.map(f => f.language))).sort();
  
  const filtered = fileStats.filter(f => {
    const matchesSearch = f.path.toLowerCase().includes(search.toLowerCase());
    const matchesLang = langFilter === 'all' || f.language === langFilter;
    return matchesSearch && matchesLang;
  });

  const maxChurn = Math.max(...fileStats.map(f => f.churn), 1);

  return (
    <div className="p-4 h-100 overflow-hidden d-flex flex-column" ref={containerRef}>
      {/* Glassmorphism Header */}
      <div className="glass-panel p-3 rounded-4 mb-4 d-flex justify-content-between align-items-center">
        <div>
          <h4 className="fw-bold m-0 text-light d-flex align-items-center">
            <span className="me-2">📂</span> Repository Explorer
          </h4>
          <p className="text-muted small m-0 mt-1">Identify code hotspots and domain experts</p>
        </div>
        <div className="d-flex gap-3">
          <div className="position-relative">
            <select 
              className="form-select form-select-sm bg-dark text-light border-secondary pe-4"
              value={langFilter}
              onChange={e => setLangFilter(e.target.value)}
              style={{ minWidth: '150px', borderRadius: '8px' }}
            >
              <option value="all">All Languages</option>
              {languages.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
            </select>
          </div>
          <div className="position-relative">
            <input 
              type="text" 
              className="form-control form-control-sm bg-dark text-light border-secondary" 
              placeholder="Search by path..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '220px', borderRadius: '8px' }}
            />
            <span className="position-absolute end-0 top-50 translate-middle-y me-2 opacity-25">🔍</span>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="flex-grow-1 overflow-auto pe-2 custom-scrollbar">
        <div className="card bg-dark border-secondary overflow-hidden rounded-4">
          <div className="table-responsive">
            <table className="table table-dark table-hover mb-0 align-middle border-0">
              <thead className="small text-uppercase">
                <tr>
                  <th className="ps-4 py-3 bg-dark border-bottom border-secondary" style={{ width: '35%' }}>File Name & Path</th>
                  <th className="py-3 bg-dark border-bottom border-secondary" style={{ width: '20%' }}>Churn (Activity)</th>
                  <th className="py-3 bg-dark border-bottom border-secondary" style={{ width: '20%' }}>Related Files</th>
                  <th className="py-3 bg-dark border-bottom border-secondary">Top Contributors</th>
                  <th className="pe-4 py-3 bg-dark border-bottom border-secondary text-end">Commits</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 100).map(file => {
                  const heat = file.churn / maxChurn;
                  const heatColor = getHeatColor(heat);
                  const fileName = file.path.split('/').pop();
                  const dirPath = file.path.split('/').slice(0, -1).join('/');

                  return (
                    <tr key={file.path} className="file-row border-secondary glow-on-hover transition-all">
                      <td className="ps-4 py-3">
                        <div className="d-flex align-items-center">
                          <div 
                            className="rounded-circle me-3 flex-shrink-0" 
                            style={{ 
                              width: 10, height: 10, 
                              backgroundColor: LANG_COLORS[file.language] || '#8b949e',
                              boxShadow: `0 0 8px ${LANG_COLORS[file.language] || '#8b949e'}88`
                            }}
                          ></div>
                          <div className="text-truncate">
                            <div className="fw-bold text-light mono mb-0" style={{ fontSize: '13px' }}>{fileName}</div>
                            <div className="text-muted small text-truncate opacity-50 mono" style={{ fontSize: '11px' }}>{dirPath || '.'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <div className="d-flex align-items-center gap-2 pe-4">
                          <div className="progress flex-grow-1 bg-black overflow-visible" style={{ height: '5px', borderRadius: '10px' }}>
                            <div 
                              className="progress-bar transition-all heat-bar-glow" 
                              style={{ 
                                width: `${heat * 100}%`, 
                                backgroundColor: heatColor,
                                borderRadius: '10px',
                                boxShadow: `0 0 12px ${heatColor}88`
                              }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <div className="d-flex flex-wrap gap-1">
                          {file.related?.slice(0, 2).map((rel, i) => (
                            <span 
                              key={i} 
                              className="badge bg-dark border border-secondary text-muted mono" 
                              style={{ fontSize: '9px', maxWidth: '100px' }}
                              title={rel.path}
                            >
                              {rel.path.split('/').pop()}
                            </span>
                          ))}
                          {(!file.related || file.related.length === 0) && <span className="opacity-25 small mono">None</span>}
                        </div>
                      </td>
                      <td className="py-3">
                        <div className="d-flex align-items-center gap-1">
                          {file.contributors.map(exp => {
                            const initials = exp.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                            const avatarCol = getAvatarColor(exp.name);
                            return (
                              <div 
                                key={exp.email} 
                                className="avatar-initials rounded-circle d-flex align-items-center justify-content-center fw-bold border border-dark"
                                title={`${exp.name} (${exp.count} commits)`}
                                style={{ 
                                  width: 32, height: 32, fontSize: '10px', 
                                  backgroundColor: avatarCol, color: '#fff',
                                  cursor: 'help', border: '2px solid rgba(0,0,0,0.3) !important'
                                }}
                              >
                                {initials}
                              </div>
                            );
                          })}
                        </div>
                      </td>
                      <td className="pe-4 py-3 text-end">
                        <span className="badge bg-dark border border-secondary mono text-muted py-2 px-3" style={{ fontSize: '12px' }}>
                          {file.churn}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="p-5 text-center text-muted d-flex flex-column align-items-center">
                <span style={{ fontSize: '3rem' }}>🔍</span>
                <div className="mt-3">No files found matching your criteria.</div>
              </div>
            )}
            {filtered.length > 100 && (
              <div className="p-3 text-center text-muted small border-top border-secondary opacity-50 glass-panel">
                Showing top 100 high-activity files
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

