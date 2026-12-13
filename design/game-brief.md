# Chroma Flow: Grid Connect — Game Design Brief

**Package ID:** `com.conneural.chromaflow`  
**Title:** Chroma Flow: Grid Connect  
**Genre:** Logic / Path-Connecting Puzzle  
**Target Platforms:** Android (Capacitor) & Mobile/Desktop Web  

---

## 1. High Concept
**Chroma Flow: Grid Connect** is a crisp, tactile, Light-Mode evolution of the classic Flow puzzle. Players connect matching colored circular endpoints on square grids (`5x5` up to `10x10`) without crossing paths, filling **100% of the board** (`Pipe: 100%`). Designed for instant pick-up-and-play clarity, it pairs a warm off-white gallery aesthetic with vibrant, colorblind-accessible node palettes, ascending pentatonic marimba audio, and signature mechanics in later packs.

---

## 2. Core Gameplay Loop
1. **Select & Drag:** Touch or click any colored endpoint (or the tip of an existing partial pipe) and drag orthogonally to extend a smooth rounded pipe.
2. **Connect:** Reach the matching colored endpoint to lock in a completed flow, triggering a harmonic chord, subtle completion ring, and medium haptic pulse.
3. **Cut & Backtrack:**
   - Dragging backward over your own pipe cleanly retracts it.
   - Dragging across another color's pipe cleanly truncates that pipe at the intersection.
   - Tapping/double-tapping an endpoint clears that color's pipe.
4. **Win Condition:** All color pairs are connected **and** `Pipe: 100%` (every cell on the grid is occupied).

---

## 3. Signature Mechanics (Packs 4 & 5)
- **Bridge Tiles (Pack 4 — *Crossroads*):** Fixed crossroad tiles that allow two perpendicular pipes (one horizontal, one vertical) to cross over/under each other without colliding. Both directions must be used to achieve 100% coverage.
- **One-Way Gates (Pack 5 — *Currents*):** Directional chevron tiles (`↑`, `↓`, `←`, `→`) that a pipe must enter and exit in the indicated direction.

---

## 4. Progression, Packs & Retention
### 5 Themed Level Packs × 50 Levels = 250 Levels
1. **Pack 1 — Starter (`5x5` to `6x6`):** Gentle onboarding, 5–6 color pairs.
2. **Pack 2 — Classic (`6x6` to `7x7`):** Mid-tier spatial reasoning, 6–7 pairs.
3. **Pack 3 — Master (`8x8` to `9x9`):** Deep multi-path routing, 8–9 pairs.
4. **Pack 4 — Crossroads (`7x7` to `9x9` + Bridges):** Introduces Bridge Tiles.
5. **Pack 5 — Currents (`8x8` to `10x10` + One-Way Gates):** Introduces One-Way Gates and `10x10` boards.

### Daily Challenge & Retention Hooks
- **Daily Challenge (`8x8`):** Date-seeded deterministic puzzle (`YYYY-MM-DD`) available every day. Tracks **Daily Streak** and awards +1 bonus Hint on completion.
- **Star & Gold Crown Mastery:**
  - **1 Star:** Awarded on level completion.
  - **Gold Crown:** Awarded when `Moves == Number of Color Pairs` (perfect efficiency).
- **Hint Economy:** Players start with **5 free Hints**. Using a Hint auto-completes one remaining unsolved color path.
