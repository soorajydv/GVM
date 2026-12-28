import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from '../../components/Button';
import { useNamespaceList } from '../../hooks/useNamespaces';
import type { Namespace } from '../../types';
import { NamespaceLink } from './NamespaceLink';
import { NamespaceList } from './NamespaceList';

export function GroupNode({ group, showPath }: { group: Namespace; showPath: boolean }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <li>
      <div className="tree__row">
        <IconButton
          icon={ChevronRight}
          className="tree__toggle"
          label={`${isOpen ? 'Collapse' : 'Expand'} ${group.name}`}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        />
        <NamespaceLink namespace={group} showPath={showPath} onClick={() => setIsOpen(true)} />
      </div>
      {isOpen && <GroupChildren groupId={group.id} />}
    </li>
  );
}

/** Mounted only while the group is open, so children load on demand. */
function GroupChildren({ groupId }: { groupId: number }) {
  const subgroups = useNamespaceList(`/groups/${groupId}/subgroups`);
  const projects = useNamespaceList(`/groups/${groupId}/projects`);
  const isEmpty = subgroups.data?.length === 0 && projects.data?.length === 0;

  return (
    <div className="tree__children">
      <NamespaceList query={subgroups} />
      <NamespaceList query={projects} />
      {isEmpty && <p className="browser__note">Nothing in this group.</p>}
    </div>
  );
}
