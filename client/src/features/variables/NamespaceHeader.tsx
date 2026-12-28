import { ExternalLink } from 'lucide-react';
import type { VariableOwner } from '../../api/variables';
import { useNamespace } from '../../hooks/useNamespaces';

export function NamespaceHeader({ owner }: { owner: VariableOwner }) {
  const { data: namespace } = useNamespace(owner);
  const kindLabel = owner.kind === 'group' ? 'Group' : 'Project';

  return (
    <header className="namespace-header">
      <h1>{namespace?.name ?? `${kindLabel} ${owner.id}`}</h1>
      <p>
        {kindLabel}
        {namespace && (
          <a href={namespace.webUrl} target="_blank" rel="noreferrer">
            {namespace.path}
            <ExternalLink size={14} aria-label="(opens GitLab)" />
          </a>
        )}
      </p>
      {owner.kind === 'group' && <p>Every subgroup and project in this group inherits these variables.</p>}
    </header>
  );
}
