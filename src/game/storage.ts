import { GameStateSchema } from './schema.ts';
import { createInitialState } from './rules.ts';
import { STORAGE_KEY } from './constants.ts';
import type { GameState } from './types.ts';

export function loadGameState(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = globalThis.localStorage,
  key = STORAGE_KEY,
): GameState {
  if (!storage) {
    return createInitialState();
  }

  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return createInitialState();
    }

    const parsedJson: unknown = JSON.parse(raw);
    const validationResult = GameStateSchema.safeParse(parsedJson);

    if (!validationResult.success) {
      try {
        storage.removeItem(key);
      } catch {
        // ignore storage errors
      }
      return createInitialState();
    }

    return validationResult.data as GameState;
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // ignore
    }
    return createInitialState();
  }
}

export function saveGameState(
  state: GameState,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = globalThis.localStorage,
  key = STORAGE_KEY,
): boolean {
  if (!storage) return false;
  try {
    const dataToSave: GameState = {
      ...state,
      savedAt: Date.now(),
    };
    storage.setItem(key, JSON.stringify(dataToSave));
    return true;
  } catch {
    return false;
  }
}

export function clearGameState(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = globalThis.localStorage,
  key = STORAGE_KEY,
): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // ignore
  }
}
