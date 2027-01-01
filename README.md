# Дино

[![CI/CD](https://github.com/chattytoaster/dino/actions/workflows/ci-cd.yml/badge.svg?branch=master)](https://github.com/chattytoaster/dino/actions/workflows/ci-cd.yml)

**Опубликованное приложение:** [https://chattytoaster.github.io/dino/](https://chattytoaster.github.io/dino/)

Веб-игра «Дино» на React, TypeScript и Vite с каталогом динозавров из [Paleobiology Database API](https://paleobiodb.org/data1.2), маршрутизацией с поддержкой прямых ссылок и сохранением прогресса и настроек пользователя.

## Основные возможности

- **Игра-раннер:** прыжки через препятствия, сбор бонусов (щиты, ускорение, очки), подсчёт рекорда, сохранение состояния и имени игрока в `localStorage`.
- **Каталог динозавров:** фильтрация по категориям и текстовый поиск через API партнёра, кеширование и защита от гонок запросов (`@tanstack/react-query`), обработка ошибок и повторная загрузка без перезагрузки страницы.
- **Маршрутизация и прямые ссылки:** разделы `/`, `/catalog` (с query-параметрами `category` и `q`), `/catalog/:dinoId`, корректная работа навигации «Назад / Вперёд», открытие в новой вкладке и страница 404 (в том числе на GitHub Pages).
- **Темы оформления:** переключение светлой и тёмной темы с сохранением выбора между сессиями.

## Локальный запуск

```bash
npm ci
npm run dev       # запуск с реальным API партнёра
npm run dev:mock  # запуск с локальной заглушкой API (http://localhost:4010)
```

## Проверки и сборка

```bash
npm run lint       # проверка линтером (ESLint)
npm run typecheck  # проверка типов (TypeScript)
npm test           # юнит- и компонентные тесты (Vitest + RTL + MSW)
npm run build      # продакшн-сборка в dist/ (с 404.html для SPA на GitHub Pages)
npm run test:e2e   # E2E-тесты Playwright на собранной продакшн-версии (vite preview)
```

## CI/CD

Пайплайн описан в [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) и запускается при создании/обновлении pull request в `master`, а также при каждом push в `master`:

1. **Lint** (`npm run lint`)
2. **Typecheck** (`npm run typecheck`)
3. **Unit & Component Tests** (`npm test`)
4. **Build** (`npm run build` с сохранением артефакта `dist/`)
5. **E2E Tests** (`npm run test:e2e` поверх того же собранного артефакта `dist/`; при падении сохраняются `playwright-report/` и `test-results/` со скриншотами, видео и trace-файлами)
6. **Deploy to GitHub Pages** — выполняется **только** при `push` в `master` после успешного прохождения всех проверок, публикуя тот же артефакт сборки `dist/`. Concurrency-группы исключают перезапись более новой версии более ранней.
