/**
 * Shifting stage geometry blocks for Level 2.
 * Smoothly cycles between two positions with telegraph warnings before moving.
 */

import { lerp } from '../math.js';

export class ShiftingWall {
  constructor(config) {
    this.id = config.id;
    this.rectA = { ...config.rectA };
    this.rectB = { ...config.rectB };
    this.holdDuration = config.holdDuration ?? 2.8;
    this.moveDuration = config.moveDuration ?? 1.1;
    this.phaseOffset = config.phaseOffset ?? 0;

    this.cycleDuration = (this.holdDuration + this.moveDuration) * 2;
    this.elapsed = 0;
    this.currentRect = { ...this.rectA };
    this.warningProgress = 0; // 0..1 during pre-shift warning window
    this.isMoving = false;
    this.justStartedShift = false;
  }

  reset() {
    this.elapsed = 0;
    this.warningProgress = 0;
    this.isMoving = false;
    this.justStartedShift = false;
    this._evaluateAt(0);
  }

  update(dt) {
    const prevMoving = this.isMoving;
    this.elapsed += dt;
    this._evaluateAt(this.elapsed);
    this.justStartedShift = !prevMoving && this.isMoving;
    return this.justStartedShift;
  }

  _evaluateAt(time) {
    const t = ((time + this.phaseOffset) % this.cycleDuration + this.cycleDuration) % this.cycleDuration;
    const h = this.holdDuration;
    const m = this.moveDuration;
    const warningWindow = Math.min(0.85, h * 0.45);

    let blend = 0;
    this.warningProgress = 0;
    this.isMoving = false;

    if (t < h) {
      // Holding at A
      blend = 0;
      if (t >= h - warningWindow) {
        this.warningProgress = (t - (h - warningWindow)) / warningWindow;
      }
    } else if (t < h + m) {
      // Moving A -> B (smoothstep easing)
      const u = (t - h) / m;
      blend = u * u * (3 - 2 * u);
      this.isMoving = true;
    } else if (t < h * 2 + m) {
      // Holding at B
      blend = 1;
      const holdT = t - (h + m);
      if (holdT >= h - warningWindow) {
        this.warningProgress = (holdT - (h - warningWindow)) / warningWindow;
      }
    } else {
      // Moving B -> A
      const u = (t - (h * 2 + m)) / m;
      blend = 1 - u * u * (3 - 2 * u);
      this.isMoving = true;
    }

    this.currentRect = {
      x: lerp(this.rectA.x, this.rectB.x, blend),
      y: lerp(this.rectA.y, this.rectB.y, blend),
      w: lerp(this.rectA.w, this.rectB.w, blend),
      h: lerp(this.rectA.h, this.rectB.h, blend),
    };
  }

  getRect() {
    return this.currentRect;
  }

  getTrackRect() {
    const minX = Math.min(this.rectA.x, this.rectB.x);
    const minY = Math.min(this.rectA.y, this.rectB.y);
    const maxX = Math.max(this.rectA.x + this.rectA.w, this.rectB.x + this.rectB.w);
    const maxY = Math.max(this.rectA.y + this.rectA.h, this.rectB.y + this.rectB.h);
    return {
      x: minX,
      y: minY,
      w: maxX - minX,
      h: maxY - minY,
    };
  }
}
