/**
 * Player operative entity with movement, wall collision, and Blackout Ability state machine.
 */

import { ABILITY_STATES, PLAYER_CONFIG, WORLD_HEIGHT, WORLD_WIDTH } from '../constants.js';
import { clamp, resolveCircleRect } from '../math.js';

export class Player {
  constructor(x, y, options = {}) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.radius = options.radius ?? PLAYER_CONFIG.RADIUS;
    this.speed = options.speed ?? PLAYER_CONFIG.SPEED;
    this.facingAngle = 0;

    this.blackoutRadius = options.blackoutRadius ?? PLAYER_CONFIG.BLACKOUT_RADIUS;
    this.blackoutDuration = options.blackoutDuration ?? PLAYER_CONFIG.BLACKOUT_DURATION;
    this.blackoutCooldown = options.blackoutCooldown ?? PLAYER_CONFIG.BLACKOUT_COOLDOWN;

    this.abilityState = ABILITY_STATES.READY;
    this.abilityTimer = 0;
    this.blackoutCount = 0;
    this.movePulse = 0;
  }

  reset(x = this.spawnX, y = this.spawnY) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.facingAngle = 0;
    this.abilityState = ABILITY_STATES.READY;
    this.abilityTimer = 0;
    this.blackoutCount = 0;
    this.movePulse = 0;
  }

  canActivateBlackout() {
    return this.abilityState === ABILITY_STATES.READY;
  }

  activateBlackout() {
    if (!this.canActivateBlackout()) return false;
    this.abilityState = ABILITY_STATES.ACTIVE;
    this.abilityTimer = this.blackoutDuration;
    this.blackoutCount += 1;
    return true;
  }

  /**
   * Advances blackout ability timers and returns any transition event:
   * 'COOLDOWN_STARTED' | 'READY' | null
   */
  updateAbility(dt) {
    if (this.abilityState === ABILITY_STATES.ACTIVE) {
      this.abilityTimer -= dt;
      if (this.abilityTimer <= 0) {
        this.abilityState = ABILITY_STATES.COOLDOWN;
        this.abilityTimer = this.blackoutCooldown;
        return 'COOLDOWN_STARTED';
      }
    } else if (this.abilityState === ABILITY_STATES.COOLDOWN) {
      this.abilityTimer -= dt;
      if (this.abilityTimer <= 0) {
        this.abilityState = ABILITY_STATES.READY;
        this.abilityTimer = 0;
        return 'READY';
      }
    }
    return null;
  }

  updateMovement(dt, moveVec, solidRects, bounds = { width: WORLD_WIDTH, height: WORLD_HEIGHT }) {
    const moving = Math.abs(moveVec.x) > 0.01 || Math.abs(moveVec.y) > 0.01;
    if (moving) {
      this.x += moveVec.x * this.speed * dt;
      this.y += moveVec.y * this.speed * dt;
      this.facingAngle = Math.atan2(moveVec.y, moveVec.x);
      this.movePulse += dt * 10;
    }

    // Clamp to world boundaries
    this.x = clamp(this.x, this.radius, bounds.width - this.radius);
    this.y = clamp(this.y, this.radius, bounds.height - this.radius);

    // Resolve collisions iteratively for corner and shifting-wall stability
    for (let pass = 0; pass < 4; pass++) {
      let anyCollision = false;
      for (let i = 0; i < solidRects.length; i++) {
        const res = resolveCircleRect(this.x, this.y, this.radius, solidRects[i]);
        if (res.collided) {
          this.x = res.x;
          this.y = res.y;
          anyCollision = true;
        }
      }
      this.x = clamp(this.x, this.radius, bounds.width - this.radius);
      this.y = clamp(this.y, this.radius, bounds.height - this.radius);
      if (!anyCollision) break;
    }
  }

  getAbilityProgress() {
    if (this.abilityState === ABILITY_STATES.READY) return 1;
    if (this.abilityState === ABILITY_STATES.ACTIVE) {
      return clamp(this.abilityTimer / this.blackoutDuration, 0, 1);
    }
    return clamp(1 - this.abilityTimer / this.blackoutCooldown, 0, 1);
  }
}
