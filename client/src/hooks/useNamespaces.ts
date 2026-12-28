import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { getNamespace, listNamespaces, type NamespaceListPath } from '../api/namespaces';
import type { VariableOwner } from '../api/variables';

export const useNamespaceList = (path: NamespaceListPath, search = '') =>
  useInfiniteQuery({
    queryKey: ['namespaces', path, search],
    queryFn: ({ pageParam }) => listNamespaces(path, pageParam, search),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    select: (data) => data.pages.flatMap((page) => page.items),
  });

export type NamespaceListQuery = ReturnType<typeof useNamespaceList>;

export const useNamespace = ({ kind, id }: VariableOwner) =>
  useQuery({ queryKey: ['namespace', kind, id], queryFn: () => getNamespace(kind, id) });
