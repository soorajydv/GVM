import { useEffect, useState, type CSSProperties, type PointerEvent } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { NamespaceBrowser } from '../features/browser/NamespaceBrowser';
import type { Connection } from '../types';
import { TopBar } from './TopBar';
import './workspace.css';

/** On narrow screens the sidebar is a drawer; on wide ones it is always visible. */
export function Workspace({ connection }: { connection: Connection }) {
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(pathname === '/');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = window.localStorage.getItem('gvm-theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = Number(window.localStorage.getItem('gvm-sidebar-width'));
    return Number.isFinite(saved) && saved >= 220 && saved <= 560 ? saved : 360;
  });
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => setIsMenuOpen(pathname === '/'), [pathname]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('gvm-theme', theme);
  }, [theme]);
  useEffect(() => window.localStorage.setItem('gvm-sidebar-width', String(sidebarWidth)), [sidebarWidth]);

  const resizeSidebar = (clientX: number) => {
    const maxWidth = Math.max(220, Math.min(560, window.innerWidth - 420));
    setSidebarWidth(Math.min(maxWidth, Math.max(220, clientX)));
  };
  const startResize = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsResizing(true);
    resizeSidebar(event.clientX);
  };

  return (
    <div className={`workspace${isResizing ? ' workspace--resizing' : ''}`} style={{ '--sidebar-width': `${sidebarWidth}px` } as CSSProperties}>
      <TopBar
        connection={connection}
        isMenuOpen={isMenuOpen}
        theme={theme}
        onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
        onToggleMenu={() => setIsMenuOpen(!isMenuOpen)}
      />
      <aside className={isMenuOpen ? 'sidebar sidebar--open' : 'sidebar'}>
        <NamespaceBrowser />
      </aside>
      <div
        className="workspace__resizer"
        role="separator"
        aria-label="Resize sidebar"
        aria-orientation="vertical"
        aria-valuemin={220}
        aria-valuemax={560}
        aria-valuenow={sidebarWidth}
        tabIndex={0}
        onPointerDown={startResize}
        onPointerMove={(event) => { if (isResizing) resizeSidebar(event.clientX); }}
        onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); setIsResizing(false); }}
        onPointerCancel={() => setIsResizing(false)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') { event.preventDefault(); setSidebarWidth((width) => Math.max(220, width - 16)); }
          if (event.key === 'ArrowRight') { event.preventDefault(); setSidebarWidth((width) => Math.min(560, width + 16)); }
        }}
      />
      {isMenuOpen && <div className="scrim" onClick={() => setIsMenuOpen(false)} />}
      <main className="workspace__main">
        <Outlet />
      </main>
    </div>
  );
}
