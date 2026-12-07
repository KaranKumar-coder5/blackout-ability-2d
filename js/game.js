/**
 * Core game simulation: level lifecycle, Blackout ability resolution,
 * security detection, scoring, timers, and run progression.
 * DOM-free so it can be exercised by automated tests.
 */

import {
  ABILITY_STATES,
  GAME_STATES,
  PLAYER_CONFIG,
  SCORE_CONFIG,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants.js';
import { instantiateLevel, LEVEL_CONFIGS } from './levels.js';
import { Player } from './entities/player.js';
import { ParticleSystem } from './particles.js';
import { circleIntersectsRect } from './math.js';

export class Game {
  constructor({ audio = null } = {}) {
    this.audio = audio;
    this.state = GAME_STATES.MENU;
    this.levelIndex = 0;
    this.level = null;
    this.player = null;
    this.particles = new ParticleSystem();

    this.runScore = 0;
    this.levelScore = 0;
    this.elapsed = 0;
    this.timeRemaining = null;
    this.blackoutsUsed = 0;
    this.disabledThisLevel = new Set();
    this.stats = null;
    this.failureReason = '';
    this.hintText = '';
    this.hintKey = '';
    this._lastTickSecond = null;
    this._popupCooldown = 0;
    this.empFlashTimer = 0;
    this._alertBlipTimer = 0;
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */

  startLevel(levelIndex) {
    this.levelIndex = levelIndex;
    this.level = instantiateLevel(levelIndex);
    const tuning = this.level.abilityTuning || {};

    this.player = new Player(this.level.playerSpawn.x, this.level.playerSpawn.y, {
      blackoutRadius: tuning.blackoutRadius ?? PLAYER_CONFIG.BLACKOUT_RADIUS,
      blackoutDuration: tuning.blackoutDuration ?? PLAYER_CONFIG.BLACKOUT_DURATION,
      blackoutCooldown: tuning.blackoutCooldown ?? PLAYER_CONFIG.BLACKOUT_COOLDOWN,
    });

    this.particles.clear();
    this.state = GAME_STATES.PLAYING;
    this.elapsed = 0;
    this.timeRemaining = this.level.timeLimit ?? null;
    this.blackoutsUsed = 0;
    this.levelScore = 0;
    this.disabledThisLevel.clear();
    this.stats = null;
    this.failureReason = '';
    this.hintText = '';
    this.hintKey = '';
    this._lastTickSecond = null;
    this._popupCooldown = 0;
    this.empFlashTimer = 0;
    this._alertBlipTimer = 0;
  }

  restartLevel() {
    if (
      this.state === GAME_STATES.LEVEL_COMPLETE &&
      this.stats &&
      this.stats.levelIndex === this.levelIndex
    ) {
      // Replaying a cleared sector should not bank its bonus twice.
      this.runScore = Math.max(0, this.runScore - this.stats.score);
    }
    this.startLevel(this.levelIndex);
  }

  nextLevel() {
    if (this.levelIndex + 1 < LEVEL_CONFIGS.length) {
      this.startLevel(this.levelIndex + 1);
      return true;
    }
    return false;
  }

  restartRun() {
    this.runScore = 0;
    this.startLevel(0);
  }

  returnToMenu() {
    this.state = GAME_STATES.MENU;
    this.level = null;
    this.player = null;
    this.particles.clear();
    this.stats = null;
    this.failureReason = '';
    this.hintText = '';
    this.hintKey = '';
    this.empFlashTimer = 0;
    this._alertBlipTimer = 0;
  }

  pause() {
    if (this.state === GAME_STATES.PLAYING) this.state = GAME_STATES.PAUSED;
  }

  resume() {
    if (this.state === GAME_STATES.PAUSED) this.state = GAME_STATES.PLAYING;
  }

  /* ------------------------------------------------------------------ */
  /* Update                                                              */
  /* ------------------------------------------------------------------ */

  update(dt, moveVec = { x: 0, y: 0 }) {
    if (this.state !== GAME_STATES.PLAYING || !this.level || !this.player) return;

    dt = Math.min(dt, 0.05);
    const level = this.level;
    const player = this.player;

    // Shifting geometry first so collision uses the freshly moved walls.
    for (let i = 0; i < level.shiftingWalls.length; i++) {
      const shifting = level.shiftingWalls[i];
      if (shifting.update(dt) && this.audio) {
        this.audio.playGeometryShift();
      }
    }

    const solids = this._collectSolids();
    player.updateMovement(dt, moveVec, solids, {
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
    });

    const transition = player.updateAbility(dt);
    if (transition === 'READY') {
      if (this.audio) this.audio.playBlackoutReady();
      this.particles.spawnShockwave(player.x, player.y, 42, '#38bdf8');
      this.particles.spawnPopup(player.x, player.y - 26, 'EMP READY', '#38bdf8');
    }

    if (this.empFlashTimer > 0) {
      this.empFlashTimer = Math.max(0, this.empFlashTimer - dt);
    }

    const occluders = this._collectSolids();
    let rebooted = false;

    for (let i = 0; i < level.devices.length; i++) {
      const device = level.devices[i];
      const result = device.update(dt, player, occluders);
      if (result.reactivated) rebooted = true;
      if (result.detected) {
        this._fail(result.reason);
        return;
      }
    }
    if (rebooted && this.audio) {
      this.audio.playDeviceReboot();
    }

    const detection = this.getDetectionLevel();
    if (detection > 0.22) {
      this._alertBlipTimer -= dt;
      if (this._alertBlipTimer <= 0) {
        this._alertBlipTimer = Math.max(0.14, 0.34 - detection * 0.18);
        if (this.audio) this.audio.playDetectionBlip(detection);
      }
    } else {
      this._alertBlipTimer = 0;
    }

    this.particles.update(dt);
    this.elapsed += dt;

    if (this.level.timeLimit !== null) {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this._fail('COUNTDOWN EXPIRED // VAULT LOCKDOWN INITIATED');
        return;
      }
      const second = Math.ceil(this.timeRemaining);
      if (second <= 5 && second !== this._lastTickSecond) {
        this._lastTickSecond = second;
        if (this.audio) this.audio.playCountdownTick(second <= 3);
      }
    }

    this._updateHint();

    if (circleIntersectsRect(player.x, player.y, player.radius * 0.8, level.exitZone)) {
      this._completeLevel();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Blackout Ability                                                    */
  /* ------------------------------------------------------------------ */

  tryBlackout() {
    if (this.state !== GAME_STATES.PLAYING || !this.player || !this.level) {
      return { ok: false, disabled: 0, reason: 'INACTIVE' };
    }
    const player = this.player;
    if (!player.canActivateBlackout()) {
      this.particles.spawnPopup(player.x, player.y - 28, 'RECHARGING', '#fbbf24');
      return { ok: false, disabled: 0, reason: player.abilityState };
    }

    player.activateBlackout();
    this.blackoutsUsed += 1;

    let newlyDisabled = 0;
    let targetsInRange = 0;

    for (let i = 0; i < this.level.devices.length; i++) {
      const device = this.level.devices[i];
      if (!device.isWithinRadius(player.x, player.y, player.blackoutRadius)) continue;
      targetsInRange += 1;

      const wasOnline = device.isOnline();
      device.disable(player.blackoutDuration);
      if (wasOnline) newlyDisabled += 1;

      if (!this.disabledThisLevel.has(device.id)) {
        this.disabledThisLevel.add(device.id);
        this.levelScore += SCORE_CONFIG.DEVICE_DISABLED_BONUS;
        this.particles.spawnPopup(
          device.x,
          device.y - 20,
          `+${SCORE_CONFIG.DEVICE_DISABLED_BONUS} ${device.label}`,
          '#a7f3d0'
        );
      }
    }

    this.particles.spawnShockwave(player.x, player.y, player.blackoutRadius, '#34d399');
    this.particles.spawnSparks(player.x, player.y, 12 + targetsInRange * 6, '#38bdf8');
    this.empFlashTimer = 0.35;

    if (this.audio) this.audio.playBlackoutPulse(newlyDisabled);
    if (targetsInRange === 0) {
      this.particles.spawnPopup(player.x, player.y - 26, 'NO TARGETS IN RANGE', '#94a3b8');
    }

    return { ok: true, disabled: newlyDisabled, targets: targetsInRange };
  }

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */

  _collectSolids() {
    const rects = [];
    const level = this.level;
    for (let i = 0; i < level.walls.length; i++) rects.push(level.walls[i]);
    for (let i = 0; i < level.shiftingWalls.length; i++) {
      rects.push(level.shiftingWalls[i].getRect());
    }
    for (let i = 0; i < level.devices.length; i++) {
      const device = level.devices[i];
      if (device.type === 'door' && device.isSolid && device.isSolid()) {
        rects.push(device.rect);
      }
    }
    return rects;
  }

  _updateHint() {
    const hints = this.level.hints || [];
    let active = null;
    for (let i = 0; i < hints.length; i++) {
      const r = hints[i].rect;
      const p = this.player;
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        active = hints[i];
        break;
      }
    }
    const key = active ? active.text : '';
    if (key !== this.hintKey) {
      this.hintKey = key;
      this.hintText = key;
    }
  }

  _fail(reason) {
    if (this.state !== GAME_STATES.PLAYING) return;
    this.state = GAME_STATES.GAME_OVER;
    this.failureReason = reason;
    this.stats = this._buildStats(false);
    if (this.audio) this.audio.playAlertDetected();
  }

  _completeLevel() {
    if (this.state !== GAME_STATES.PLAYING) return;
    const breakdown = this._computeScore();
    this.levelScore = breakdown.total;
    this.runScore += breakdown.total;
    this.stats = this._buildStats(true, breakdown);

    const isFinal = this.levelIndex + 1 >= LEVEL_CONFIGS.length;
    this.state = isFinal ? GAME_STATES.VICTORY : GAME_STATES.LEVEL_COMPLETE;
    if (this.audio) this.audio.playLevelComplete();
  }

  _computeScore() {
    const parTime = this.level.parTime ?? 60;
    const timeBonus =
      this.level.timeLimit !== null
        ? Math.max(0, Math.round(this.timeRemaining)) * SCORE_CONFIG.TIME_BONUS_PER_SECOND
        : Math.max(0, Math.round(parTime - this.elapsed)) * SCORE_CONFIG.TIME_BONUS_PER_SECOND;

    const deviceBonus = this.disabledThisLevel.size * SCORE_CONFIG.DEVICE_DISABLED_BONUS;
    const parBlackouts = this.level.parBlackouts ?? 3;
    const efficiencyBonus =
      this.blackoutsUsed <= parBlackouts ? SCORE_CONFIG.BLACKOUT_EFFICIENCY_BONUS : 0;

    return {
      base: SCORE_CONFIG.LEVEL_CLEAR_BASE,
      deviceBonus,
      timeBonus,
      efficiencyBonus,
      total: SCORE_CONFIG.LEVEL_CLEAR_BASE + deviceBonus + timeBonus + efficiencyBonus,
    };
  }

  _buildStats(completed, breakdown = null) {
    return {
      completed,
      levelIndex: this.levelIndex,
      levelName: this.level.name,
      time: this.elapsed,
      timeRemaining: this.level.timeLimit !== null ? Math.max(0, this.timeRemaining) : null,
      devicesDisabled: this.disabledThisLevel.size,
      totalDevices: this.level.devices.length,
      blackouts: this.blackoutsUsed,
      score: breakdown ? breakdown.total : this.levelScore,
      runScore: this.runScore,
      breakdown,
    };
  }

  getDetectionLevel() {
    if (!this.level) return 0;
    let level = 0;
    for (let i = 0; i < this.level.devices.length; i++) {
      const device = this.level.devices[i];
      if (typeof device.alertLevel === 'number' && device.isOnline()) {
        level = Math.max(level, device.alertLevel);
      }
    }
    return level;
  }

  countDevicesInRange() {
    if (!this.player || !this.level) return 0;
    let count = 0;
    for (let i = 0; i < this.level.devices.length; i++) {
      if (this.level.devices[i].isWithinRadius(this.player.x, this.player.y, this.player.blackoutRadius)) {
        count += 1;
      }
    }
    return count;
  }

  getDisplayScore() {
    if (this.state === GAME_STATES.PLAYING) {
      return this.runScore + this.disabledThisLevel.size * SCORE_CONFIG.DEVICE_DISABLED_BONUS;
    }
    return this.runScore;
  }

  getAbilityLabel() {
    if (!this.player) return { state: ABILITY_STATES.READY, text: 'READY', hint: 'SPACE / E' };
    const p = this.player;
    if (p.abilityState === ABILITY_STATES.ACTIVE) {
      return { state: p.abilityState, text: 'ACTIVE', hint: `${p.abilityTimer.toFixed(1)}s` };
    }
    if (p.abilityState === ABILITY_STATES.COOLDOWN) {
      return { state: p.abilityState, text: 'RECOVER', hint: `${p.abilityTimer.toFixed(1)}s` };
    }
    return { state: p.abilityState, text: 'READY', hint: 'SPACE / E' };
  }
}
