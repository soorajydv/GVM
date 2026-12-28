import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import type { NamespaceListQuery } from '../../hooks/useNamespaces';
import { GroupNode } from './GroupNode';
import { NamespaceLink } from './NamespaceLink';

interface NamespaceListProps {
  query: NamespaceListQuery;
  /** Show full paths, for lists where the surrounding tree gives no context. */
  showPath?: boolean;
}

export function NamespaceList({ query, showPath = false }: NamespaceListProps) {
  if (query.isPending) return <Skeleton rows={3} label="Loading" />;

  return (
    <>
      <ul className="tree">
        {query.data?.map((namespace) =>
          namespace.kind === 'group' ? (
            <GroupNode key={namespace.id} group={namespace} showPath={showPath} />
          ) : (
            <li key={namespace.id} className="tree__row tree__row--leaf">
              <NamespaceLink namespace={namespace} showPath={showPath} />
            </li>
          ),
        )}
      </ul>
      {query.error && (
        <div className="browser__note" role="alert">
          <p>{query.error.message}</p>
          <Button onClick={() => (query.data ? query.fetchNextPage() : query.refetch())}>Try again</Button>
        </div>
      )}
      {query.hasNextPage && !query.error && (
        <div className="browser__more">
          <Button busy={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
            Load more
          </Button>
        </div>
      )}
    </>
  );
}
