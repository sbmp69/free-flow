import { describe, expect, it } from 'vitest';
import { generateLevel } from './levelGenerator';

describe('levelGenerator', () => {
  it('generates all 1000 levels across 5 packs with 100% grid coverage and min path length 3', () => {
    for (let packId = 1; packId <= 5; packId++) {
      for (let levelNum = 1; levelNum <= 200; levelNum++) {
        const level = generateLevel(packId, levelNum);
        const totalCells = level.size * level.size;
        const visited = new Set<string>();

        for (const pair of level.pairs) {
          expect(pair.solutionPath.length).toBeGreaterThanOrEqual(3);
          for (const pt of pair.solutionPath) {
            const key = `${pt.r},${pt.c}`;
            expect(visited.has(key)).toBe(false);
            visited.add(key);
          }
        }

        expect(visited.size).toBe(totalCells);
      }
    }
  });

  it('generates deterministic Daily Challenge 8x8', () => {
    const a = generateLevel(0, 1, '2026-12-13');
    const b = generateLevel(0, 1, '2026-12-13');
    expect(a.size).toBe(8);
    expect(a.pairs.length).toBe(8);
    expect(a).toEqual(b);
  });
});
