/**
 * The one React Query harness for tests (hooks and screens): a fresh client
 * with retries off, the provider as a `wrapper`, and a render that hands the
 * client back so a test can seed, spy on or refetch it.
 */
import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';

/**
 * A fresh client: a failed read settles at once instead of retrying. Pass
 * `queries` or `mutations` options to add to that (a hook's own `retry`
 * still wins, so `retryDelay: 0` keeps one that retries fast).
 */
export function testQueryClient(over: DefaultOptions = {}): QueryClient {
  return new QueryClient({
    defaultOptions: { ...over, queries: { retry: false, ...over.queries } },
  });
}

/**
 * The provider around `children`, for `renderHook` / `render`'s `wrapper`:
 * the client given, else a fresh `testQueryClient()` per mount. A getter
 * (`() => qc`) is read at mount, for a client made in `beforeEach` or with
 * options of its own.
 */
export function queryWrapper(client?: QueryClient | (() => QueryClient)) {
  return function QueryWrapper({ children }: { children: ReactNode }) {
    const [qc] = useState(() =>
      client instanceof QueryClient ? client : (client ?? testQueryClient)(),
    );
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

/** `render` inside a query client (a fresh one unless given), returned as `qc`. */
export function renderWithClient(
  ui: ReactNode,
  qc: QueryClient = testQueryClient(),
  options: Omit<RenderOptions, 'wrapper'> = {},
) {
  return { ...render(ui, { ...options, wrapper: queryWrapper(qc) }), qc };
}
