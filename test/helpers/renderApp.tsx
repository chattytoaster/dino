import React from 'react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import { SettingsProvider } from '../../src/context/SettingsContext.tsx';
import { GameProvider } from '../../src/context/GameContext.tsx';
import type { GameEngine } from '../../src/game/engine.ts';

export interface RenderWithProvidersOptions {
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  engine?: GameEngine;
  queryClient?: QueryClient;
  initialEntries?: string[];
}

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });
}

export function renderWithProviders(
  ui: React.ReactElement,
  options: RenderWithProvidersOptions = {},
): RenderResult & { queryClient: QueryClient } {
  const queryClient = options.queryClient ?? createTestQueryClient();
  const storage = options.storage ?? localStorage;
  const initialEntries = options.initialEntries ?? ['/'];

  const result = render(
    <QueryClientProvider client={queryClient}>
      <SettingsProvider storage={storage}>
        <GameProvider storage={storage} engine={options.engine}>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </GameProvider>
      </SettingsProvider>
    </QueryClientProvider>,
  );

  return {
    ...result,
    queryClient,
  };
}
