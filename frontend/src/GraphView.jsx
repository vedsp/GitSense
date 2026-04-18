import { useEffect, useRef, useState } from 'react';
import { Network } from 'vis-network';
import { DataSet } from 'vis-data';

function CommitSidebar({ commit, onClose }) {
  if (!commit) return null;
  return (
    <aside className="commit-sidebar">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div className="sidebar-hash">{commit.id}</div>
        <button className="btn btn-ghost" style={{ padding: '2px 8px', fontSize: '0.8rem' }} onClick={onClose}>✕</button>
      </div>
      <div className="sidebar-message">{commit.message}</div>
      <div className="sidebar-meta">
        <span>👤 <b>{commit.author}</b></span>
        <span>📅 {commit.date ? new Date(commit.date).toLocaleString() : '—'}</span>
        {commit.parents?.length > 0 && (
          <span>⛓ parents: {commit.parents.map(p => (
            <code key={p} style={{ fontSize: '0.72rem', color: 'var(--accent)', marginLeft: 4 }}>{p.slice(0, 7)}</code>
          ))}</span>
        )}
      </div>
      {commit.files?.length > 0 && (
        <>
          <div className="sidebar-section-label">Files changed ({commit.files.length})</div>
          <div className="sidebar-files">
            {commit.files.map((f, i) => (
              <div key={i} className="sidebar-file">
                <span className="sidebar-file-path" title={f.path}>{f.path}</span>
                <span className="sidebar-file-stats">
                  <span className="sidebar-file-add">+{f.added}</span>
                  <span className="sidebar-file-del">-{f.removed}</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}

export default function GraphView({ repoName }) {
  const containerRef = useRef(null);
  const networkRef = useRef(null);
  const [selectedCommit, setSelectedCommit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // keep full commit data keyed by hash for sidebar detail
  const commitsMapRef = useRef({});

  useEffect(() => {
    if (!repoName) return;
    let cancelled = false;

    async function load() {
      setLoading(true); setError(null); setSelectedCommit(null);
      try {
        const [graphRes, parseRes] = await Promise.all([
          fetch(`/api/repo/graph?name=${encodeURIComponent(repoName)}`),
          fetch(`/api/repo/graph?name=${encodeURIComponent(repoName)}`),
        ]);
        if (!graphRes.ok) throw new Error((await graphRes.json()).error || 'Failed to load graph');
        const { nodes: rawNodes, edges: rawEdges } = await graphRes.json();
        if (cancelled) return;

        // Build commit map for sidebar
        rawNodes.forEach(n => { commitsMapRef.current[n.id] = n; });

        const nodes = new DataSet(rawNodes.map(n => ({
          id: n.id,
          label: `${n.label}\n${n.author?.split(' ')[0] ?? ''}`,
          title: n.message,
          color: {
            background: '#131d2e',
            border: '#38bdf8',
            highlight: { background: '#1a2540', border: '#818cf8' },
            hover: { background: '#1a2540', border: '#818cf8' },
          },
          font: { color: '#e2e8f0', size: 11, face: 'JetBrains Mono' },
          shape: 'box',
          borderWidth: 1.5,
          borderWidthSelected: 2.5,
          shapeProperties: { borderRadius: 4 },
        })));

        const edges = new DataSet(rawEdges.map(e => ({
          from: e.from, to: e.to,
          arrows: { to: { enabled: true, scaleFactor: 0.6 } },
          color: { color: '#2d3f5e', highlight: '#38bdf8', hover: '#38bdf8' },
          width: 1.5, smooth: { type: 'cubicBezier', forceDirection: 'vertical', roundness: 0.4 },
        })));

        const options = {
          layout: { hierarchical: { enabled: true, direction: 'UD', sortMethod: 'directed', nodeSpacing: 120, levelSeparation: 80 } },
          physics: { enabled: false },
          interaction: { hover: true, tooltipDelay: 200, navigationButtons: false, keyboard: true },
          nodes: { margin: { top: 8, bottom: 8, left: 12, right: 12 } },
        };

        const network = new Network(containerRef.current, { nodes, edges }, options);
        networkRef.current = network;

        network.on('click', ({ nodes: clicked }) => {
          if (clicked.length > 0) {
            const id = clicked[0];
            const node = commitsMapRef.current[id];
            setSelectedCommit(node ? { id, ...node } : { id });
          }
        });
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; networkRef.current?.destroy(); networkRef.current = null; };
  }, [repoName]);

  return (
    <div className="graph-layout">
      <div className="graph-canvas">
        {loading && <div className="state-center"><div className="spinner" /><span>Building commit graph…</span></div>}
        {error   && <div className="state-center"><div className="error-badge">⚠ {error}</div></div>}
        <div id="vis-container" ref={containerRef} style={{ width:'100%', height:'100%', opacity: loading ? 0 : 1, transition:'opacity 0.3s' }} />
      </div>
      {selectedCommit && (
        <CommitSidebar commit={selectedCommit} onClose={() => setSelectedCommit(null)} />
      )}
    </div>
  );
}
