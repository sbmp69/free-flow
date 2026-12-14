export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Point {
  r: number;
  c: number;
}

export type NodeShape =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'cross'
  | 'ring'
  | 'hexagon'
  | 'minus'
  | 'plus';

export interface ColorDef {
  id: number;
  name: string;
  hex: string;
  tint: string;
  shape: NodeShape;
}

export interface FlowPair {
  colorId: number;
  start: Point;
  end: Point;
  solutionPath: Point[];
}

export interface OneWayGate {
  r: number;
  c: number;
  dir: Direction;
}

export interface LevelData {
  id: string; // e.g. "pack1-1" or "daily-2026-12-13"
  packId: number; // 1..5, or 0 for daily
  levelNumber: number; // 1..50
  size: number; // 5..10
  pairs: FlowPair[];
  bridges: Point[];
  gates: OneWayGate[];
}

export interface PackDef {
  id: number;
  name: string;
  subtitle: string;
  accentHex: string;
  sizeRange: string;
  totalLevels: number;
  mechanic?: 'bridges' | 'gates';
}

export interface LevelProgress {
  completed: boolean;
  bestMoves: number | null;
  crown: boolean;
}

export interface AppSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  colorblindShapes: boolean;
  notificationsEnabled: boolean;
}

export interface SaveData {
  levels: Record<string, LevelProgress>;
  hints: number;
  dailyStreak: number;
  lastDailyDate: string | null;
  settings: AppSettings;
}
