import '@testing-library/jest-dom/vitest';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { cleanup } from '@testing-library/react';
import { server } from './mocks/server.ts';

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  if (typeof localStorage !== 'undefined') {
    localStorage.clear();
  }
  if (typeof document !== 'undefined') {
    delete document.documentElement.dataset.theme;
  }
});

afterAll(() => {
  server.close();
});
