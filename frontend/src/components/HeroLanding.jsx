import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Monitor, Smartphone, Globe, Download, ArrowRight, Github } from 'lucide-react';
import './HeroLanding.css';

export default function HeroLanding({ onLaunchApp }) {
  const containerRef = useRef(null);
  const titleRef = useRef(null);
  const subtitleRef = useRef(null);
  const cardsRef = useRef(null);
  const footerRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Entrance animations
      const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 1 } });
      
      tl.from(titleRef.current, { y: 50, opacity: 0, delay: 0.2 })
        .from(subtitleRef.current, { y: 30, opacity: 0 }, '-=0.7')
        .from('.glass-card', { 
          y: 40, 
          opacity: 0, 
          stagger: 0.2,
          duration: 0.8
        }, '-=0.5')
        .from(footerRef.current, { y: 20, opacity: 0 }, '-=0.5');

      // Floating animation for blobs
      gsap.to('.blob-1', {
        x: '20%',
        y: '10%',
        duration: 10,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });
      gsap.to('.blob-2', {
        x: '-10%',
        y: '-20%',
        duration: 15,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div className="hero-landing" ref={containerRef}>
      <div className="hero-bg-blob blob-1"></div>
      <div className="hero-bg-blob blob-2"></div>

      <div className="hero-content">
        <header className="mb-5">
          <h1 className="hero-title" ref={titleRef}>GitSense</h1>
          <p className="hero-subtitle" ref={subtitleRef}>
            The ultimate developer's tool for visualizing Git history, 
            tracking dependencies, and gaining deep repo insights.
          </p>
        </header>

        <div className="download-cards" ref={cardsRef}>
          {/* Desktop Card */}
          <div className="glass-card">
            <span className="platform-badge">Recommended</span>
            <div className="card-icon">
              <Monitor size={32} />
            </div>
            <h3 className="card-title">Desktop App</h3>
            <p className="card-description">
              Fully standalone experience. Securely analyze local repositories 
              without any data leaving your machine.
            </p>
            <a href="/downloads/GitSense.exe" className="btn-glass" download>
              <Download size={18} />
              Download for Windows (.exe)
            </a>
          </div>

          {/* Mobile Card */}
          <div className="glass-card">
            <span className="platform-badge">Beta</span>
            <div className="card-icon">
              <Smartphone size={32} />
            </div>
            <h3 className="card-title">Mobile Viewer</h3>
            <p className="card-description">
              Take your repository insights on the go. Perfectly optimized for 
              touch-screen graph exploration.
            </p>
            <a href="/api/download/mobile" className="btn-glass">
              <Download size={18} />
              Download Mobile App
            </a>
          </div>
        </div>

        <footer className="d-flex flex-column align-items-center gap-3" ref={footerRef}>
          <button className="btn-secondary-link" onClick={onLaunchApp}>
            Try Web Version <ArrowRight size={18} />
          </button>
          
          <div className="mt-4 pt-4 border-top border-secondary w-100 d-flex justify-content-center gap-4 text-muted small">
            <span className="d-flex align-items-center gap-1">
              <Github size={14} /> GitHub Open Source
            </span>
            <span>v1.0.0 Alpha</span>
            <span>Made for Developers</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
