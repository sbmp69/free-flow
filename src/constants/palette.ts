import { ColorDef, PackDef } from '../types';

export const NODE_COLORS: ColorDef[] = [
  { id: 0, name: 'Coral', hex: '#EF4444', tint: 'rgba(239, 68, 68, 0.16)', shape: 'circle' },
  { id: 1, name: 'Cobalt', hex: '#3B82F6', tint: 'rgba(59, 130, 246, 0.16)', shape: 'square' },
  { id: 2, name: 'Emerald', hex: '#10B981', tint: 'rgba(16, 185, 129, 0.16)', shape: 'triangle' },
  { id: 3, name: 'Amber', hex: '#F59E0B', tint: 'rgba(245, 158, 11, 0.16)', shape: 'diamond' },
  { id: 4, name: 'Violet', hex: '#8B5CF6', tint: 'rgba(139, 92, 246, 0.16)', shape: 'star' },
  { id: 5, name: 'Teal', hex: '#06B6D4', tint: 'rgba(6, 182, 212, 0.16)', shape: 'cross' },
  { id: 6, name: 'Rose', hex: '#EC4899', tint: 'rgba(236, 72, 153, 0.16)', shape: 'ring' },
  { id: 7, name: 'Indigo', hex: '#6366F1', tint: 'rgba(99, 102, 241, 0.16)', shape: 'hexagon' },
  { id: 8, name: 'Lime', hex: '#84CC16', tint: 'rgba(132, 204, 22, 0.16)', shape: 'minus' },
  { id: 9, name: 'Tangerine', hex: '#F97316', tint: 'rgba(249, 115, 22, 0.16)', shape: 'plus' },
];

export const LEVEL_PACKS: PackDef[] = [
  {
    id: 1,
    name: 'Starter',
    subtitle: '5×5 to 6×6 • Gentle Warmup',
    accentHex: '#10B981',
    sizeRange: '5×5 – 6×6',
    totalLevels: 200,
  },
  {
    id: 2,
    name: 'Classic',
    subtitle: '6×6 to 7×7 • Crisp Logic',
    accentHex: '#3B82F6',
    sizeRange: '6×6 – 7×7',
    totalLevels: 200,
  },
  {
    id: 3,
    name: 'Master',
    subtitle: '8×8 to 9×9 • Deep Routing',
    accentHex: '#8B5CF6',
    sizeRange: '8×8 – 9×9',
    totalLevels: 200,
  },
  {
    id: 4,
    name: 'Crossroads',
    subtitle: '7×7 to 9×9 • Bridge Tiles',
    accentHex: '#F59E0B',
    sizeRange: '7×7 – 9×9',
    totalLevels: 200,
    mechanic: 'bridges',
  },
  {
    id: 5,
    name: 'Currents',
    subtitle: '8×8 to 10×10 • One-Way Gates',
    accentHex: '#EC4899',
    sizeRange: '8×8 – 10×10',
    totalLevels: 200,
    mechanic: 'gates',
  },
];
