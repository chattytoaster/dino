import React from 'react';
import { Outlet, Route, Routes } from 'react-router';
import { Header } from './components/Header.tsx';
import { Navigation } from './components/Navigation.tsx';
import { Footer } from './components/Footer.tsx';
import { GamePage } from './pages/GamePage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { DinoDetailPage } from './pages/DinoDetailPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { useSettings } from './context/SettingsContext.tsx';

const AppLayout: React.FC = () => {
  const { theme } = useSettings();

  return (
    <main className={`game${theme === 'dark' ? ' theme-dark' : ''}`} aria-label="Дино">
      <Header />
      <Navigation />
      <Outlet />
      <Footer />
    </main>
  );
};

export const App: React.FC = () => {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<GamePage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="catalog/:dinoId" element={<DinoDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};

export default App;
