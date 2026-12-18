# Calendario de Adviento Exodista

Aplicación web completa: API REST (`/backend`, NestJS + Prisma + PostgreSQL) y SPA (`/frontend`, React + Vite + Tailwind CSS).
Las especificaciones están en [`AI-CONTEXT/`](AI-CONTEXT/).

## Requisitos

- Node.js 20 o superior y npm
- Docker (para PostgreSQL)

## Puesta en marcha

### 1. Base de datos

```bash
cd backend
docker compose up -d
```

Levanta PostgreSQL 16 en `localhost:5432` (usuario, contraseña y base: `adviento`).

### 2. Backend

```bash
cd backend
cp .env.example .env      # pon ALLOW_TIME_SIMULATION=true si quieres usar el simulador de fecha
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run start:dev
```

La API queda en `http://localhost:3000/api`. Comprueba que funciona con `curl http://localhost:3000/api/health`.

> Si `npm install` avisa de *install-scripts* bloqueados (npm ≥ 11), `npx prisma generate` descarga igualmente los motores de Prisma.

### 3. Frontend (en otra terminal)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Abre `http://localhost:5173`.

### Compilación de producción

```bash
cd backend && npm run build && npm start
```

```bash
cd frontend && npm run build && npm run preview
```

### Comandos útiles

| Comando (en `/backend`) | Para qué sirve |
| --- | --- |
| `npm run prisma:migrate` | Crea una migración nueva tras cambiar `schema.prisma` (desarrollo) |
| `npm run db:seed` | Vuelve a cargar los 24 días (es idempotente: actualiza el contenido) |
| `npm run start:prod` | Producción: `prisma migrate deploy` → si `advent_days` está vacía la siembra; si no, sincroniza cita, texto, reto e imagen de los días que difieran de `advent-data.ts` (sin tocar participantes ni progreso) → `node dist/main` |
| `npm run db:reset` | Borra la base, aplica migraciones y ejecuta el seed |
| `docker compose down -v` | Detiene PostgreSQL y borra sus datos |

## Variables de entorno

**backend/.env**

| Variable | Por defecto | Descripción |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://adviento:adviento@localhost:5432/adviento` | Conexión a PostgreSQL |
| `PORT` | `3000` | Puerto de la API (escucha en `0.0.0.0`; Render lo inyecta) |
| `FRONTEND_URL` | `http://localhost:5173` | Orígenes permitidos por CORS, separados por coma (acepta también sólo el host) |
| `CALENDAR_YEAR` | `2026` | Año del calendario (1–24 de diciembre) |
| `CALENDAR_TIMEZONE` | `America/La_Paz` | Zona horaria IANA en la que se aplica la apertura de las 00:01 |
| `ALLOW_TIME_SIMULATION` | `false` | Acepta la cabecera `X-Simulated-Now` del simulador. Actívala sólo en desarrollo. |
| `ADMIN_KEY` | *(vacía)* | Clave del panel `/admin` (cabecera `x-admin-key`, mínimo 8 caracteres). Sin ella el panel queda desactivado. |

**frontend/.env**: `VITE_API_URL` (obligatoria; en desarrollo `http://localhost:3000/api`). Se incrusta al compilar y acepta la URL completa o sólo el host (se completa con `https://` y `/api`).

## Arquitectura

### Backend (`/backend/src`)

```
main.ts                      CORS, prefijo /api, ValidationPipe global, filtro global de excepciones
app.module.ts
prisma/                      PrismaService (módulo global)
common/
  filters/all-exceptions.filter.ts   Respuestas de error homogéneas (HTTP, Prisma, 500)
  decorators/now.decorator.ts        Lee la cabecera X-Simulated-Now
  time/clock.service.ts              "Ahora" real o simulado, apertura 00:01 por zona horaria
health/health.controller.ts  /health y /config
participants/                Controller, Service y DTO de participantes
calendar/                    Controller, Service, DTO de evidencia y reglas puras (day-rules.ts)
seed/                        advent-data.ts (los 24 días) y seed-if-empty.ts (arranque en producción)
prisma/schema.prisma, prisma/seed.ts, prisma/migrations/
```

### Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Estado de la API y la base de datos |
| GET | `/api/config` | Año, zona horaria, si se permite simular y la hora efectiva |
| POST | `/api/participants/login` | Ingreso `{ name, email, avatarColor? }`: si el correo existe devuelve ese participante (otro dispositivo, mismo avance); si no, lo crea. `POST /api/participants` es un alias |
| GET | `/api/leaderboard` | Ranking público (nombre, racha, retos, perdidos, vidas y tiempo; sin correos ni ids). Orden: racha ↓, retos ↓, perdidos ↑, `totalCompletionSeconds` ↑ (suma de lo que tardó cada reto desde su apertura a las 00:01), registro más antiguo. `?me=<id>` marca tu fila |
| GET | `/api/admin/overview` | 🔐 Métricas globales y todos los participantes con su correo |
| GET | `/api/admin/participants/:id` | 🔐 Detalle día por día con las evidencias (texto, foto, audio) |
| DELETE | `/api/admin/participants/:id` | 🔐 Elimina un participante y su avance |
| PATCH | `/api/admin/participants/:id/lives` | 🔐 `{ delta: 1 \| -1 }` o `{ lives: 0..3 }`. Los días vencidos antes del ajuste ya no restan vidas |
| GET | `/api/participants/:id` | Datos del participante (vidas, racha) |
| DELETE | `/api/participants/:id` | Elimina al participante y su avance |
| POST | `/api/participants/:id/new-streak` | «Nueva racha»: devuelve las 3 vidas |
| DELETE | `/api/participants/:id/progress` | «Reiniciar mi progreso» |
| GET | `/api/participants/:id/calendar` | Estado de los 24 días, luces, semanas y estrella. Antes aplica el consumo de vidas por días perdidos y lo informa en `events` |
| GET | `/api/participants/:id/days/:day` | Tarjeta del día. Si está bloqueado no devuelve versículo ni reto, sólo `unlocksAt` |
| POST | `/api/participants/:id/days/:day/read` | «Ir al reto diario»: marca el versículo como leído |
| POST | `/api/participants/:id/days/:day/evidence` | `{ type: PHOTO\|AUDIO\|TEXT, text?, dataUrl? }`: enciende la luz y suma 1 a la racha |

Todas las rutas aceptan la cabecera opcional `X-Simulated-Now: <ISO 8601>` cuando `ALLOW_TIME_SIMULATION=true`. Las rutas 🔐 exigen `x-admin-key: <ADMIN_KEY>` (10 intentos fallidos por IP bloquean 15 minutos).

### Esquema (`backend/prisma/schema.prisma`)

- **AdventDay**: `day` (1–24), `reference` (r), `verse` (v), `challenge` (c), `evidenceType` (e), `icon` (i: ruta de la imagen, `/days/<día>.png`). Es el antiguo `advientoData`, editable en `src/seed/advent-data.ts`.
- **Participant**: `name`, `email` (único, en minúsculas), `avatarColor`, `lives` (3), `streak`, `bestStreak`.
- **DayProgress** (único por participante y día): `verseReadAt`, `completedAt`, `lifeLostAt`, `evidenceType`, `evidenceText`, `evidenceData` (bytes), `evidenceMime`.

### Reglas de negocio

- Los retos van del 1 al 24 de diciembre de `CALENDAR_YEAR`. Cada día se abre a las **00:01** de su fecha, en `CALENDAR_TIMEZONE`.
- Cada día se abre automáticamente a las 00:01 de su fecha, sin depender de los anteriores. Los días perdidos se pueden completar después.
- Estados: `LOCKED` (aún no llega su fecha), `AVAILABLE`, `MISSED` (terminó su plazo sin evidencia; se puede completar después) y `COMPLETED`.
- Cada día perdido consume 1 vida, una sola vez, y la racha se mantiene. Con 0 vidas la racha vuelve a 0. «Nueva racha» devuelve las 3 vidas.
- Los días cuyo plazo terminó antes de que el participante se registrara no consumen vidas.
- Evidencias:
  - **Texto:** al menos 15 caracteres.
  - **Foto:** se comprime en el navegador (JPEG, lado máximo de 1280 px); el servidor acepta hasta 2 MB.
  - **Audio:** grabación de voz a 32 kbps (hasta 5 min) o archivo de audio; tamaño máximo configurable con `MAX_AUDIO_SIZE_MB` (5 MB por defecto), que el frontend lee de `/api/config`.
- El tipo de evidencia tiene que coincidir con el del día.
- Luces: cada semana completa (1–7, 8–14, 15–21) enciende una altura del árbol. Los 24 retos encienden la estrella y lanzan estrellas fugaces.

### Frontend (`/frontend/src`)

```
api/            client.ts (fetch y cabecera de simulación) y types.ts
hooks/          useSession (varios participantes por dispositivo), useSimulatedClock, useLocalStorage
lib/            formato de fechas y compresión de imágenes
components/
  WelcomeScreen        registro y cambio de usuario
  Header               saludo, avatar, racha 🔥, vidas ❤️ X/3, luces X/24, barra con marcadores de semanas
  scene/Scene          árbol SVG con 24 adornos (el 1 abajo, el 24 arriba), amanecer, cordilleras, nubes,
                       pinos, fogata con chispas, 32 regalos, vacas y ovejas, y el pesebre que abre el calendario
  CalendarBoard        cuadrícula morada de la referencia (DayTile × 24 y una ventana final decorativa)
  DayModal             tarjeta del día con animación de puerta → reto → evidencia (Text/Photo/AudioEvidence)
  Celebration          confeti, contador de racha animado y aviso de vida perdida (LifeAlert)
  Mascot               Piri: respira y se balancea, salta/tiembla según el ánimo, inclinación 2.5D y burbuja de diálogo
  DateSimulator        atajos de fecha, Nueva racha, estrella fugaz y reinicio
  ShootingStars, Snowfall, Title
```

En el navegador sólo se guardan los ids de los participantes del dispositivo y la fecha simulada. Todo el avance y las evidencias viven en el servidor.

### Personalizar

- **Versículos y retos:** edita `advientoData` en `backend/src/seed/advent-data.ts` y ejecuta `npm run db:seed`. En producción no hace falta: cada arranque (`start:prod`) sincroniza los cambios de `advent-data.ts`, así que basta con hacer push.
- **Imágenes de las ventanas:** viven en `frontend/public/days/1.png` … `24.png` (y `25.png` para la ventana final «¡Feliz Navidad!»). Vite las copia tal cual a `dist/days/`, así que `/days/…` funciona igual en `npm run dev` y en Render. Se generan con fondo transparente desde `AI-CONTEXT/imagenesCal` con `python3 scripts/build-day-images.py` (desde `/frontend`, requiere Pillow); la correspondencia día → archivo está en `MAP` dentro del script. Si una imagen falta, la ventana muestra 🎁.
- **Mascota (Piri):** las 15 expresiones están en `frontend/public/mascot/*.webp` (generadas desde `AI-CONTEXT/piri` con `python3 scripts/build-mascot.py`, desde `/frontend`). En `frontend/src/components/mascot.config.ts` se elige qué pose y animación usa cada estado (`MOODS`), qué poses pone al tocarla (`TAP_POSES`) y sus frases (`mascotLines`).

## Despliegue en Render

El archivo [`render.yaml`](render.yaml) (Blueprint) crea tres recursos:

| Recurso | Tipo | Detalles |
| --- | --- | --- |
| `adviento-db` | PostgreSQL (free) | `DATABASE_URL` se enlaza sola a la API |
| `adviento-backend` | Web Service (Node, free) | `rootDir: backend`, build `npm install --include=dev && npm run build`, start `npm run start:prod`, health check `/api/health` |
| `adviento-frontend` | Static Site | `rootDir: frontend`, build `npm install && npm run build`, publica `dist`, rewrite `/* → /index.html` |

Al crear el Blueprint, Render pide estos valores (`sync: false`):

- `FRONTEND_URL`, p. ej. `https://adviento-frontend.onrender.com`
- `VITE_API_URL`, p. ej. `https://adviento-backend.onrender.com/api`
- `ADMIN_KEY`, la clave del panel `/admin`

**Pantallas:** `/` calendario, `/ranking` tabla de puntuaciones y `/admin` panel de administración (la clave se guarda en `sessionStorage` de esa pestaña). El rewrite `/* → /index.html` hace que se puedan recargar.

**Evidencias:** las fotos y audios se guardan en PostgreSQL (columna `bytea`), no en disco. No hace falta un Persistent Disk y las evidencias sobreviven a los deploys. El plan free de Render no admite discos, y además el sistema de archivos se borra en cada deploy.

**Límites del plan free:**

- La API se duerme tras 15 minutos sin tráfico; la primera petición tarda alrededor de un minuto.
- La base de datos free caduca a los 30 días de crearla. Pásala a un plan de pago si necesitas conservar los datos después de Navidad.
