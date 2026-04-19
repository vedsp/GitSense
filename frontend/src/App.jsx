import { useState, useEffect } from 'react';
import Lenis from 'lenis';

import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import GraphView from './GraphView';
import Dashboard from './Dashboard';
import Timeline from './Timeline'; // We will create this from TimelineReplay.jsx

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
    <div className="landing-container">
      <h1 className="mb-4" style={{ fontSize: '3rem', fontWeight: 800 }}>GitSense</h1>
      <p className="text-muted mb-4" style={{ maxWidth: '500px' }}>
        Enter a local repository path OR a GitHub URL to explore its commit graph, analytics, and timeline. 
      </p>
      
      {error && (
        <div className="alert alert-danger mb-4 w-100" style={{ maxWidth: '400px' }}>
          ⚠ {error}
        </div>
      )}

      <div className="d-flex gap-2" style={{ maxWidth: '400px', width: '100%' }}>
        <input
          id="repo-name-input"
          className="form-control bg-dark text-light border-secondary mono"
          placeholder="e.g. https://github.com/facebook/react"
          value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleExplore()}
          autoFocus
          disabled={loading}
        />
        <button id="repo-name-submit" className="btn btn-primary px-4 d-flex align-items-center" onClick={handleExplore} disabled={loading}>
          {loading ? (
            <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Parsing...</>
          ) : (
            'Explore'
          )}
        </button>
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
            <div className="col-md-9 col-lg-10 gitsense-main">
              {activeTab === 'graph'     && <GraphView repoName={repoName} />}
              {activeTab === 'dashboard' && <Dashboard repoName={repoName} />}
              {activeTab === 'timeline'  && <Timeline repoName={repoName} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
