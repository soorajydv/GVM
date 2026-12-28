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

  useEffect(() => setIsMenuOpen(pathname === '/'), [pathname]);

  return (
    <div className="workspace">
      <TopBar connection={connection} isMenuOpen={isMenuOpen} onToggleMenu={() => setIsMenuOpen(!isMenuOpen)} />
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
