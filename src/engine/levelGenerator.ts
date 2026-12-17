import { Direction, FlowPair, LevelData, OneWayGate, Point } from '../types';

/**
 * Mulberry32 deterministic PRNG.
 */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const DIRS: Point[] = [
  { r: -1, c: 0 },
  { r: 1, c: 0 },
  { r: 0, c: -1 },
  { r: 0, c: 1 },
];

/**
 * Generates a Hamiltonian path covering all N*N cells using Warnsdorff's heuristic
 * with seeded randomization, falling back to a transformed serpentine path if needed.
 */
function generateHamiltonianPath(size: number, rng: () => number): Point[] {
  const total = size * size;

  for (let attempt = 0; attempt < 12; attempt++) {
    const visited = Array.from({ length: size }, () => Array(size).fill(false));
    const startR = Math.floor(rng() * size);
    const startC = Math.floor(rng() * size);
    const path: Point[] = [{ r: startR, c: startC }];
    visited[startR][startC] = true;

    while (path.length < total) {
      const curr = path[path.length - 1];
      const neighbors: { p: Point; deg: number }[] = [];

      for (const d of DIRS) {
        const nr = curr.r + d.r;
        const nc = curr.c + d.c;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size && !visited[nr][nc]) {
          let deg = 0;
          for (const d2 of DIRS) {
            const nnr = nr + d2.r;
            const nnc = nc + d2.c;
            if (nnr >= 0 && nnr < size && nnc >= 0 && nnc < size && !visited[nnr][nnc]) {
              deg++;
            }
          }
          neighbors.push({ p: { r: nr, c: nc }, deg });
        }
      }

      if (neighbors.length === 0) break;

      // Sort by lowest degree (Warnsdorff) with random tie-breaking
      neighbors.sort((a, b) => a.deg - b.deg || (rng() < 0.5 ? -1 : 1));
      const minDeg = neighbors[0].deg;
      const tied = neighbors.filter((n) => n.deg === minDeg);
      const chosen = tied[Math.floor(rng() * tied.length)].p;

      visited[chosen.r][chosen.c] = true;
      path.push(chosen);
    }

    if (path.length === total) {
      return path;
    }
  }

  // Guaranteed fallback: serpentine path with seeded orientation
  const path: Point[] = [];
  const transpose = rng() < 0.5;
  const flipR = rng() < 0.5;
  const flipC = rng() < 0.5;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const sc = r % 2 === 0 ? c : size - 1 - c;
      const rr = flipR ? size - 1 - r : r;
      const cc = flipC ? size - 1 - sc : sc;
      path.push(transpose ? { r: cc, c: rr } : { r: rr, c: cc });
    }
  }
  return path;
}

/**
 * Applies backbite moves to tangle a Hamiltonian path so routes are winding
 * and interlocking rather than simple serpentine lanes.
 */
function tangleHamiltonianPath(path: Point[], size: number, rng: () => number, iterations: number): Point[] {
  const n = path.length;
  const idxMap = new Int32Array(size * size);
  for (let i = 0; i < n; i++) {
    idxMap[path[i].r * size + path[i].c] = i;
  }

  for (let iter = 0; iter < iterations; iter++) {
    const flipEnd = rng() < 0.5;
    const endIdx = flipEnd ? n - 1 : 0;
    const endPt = path[endIdx];

    const adj: number[] = [];
    for (const d of DIRS) {
      const nr = endPt.r + d.r;
      const nc = endPt.c + d.c;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        const neighborIdx = idxMap[nr * size + nc];
        if (Math.abs(neighborIdx - endIdx) > 1) {
          adj.push(neighborIdx);
        }
      }
    }

    if (adj.length === 0) continue;
    const targetIdx = adj[Math.floor(rng() * adj.length)];

    // Reverse the sub-segment between targetIdx and endIdx
    let lo = flipEnd ? targetIdx + 1 : 0;
    let hi = flipEnd ? n - 1 : targetIdx - 1;
    while (lo < hi) {
      const tmp = path[lo];
      path[lo] = path[hi];
      path[hi] = tmp;
      idxMap[path[lo].r * size + path[lo].c] = lo;
      idxMap[path[hi].r * size + path[hi].c] = hi;
      lo++;
      hi--;
    }
  }

  return path;
}

function getDirection(from: Point, to: Point): Direction {
  if (to.r < from.r) return 'up';
  if (to.r > from.r) return 'down';
  if (to.c < from.c) return 'left';
  return 'right';
}

export function getLevelConfig(packId: number, levelNumber: number): { size: number; pairs: number } {
  if (packId === 0) {
    return { size: 8, pairs: 8 }; // Daily Challenge
  }
  const progress = (levelNumber - 1) / 199; // 0.0 -> 1.0 across 200 levels
  if (packId === 1) {
    const size = levelNumber <= 100 ? 5 : 6;
    const pairs = size === 5 ? (levelNumber <= 50 ? 4 : 5) : (levelNumber <= 150 ? 6 : 7);
    return { size, pairs };
  }
  if (packId === 2) {
    const size = levelNumber <= 100 ? 6 : 7;
    const pairs = size === 6 ? (levelNumber <= 50 ? 6 : 7) : (levelNumber <= 150 ? 7 : 8);
    return { size, pairs };
  }
  if (packId === 3) {
    const size = levelNumber <= 100 ? 8 : 9;
    const pairs = size === 8 ? (levelNumber <= 50 ? 7 : 8) : (levelNumber <= 150 ? 9 : 10);
    return { size, pairs };
  }
  if (packId === 4) {
    const size = progress < 0.33 ? 7 : progress < 0.66 ? 8 : 9;
    const pairs = size === 7 ? 7 : size === 8 ? 8 : 10;
    return { size, pairs };
  }
  // Pack 5: Currents (8x8 to 10x10)
  const size = progress < 0.33 ? 8 : progress < 0.66 ? 9 : 10;
  const pairs = size === 8 ? 8 : size === 9 ? 9 : 10;
  return { size, pairs };
}

export function generateLevel(packId: number, levelNumber: number, dateStr?: string): LevelData {
  const id = packId === 0 && dateStr ? `daily-${dateStr}` : `pack${packId}-${levelNumber}`;
  const seed = hashString(`chromaflow-v1-${id}`);
  const rng = createRng(seed);

  const { size, pairs: targetPairs } = getLevelConfig(packId, levelNumber);
  const totalCells = size * size;
  const minLen = 3;

  // Ensure targetPairs fits with minLen
  const numPairs = Math.min(targetPairs, Math.floor(totalCells / minLen), 10);
  const rawHam = generateHamiltonianPath(size, rng);
  const tangleSteps = totalCells * 4 + levelNumber * 2;
  const hamPath = tangleHamiltonianPath(rawHam, size, rng, tangleSteps);

  // Partition hamPath into numPairs segments of length >= minLen
  const lengths = Array(numPairs).fill(minLen);
  let remaining = totalCells - numPairs * minLen;
  while (remaining > 0) {
    const idx = Math.floor(rng() * numPairs);
    lengths[idx]++;
    remaining--;
  }

  const pairs: FlowPair[] = [];
  let cursor = 0;
  for (let i = 0; i < numPairs; i++) {
    const len = lengths[i];
    const segment = hamPath.slice(cursor, cursor + len);
    cursor += len;
    pairs.push({
      colorId: i,
      start: segment[0],
      end: segment[segment.length - 1],
      solutionPath: segment,
    });
  }

  const bridges: Point[] = [];
  const gates: OneWayGate[] = [];

  // Pack 4: Place Bridge Tiles on valid straight-through segments if possible,
  // or mark designated crossroad cells.
  // Note: For guaranteed solvability without breaking the partition,
  // a Bridge Tile in our engine allows a pipe to pass straight through it
  // (and optionally a second perpendicular pipe).
  if (packId === 4) {
    const candidates: Point[] = [];
    for (const p of pairs) {
      for (let i = 1; i < p.solutionPath.length - 1; i++) {
        const prev = p.solutionPath[i - 1];
        const curr = p.solutionPath[i];
        const next = p.solutionPath[i + 1];
        const isStraight =
          (prev.r === curr.r && curr.r === next.r) ||
          (prev.c === curr.c && curr.c === next.c);
        if (isStraight) {
          candidates.push(curr);
        }
      }
    }
    if (candidates.length > 0) {
      const count = Math.min(2, candidates.length);
      for (let k = 0; k < count; k++) {
        const pick = candidates.splice(Math.floor(rng() * candidates.length), 1)[0];
        bridges.push(pick);
      }
    }
  }

  // Pack 5: Place One-Way Gates along interior cells of solution paths
  if (packId === 5) {
    const candidates: { r: number; c: number; dir: Direction }[] = [];
    for (const p of pairs) {
      for (let i = 1; i < p.solutionPath.length - 1; i++) {
        const curr = p.solutionPath[i];
        const next = p.solutionPath[i + 1];
        candidates.push({
          r: curr.r,
          c: curr.c,
          dir: getDirection(curr, next),
        });
      }
    }
    if (candidates.length > 0) {
      const count = Math.min(3, candidates.length);
      for (let k = 0; k < count; k++) {
        const pick = candidates.splice(Math.floor(rng() * candidates.length), 1)[0];
        gates.push(pick);
      }
    }
  }

  return {
    id,
    packId,
    levelNumber,
    size,
    pairs,
    bridges,
    gates,
  };
}
