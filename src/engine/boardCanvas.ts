import { NODE_COLORS } from '../constants/palette';
import { Direction, LevelData, NodeShape, Point } from '../types';
import {
  playPairCompleteSound,
  playStepSound,
  playWinSound,
  triggerHaptic,
} from '../utils/feedback';

export interface HudStats {
  flows: number;
  totalFlows: number;
  moves: number;
  pipePercent: number;
}

interface BoardCallbacks {
  onHudUpdate: (stats: HudStats) => void;
  onWin: (moves: number) => void;
}

function samePoint(a: Point, b: Point): boolean {
  return a.r === b.r && a.c === b.c;
}

function isAdjacent(a: Point, b: Point): boolean {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
}

function getDir(from: Point, to: Point): Direction {
  if (to.r < from.r) return 'up';
  if (to.r > from.r) return 'down';
  if (to.c < from.c) return 'left';
  return 'right';
}

export class BoardCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private level: LevelData;
  private callbacks: BoardCallbacks;
  private colorblindShapes = true;

  private paths: Map<number, Point[]> = new Map();
  private activeColor: number | null = null;
  private lastMovedColor: number | null = null;
  private moves = 0;
  private won = false;
  private dragStartCell: Point | null = null;
  private didDragMove = false;
  private pointerCell: Point | null = null;

  private cellSize = 60;
  private boardPx = 300;
  private dpr = 1;
  private rafId: number | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    level: LevelData,
    callbacks: BoardCallbacks,
    colorblindShapes = true
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.level = level;
    this.callbacks = callbacks;
    this.colorblindShapes = colorblindShapes;

    for (const pair of level.pairs) {
      this.paths.set(pair.colorId, []);
    }

    this.resize();
    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  public setColorblindShapes(enabled: boolean): void {
    this.colorblindShapes = enabled;
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const maxW = parent ? parent.clientWidth : 360;
    const maxH = parent ? parent.clientHeight : 360;
    const sizePx = Math.max(240, Math.min(maxW, maxH, 520));

    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.boardPx = sizePx;
    this.cellSize = sizePx / this.level.size;

    this.canvas.style.width = `${sizePx}px`;
    this.canvas.style.height = `${sizePx}px`;
    this.canvas.width = Math.floor(sizePx * this.dpr);
    this.canvas.height = Math.floor(sizePx * this.dpr);
  }

  public reset(): void {
    for (const pair of this.level.pairs) {
      this.paths.set(pair.colorId, []);
    }
    this.activeColor = null;
    this.lastMovedColor = null;
    this.moves = 0;
    this.won = false;
    this.pointerCell = null;
    this.emitHud();
  }

  public applyHint(): boolean {
    if (this.won) return false;
    const incomplete = this.level.pairs.filter((p) => !this.isPairComplete(p.colorId));
    if (incomplete.length === 0) return false;

    const target = incomplete[0];
    // Clear any cells occupied by other colors along target's solution
    for (const pt of target.solutionPath) {
      this.truncateOtherColorsAt(pt, target.colorId);
    }
    this.paths.set(target.colorId, target.solutionPath.map((p) => ({ ...p })));
    this.moves += 1;
    playPairCompleteSound();
    triggerHaptic('medium');
    this.emitHud();
    this.checkWin();
    return true;
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  private startLoop(): void {
    const tick = () => {
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private getCellFromEvent(e: PointerEvent): Point | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor(x / this.cellSize);
    const r = Math.floor(y / this.cellSize);
    if (r < 0 || r >= this.level.size || c < 0 || c >= this.level.size) {
      return null;
    }
    return { r, c };
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.won) return;
    e.preventDefault();
    this.canvas.setPointerCapture(e.pointerId);
    const cell = this.getCellFromEvent(e);
    if (!cell) return;

    this.dragStartCell = cell;
    this.didDragMove = false;
    this.pointerCell = cell;

    // Check if touching an endpoint
    for (const pair of this.level.pairs) {
      if (samePoint(cell, pair.start) || samePoint(cell, pair.end)) {
        this.activeColor = pair.colorId;
        this.paths.set(pair.colorId, [{ ...cell }]);
        triggerHaptic('light');
        this.emitHud();
        return;
      }
    }

    // Check if touching an existing path cell
    for (const [colorId, path] of this.paths.entries()) {
      const idx = path.findIndex((p) => samePoint(p, cell));
      if (idx !== -1) {
        this.activeColor = colorId;
        this.paths.set(colorId, path.slice(0, idx + 1));
        triggerHaptic('light');
        this.emitHud();
        return;
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.activeColor === null || this.won) return;
    e.preventDefault();
    const cell = this.getCellFromEvent(e);
    if (!cell) return;

    this.pointerCell = cell;
    const colorId = this.activeColor;
    const path = this.paths.get(colorId) ?? [];
    if (path.length === 0) return;

    const head = path[path.length - 1];
    if (samePoint(head, cell)) return;

    this.didDragMove = true;

    // Backtrack if moving onto previous cell in own path
    if (path.length >= 2 && samePoint(path[path.length - 2], cell)) {
      path.pop();
      playStepSound(path.length);
      triggerHaptic('light');
      this.emitHud();
      return;
    }

    // If cell is already earlier in own path, truncate back to it
    const selfIdx = path.findIndex((p) => samePoint(p, cell));
    if (selfIdx !== -1) {
      this.paths.set(colorId, path.slice(0, selfIdx + 1));
      this.emitHud();
      return;
    }

    // Must be orthogonal neighbor
    if (!isAdjacent(head, cell)) return;

    // If already connected to the other endpoint, don't extend past it
    const pair = this.level.pairs.find((p) => p.colorId === colorId)!;
    if (path.length >= 2 && (samePoint(head, pair.start) || samePoint(head, pair.end))) {
      return;
    }

    // Cannot step onto another color's endpoint
    for (const other of this.level.pairs) {
      if (other.colorId !== colorId && (samePoint(cell, other.start) || samePoint(cell, other.end))) {
        return;
      }
    }

    // Enforce One-Way Gate if stepping into or out of a gate
    const gateAtHead = this.level.gates.find((g) => g.r === head.r && g.c === head.c);
    if (gateAtHead && getDir(head, cell) !== gateAtHead.dir) {
      return;
    }

    // Truncate any other color's path at this cell (unless it's a Bridge tile)
    const isBridge = this.level.bridges.some((b) => b.r === cell.r && b.c === cell.c);
    if (!isBridge) {
      this.truncateOtherColorsAt(cell, colorId);
    }

    path.push({ ...cell });
    if (this.lastMovedColor !== colorId) {
      this.moves += 1;
      this.lastMovedColor = colorId;
    }

    if (samePoint(cell, pair.start) || samePoint(cell, pair.end)) {
      playPairCompleteSound();
      triggerHaptic('medium');
    } else {
      playStepSound(path.length);
      triggerHaptic('light');
    }

    this.emitHud();
    this.checkWin();
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.activeColor === null) return;
    if (this.canvas.hasPointerCapture(e.pointerId)) {
      this.canvas.releasePointerCapture(e.pointerId);
    }

    // Single tap on endpoint clears that color's path
    if (!this.didDragMove && this.dragStartCell) {
      const pair = this.level.pairs.find((p) => p.colorId === this.activeColor);
      if (
        pair &&
        (samePoint(this.dragStartCell, pair.start) || samePoint(this.dragStartCell, pair.end))
      ) {
        this.paths.set(this.activeColor, []);
        this.emitHud();
      }
    }

    this.activeColor = null;
    this.pointerCell = null;
  };

  private truncateOtherColorsAt(cell: Point, exceptColorId: number): void {
    for (const [cid, path] of this.paths.entries()) {
      if (cid === exceptColorId) continue;
      const idx = path.findIndex((p) => samePoint(p, cell));
      if (idx !== -1) {
        this.paths.set(cid, path.slice(0, idx));
      }
    }
  }

  private isPairComplete(colorId: number): boolean {
    const pair = this.level.pairs.find((p) => p.colorId === colorId);
    const path = this.paths.get(colorId);
    if (!pair || !path || path.length < 2) return false;
    const first = path[0];
    const last = path[path.length - 1];
    return (
      (samePoint(first, pair.start) && samePoint(last, pair.end)) ||
      (samePoint(first, pair.end) && samePoint(last, pair.start))
    );
  }

  private getOccupiedCount(): number {
    const occupied = new Set<string>();
    for (const path of this.paths.values()) {
      for (const pt of path) {
        occupied.add(`${pt.r},${pt.c}`);
      }
    }
    return occupied.size;
  }

  private emitHud(): void {
    const totalFlows = this.level.pairs.length;
    const flows = this.level.pairs.filter((p) => this.isPairComplete(p.colorId)).length;
    const totalCells = this.level.size * this.level.size;
    const pipePercent = Math.round((this.getOccupiedCount() / totalCells) * 100);

    this.callbacks.onHudUpdate({
      flows,
      totalFlows,
      moves: this.moves,
      pipePercent,
    });
  }

  private checkWin(): void {
    if (this.won) return;
    const allFlows = this.level.pairs.every((p) => this.isPairComplete(p.colorId));
    const totalCells = this.level.size * this.level.size;
    if (allFlows && this.getOccupiedCount() === totalCells) {
      this.won = true;
      this.activeColor = null;
      this.pointerCell = null;
      playWinSound();
      triggerHaptic('medium');
      this.callbacks.onWin(Math.max(this.moves, this.level.pairs.length));
    }
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
  }

  private unbindEvents(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const n = this.level.size;
    const cs = this.cellSize;

    // 1. Board Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, this.boardPx, this.boardPx);

    // 2. Translucent tile fills under paths
    for (const [colorId, path] of this.paths.entries()) {
      if (path.length === 0) continue;
      const color = NODE_COLORS[colorId % NODE_COLORS.length];
      ctx.fillStyle = color.tint;
      for (const pt of path) {
        ctx.fillRect(pt.c * cs, pt.r * cs, cs, cs);
      }
    }

    // 3. Grid Lines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const pos = Math.round(i * cs) + 0.5;
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, this.boardPx);
      ctx.moveTo(0, pos);
      ctx.lineTo(this.boardPx, pos);
    }
    ctx.stroke();

    // 4. Bridge Tiles (Pack 4)
    for (const b of this.level.bridges) {
      const cx = (b.c + 0.5) * cs;
      const cy = (b.r + 0.5) * cs;
      ctx.save();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.c * cs + 4, b.r * cs + 4, cs - 8, cs - 8);
      ctx.beginPath();
      ctx.moveTo(cx - cs * 0.25, cy);
      ctx.lineTo(cx + cs * 0.25, cy);
      ctx.moveTo(cx, cy - cs * 0.25);
      ctx.lineTo(cx, cy + cs * 0.25);
      ctx.strokeStyle = '#94A3B8';
      ctx.stroke();
      ctx.restore();
    }

    // 5. One-Way Gates (Pack 5)
    for (const g of this.level.gates) {
      const cx = (g.c + 0.5) * cs;
      const cy = (g.r + 0.5) * cs;
      ctx.save();
      ctx.translate(cx, cy);
      const angle =
        g.dir === 'right' ? 0 : g.dir === 'down' ? Math.PI / 2 : g.dir === 'left' ? Math.PI : -Math.PI / 2;
      ctx.rotate(angle);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-cs * 0.14, -cs * 0.16);
      ctx.lineTo(cs * 0.12, 0);
      ctx.lineTo(-cs * 0.14, cs * 0.16);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Pipes
    for (const [colorId, path] of this.paths.entries()) {
      if (path.length < 2) continue;
      const color = NODE_COLORS[colorId % NODE_COLORS.length];
      ctx.save();
      ctx.strokeStyle = color.hex;
      ctx.lineWidth = cs * 0.54;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo((path[0].c + 0.5) * cs, (path[0].r + 0.5) * cs);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo((path[i].c + 0.5) * cs, (path[i].r + 0.5) * cs);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 7. Active drag halo
    if (this.activeColor !== null && this.pointerCell) {
      const color = NODE_COLORS[this.activeColor % NODE_COLORS.length];
      const cx = (this.pointerCell.c + 0.5) * cs;
      const cy = (this.pointerCell.r + 0.5) * cs;
      ctx.save();
      ctx.fillStyle = color.tint;
      ctx.beginPath();
      ctx.arc(cx, cy, cs * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Endpoint Nodes & Completion Rings
    for (const pair of this.level.pairs) {
      const color = NODE_COLORS[pair.colorId % NODE_COLORS.length];
      const complete = this.isPairComplete(pair.colorId);
      const radius = cs * 0.34;

      for (const pt of [pair.start, pair.end]) {
        const cx = (pt.c + 0.5) * cs;
        const cy = (pt.r + 0.5) * cs;

        if (complete) {
          ctx.save();
          ctx.strokeStyle = color.hex;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.fillStyle = color.hex;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        if (this.colorblindShapes) {
          this.drawNodeShape(ctx, color.shape, cx, cy, radius * 0.48);
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawNodeShape(
    ctx: CanvasRenderingContext2D,
    shape: NodeShape,
    cx: number,
    cy: number,
    r: number
  ): void {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    switch (shape) {
      case 'circle':
        ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'square':
        ctx.rect(cx - r * 0.6, cy - r * 0.6, r * 1.2, r * 1.2);
        ctx.fill();
        break;
      case 'triangle':
        ctx.moveTo(cx, cy - r * 0.8);
        ctx.lineTo(cx + r * 0.75, cy + r * 0.6);
        ctx.lineTo(cx - r * 0.75, cy + r * 0.6);
        ctx.closePath();
        ctx.fill();
        break;
      case 'diamond':
        ctx.moveTo(cx, cy - r * 0.85);
        ctx.lineTo(cx + r * 0.85, cy);
        ctx.lineTo(cx, cy + r * 0.85);
        ctx.lineTo(cx - r * 0.85, cy);
        ctx.closePath();
        ctx.fill();
        break;
      case 'ring':
        ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'minus':
        ctx.moveTo(cx - r * 0.7, cy);
        ctx.lineTo(cx + r * 0.7, cy);
        ctx.stroke();
        break;
      case 'plus':
      case 'cross':
        ctx.moveTo(cx - r * 0.65, cy);
        ctx.lineTo(cx + r * 0.65, cy);
        ctx.moveTo(cx, cy - r * 0.65);
        ctx.lineTo(cx, cy + r * 0.65);
        ctx.stroke();
        break;
      default:
        ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        break;
    }
  }
}
