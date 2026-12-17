<p align="center">
  <img src="public/logo.jpg" alt="Chroma Flow: Grid Connect Logo" width="128" style="border-radius: 28px;" />
</p>

<h1 align="center">Chroma Flow: Grid Connect</h1>

<p align="center">
  <strong>1,000+ Handcrafted Logic Grid Puzzles • Crisp Light Mode • Android & Web</strong>
</p>

---

## Overview
**Chroma Flow: Grid Connect** (`com.conneural.chromaflow`) is a tactile, Light-Mode flow-connecting puzzle game built with **TypeScript**, **HTML5 Canvas**, **Vite**, and **Capacitor Android**. Connect matching colored endpoints across `5×5` to `10×10` grids without crossing paths, earn **Gold Crowns**, and keep your **Daily Challenge** streak alive.

## Features
- **1,000 Deterministic Levels (5 Packs × 200 Levels):**
  - **Starter** (`5×5 – 6×6`)
  - **Classic** (`6×6 – 7×7`)
  - **Master** (`8×8 – 9×9`)
  - **Crossroads** (`7×7 – 9×9` + **Bridge Tiles**)
  - **Currents** (`8×8 – 10×10` + **One-Way Gates**)
- **Daily 8×8 Challenge:** Date-seeded daily puzzle with streak tracking and bonus Hints.
- **Colorblind Accessibility:** 10 high-contrast colors with distinct internal geometric shapes.
- **Procedural Audio & Haptics:** Web Audio pentatonic marimba notes + `@capacitor/haptics`.
- **Daily Reminders:** 3 inexact repeating local notifications (`09:00`, `14:30`, `20:00`) via `@capacitor/local-notifications`.
- **Monetization:** Google AdMob Banner, Interstitial, and Rewarded Video ads (`@capacitor-community/admob`).

## Development
```bash
npm install
npm test        # Verifies 100% grid coverage across all 1,000 levels
npm run build   # Type-checks and builds dist/
npx cap sync android
```

## CI/CD & Release
GitHub Actions ([build-android.yml](.github/workflows/build-android.yml)) automatically builds:
- **`ChromaFlow-apk`** (Debug + Test Ads)
- **`ChromaFlow-aab`** (Signed Release + Paid AdMob Ads)

See [BUILD_AND_RELEASE.md](BUILD_AND_RELEASE.md) for signing and Play Console instructions.
