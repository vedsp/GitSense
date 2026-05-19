import { useState, useEffect } from 'react';
import Lenis from 'lenis';

import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import GraphView from './GraphView';
import Dashboard from './Dashboard';
import Timeline from './Timeline';
import FileExplorer from './FileExplorer';

function useQueryParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

function Landing({ onSubmit }) {
  const [val, setVal] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleExplore = async () => {
    const input = val.trim();
    if (!input) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('http://localhost:3001/api/repo/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: input })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to parse repository');
      }

      // Backend parsed successfully, pass the resulting repoName back to parent
      onSubmit(data.repoName);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="landing-container d-flex flex-column align-items-center text-center">
      <h1 className="mb-4" style={{ fontSize: '3.5rem', fontWeight: 800 }}>CodeTrail</h1>
      <p className="text-muted mb-4" style={{ maxWidth: '600px', fontSize: '1.1rem' }}>
        Enter a local repository path OR a GitHub URL to explore its commit graph, analytics, and timeline.
      </p>

      {error && (
        <div className="alert alert-danger mb-4 w-100" style={{ maxWidth: '500px' }}>
          ⚠ {error}
        </div>
      )}

      <div className="d-flex gap-2 mb-5" style={{ maxWidth: '500px', width: '100%' }}>
        <input
          id="repo-name-input"
          className="form-control form-control-lg bg-dark text-light border-secondary mono"
          placeholder="e.g. https://github.com/facebook/react"
          value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleExplore()}
          autoFocus
          disabled={loading}
        />
        <button id="repo-name-submit" className="btn btn-primary btn-lg px-4 d-flex align-items-center" onClick={handleExplore} disabled={loading}>
          {loading ? (
            <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Parsing...</>
          ) : (
            'Explore'
          )}
        </button>
      </div>

      {/* Download App Section */}
      <div className="card bg-dark border-secondary mt-4 w-100" style={{ maxWidth: '600px', textAlign: 'left' }}>
        <div className="card-body p-4">
          <div className="d-flex align-items-center mb-3">
            <h4 className="card-title fw-bold m-0 d-flex align-items-center">
              <span className="me-2 text-primary" style={{ fontSize: '1.5rem' }}>⬇️</span>
              Download CodeTrail Desktop
            </h4>
          </div>
          <p className="text-muted mb-4">
            Get the standalone executable to parse your local Git repositories securely without depending on any cloud services.
          </p>
          <div className="d-flex gap-2">
            <a href="https://github.com/vedsp/CodeTrail/releases" target="_blank" rel="noopener noreferrer" className="btn btn-outline-light d-flex align-items-center">
              <span className="me-2">🪟</span> Download for Windows (.exe)
            </a>
          </div>

          <div className="alert alert-warning mt-4 mb-0" style={{ fontSize: '0.9rem', backgroundColor: 'rgba(255,193,7,0.1)', border: '1px solid rgba(255,193,7,0.4)', color: '#ffc107' }}>
            <strong>⚠️ Antivirus Notice:</strong> Because this app bundles a Node.js server, Windows Defender or other antivirus tools might flag it down as an unrecognized executable.
            This is a common false-positive for locally compiled `.exe` files. It is safe to click "Run anyway".
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const urlPath = useQueryParam('path');
  const [repoName, setRepoName] = useState(urlPath || '');
  const [activeTab, setActiveTab] = useState('graph');

  useEffect(() => {
    // Initialize Lenis for smooth scrolling
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    return () => lenis.destroy();
  }, []);

  const handleSubmit = (name) => {
    setRepoName(name);
    const url = new URL(window.location.href);
    url.searchParams.set('path', name);
    window.history.pushState({}, '', url);
  };

  const handleClearRepo = () => {
    setRepoName('');
    window.history.pushState({}, '', window.location.pathname);
  };

  return (
    <>
      <Topbar repoName={repoName} onClearRepo={handleClearRepo} />

      {!repoName ? (
        <div className="container d-flex align-items-center justify-content-center" style={{ minHeight: 'calc(100vh - 56px)' }}>
          <Landing onSubmit={handleSubmit} />
        </div>
      ) : (
        <div className="container-fluid px-0">
          <div className="row g-0">
            {/* Sidebar Column */}
            <div className="col-md-3 col-lg-2">
              <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
            </div>

            {/* Main Content Column */}
            <div className="col-md-9 col-lg-10 CodeTrail-main">
              {activeTab === 'graph' && <GraphView repoName={repoName} />}
              {activeTab === 'explorer' && <FileExplorer repoName={repoName} />}
              {activeTab === 'dashboard' && <Dashboard repoName={repoName} />}
              {activeTab === 'timeline' && <Timeline repoName={repoName} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
