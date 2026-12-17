# Room & Assets — Room Booking

Fullstack-приложение для бронирования аудиторий в университете.

## Демо

- **Фронтенд (GitHub Pages):** https://echo-creator-bot.github.io/room-assets/
- **Бэкенд (Render):** https://room-assets-7phb.onrender.com
- **OpenAPI:** https://room-assets-7phb.onrender.com/openapi.json

## Функционал

- **Каталог аудиторий** с поиском, фильтром по занятости и выбором даты.
- **Бронирование на день**: одна аудитория — одна бронь на дату (проверка пересечений на бэкенде).
- **Аутентификация**: регистрация и вход через БД (bcrypt-хеширование паролей).
- **Роли**: гость (только просмотр каталога), пользователь (бронирование, свои настройки), администратор (управление аудиториями и всеми бронями).
- **Настройки профиля**: редактирование имени, фамилии, occupation; выход.
- **Страница «О проекте»** по клику на логотип.

## Стек

- **Фронтенд:** TypeScript, React 19, Vite 8, MUI, axios, clsx
- **Бэкенд:** Node.js, Fastify 5, Prisma 6, PostgreSQL 17, TypeBox, Swagger, bcryptjs
- **Инфраструктура:** Docker Compose, NGINX, Scalar
- **CI/CD:** GitHub Actions, GitHub Pages, Render

## Структура
### room-assets/
### ├── frontend/ # React + Vite + TS
### │ ├── src/
### │ │ ├── api/ # axios-инстанс, запросы (rooms, bookings, auth)
### │ │ ├── components/# Button, Header, RoomsTable, BookingsTable, BookingForm, AuthDialog, Settings
### │ │ ├── context/ # AuthProvider (аутентификация через БД)
### │ │ └── ...
### │ └── Dockerfile
### ├── backend/ # Fastify + Prisma
### │ ├── src/
### │ │ ├── plugins/ # prisma.ts
### │ │ ├── app.ts # маршруты, обработчики ошибок
### │ │ ├── server.ts # запуск + graceful shutdown
### │ │ └── types.ts # TypeBox-схемы
### │ ├── prisma/ # schema.prisma + миграции
### │ └── Dockerfile
### ├── nginx/ # единая точка входа (dev)
### ├── compose.base.yaml
### ├── compose.dev.yaml
### └── .github/workflows/ # CI/CD

## API

- `GET /api/health` — проверка живости
- `GET /api/rooms` — список аудиторий
- `POST /api/rooms` — создать аудиторию (админ)
- `PATCH /api/rooms/:id` — обновить аудиторию (админ)
- `DELETE /api/rooms/:id` — удалить аудиторию (админ)
- `GET /api/bookings` — список броней (с пользователем и аудиторией)
- `POST /api/bookings` — создать бронь (проверка пересечений → 409)
- `PATCH /api/bookings/:id` — обновить время брони
- `DELETE /api/bookings/:id` — удалить бронь
- `POST /api/auth/register` — регистрация
- `POST /api/auth/login` — вход
- `GET /api/auth/me/:id` — получить пользователя

## CI/CD

- **Frontend workflow** (`.github/workflows/frontend.yml`): триггеры `push` в `master` (изменения в `frontend/**`), `pull_request`, `workflow_dispatch`. Шаги: `npm ci` → `npm run build -- --base=/room-assets/` → деплой артефакта на GitHub Pages.
- **Backend:** Render автоматически пересобирает Docker-образ при каждом пуше в `master` (Auto-Deploy On Commit). При старте контейнера выполняется `prisma migrate deploy`, применяя миграции к PostgreSQL на Render.
- **Админ на продакшене:** создаётся автоматически из переменных окружения `ADMIN_LOGIN` и `ADMIN_PASSWORD` (заданы в Render Environment).
- **Секреты:** `.env` не коммитится, `DATABASE_URL` и `ADMIN_*` задаются в Render Environment Variables.

## Локальный запуск

```bash
docker compose -f compose.base.yaml -f compose.dev.yaml up -d
