import React, { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { GameEngine } from './game/engine.ts';
import { MAX_ACTIVE_ITEMS } from './game/constants.ts';
import { Header } from './components/Header.tsx';
import { GameScene } from './components/GameScene.tsx';
import { Controls } from './components/Controls.tsx';
import { Inventory } from './components/Inventory.tsx';
import { Footer } from './components/Footer.tsx';

export const App: React.FC = () => {
  const engine = useMemo(() => new GameEngine(), []);
  const state = useSyncExternalStore(engine.subscribe, engine.getSnapshot);

  useEffect(() => {
    engine.attach();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        engine.jump();
      }
    };

    const handleBeforeUnload = () => {
      engine.save();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      engine.detach();
    };
  }, [engine]);

  const handleStart = useCallback(() => {
    engine.start();
  }, [engine]);

  const handleJump = useCallback(() => {
    engine.jump();
  }, [engine]);

  const handlePlayerNameChange = useCallback(
    (name: string) => {
      engine.setPlayerName(name);
    },
    [engine],
  );

  const handleAddItem = useCallback(
    (type: 'shield' = 'shield') => {
      engine.addItem(type);
    },
    [engine],
  );

  const handleRemoveItem = useCallback(
    (id: string) => {
      engine.removeItem(id);
    },
    [engine],
  );

  const handleClearItems = useCallback(() => {
    engine.clearItems();
  }, [engine]);

  return (
    <main className="game" aria-label="Дино">
      <Header score={state.score} record={state.record} />

      <GameScene
        player={state.player}
        obstacles={state.obstacles}
        collectibles={state.collectibles}
        status={state.status}
        score={state.score}
        activeItems={state.activeItems}
        onJump={handleJump}
      />

      <Controls
        playerName={state.playerName}
        status={state.status}
        onPlayerNameChange={handlePlayerNameChange}
        onStart={handleStart}
        onJump={handleJump}
      />

      <Inventory
        items={state.activeItems}
        maxItems={MAX_ACTIVE_ITEMS}
        onAddItem={handleAddItem}
        onRemoveItem={handleRemoveItem}
        onClearItems={handleClearItems}
      />

      <Footer />
    </main>
  );
};

export default App;
