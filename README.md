# Shutter Studio Trivia Arena

A full-stack live trivia platform with real-time leaderboards, admin event management, and venue screen mode.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  React SPA (Vite + TypeScript + Tailwind)               │
│  ├── Admin: events, questions, results, media           │
│  ├── Participant: join → quiz → completion              │
│  └── Screen mode: live leaderboard display              │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│  Supabase                                               │
│  ├── PostgreSQL (events, questions, participants…)      │
│  ├── Auth (admin login)                                 │
│  ├── Realtime (leaderboard updates)                     │
│  ├── Storage (media uploads)                            │
│  └── RPC functions (secure quiz scoring)                │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│  Express API (optional backend)                         │
│  ├── Health check                                       │
│  ├── Media upload (service role)                        │
│  └── Excel export                                       │
└─────────────────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand |
| Backend | Express 5, TypeScript, Helmet, rate limiting |
| Database | Supabase PostgreSQL with Row Level Security |
| Auth | Supabase Auth (admin) |

## Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project

## Quick Start

### Option A — Local Supabase (recommended, requires Docker Desktop)

```bash
npm install
npm run setup      # starts Supabase, runs migrations, creates admin
npm run dev
```

**Default admin login:**
- Email: `abdelghany@admin.com`
- Password: `shutterstudio`

Open http://localhost:5173/admin/login

### Option B — Cloud Supabase (no Docker needed)

1. Create a free project at [supabase.com](https://supabase.com)
2. Run the interactive setup:

```bash
npm install
npm run setup:cloud
```

3. Run migrations in Supabase SQL Editor (the script will guide you)
4. Start the app:

```bash
npm run dev
```

### Manual configuration

If `.env` files already exist with valid Supabase keys, just run:

```bash
npm run create-admin -- admin@trivia.local Admin123!
npm run dev
```

## Production Deployment

### Build

```bash
npm run build
```

### Environment Variables

**Frontend** (set at build time):

| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key |
| `VITE_API_URL` | Backend API URL (e.g. `https://api.yourdomain.com/api`) |

**Backend**:

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server only) |
| `JWT_SECRET` | Strong random secret (required in production) |
| `FRONTEND_URL` | Frontend origin for CORS |
| `PORT` | Server port (default 3001) |
| `NODE_ENV` | Set to `production` |

### Docker

```bash
docker compose up --build
```

### Deploy frontend

Serve the `frontend/dist` folder via any static host (Vercel, Netlify, Nginx, etc.).

### Deploy backend

```bash
cd backend && npm run build && npm start
```

## Project Structure

```
├── frontend/          React SPA
│   └── src/
│       ├── pages/     Admin, participant, screen routes
│       ├── hooks/     Data fetching & mutations
│       ├── store/     Zustand state
│       └── lib/       Supabase client, utils, i18n
├── backend/           Express API
│   └── src/index.ts
└── supabase/
    └── migrations/    Database schema & RLS
```

## Features

- **Admin panel**: Create/manage events, questions (manual + Excel import), view analytics
- **Participant flow**: Phone-based join, timed quiz with speed scoring, resume support
- **Screen mode**: Venue display with QR code and live leaderboard
- **Security**: Server-side answer validation via RPC, admin RLS policies, session validation
- **i18n**: English and Arabic with RTL support

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start frontend + backend concurrently |
| `npm run dev:frontend` | Frontend only |
| `npm run dev:backend` | Backend only |
| `npm run build` | Build both workspaces |
| `npm run build:frontend` | Build frontend for production |
| `npm start` | Start production backend |

## License

Private — Shutter Studio
