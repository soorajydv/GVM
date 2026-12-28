import { useEffect, useState } from 'react';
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

  useEffect(() => setIsMenuOpen(pathname === '/'), [pathname]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('gvm-theme', theme);
  }, [theme]);

  return (
    <div className="workspace">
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
      {isMenuOpen && <div className="scrim" onClick={() => setIsMenuOpen(false)} />}
      <main className="workspace__main">
        <Outlet />
      </main>
    </div>
  );
}
