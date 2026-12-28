import { Folder, GitBranch } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { Namespace } from '../../types';

interface NamespaceLinkProps {
  namespace: Namespace;
  showPath: boolean;
  onClick?: () => void;
}

export function NamespaceLink({ namespace, showPath, onClick }: NamespaceLinkProps) {
  const Icon = namespace.kind === 'group' ? Folder : GitBranch;
  return (
    <NavLink
      to={`/${namespace.kind}s/${namespace.id}`}
      className="tree__link"
      title={namespace.path}
      onClick={onClick}
    >
      <Icon size={16} aria-hidden />
      <span className="tree__text">
        <span>{namespace.name}</span>
        {showPath && <small>{namespace.path}</small>}
      </span>
    </NavLink>
  );
}
