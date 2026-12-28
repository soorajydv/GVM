import { LogOut, Menu, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, IconButton } from '../components/Button';
import { useToast } from '../components/Toaster';
import { useDisconnect } from '../hooks/useSession';
import type { Connection } from '../types';

interface TopBarProps {
  connection: Connection;
  isMenuOpen: boolean;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onToggleMenu: () => void;
}

export function TopBar({ connection, isMenuOpen, theme, onToggleTheme, onToggleMenu }: TopBarProps) {
  const disconnect = useDisconnect();
  const toast = useToast();

  return (
    <header className="topbar">
      <IconButton
        icon={Menu}
        label="Groups and projects"
        className="topbar__menu"
        aria-expanded={isMenuOpen}
        onClick={onToggleMenu}
      />
      <Link to="/" className="topbar__brand">
        <img src="/favicon.svg" alt="" width={24} height={24} />
        <span>Variable Manager</span>
      </Link>
      <p className="topbar__account">
        @{connection.user.username} on {new URL(connection.gitlabUrl).host}
      </p>
      <IconButton
        icon={theme === 'dark' ? Sun : Moon}
        label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        className="topbar__theme"
        onClick={onToggleTheme}
      />
      <Button
        icon={LogOut}
        busy={disconnect.isPending}
        onClick={() => disconnect.mutate(undefined, { onError: (error) => toast(error.message, 'danger') })}
      >
        Disconnect
      </Button>
    </header>
  );
}
