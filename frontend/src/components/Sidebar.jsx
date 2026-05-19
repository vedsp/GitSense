import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export default function Sidebar({ activeTab, setActiveTab }) {
  const navRef = useRef(null);

  const tabs = [
    { id: 'graph', label: 'Graph', icon: '🌐' },
    { id: 'explorer', label: 'Explorer', icon: '📂' },
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'timeline', label: 'Timeline', icon: '⏱' },
  ];

  // GSAP Hover effect for sidebar items
  const handleMouseEnter = (e) => {
    gsap.to(e.currentTarget, { backgroundColor: '#1f242c', x: 2, duration: 0.2 });
  };
  const handleMouseLeave = (e) => {
    gsap.to(e.currentTarget, { backgroundColor: 'transparent', x: 0, duration: 0.2 });
  };

  useEffect(() => {
    // animate entrance of the sidebar items
    if (navRef.current) {
      gsap.fromTo(navRef.current.children,
        { opacity: 0, x: -10 },
        { opacity: 1, x: 0, stagger: 0.1, duration: 0.4, ease: "power2.out" }
      );
    }
  }, []);

  return (
    <div className="CodeTrail-sidebar p-3">
      <div className="mb-4 px-2">
        <h6 className="text-uppercase text-muted" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>Views</h6>
      </div>
      <nav className="nav flex-column gap-1" ref={navRef}>
        {tabs.map(t => (
          <button
            key={t.id}
            className={`nav-link text-start btn btn-link text-decoration-none px-3 py-2 ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => setActiveTab(t.id)}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{
              color: activeTab === t.id ? 'var(--text-primary)' : 'var(--text-muted)',
              backgroundColor: activeTab === t.id ? '#1f242c' : 'transparent',
              border: 'none',
              borderRadius: '4px'
            }}
          >
            <span className="me-2">{t.icon}</span> {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
