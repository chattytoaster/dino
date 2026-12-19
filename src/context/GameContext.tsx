import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchDinoById, type PartnerDino } from '../api/partnerDino.ts';
import { GameEngine } from '../game/engine.ts';
import type { GameState } from '../game/types.ts';

export type SelectedDinoStatus = 'default' | 'loading' | 'ready' | 'missing' | 'error';

export interface SelectedDinoState {
  selectedDinoId: string | null;
  selectedDino: PartnerDino | null;
  status: SelectedDinoStatus;
  errorMessage: string | null;
  retry: () => void;
}

export interface GameActions {
  start: () => void;
  jump: () => void;
  setPlayerName: (name: string) => void;
  removeItem: (id: string) => void;
  clearItems: () => void;
  setSelectedDinoId: (id: string | null) => void;
}

const GameEngineContext = createContext<GameEngine | null>(null);
const GameActionsContext = createContext<GameActions | null>(null);
const SelectedDinoContext = createContext<SelectedDinoState | null>(null);

export interface GameProviderProps {
  children: React.ReactNode;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  engine?: GameEngine;
}

function isInteractiveKeyboardTarget(target: EventTarget | null, code: string): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.closest('input, textarea, select, [contenteditable="true"]')) {
    return true;
  }
  if (code === 'Space' && target.closest('button, a, [role="button"]')) {
    return true;
  }
  return false;
}

export const GameProvider: React.FC<GameProviderProps> = ({
  children,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  engine: providedEngine,
}) => {
  const engine = useMemo(
    () => providedEngine ?? new GameEngine({ storage, autoStartLoop: false }),
    [providedEngine, storage],
  );

  const selectedDinoId = useSyncExternalStore(
    engine.subscribe,
    () => engine.getSnapshot().selectedDinoId,
  );

  useEffect(() => {
    const handlePointerClick = (e: MouseEvent) => {
      if (e.detail > 0 && e.target instanceof HTMLElement) {
        const interactive = e.target.closest('button, a');
        if (interactive instanceof HTMLElement) {
          interactive.blur();
        }
      }
    };

    const handleBeforeUnload = () => {
      engine.save();
    };

    window.addEventListener('click', handlePointerClick);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('click', handlePointerClick);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      engine.save();
      engine.detach();
    };
  }, [engine]);

  const start = useCallback(() => engine.start(), [engine]);
  const jump = useCallback(() => engine.jump(), [engine]);
  const setPlayerName = useCallback((name: string) => engine.setPlayerName(name), [engine]);
  const removeItem = useCallback((id: string) => engine.removeItem(id), [engine]);
  const clearItems = useCallback(() => engine.clearItems(), [engine]);
  const setSelectedDinoId = useCallback(
    (id: string | null) => engine.setSelectedDinoId(id),
    [engine],
  );

  const actions = useMemo<GameActions>(
    () => ({
      start,
      jump,
      setPlayerName,
      removeItem,
      clearItems,
      setSelectedDinoId,
    }),
    [start, jump, setPlayerName, removeItem, clearItems, setSelectedDinoId],
  );

  const selectedDinoQuery = useQuery({
    queryKey: ['partner-dino', selectedDinoId],
    queryFn: ({ signal }) => fetchDinoById(selectedDinoId!, { signal }),
    enabled: Boolean(selectedDinoId),
  });

  const retrySelectedDino = useCallback(() => {
    void selectedDinoQuery.refetch();
  }, [selectedDinoQuery]);

  const selectedDinoValue = useMemo<SelectedDinoState>(() => {
    if (!selectedDinoId) {
      return {
        selectedDinoId: null,
        selectedDino: null,
        status: 'default',
        errorMessage: null,
        retry: retrySelectedDino,
      };
    }

    if (selectedDinoQuery.isPending) {
      return {
        selectedDinoId,
        selectedDino: null,
        status: 'loading',
        errorMessage: null,
        retry: retrySelectedDino,
      };
    }

    if (selectedDinoQuery.isError) {
      return {
        selectedDinoId,
        selectedDino: null,
        status: 'error',
        errorMessage:
          selectedDinoQuery.error instanceof Error
            ? selectedDinoQuery.error.message
            : 'Не удалось загрузить данные о выбранном динозавре.',
        retry: retrySelectedDino,
      };
    }

    if (selectedDinoQuery.data === null) {
      return {
        selectedDinoId,
        selectedDino: null,
        status: 'missing',
        errorMessage: null,
        retry: retrySelectedDino,
      };
    }

    return {
      selectedDinoId,
      selectedDino: selectedDinoQuery.data ?? null,
      status: 'ready',
      errorMessage: null,
      retry: retrySelectedDino,
    };
  }, [
    selectedDinoId,
    selectedDinoQuery.isPending,
    selectedDinoQuery.isError,
    selectedDinoQuery.error,
    selectedDinoQuery.data,
    retrySelectedDino,
  ]);

  return (
    <GameEngineContext.Provider value={engine}>
      <GameActionsContext.Provider value={actions}>
        <SelectedDinoContext.Provider value={selectedDinoValue}>
          {children}
        </SelectedDinoContext.Provider>
      </GameActionsContext.Provider>
    </GameEngineContext.Provider>
  );
};

export function useGameSelector<T>(selector: (state: GameState) => T): T {
  const engine = useContext(GameEngineContext);
  if (!engine) {
    throw new Error('useGameSelector должен использоваться внутри GameProvider');
  }
  return useSyncExternalStore(engine.subscribe, () => selector(engine.getSnapshot()));
}

export function useGameState(): GameState {
  return useGameSelector((state) => state);
}

export function useGameActions(): GameActions {
  const ctx = useContext(GameActionsContext);
  if (!ctx) {
    throw new Error('useGameActions должен использоваться внутри GameProvider');
  }
  return ctx;
}

export function useSelectedDino(): SelectedDinoState {
  const ctx = useContext(SelectedDinoContext);
  if (!ctx) {
    throw new Error('useSelectedDino должен использоваться внутри GameProvider');
  }
  return ctx;
}

export function useGameSceneLifecycle(): void {
  const engine = useContext(GameEngineContext);
  if (!engine) {
    throw new Error('useGameSceneLifecycle должен использоваться внутри GameProvider');
  }

  useEffect(() => {
    engine.attach();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.code !== 'ArrowUp') {
        return;
      }
      if (isInteractiveKeyboardTarget(e.target, e.code)) {
        return;
      }

      e.preventDefault();
      engine.jump();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      engine.save();
      engine.detach();
    };
  }, [engine]);
}
