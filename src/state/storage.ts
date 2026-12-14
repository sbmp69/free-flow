import { AppSettings, LevelProgress, SaveData } from '../types';

const STORAGE_KEY = 'chromaflow_save_v1';

const DEFAULT_SAVE: SaveData = {
  levels: {},
  hints: 5,
  dailyStreak: 0,
  lastDailyDate: null,
  settings: {
    soundEnabled: true,
    hapticsEnabled: true,
    colorblindShapes: true,
    notificationsEnabled: true,
  },
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      levels: parsed.levels ?? {},
      hints: typeof parsed.hints === 'number' ? parsed.hints : 5,
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      lastDailyDate: parsed.lastDailyDate ?? null,
      settings: {
        ...DEFAULT_SAVE.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordLevelWin(
  save: SaveData,
  levelId: string,
  moves: number,
  numPairs: number,
  isDaily: boolean,
  todayStr?: string
): SaveData {
  const prev: LevelProgress = save.levels[levelId] ?? {
    completed: false,
    bestMoves: null,
    crown: false,
  };

  const isCrown = moves <= numPairs;
  const bestMoves = prev.bestMoves === null ? moves : Math.min(prev.bestMoves, moves);

  const nextLevels = {
    ...save.levels,
    [levelId]: {
      completed: true,
      bestMoves,
      crown: prev.crown || isCrown,
    },
  };

  let dailyStreak = save.dailyStreak;
  let lastDailyDate = save.lastDailyDate;
  let hints = save.hints;

  if (isDaily && todayStr && save.lastDailyDate !== todayStr) {
    dailyStreak += 1;
    lastDailyDate = todayStr;
    hints += 1; // Bonus hint for daily completion
  }

  const updated: SaveData = {
    ...save,
    levels: nextLevels,
    dailyStreak,
    lastDailyDate,
    hints,
  };
  persistSaveData(updated);
  return updated;
}

export function updateSettings(save: SaveData, settings: Partial<AppSettings>): SaveData {
  const updated: SaveData = {
    ...save,
    settings: {
      ...save.settings,
      ...settings,
    },
  };
  persistSaveData(updated);
  return updated;
}
