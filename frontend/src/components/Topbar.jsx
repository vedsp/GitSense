import React from 'react';

export default function Topbar({ repoName, onClearRepo }) {
  return (
    <header className="gitsense-topbar d-flex align-items-center px-4">
      <div className="d-flex align-items-center me-4">
        <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: 'var(--git-accent)', marginRight: '10px' }}></div>
        <span className="fw-bold" style={{ fontSize: '1.1rem', letterSpacing: '-0.02em' }}>GitSense</span>
      </div>
      
      {repoName && (
        <>
          <div className="d-flex align-items-center ms-2" style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '1rem' }}>
            <span className="text-muted small me-2">Repository</span>
            <span className="mono fw-bold text-primary">{repoName}</span>
          </div>

          <div className="ms-auto d-flex align-items-center gap-3">
            <span className="badge bg-secondary text-light">main</span>
            <button 
              className="btn btn-sm btn-outline-secondary"
              onClick={onClearRepo}
            >
              Close Repo
            </button>
          </div>
        </>
      )}
    </header>
  );
}
