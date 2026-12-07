/**
 * Electronic security devices affected by the Blackout Ability.
 */

import { DEVICE_STATES } from '../constants.js';
import {
  castRay,
  circleIntersectsRect,
  distance,
  distancePointToSegment,
  hasLineOfSight,
  isCircleInVisionCone,
  normalizeAngle,
} from '../math.js';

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
    this.currentAngle = normalizeAngle(
      this.baseAngle + Math.sin(this.phaseOffset) * (this.sweepArc * 0.5)
    );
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
        this.alertLevel = Math.min(1, this.alertLevel + dt * 1.9);
      } else {
        this.alertLevel = Math.max(0, this.alertLevel - dt * 1.25);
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

export class LaserSensor extends ElectronicDevice {
  constructor(config) {
    super({ ...config, type: 'laser' });
    this.angle = config.angle ?? 0;
    this.maxLength = config.maxLength ?? 260;
    this.pulsePeriod = config.pulsePeriod ?? 0; // 0 = always active while online
    this.pulseOnRatio = config.pulseOnRatio ?? 0.65;
    this.phaseOffset = config.phaseOffset ?? 0;
    this.elapsed = 0;
    this.beamActive = true;
    this.endX = this.x + Math.cos(this.angle) * this.maxLength;
    this.endY = this.y + Math.sin(this.angle) * this.maxLength;
  }

  reset() {
    super.reset();
    this.elapsed = 0;
    this.beamActive = true;
    this.endX = this.x + Math.cos(this.angle) * this.maxLength;
    this.endY = this.y + Math.sin(this.angle) * this.maxLength;
  }

  update(dt, player, occluders) {
    const reactivated = this.updateBase(dt);

    if (this.isOnline()) {
      this.elapsed += dt;
      if (this.pulsePeriod > 0) {
        const cycle = ((this.elapsed + this.phaseOffset) % this.pulsePeriod) / this.pulsePeriod;
        this.beamActive = cycle < this.pulseOnRatio;
      } else {
        this.beamActive = true;
      }

      const hit = castRay(this.x, this.y, this.angle, this.maxLength, occluders);
      this.endX = hit.x;
      this.endY = hit.y;

      if (this.beamActive) {
        const distToBeam = distancePointToSegment(
          player.x,
          player.y,
          this.x,
          this.y,
          this.endX,
          this.endY
        );
        if (distToBeam <= player.radius * 0.85) {
          return {
            reactivated,
            detected: true,
            reason: 'Tripped Laser Sensor',
          };
        }
      }
    } else {
      this.beamActive = false;
    }

    return {
      reactivated,
      detected: false,
      reason: '',
    };
  }
}

export class ElectronicDoor extends ElectronicDevice {
  /**
   * Fail-secure Mag-Lock Door:
   * - ONLINE: locked barrier (solid collision + blocks vision)
   * - DISABLED: power cut by Blackout, barrier drops open so the player can pass
   *   Wait-safe: if player is still inside the doorway when power returns, wait until clear.
   */
  constructor(config) {
    // Center point (x, y) represents the blackout target position
    const rect = config.rect;
    super({
      ...config,
      x: config.x ?? rect.x + rect.w * 0.5,
      y: config.y ?? rect.y + rect.h * 0.5,
      type: 'door',
    });
    this.rect = { ...rect };
    this.openProgress = 0; // 0 = locked, 1 = open
    this.holdingForClear = false;
  }

  reset() {
    super.reset();
    this.openProgress = 0;
    this.holdingForClear = false;
  }

  isSolid() {
    return this.isOnline() && !this.holdingForClear;
  }

  isWithinRadius(px, py, radius) {
    // Allow hitting either the control node center or the closest point on the door frame
    const closestX = Math.max(this.rect.x, Math.min(px, this.rect.x + this.rect.w));
    const closestY = Math.max(this.rect.y, Math.min(py, this.rect.y + this.rect.h));
    return distance(px, py, closestX, closestY) <= radius;
  }

  update(dt, player) {
    const reactivated = this.updateBase(dt);

    if (this.isDisabled()) {
      this.holdingForClear = false;
      this.openProgress = Math.min(1, this.openProgress + dt * 5.5);
    } else {
      // Prevent unfair instant crushing if player is actively inside the doorway on reboot
      if (reactivated && circleIntersectsRect(player.x, player.y, player.radius + 1, this.rect)) {
        this.holdingForClear = true;
      }
      if (this.holdingForClear) {
        this.openProgress = Math.min(1, this.openProgress + dt * 5.5);
        if (!circleIntersectsRect(player.x, player.y, player.radius + 2, this.rect)) {
          this.holdingForClear = false;
        }
      }
      if (!this.holdingForClear) {
        this.openProgress = Math.max(0, this.openProgress - dt * 4.5);
      }
    }

    return {
      reactivated,
      detected: false,
      reason: '',
    };
  }
}

export class DetectionSystem extends ElectronicDevice {
  /**
   * 360-degree proximity/motion detection node.
   * Requires line-of-sight (walls block its scan) and fills alert swiftly when inside radius.
   */
  constructor(config) {
    super({ ...config, type: 'detector' });
    this.range = config.range ?? 112;
    this.alertLevel = 0;
    this.pulsePhase = config.phaseOffset ?? 0;
  }

  reset() {
    super.reset();
    this.alertLevel = 0;
    this.pulsePhase = 0;
  }

  update(dt, player, occluders) {
    const reactivated = this.updateBase(dt);
    this.pulsePhase = (this.pulsePhase + dt * 1.4) % 1;

    if (this.isOnline()) {
      const dist = distance(this.x, this.y, player.x, player.y);
      const inRange = dist <= this.range + player.radius * 0.55;
      const visible = inRange && hasLineOfSight(this.x, this.y, player.x, player.y, occluders);

      if (visible) {
        this.alertLevel = Math.min(1, this.alertLevel + dt * 2.4);
      } else {
        this.alertLevel = Math.max(0, this.alertLevel - dt * 1.6);
      }
    } else {
      this.alertLevel = 0;
    }

    return {
      reactivated,
      detected: this.isOnline() && this.alertLevel >= 1,
      reason: 'Triggered Proximity Detection System',
    };
  }
}

export function createDevice(config) {
  switch (config.type) {
    case 'camera':
      return new SecurityCamera(config);
    case 'laser':
      return new LaserSensor(config);
    case 'door':
      return new ElectronicDoor(config);
    case 'detector':
      return new DetectionSystem(config);
    default:
      throw new Error(`Unknown device type: ${config.type}`);
  }
}
