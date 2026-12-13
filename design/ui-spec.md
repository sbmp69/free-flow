# Chroma Flow: Grid Connect — UI & Visual Specification

## 1. Visual Direction: Crisp Light Mode
Inspired by the instant readability of Flow Free, modernized into a bright, tactile, million-dollar light-mode aesthetic:
- **App Background:** Warm Off-White (`#F7F8FA`)
- **Surface / Cards:** Pure White (`#FFFFFF`) with subtle `1px solid #E2E8F0` borders and soft elevation shadows
- **Grid Lines:** Clean Slate (`#E2E8F0`)
- **Primary Text:** Deep Slate (`#0F172A`)
- **Secondary Text:** Muted Slate (`#64748B`)

---

## 2. Colorblind-Accessible Node Palette (10 Colors)
Each color has a distinct hue **and** a subtle internal geometric shape rendered inside its endpoint nodes:

| # | Name | Hex | Internal Shape |
|---|------|-----|----------------|
| 1 | Coral | `#EF4444` | Circle |
| 2 | Cobalt | `#3B82F6` | Square |
| 3 | Emerald | `#10B981` | Triangle |
| 4 | Amber | `#F59E0B` | Diamond |
| 5 | Violet | `#8B5CF6` | Star |
| 6 | Teal | `#06B6D4` | Cross |
| 7 | Rose | `#EC4899` | Ring |
| 8 | Indigo | `#6366F1` | Hexagon |
| 9 | Lime | `#84CC16` | Minus |
| 10 | Tangerine | `#F97316` | Plus |

---

## 3. Screen Architecture
1. **Home Screen:**
   - Animated/colorful **Chroma Flow** wordmark with decorative rounded pipe accents.
   - Primary CTA: **Play** (resumes next unplayed level).
   - **Level Packs** button (shows total Stars & Gold Crowns).
   - **Daily Challenge** card (shows today's `8x8` status + Daily Streak badge).
   - **Settings** button (Sound Effects toggle, Haptics toggle).
2. **Pack Selector:**
   - 5 themed pack cards with color-coded badges, grid size range, and `completed / 50` progress bar + Crown count.
3. **Level Grid:**
   - 5-column responsive grid of levels `1–50` per pack.
   - Shows Star (completed), Gold Crown (perfect moves), or locked/unlocked state.
4. **Gameplay Canvas:**
   - **Top HUD:** Back button, `Level X` + grid size badge (`5x5`), `Flows: completed/total`, `Moves: current / best`, and `Pipe: 0%–100%` progress pill.
   - **Center:** 60 FPS High-DPI HTML5 Canvas with rounded pipes (60% cell width), translucent tile fills (`18%` opacity) under connected paths, glowing active-drag halo, and endpoint completion rings.
   - **Bottom Controls:** `Reset`, `Hint` (with remaining count badge), `Prev`, and `Next` level navigation.
   - **Win Modal:** Celebratory overlay showing `Perfect!` (Gold Crown) or `Level Complete!`, move count, `Next Level` CTA, and `Replay`.
