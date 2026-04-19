import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const INTERVAL_MS = 800;

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <path d="M3 2l9 5-9 5V2z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <rect x="2" y="2" width="4" height="10" rx="1" />
      <rect x="8" y="2" width="4" height="10" rx="1" />
    </svg>
  );
}

function FrameDetails({ frame }) {
  const [expanded, setExpanded] = useState(false);
  const detailRef = useRef(null);

  useEffect(() => {
    if (expanded && detailRef.current) {
      gsap.fromTo(detailRef.current, 
        { height: 0, opacity: 0 }, 
        { height: 'auto', opacity: 1, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [expanded]);

  return (
    <div className="list-group-item px-4 py-3 border-bottom border-secondary gsap-timeline-item">
      <div className="timeline-item-header" onClick={() => setExpanded(!expanded)}>
        <div className="d-flex align-items-baseline w-100 me-3">
          <span className="mono text-primary me-3 fw-bold" style={{ width: '80px', flexShrink: 0 }}>
            {frame.hash?.slice(0, 7)}
          </span>
          <span className="fw-bold mb-0 text-light text-truncate" style={{ maxWidth: '400px' }}>
            {frame.message}
          </span>
          <span className="small text-muted ms-auto pe-2">
            #{frame.index + 1}
          </span>
        </div>
      </div>
      
      {expanded && (
        <div ref={detailRef} className="timeline-item-body mt-3 pt-3" style={{ borderTop: '1px solid var(--border-color)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <div className="small text-muted mb-1">Author</div>
            <div className="fw-bold fs-6">{frame.author}</div>
            <div className="mt-2 text-muted small">
              📅 {frame.date ? new Date(frame.date).toLocaleDateString() : '—'}
            </div>
            <div className="badge bg-secondary mt-2">📄 {frame.filesChanged} files</div>
          </div>
          <div className="text-end">
            <div className="fw-bold text-primary" style={{ fontSize: '2rem', lineHeight: '1' }}>{frame.cumulativeCommits}</div>
            <div className="small text-muted text-uppercase" style={{ letterSpacing: '0.05em' }}>commits so far</div>
            <div className="mt-3">
              <div className="small text-muted mb-2">
                {Math.round((frame.index / Math.max(frame.cumulativeCommits - 1, 1)) * 100)}% through history
              </div>
              <div className="progress rounded-pill bg-dark" style={{ height: '4px' }}>
                <div className="progress-bar bg-primary" style={{ width: '100%' }}></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Timeline({ repoName }) {
  const [frames, setFrames]     = useState([]);
  const [cursor, setCursor]     = useState(0);
  const [playing, setPlaying]   = useState(false);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  
  const intervalRef = useRef(null);
  const containerRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!repoName) return;
    let cancelled = false;
    setLoading(true); setError(null); setPlaying(false); setCursor(0);

    fetch(`/api/repo/timeline?name=${encodeURIComponent(repoName)}`)
      .then(r => r.json())
      .then(data => {
        if (cancelled) return;
        if (data.error) throw new Error(data.error);
        setFrames(data);
      })
      .catch(e => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [repoName]);

  useEffect(() => {
    if (playing && frames.length > 0) {
      intervalRef.current = setInterval(() => {
        setCursor(prev => {
          if (prev >= frames.length - 1) { setPlaying(false); return prev; }
          return prev + 1;
        });
      }, INTERVAL_MS);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [playing, frames.length]);

  // Animate the timeline list container initially
  useEffect(() => {
    if (!loading && !error && listRef.current) {
      gsap.fromTo(listRef.current.children,
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, stagger: 0.05, duration: 0.4, ease: 'power2.out' }
      );
    }
  }, [loading, error, frames]);

  const total = frames.length;
  const frame = frames[cursor] || null;
  const pct = total > 1 ? (cursor / (total - 1)) * 100 : 0;

  const togglePlay = () => {
    if (cursor >= total - 1) { setCursor(0); setPlaying(true); }
    else setPlaying(p => !p);
  };

  if (loading) return <div className="d-flex justify-content-center align-items-center h-100 text-muted"><div className="spinner-border spinner-border-sm me-2" /> Loading timeline...</div>;
  if (error)   return <div className="alert alert-danger m-3">⚠ {error}</div>;
  if (!total)  return <div className="text-muted p-4 text-center">No commits found</div>;

  return (
    <div className="timeline-container d-flex flex-column h-100" ref={containerRef}>
      <h4 className="mb-4 text-light fw-bold">Commit Timeline</h4>

      {/* Controls */}
      <div className="card p-3 mb-4">
        <div className="d-flex align-items-center mb-3">
          <button className="btn btn-primary d-flex align-items-center justify-content-center me-3" 
            style={{ width: '40px', height: '40px', borderRadius: '50%' }}
            onClick={togglePlay} title={playing ? 'Pause' : 'Play'}>
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          
          <div className="flex-grow-1">
            <div className="d-flex justify-content-between text-muted small mb-1">
              <span>Frame <strong>{cursor + 1}</strong> / {total}</span>
              {frame && <span>{frame.date ? new Date(frame.date).toLocaleDateString() : '—'}</span>}
            </div>
            <div className="progress rounded-pill bg-dark" style={{ height: '6px' }}>
              <div className="progress-bar bg-primary" style={{ width: `${pct}%`, transition: 'width 0.3s ease' }}></div>
            </div>
          </div>
          
          <div className="ms-3 text-end" style={{ width: '80px' }}>
             {cursor > 0 && !playing && (
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setCursor(0)}>Reset</button>
            )}
          </div>
        </div>

        <input
          type="range" className="form-range"
          min={0} max={Math.max(total - 1, 0)} value={cursor}
          onChange={e => { setPlaying(false); setCursor(Number(e.target.value)); }}
        />
      </div>

      {/* Frame History Display */}
      <div className="flex-grow-1" style={{ overflowY: 'auto' }}>
        <div className="list-group list-group-flush rounded border border-secondary" ref={listRef}>
          {frames.slice(0, cursor + 1).reverse().map((f) => (
            <FrameDetails key={f.hash + f.index} frame={f} />
          ))}
        </div>
      </div>
    </div>
  );
}
