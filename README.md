# PinPals Web App

Interactive shared world map for groups of friends to drop pins on countries they've **visited** and **want to visit**, built with an Apple Maps-style vector map (`MapLibre GL JS` + `OpenFreeMap`), `React`, `Tailwind CSS`, and `Supabase`.

## Features

- **Apple Maps-style Interactive World Map**: Powered by MapLibre GL JS + OpenFreeMap (`liberty` style), with smooth zoom/pan, real coastlines, cities, and terrain.
- **Smart Country Snapping**: Click anywhere on a country (or use the country search bar) to drop a pin. Enforces one pin per user per country while supporting **Year**, **Cities/Towns**, and **Notes**.
- **Multiple Journeys & Instant Invite Links**: Create separate Journeys (e.g., *Euro & Asia Crew*, *2026 Bucket List*) and share an invite link (`?join=code`).
- **Friend Identity & Filters**: Each member gets a distinct accent color and avatar pin (solid ring for Visited, dashed ring for Wishlist), with stacked `+N` badges when multiple friends pin the same country.
- **Works Immediately in Demo Mode**: Runs out-of-the-box with `localStorage` persistence before you connect Supabase.

## Local Development

```bash
npm install
npm run dev -- --host
```

## Connecting Supabase (\$0 Free Tier)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in Supabase and run [`supabase/schema.sql`](./supabase/schema.sql).
3. In **Authentication → Providers → Google**, enable Google Sign-In.
4. Copy `.env.example` to `.env` and fill in your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Deploying for \$0

Push `web/` to GitHub and connect it to **Cloudflare Pages** or **Vercel**:
- Build command: `npm run build`
- Output directory: `dist`
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in environment variables.
