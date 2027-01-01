import { GameStateSchema, PlayerSettingsSchema } from './schema.ts';
import { createInitialState } from './rules.ts';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, STORAGE_KEY } from './constants.ts';
import type { GameState, PlayerSettings } from './types.ts';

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

export function loadSettings(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = globalThis.localStorage,
  key = SETTINGS_STORAGE_KEY,
): PlayerSettings {
  if (!storage) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }

    const parsedJson: unknown = JSON.parse(raw);
    const result = PlayerSettingsSchema.safeParse(parsedJson);
    if (!result.success) {
      try {
        storage.removeItem(key);
      } catch {
        // ignore
      }
      return { ...DEFAULT_SETTINGS };
    }

    return result.data;
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // ignore
    }
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(
  settings: PlayerSettings,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = globalThis.localStorage,
  key = SETTINGS_STORAGE_KEY,
): boolean {
  if (!storage) return false;
  try {
    const validated = PlayerSettingsSchema.safeParse(settings);
    if (!validated.success) return false;
    storage.setItem(key, JSON.stringify(validated.data));
    return true;
  } catch {
    return false;
  }
}
