import React from 'react';
import { Header } from './components/Header.tsx';
import { GameScene } from './components/GameScene.tsx';
import { Controls } from './components/Controls.tsx';
import { Inventory } from './components/Inventory.tsx';
import { DinoCatalog } from './components/DinoCatalog.tsx';
import { Footer } from './components/Footer.tsx';
import { useSettings } from './context/SettingsContext.tsx';

export const App: React.FC = () => {
  const { theme } = useSettings();

  return (
    <main className={`game${theme === 'dark' ? ' theme-dark' : ''}`} aria-label="Дино">
      <Header />
      <GameScene />
      <Controls />
      <Inventory />
      <DinoCatalog />
      <Footer />
    </main>
  );
};

export default App;
