import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import type { SessionState } from '../types';
import { ApiError } from './http';

export const sessionKey = ['session'] as const;

/** An expired session or a revoked token sends the user back to the connect screen. */
function handleError(error: Error) {
  if (error instanceof ApiError && error.status === 401) {
    queryClient.setQueryData<SessionState>(sessionKey, (state) => state && { ...state, connection: null });
  }
}

const isRetryable = (error: Error) => !(error instanceof ApiError) || error.status === 0 || error.status >= 500;

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleError }),
  mutationCache: new MutationCache({ onError: handleError }),
  defaultOptions: {
    queries: { staleTime: 30_000, retry: (failures, error) => failures < 1 && isRetryable(error) },
  },
});
