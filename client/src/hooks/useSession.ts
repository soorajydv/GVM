import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { sessionKey } from '../api/queryClient';
import { connect, disconnect, getSession } from '../api/session';
import type { SessionState } from '../types';

export const useSession = () => useQuery({ queryKey: sessionKey, queryFn: getSession, staleTime: Infinity });

/** Data loaded with one token must not be shown to the next one. */
function useDropAccountData() {
  const queryClient = useQueryClient();
  return () => queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] });
}

export function useConnect() {
  const queryClient = useQueryClient();
  const dropAccountData = useDropAccountData();
  return useMutation({
    mutationFn: connect,
    onSuccess: (state) => {
      dropAccountData();
      queryClient.setQueryData(sessionKey, state);
    },
  });
}

export function useDisconnect() {
  const queryClient = useQueryClient();
  const dropAccountData = useDropAccountData();
  return useMutation({
    mutationFn: disconnect,
    onSuccess: () => {
      queryClient.setQueryData<SessionState>(sessionKey, (state) => state && { ...state, connection: null });
      dropAccountData();
    },
  });
}
