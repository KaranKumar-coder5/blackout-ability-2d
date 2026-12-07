/**
 * Electronic security devices affected by the Blackout Ability.
 */

import { DEVICE_STATES } from '../constants.js';
import { castRay, distance, isCircleInVisionCone, normalizeAngle } from '../math.js';

export class ElectronicDevice {
  constructor({ id, type, x, y, label }) {
    this.id = id;
    this.type = type;
    this.x = x;
    this.y = y;
    this.label = label ?? type.toUpperCase();

    this.state = DEVICE_STATES.ONLINE;
    this.disableTimer = 0;
    this.disableDuration = 0;
    this.rebootFlicker = false;
    this.everDisabled = false;
  }

  isDisabled() {
    return this.state === DEVICE_STATES.DISABLED;
  }

  isOnline() {
    return this.state === DEVICE_STATES.ONLINE;
  }

  isWithinRadius(px, py, radius) {
    return distance(px, py, this.x, this.y) <= radius;
  }

  disable(duration) {
    this.state = DEVICE_STATES.DISABLED;
    this.disableDuration = duration;
    this.disableTimer = duration;
    this.rebootFlicker = false;
    this.everDisabled = true;
  }

  /**
   * Advances disable timer. Returns true if device reactivated on this tick.
   */
  updateBase(dt) {
    if (this.state !== DEVICE_STATES.DISABLED) return false;
    this.disableTimer -= dt;
    this.rebootFlicker = this.disableTimer > 0 && this.disableTimer <= 0.9;
    if (this.disableTimer <= 0) {
      this.state = DEVICE_STATES.ONLINE;
      this.disableTimer = 0;
      this.disableDuration = 0;
      this.rebootFlicker = false;
      return true;
    }
    return false;
  }

  getDisableProgress() {
    if (this.state !== DEVICE_STATES.DISABLED || this.disableDuration <= 0) return 0;
    return Math.max(0, Math.min(1, this.disableTimer / this.disableDuration));
  }

  reset() {
    this.state = DEVICE_STATES.ONLINE;
    this.disableTimer = 0;
    this.disableDuration = 0;
    this.rebootFlicker = false;
    this.everDisabled = false;
  }
}

export class SecurityCamera extends ElectronicDevice {
  constructor(config) {
    super({ ...config, type: 'camera' });
    this.baseAngle = config.baseAngle ?? 0;
    this.sweepArc = config.sweepArc ?? Math.PI * 0.45;
    this.sweepSpeed = config.sweepSpeed ?? 1.1;
    this.phaseOffset = config.phaseOffset ?? 0;
    this.fov = config.fov ?? Math.PI / 4; // total FOV angle
    this.range = config.range ?? 195;
    this.currentAngle = this.baseAngle;
    this.elapsed = 0;
    this.alertLevel = 0;
    this.visionPolygon = [];
  }

  reset() {
    super.reset();
    this.elapsed = 0;
    this.currentAngle = this.baseAngle + Math.sin(this.phaseOffset) * (this.sweepArc * 0.5);
    this.alertLevel = 0;
    this.visionPolygon = [];
  }

  update(dt, player, occluders) {
    const reactivated = this.updateBase(dt);

    if (this.isOnline()) {
      this.elapsed += dt;
      this.currentAngle = normalizeAngle(
        this.baseAngle + Math.sin(this.elapsed * this.sweepSpeed + this.phaseOffset) * (this.sweepArc * 0.5)
      );

      this.computeVisionPolygon(occluders);

      const seesPlayer = isCircleInVisionCone(
        this.x,
        this.y,
        this.currentAngle,
        this.fov * 0.5,
        this.range,
        player.x,
        player.y,
        player.radius,
        occluders
      );

      if (seesPlayer) {
        this.alertLevel = Math.min(1, this.alertLevel + dt * 5.2);
      } else {
        this.alertLevel = Math.max(0, this.alertLevel - dt * 3.0);
      }
    } else {
      this.alertLevel = 0;
      this.visionPolygon = [];
    }

    return {
      reactivated,
      detected: this.isOnline() && this.alertLevel >= 1,
      reason: 'Caught by Security Camera',
    };
  }

  computeVisionPolygon(occluders, rayCount = 26) {
    const halfFov = this.fov * 0.5;
    const points = [{ x: this.x, y: this.y }];
    for (let i = 0; i <= rayCount; i++) {
      const a = this.currentAngle - halfFov + (this.fov * i) / rayCount;
      const hit = castRay(this.x, this.y, a, this.range, occluders);
      points.push({ x: hit.x, y: hit.y });
    }
    this.visionPolygon = points;
  }
}
