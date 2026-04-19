import React from 'react';

export default function Topbar({ repoName, onClearRepo }) {
  const handleQuit = async () => {
    if (window.confirm("Are you sure you want to stop the GitSense local server?")) {
      try {
        await fetch('/api/shutdown', { method: 'POST' });
        window.close(); // Try closing the browser tab
        document.body.innerHTML = "<div style='padding:50px;text-align:center;color:white;font-family:sans-serif;'><h2>Server Stopped</h2><p>You can now safely close this window.</p></div>";
      } catch (e) {
        console.error(e);
      }
    }
  };

  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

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
        </>
      )}

      <div className="ms-auto d-flex align-items-center gap-3">
        {repoName && (
          <>
            <span className="badge bg-secondary text-light">main</span>
            <button className="btn btn-sm btn-outline-secondary" onClick={onClearRepo}>
              Close Repo
            </button>
          </>
        )}
        {isLocalhost && (
          <button className="btn btn-sm btn-outline-danger ms-2" onClick={handleQuit} title="Stop the local GitSense backend server">
            Quit Local App
          </button>
        )}
      </div>
    </header>
  );
}
