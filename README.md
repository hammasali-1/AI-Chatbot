# AI Coding Assistant

A full‑stack AI chat application built with React + Vite + TypeScript, Tailwind CSS (shadcn‑ui), and Supabase. Chat is powered by a Supabase Edge Function that calls Groq’s LLM, with persistent chat sessions/messages stored in Supabase under row‑level security.

## Features

- Chat with AI via Supabase Edge Function `chat-groq` (Groq API)
- Persistent chat sessions and messages (`chat_sessions`, `chat_messages`) with RLS
- Credits system on user profiles; one credit deducted per AI response
- Authentication with signup/login; automatic profile + role on user creation
- Admin dashboard:
  - Manage users (role, status, credits; protected against self‑demotion/deactivation)
  - Toggle and schedule auth availability via `auth_config`
  - Edit page content (`about`, `contact`) via `page_content`
  - Manage `contact_info`

## Tech Stack

- Vite, React, TypeScript
- Tailwind CSS, shadcn‑ui, Radix UI
- Supabase (Auth, Postgres, Row Level Security, Edge Functions)
- Groq SDK (LLM), React Router, TanStack Query, Zod, React Markdown (remark‑gfm)

## Prerequisites

- Node.js ≥ 18
- Supabase project (URL + anon key)
- Groq API key (for the edge function)

## Quick Start

```sh
npm i
npm run dev
```

Dev server: `http://localhost:8080`

Create `.env` in project root and set:

```ini
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

## Supabase Setup

1. Create a Supabase project and obtain `URL` and `anon` key
2. Apply database schema (RLS, tables, triggers) from `supabase/migrations/`
   - With Supabase CLI:
     - `supabase login`
     - `supabase link --project-ref <project_ref>`
     - `supabase db push`
3. Deploy edge functions:
   - `supabase functions deploy chat-groq`
   - Set the secret: `supabase secrets set GROQ_API_KEY=your_groq_key`
   - Optional: `supabase functions deploy setup-default-admin` (seeds an admin; review security first)

## Environment Variables

Frontend (`.env`):
- `VITE_SUPABASE_URL` – Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` – Supabase anon key

Supabase Functions (secrets):
- `GROQ_API_KEY` – Groq API key used by `chat-groq`
- Do not store `SUPABASE_SERVICE_ROLE_KEY` in the frontend; only in server/secrets

## Scripts

- `npm run dev` – start development server
- `npm run build` – build for production
- `npm run preview` – preview production build
- `npm run lint` – run lint checks

## Directory Overview

- `src/pages/` – `Auth`, `Chat`/`NewChat`, `Admin`, `About`, `Contact`
- `src/lib/` – chat service (`chat-service.ts`), chatbot client (`chatbot.ts`), auth helpers
- `src/components/` – UI and admin management components
- `supabase/functions/` – `chat-groq`, `setup-default-admin`
- `supabase/migrations/` – database schema and policies

## Usage

- Sign up or log in
- Start a chat; messages persist per session; credits decrement per assistant reply
- Admin users can manage users, auth windows, page content, and contact info

## Security Notes

- RLS policies protect per‑user data
- Unique usernames enforced at signup to prevent DB errors
- Never expose service role keys in the client; keep secrets in Supabase functions/secrets
