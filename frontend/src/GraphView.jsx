import { useEffect, useRef, useState } from 'react';
import { Network } from 'vis-network';
import { DataSet } from 'vis-data';
import gsap from 'gsap';

// Adjusted GitHub-like Palette
const PALETTE = [
  '#2f81f7', '#238636', '#d29922', '#a371f7',
  '#da3633', '#3fb950', '#f778ba', '#bc8cff',
];

function CommitOffcanvas({ commit, onClose }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (commit && panelRef.current) {
      gsap.fromTo(panelRef.current, 
        { x: '100%' }, 
        { x: 0, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [commit]);

  if (!commit) return null;

  return (
    <div 
      className="offcanvas offcanvas-end show" 
      ref={panelRef}
      style={{ visibility: 'visible', display: 'block', backgroundColor: 'var(--panel-bg)', borderLeft: '1px solid var(--border-color)' }} 
      tabIndex="-1"
    >
      <div className="offcanvas-header border-bottom" style={{ borderColor: 'var(--border-color)' }}>
        <h5 className="offcanvas-title mono text-primary fw-bold">{commit.id?.slice(0, 7)}</h5>
        <button type="button" className="btn-close btn-close-white" aria-label="Close" onClick={onClose}></button>
      </div>
      <div className="offcanvas-body">
        <h6 className="fw-bold mb-3">{commit.message}</h6>
        
        <div className="mb-4">
          <div className="text-muted small mb-1">Author</div>
          <div className="fw-bold">{commit.author}</div>
          <div className="mt-1 small text-muted">
             {commit.date ? new Date(commit.date).toLocaleString() : '—'}
          </div>
        </div>

        {commit.parents?.length > 0 && (
          <div className="mb-4">
            <div className="text-muted small mb-1">Parents</div>
            <div>
              {commit.parents.map(p => (
                <span key={p} className="badge bg-secondary mono me-2">{p.slice(0, 7)}</span>
              ))}
            </div>
          </div>
        )}

        {commit.files?.length > 0 && (
          <div>
            <div className="text-muted small mb-2 text-uppercase" style={{ letterSpacing: '0.05em' }}>
              Files Changed ({commit.files.length})
            </div>
            <ul className="list-group list-group-flush border border-secondary rounded">
              {commit.files.slice(0, 30).map((f, i) => (
                <li key={i} className="list-group-item bg-transparent text-light p-2 d-flex justify-content-between align-items-center" style={{ borderColor: 'var(--border-color)' }}>
                  <span className="mono small text-truncate" title={f.path} style={{ maxWidth: '200px' }}>{f.path}</span>
                  <span className="small text-nowrap">
                    <span className="text-success me-2 fw-bold">+{f.added}</span>
                    <span className="text-danger fw-bold">-{f.removed}</span>
                  </span>
                </li>
              ))}
              {commit.files.length > 30 && (
                <li className="list-group-item bg-transparent text-muted small text-center p-2">
                  + {commit.files.length - 30} more files…
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GraphView({ repoName }) {
  const containerRef = useRef(null);
  const wrapperRef = useRef(null);
  const networkRef   = useRef(null);
  const commitsMap   = useRef({});

  const [selectedCommit, setSelectedCommit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [nodeCount, setNodeCount] = useState(0);

  useEffect(() => {
    if (!repoName) return;
    let cancelled = false;

    async function load() {
      setLoading(true); setError(null); setSelectedCommit(null);
      try {
        const res = await fetch(`/api/repo/graph?name=${encodeURIComponent(repoName)}`);
        if (!res.ok) throw new Error((await res.json()).error || 'Failed to load graph');
        const { nodes: rawNodes, edges: rawEdges } = await res.json();
        if (cancelled) return;

        setNodeCount(rawNodes.length);

        const authorColor = {};
        rawNodes.forEach(n => {
          if (!authorColor[n.author]) {
            const idx = Object.keys(authorColor).length % PALETTE.length;
            authorColor[n.author] = PALETTE[idx];
          }
          commitsMap.current[n.id] = n;
        });

        // Nodes: GitHub style dots
        const nodes = new DataSet(rawNodes.map(n => {
          const col  = authorColor[n.author] ?? '#2f81f7';
          const msg  = (n.message ?? '').slice(0, 38) + ((n.message ?? '').length > 38 ? '…' : '');

          return {
            id:    n.id,
            label: msg,
            title: `<div class="network-tooltip">
                      <div style="font-weight:bold;margin-bottom:4px;">${n.message ?? ''}</div>
                      <div style="color:var(--text-muted)">${n.author ?? ''}</div>
                      <div style="color:var(--text-muted);font-size:10px;">${n.date ?? ''}</div>
                    </div>`,
            shape: 'dot',
            size: 14,
            color: {
              background: col,
              border: '#0d1117',
              highlight:  { background: col, border: '#ffffff' },
              hover:      { background: col, border: '#ffffff' },
            },
            font: {
              color: '#8b949e',
              size:  12,
              face:  'Inter, sans-serif',
              vadjust: 10,
            },
            borderWidth: 2,
            borderWidthSelected: 3,
            shadow: { enabled: true, color: 'rgba(0,0,0,0.4)', size: 4, x: 0, y: 1 },
          };
        }));

        // Edges: Curvy smooth lines
        const edges = new DataSet(rawEdges.map(e => ({
          from:   e.from,
          to:     e.to,
          arrows: { to: { enabled: true, scaleFactor: 0.5, type: 'arrow' } },
          color:  { color: '#30363d', highlight: '#c9d1d9', hover: '#8b949e' },
          width:  1.5,
          smooth: { enabled: true, type: 'cubicBezier', forceDirection: 'horizontal', roundness: 0.5 },
        })));

        const options = {
          layout: {
            hierarchical: {
              enabled: true,
              direction: 'LR',
              sortMethod: 'directed',
              nodeSpacing: 40,
              levelSeparation: 150,
              parentCentralization: true,
            },
          },
          physics: { enabled: false },
          interaction: {
            hover: true,
            tooltipDelay: 100,
            navigationButtons: false,
            keyboard: true,
            zoomView: true,
            dragView: true,
          },
        };

        networkRef.current?.destroy();
        const network = new Network(containerRef.current, { nodes, edges }, options);
        networkRef.current = network;

        network.once('afterDrawing', () => {
          if (!cancelled) {
            network.fit({ animation: { duration: 600, easingFunction: 'easeInOutQuad' } });
          }
        });

        network.on('click', ({ nodes: clicked }) => {
          if (clicked.length > 0) {
            const id   = clicked[0];
            const node = commitsMap.current[id];
            setSelectedCommit(node ? { id, ...node } : { id });
          } else {
            setSelectedCommit(null);
          }
        });

      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
      networkRef.current?.destroy();
      networkRef.current = null;
    };
  }, [repoName]);

  // GSAP Entry Animation
  useEffect(() => {
    if (!loading && !error && wrapperRef.current) {
      gsap.fromTo(wrapperRef.current,
        { opacity: 0, scale: 0.98, y: 10 },
        { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'power2.out' }
      );
    }
  }, [loading, error]);

  return (
    <div className="position-relative w-100 h-100" style={{ overflow: 'hidden' }}>
      
      {loading && (
        <div className="d-flex justify-content-center align-items-center h-100 text-muted min-vh-50">
          <div className="spinner-border spinner-border-sm me-2" />
          Building commit graph…
        </div>
      )}
      
      {error && (
        <div className="alert alert-danger m-3">⚠ {error}</div>
      )}

      <div ref={wrapperRef} style={{ opacity: 0, width: '100%', height: '100%', minHeight: 'calc(100vh - 120px)' }}>
         {!loading && !error && (
          <div className="network-overlay-info">
            <span className="mono me-2">🌐</span>
            <span className="fw-bold text-light">{nodeCount}</span> commits
            <span className="ms-3 small">scroll to zoom · drag to pan</span>
          </div>
        )}

        <div id="network-container" ref={containerRef} style={{ height: 'calc(100vh - 120px)', minHeight: '600px' }} />
      </div>

      {selectedCommit && (
        <CommitOffcanvas commit={selectedCommit} onClose={() => setSelectedCommit(null)} />
      )}
    </div>
  );
}
