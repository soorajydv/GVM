import { useState } from 'react';
import { SearchInput } from '../../components/SearchInput';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useNamespaceList } from '../../hooks/useNamespaces';
import { NamespaceList } from './NamespaceList';
import './browser.css';

const VIEWS = [
  { path: '/groups', label: 'Groups' },
  { path: '/projects', label: 'Projects' },
] as const;

type View = (typeof VIEWS)[number];

export function NamespaceBrowser() {
  const [view, setView] = useState<View>(VIEWS[0]);
  const [search, setSearch] = useState('');
  const settledSearch = useDebouncedValue(search.trim());

  return (
    <nav className="browser" aria-label="Groups and projects">
      <div className="browser__controls">
        <div className="segmented">
          {VIEWS.map((option) => (
            <button
              key={option.path}
              type="button"
              aria-pressed={option === view}
              onClick={() => setView(option)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <SearchInput value={search} label={`Search ${view.label.toLowerCase()}`} onChange={setSearch} />
      </div>
      <div className="browser__list">
        <RootList key={`${view.path}:${settledSearch}`} view={view} search={settledSearch} />
      </div>
    </nav>
  );
}

function RootList({ view, search }: { view: View; search: string }) {
  const query = useNamespaceList(view.path, search);
  const noun = view.label.toLowerCase();
  const isFlat = view.path === '/projects' || search !== '';

  return (
    <>
      <NamespaceList query={query} showPath={isFlat} />
      {query.data?.length === 0 && (
        <p className="browser__note">{search ? `No ${noun} match “${search}”.` : `You are not a member of any ${noun}.`}</p>
      )}
    </>
  );
}
