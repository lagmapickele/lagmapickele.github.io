# Sunstone — Open-Access 108-Level Casual Puzzle PWA

**Play the live site:** https://lagmapickele.github.io/

The app source and build configuration live in `app/`. The repository root contains the compiled site so GitHub Pages can serve it directly from the `main` branch.

Sunstone is an installable Progressive Web App (PWA) casual cluster-puzzle game featuring 108 progressive levels across 11 themed chapters, Win Streak bonuses, Daily Quests, a Lucky Wheel, LiveOps events, a built-in Game Design pitch deck, live balancing tools, and production-ready Web AdSpace monetization.

## Features

- **Installable PWA (Offline-Capable)**: Full Web App Manifest (`standalone` display), Workbox service worker precaching, 192px/512px/maskable PNG icons, iOS Safari `apple-touch-icon`, and an in-app **Install App** prompt.
- **108 Progressive Levels (11 Chapters)**: Sawtooth difficulty pacing, special tile forging (Line Kiln, Radial Bomb, Prismatic Sunstone), Clay Crates (1-HP & 2-HP), Gilded Sun-Seals, Win Streak starter specials, and Adaptive Pity Assist.
- **Production Web AdSpace Monetization**:
  - **728×90 / 320×50 Leaderboard AdSpace** (bottom bar, non-overlapping)
  - **300×250 Medium Rectangle Sidebar AdSpace** (desktop perimeter)
  - **Interstitial & Rewarded Web Ad Engine** (level transitions, Victory ×2 multiplier, Near-Miss +3 Moves rescue, free boosters, Lucky Wheel extra spin, heart refill)
  - Supports **Google AdSense** (`ca-pub-...`) via environment variables or the in-app **Balance & Ads** panel, with automatic fallback to direct-sold sponsor slots.

## Push to Your Git Repository

If you exported this project locally, link your GitHub repository and push:

```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```

Or use **Save to GitHub** directly from the Google AI Studio toolbar.

## Open-Access Deployment & Google AdSense Setup

1. **GitHub Pages** serves the compiled site from the repository root. The workflow at `.github/workflows/deploy-pages.yml` also builds and deploys changes from `app/`.
2. **Other hosting** (Vercel, Netlify, or Cloudflare Pages):
   - Build command: `npm run build`
   - Output directory: `dist`
3. **Activate Live Google AdSense**:
   - The Google AdSense Publisher ID and matching `ads.txt` entry are configured for this site.
   - Set these environment variables in your host (or paste them inside **Balance & Ads → Web Ads**):
     - `VITE_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX`
     - `VITE_ADSENSE_SLOT_BANNER=<leaderboard-slot-id>`
     - `VITE_ADSENSE_SLOT_RECTANGLE=<rectangle-slot-id>`

## Local Development

```bash
cd app
bun install
bun run dev
bun run build
```
