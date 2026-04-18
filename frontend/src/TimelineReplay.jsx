import { useEffect, useRef, useState } from 'react';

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

function FrameCard({ frame }) {
  return (
    <div className="frame-card">
      <div style={{ gridColumn: '1 / -1' }}>
        <div className="frame-hash-line">{frame.hash?.slice(0, 7)} · #{frame.index + 1}</div>
        <div className="frame-message">{frame.message}</div>
      </div>
      <div className="frame-meta">
        <span>👤 {frame.author}</span>
        <span>📅 {frame.date ? new Date(frame.date).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' }) : '—'}</span>
        <span style={{ marginTop: 6 }}>
          <span className="badge badge-blue">📄 {frame.filesChanged} files</span>
        </span>
      </div>
      <div className="frame-stat">
        <div className="frame-cumulative">{frame.cumulativeCommits}</div>
        <div className="frame-cumulative-label">commits so far</div>
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-3)', marginBottom: 4 }}>
            {Math.round((frame.index / Math.max(frame.cumulativeCommits - 1, 1)) * 100)}% through history
          </div>
          <div className="bar-track" style={{ height: 4 }}>
            <div className="bar-fill" style={{ width: `${(frame.cumulativeCommits / frame.cumulativeCommits) * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TimelineReplay({ repoName }) {
  const [frames, setFrames]     = useState([]);
  const [cursor, setCursor]     = useState(0);
  const [playing, setPlaying]   = useState(false);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const intervalRef = useRef(null);
  const bodyRef     = useRef(null);

  // Load timeline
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

  // Auto-play interval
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

  // Scroll into view on cursor change
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [cursor]);

  const total   = frames.length;
  const frame   = frames[cursor] || null;
  const pct     = total > 1 ? (cursor / (total - 1)) * 100 : 0;

  const togglePlay = () => {
    if (cursor >= total - 1) { setCursor(0); setPlaying(true); }
    else setPlaying(p => !p);
  };

  if (loading) return <div className="state-center"><div className="spinner" /><span>Loading timeline…</span></div>;
  if (error)   return <div className="state-center"><div className="error-badge">⚠ {error}</div></div>;
  if (!total)  return <div className="state-center"><span style={{ color:'var(--text-3)' }}>No commits found</span></div>;

  return (
    <div className="timeline-layout">
      {/* Controls */}
      <div className="timeline-controls">
        <div className="timeline-actions">
          <button className="play-btn" onClick={togglePlay} title={playing ? 'Pause' : 'Play'}>
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <div className="timeline-info">
            Frame <strong>{cursor + 1}</strong> / {total} ·{' '}
            {frame && <strong>{frame.date ? new Date(frame.date).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' }) : '—'}</strong>}
          </div>
          {cursor > 0 && !playing && (
            <button className="btn btn-ghost" style={{ padding:'4px 12px', fontSize:'0.8rem' }} onClick={() => setCursor(0)}>↩ Reset</button>
          )}
        </div>
        <div className="scrubber-row">
          <input
            type="range" className="scrubber"
            min={0} max={Math.max(total - 1, 0)} value={cursor}
            onChange={e => { setPlaying(false); setCursor(Number(e.target.value)); }}
          />
          <span className="scrubber-label">{cursor + 1} / {total}</span>
        </div>
      </div>

      {/* Progress */}
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>

      {/* Frame display */}
      <div className="timeline-body" ref={bodyRef}>
        {frame && <FrameCard frame={frame} key={cursor} />}

        {/* Mini history strip */}
        {cursor > 0 && (
          <>
            <div style={{ fontSize: '0.72rem', textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-3)', padding:'4px 0' }}>
              Previous commits
            </div>
            {frames.slice(Math.max(0, cursor - 5), cursor).reverse().map(f => (
              <div
                key={f.hash}
                onClick={() => setCursor(f.index)}
                style={{
                  background: 'var(--bg-surface)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)', padding: '10px 14px',
                  cursor: 'pointer', transition: 'border-color 0.15s',
                  display:'flex', gap:12, alignItems:'center',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-hi)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <code style={{ fontSize: '0.75rem', color: 'var(--accent)', flexShrink:0 }}>{f.hash?.slice(0, 7)}</code>
                <span style={{ fontSize:'0.82rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', color:'var(--text-2)' }}>{f.message}</span>
                <span style={{ fontSize:'0.75rem', color:'var(--text-3)', flexShrink:0 }}>{f.author}</span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
