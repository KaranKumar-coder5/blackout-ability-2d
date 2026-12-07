/**
 * Atmospheric 2D Canvas renderer for G0844: Blackout Ability.
 */

import { ABILITY_STATES, PALETTE, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  render(gameState, dt = 0) {
    this.time += dt;
    const ctx = this.ctx;
    ctx.save();
    ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this._drawBackground(ctx);
    if (gameState.level) {
      this._drawCircuits(ctx, gameState.level);
      this._drawExitZone(ctx, gameState.level.exitZone);
      this._drawShiftingTracks(ctx, gameState.level.shiftingWalls);
      this._drawStaticWalls(ctx, gameState.level.walls);
      this._drawShiftingWalls(ctx, gameState.level.shiftingWalls);
      this._drawDevices(ctx, gameState.level.devices, gameState.player);
      this._drawBlackoutField(ctx, gameState.player, gameState.level.devices);
      this._drawPlayer(ctx, gameState.player);
      this._drawParticles(ctx, gameState.particles);
    }

    ctx.restore();
  }

  _drawBackground(ctx) {
    ctx.fillStyle = PALETTE.BG_FLOOR;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle tactical grid
    const grid = 40;
    ctx.strokeStyle = PALETTE.GRID_LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = grid; x < WORLD_WIDTH; x += grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_HEIGHT);
    }
    for (let y = grid; y < WORLD_HEIGHT; y += grid) {
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_WIDTH, y);
    }
    ctx.stroke();

    // Crosshair nodes at major intersections
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    for (let x = 80; x < WORLD_WIDTH; x += 160) {
      for (let y = 80; y < WORLD_HEIGHT; y += 160) {
        ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
    }
  }

  _drawCircuits(ctx, level) {
    const lines = level.circuitLines || [];
    const anyDisabled = level.devices.some((d) => d.isDisabled());
    ctx.save();
    ctx.lineWidth = 2;

    for (let i = 0; i < lines.length; i++) {
      const pts = lines[i];
      if (pts.length < 2) continue;

      ctx.strokeStyle = anyDisabled ? PALETTE.CIRCUIT_DISABLED : PALETTE.CIRCUIT_TRACE;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let j = 1; j < pts.length; j++) {
        ctx.lineTo(pts[j].x, pts[j].y);
      }
      ctx.stroke();

      // Glowing signal pulse along trace
      const pulseT = (this.time * 0.45 + i * 0.27) % 1;
      const segIdx = Math.min(pts.length - 2, Math.floor(pulseT * (pts.length - 1)));
      const localT = pulseT * (pts.length - 1) - segIdx;
      const px = pts[segIdx].x + (pts[segIdx + 1].x - pts[segIdx].x) * localT;
      const py = pts[segIdx].y + (pts[segIdx + 1].y - pts[segIdx].y) * localT;

      ctx.fillStyle = anyDisabled ? 'rgba(100, 116, 139, 0.45)' : PALETTE.CIRCUIT_ACTIVE;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawExitZone(ctx, exitZone) {
    const cx = exitZone.x + exitZone.w * 0.5;
    const cy = exitZone.y + exitZone.h * 0.5;
    const pulse = 0.65 + 0.35 * Math.sin(this.time * 4);

    ctx.save();
    ctx.fillStyle = `rgba(52, 211, 153, ${0.12 + 0.08 * pulse})`;
    ctx.strokeStyle = PALETTE.EXIT_GLOW;
    ctx.lineWidth = 2;
    ctx.fillRect(exitZone.x, exitZone.y, exitZone.w, exitZone.h);
    ctx.strokeRect(exitZone.x, exitZone.y, exitZone.w, exitZone.h);

    // Corner brackets
    const b = 12;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(exitZone.x, exitZone.y + b);
    ctx.lineTo(exitZone.x, exitZone.y);
    ctx.lineTo(exitZone.x + b, exitZone.y);

    ctx.moveTo(exitZone.x + exitZone.w - b, exitZone.y);
    ctx.lineTo(exitZone.x + exitZone.w, exitZone.y);
    ctx.lineTo(exitZone.x + exitZone.w, exitZone.y + b);

    ctx.moveTo(exitZone.x, exitZone.y + exitZone.h - b);
    ctx.lineTo(exitZone.x, exitZone.y + exitZone.h);
    ctx.lineTo(exitZone.x + b, exitZone.y + exitZone.h);

    ctx.moveTo(exitZone.x + exitZone.w - b, exitZone.y + exitZone.h);
    ctx.lineTo(exitZone.x + exitZone.w, exitZone.y + exitZone.h);
    ctx.lineTo(exitZone.x + exitZone.w, exitZone.y + exitZone.h - b);
    ctx.stroke();

    ctx.fillStyle = PALETTE.EXIT_GLOW;
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', cx, cy - 6);
    ctx.font = '10px Consolas, monospace';
    ctx.fillStyle = 'rgba(209, 250, 229, 0.85)';
    ctx.fillText('EXTRACTION', cx, cy + 10);
    ctx.restore();
  }

  _drawStaticWalls(ctx, walls) {
    ctx.save();
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      ctx.fillStyle = PALETTE.WALL_FILL;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = PALETTE.WALL_EDGE;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);

      // Inner bevel highlight
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.strokeRect(w.x + 3, w.y + 3, Math.max(0, w.w - 6), Math.max(0, w.h - 6));
    }
    ctx.restore();
  }

  _drawShiftingTracks(ctx, shiftingWalls) {
    if (!shiftingWalls || shiftingWalls.length === 0) return;
    ctx.save();
    for (let i = 0; i < shiftingWalls.length; i++) {
      const track = shiftingWalls[i].getTrackRect();
      ctx.fillStyle = PALETTE.SHIFT_TRACK;
      ctx.fillRect(track.x, track.y, track.w, track.h);
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(track.x + 1, track.y + 1, track.w - 2, track.h - 2);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _drawShiftingWalls(ctx, shiftingWalls) {
    if (!shiftingWalls || shiftingWalls.length === 0) return;
    ctx.save();
    for (let i = 0; i < shiftingWalls.length; i++) {
      const sw = shiftingWalls[i];
      const r = sw.getRect();
      const warn = sw.warningProgress > 0;
      const blink = warn && Math.sin(this.time * 24) > 0;

      ctx.fillStyle = PALETTE.SHIFT_FILL;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Diagonal hazard stripes
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x, r.y, r.w, r.h);
      ctx.clip();
      ctx.strokeStyle = warn ? 'rgba(244, 63, 94, 0.35)' : 'rgba(245, 158, 11, 0.22)';
      ctx.lineWidth = 4;
      for (let d = -r.h; d < r.w + r.h; d += 14) {
        ctx.beginPath();
        ctx.moveTo(r.x + d, r.y);
        ctx.lineTo(r.x + d + r.h, r.y + r.h);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = blink ? PALETTE.SHIFT_WARNING : PALETTE.SHIFT_EDGE;
      ctx.lineWidth = warn ? 2.5 : 2;
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);

      if (warn) {
        ctx.fillStyle = PALETTE.SHIFT_WARNING;
        ctx.font = 'bold 9px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('SHIFT', r.x + r.w * 0.5, r.y + r.h * 0.5);
      }
    }
    ctx.restore();
  }

  _drawDevices() {}
  _drawBlackoutField() {}
  _drawPlayer() {}
  _drawParticles() {}
}
