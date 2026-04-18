import { useState } from 'react';
import GraphView      from './GraphView';
import Dashboard      from './Dashboard';
import TimelineReplay from './TimelineReplay';

const TABS = [
  { id: 'graph',    label: '🌐 Graph' },
  { id: 'dashboard', label: '📊 Dashboard' },
  { id: 'timeline', label: '⏱ Timeline' },
];

function useQueryParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

function Landing({ onSubmit }) {
  const [val, setVal] = useState('');
  return (
    <div className="landing">
      <div className="landing-title">GitSense</div>
      <p className="landing-sub">
        Enter a <strong>local repository name</strong> (already parsed on the backend) to explore its commit graph, analytics, and timeline.
      </p>
      <div className="landing-hint" style={{ fontSize:'0.78rem', color:'var(--text-3)', marginBottom:'-8px' }}>
        This is the <code style={{ color:'var(--accent)' }}>repoName</code> returned by <code>/api/repo/parse</code>
      </div>
      <div className="landing-input-row">
        <input
          id="repo-name-input"
          className="landing-input"
          placeholder="e.g. my-project"
          value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && val.trim() && onSubmit(val.trim())}
          autoFocus
        />
        <button id="repo-name-submit" className="btn btn-primary" onClick={() => val.trim() && onSubmit(val.trim())}>
          Explore →
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const urlPath    = useQueryParam('path');
  const [repoName, setRepoName] = useState(urlPath || '');
  const [activeTab, setActiveTab] = useState('graph');

  const handleSubmit = (name) => {
    setRepoName(name);
    // Update URL without reload
    const url = new URL(window.location.href);
    url.searchParams.set('path', name);
    window.history.pushState({}, '', url);
  };

  return (
    <div className="app-shell">
      {/* Header */}
      <header className="header">
        <div className="header-logo">◈ GitSense</div>
        {repoName && (
          <>
            <div className="header-path">repo: <span>{repoName}</span></div>
            <button
              className="btn btn-ghost"
              style={{ marginLeft:'auto', padding:'4px 12px', fontSize:'0.8rem' }}
              onClick={() => { setRepoName(''); window.history.pushState({}, '', window.location.pathname); }}
            >
              ← Change repo
            </button>
          </>
        )}
      </header>

      {/* Tabs — only when a repo is loaded */}
      {repoName && (
        <nav className="tabs">
          {TABS.map(t => (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              className={`tab-btn${activeTab === t.id ? ' active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      )}

      {/* Content */}
      <main className="content">
        {!repoName ? (
          <Landing onSubmit={handleSubmit} />
        ) : (
          <>
            {activeTab === 'graph'     && <GraphView      repoName={repoName} />}
            {activeTab === 'dashboard' && <Dashboard      repoName={repoName} />}
            {activeTab === 'timeline'  && <TimelineReplay repoName={repoName} />}
          </>
        )}
      </main>
    </div>
  );
}
