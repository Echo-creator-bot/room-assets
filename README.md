# Room & Assets

Fullstack-приложение для учёта аудиторий, инвентаря и бронирований.

## Демо

- **Фронтенд (GitHub Pages):** https://echo-creator-bot.github.io/room-assets/
- **Бэкенд (Render):** https://room-assets-7phb.onrender.com
- **OpenAPI:** https://room-assets-7phb.onrender.com/openapi.json

## Стек

- **Фронтенд:** TypeScript, React 19, Vite 8, MUI, MSW (моки), axios, clsx
- **Бэкенд:** Node.js, Fastify 5, Prisma 6, PostgreSQL 17, TypeBox, Swagger
- **Инфраструктура:** Docker Compose, NGINX, Scalar
- **CI/CD:** GitHub Actions, GitHub Pages, Render

## Структура проекта
room-assets/
├── frontend/ # React + Vite + TS
│ ├── src/
│ │ ├── api/ # axios-инстанс, запросы
│ │ ├── components/# Button, Header, RoomsTable
│ │ ├── context/ # AuthProvider (localStorage)
│ │ ├── mocks/ # MSW (data, handlers, browser)
│ │ ├── pages/ # (заготовка)
│ │ └── ...
│ └── Dockerfile
├── backend/ # Fastify + Prisma
│ ├── src/
│ │ ├── plugins/ # prisma.ts
│ │ ├── app.ts # маршруты, обработчики ошибок
│ │ ├── server.ts # запуск + graceful shutdown
│ │ └── types.ts # TypeBox-схемы
│ ├── prisma/ # schema.prisma + миграции
│ └── Dockerfile
├── nginx/ # единая точка входа (dev)
├── compose.base.yaml
├── compose.dev.yaml
└── .github/workflows/ # CI/CD

## Фронтенд

- **Структура:** folder-by-type (`components`, `api`, `context`, `mocks`, `utils`).
- **State-management:** React Context API (`AuthProvider`) для авторизации + локальное состояние компонентов (`useState`/`useEffect`).
- **Обработка ошибок:** в `RoomsTable` — `try/catch`, состояния `loading`/`error`, вывод сообщения пользователю.
- **Моки:** MSW перехватывает `/api/rooms` в dev-режиме (можно включить через `VITE_USE_MOCKS=true`).
- **Стили:** CSS-модули + MUI.

## Бэкенд

- **Фреймворк:** Fastify 5 с плагинами `helmet`, `cors`, `rate-limit`, `swagger`.
- **ORM:** Prisma 6, модели `User`, `Room`, `Booking`.
- **Валидация:** TypeBox-схемы (`@sinclair/typebox` + `@fastify/type-provider-typebox`).
- **Обработка ошибок:** единый `setErrorHandler` (формат Problem Details RFC 9457), `setNotFoundHandler`.
- **Маршруты:** `/api/health`, `/api/users`, `/api/rooms` (GET, POST), `/openapi.json`.

## CI/CD

- **Frontend workflow** (`.github/workflows/frontend.yml`):
  - Триггеры: `push` в `master` (при изменениях в `frontend/**`), `pull_request`, `workflow_dispatch`.
  - Шаги: `npm ci` → `npm run build -- --base=/room-assets/` → деплой артефакта на GitHub Pages.
- **Backend:** Render автоматически пересобирает Docker-образ при каждом пуше в `master` (Auto-Deploy On Commit).
  - При старте контейнера выполняется `prisma migrate deploy` → миграции применяются к PostgreSQL на Render.
- **Секреты:** `.env` не коммитится, `DATABASE_URL` задаётся в Render Environment Variables.

## Самая интересная тема

Наиболее интересной оказалась настройка CI/CD и связка GitHub Pages ↔ Render: пришлось разобраться с CORS, `VITE_API_URL` и тем, как Vite вшивает переменные окружения в момент сборки. Планирую развиваться в этом направлении.

## Пожелания по курсу

Хотелось бы больше примеров с деплоем и разбором типичных ошибок (CORS, переменные окружения, миграции на хостинге).