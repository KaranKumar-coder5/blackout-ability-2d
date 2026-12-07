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
      this._drawPlayer(ctx, gameState.player, gameState.getDetectionLevel ? gameState.getDetectionLevel() : 0);
      this._drawParticles(ctx, gameState.particles);
      this._drawScreenFeedback(ctx, gameState);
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

  _drawDevices(ctx, devices, player) {
    for (let i = 0; i < devices.length; i++) {
      const dev = devices[i];
      const inRange = dev.isWithinRadius(player.x, player.y, player.blackoutRadius);
      if (dev.type === 'camera') {
        this._drawCamera(ctx, dev, inRange);
      } else if (dev.type === 'laser') {
        this._drawLaser(ctx, dev, inRange);
      } else if (dev.type === 'door') {
        this._drawDoor(ctx, dev, inRange);
      } else if (dev.type === 'detector') {
        this._drawDetector(ctx, dev, inRange);
      }
      this._drawDeviceStatus(ctx, dev, inRange);
    }
  }

  _drawCamera(ctx, cam, inRange) {
    ctx.save();
    // Vision cone polygon
    if (cam.isOnline() && cam.visionPolygon.length > 2) {
      ctx.beginPath();
      ctx.moveTo(cam.visionPolygon[0].x, cam.visionPolygon[0].y);
      for (let i = 1; i < cam.visionPolygon.length; i++) {
        ctx.lineTo(cam.visionPolygon[i].x, cam.visionPolygon[i].y);
      }
      ctx.closePath();

      const alertBoost = cam.alertLevel * 0.28;
      ctx.fillStyle = `rgba(244, 63, 94, ${0.16 + alertBoost})`;
      ctx.fill();
      ctx.strokeStyle = cam.alertLevel > 0.15 ? '#fb7185' : PALETTE.CONE_EDGE;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Camera housing
    ctx.translate(cam.x, cam.y);
    ctx.rotate(cam.currentAngle);
    ctx.fillStyle = cam.isDisabled() ? '#1e293b' : '#334155';
    ctx.strokeStyle = this._deviceAccent(cam, inRange);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -8, 20, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Lens
    ctx.fillStyle = cam.isDisabled() ? PALETTE.DEVICE_DISABLED : PALETTE.DEVICE_ONLINE;
    ctx.beginPath();
    ctx.arc(8, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawLaser(ctx, laser, inRange) {
    ctx.save();
    if (laser.isOnline() && laser.beamActive) {
      // Outer glow
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(laser.x, laser.y);
      ctx.lineTo(laser.endX, laser.endY);
      ctx.stroke();

      // Core beam
      ctx.strokeStyle = PALETTE.LASER_BEAM;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(laser.x, laser.y);
      ctx.lineTo(laser.endX, laser.endY);
      ctx.stroke();
    } else if (laser.isOnline() && !laser.beamActive) {
      // Faint guide line during pulsed off-window
      ctx.setLineDash([4, 8]);
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(laser.x, laser.y);
      ctx.lineTo(laser.endX, laser.endY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Emitter node
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = this._deviceAccent(laser, inRange);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(laser.x, laser.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = laser.isDisabled()
      ? PALETTE.DEVICE_DISABLED
      : laser.beamActive
        ? PALETTE.DEVICE_ONLINE
        : PALETTE.DEVICE_WARNING;
    ctx.beginPath();
    ctx.arc(laser.x, laser.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawDoor(ctx, door, inRange) {
    ctx.save();
    const r = door.rect;
    // Frame outline
    ctx.strokeStyle = door.isDisabled() ? PALETTE.DOOR_OPEN : PALETTE.DOOR_LOCKED;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(r.x, r.y, r.w, r.h);

    // Retracting barrier panels based on openProgress
    const closedFrac = 1 - door.openProgress;
    if (closedFrac > 0.02) {
      const isVertical = r.h >= r.w;
      ctx.fillStyle = door.holdingForClear
        ? 'rgba(251, 191, 36, 0.35)'
        : 'rgba(249, 115, 22, 0.42)';

      if (isVertical) {
        const panelH = (r.h * 0.5) * closedFrac;
        ctx.fillRect(r.x + 2, r.y, r.w - 4, panelH);
        ctx.fillRect(r.x + 2, r.y + r.h - panelH, r.w - 4, panelH);
      } else {
        const panelW = (r.w * 0.5) * closedFrac;
        ctx.fillRect(r.x, r.y + 2, panelW, r.h - 4);
        ctx.fillRect(r.x + r.w - panelW, r.y + 2, panelW, r.h - 4);
      }
    } else {
      // Open passable glow
      ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }

    // Center mag-lock node
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = this._deviceAccent(door, inRange);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(door.x, door.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = door.isDisabled() ? PALETTE.DOOR_OPEN : PALETTE.DOOR_LOCKED;
    ctx.beginPath();
    ctx.arc(door.x, door.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawDetector(ctx, det, inRange) {
    ctx.save();
    if (det.isOnline()) {
      // Detection field
      ctx.fillStyle = `rgba(251, 191, 36, ${0.08 + det.alertLevel * 0.18})`;
      ctx.strokeStyle = det.alertLevel > 0.1 ? PALETTE.DEVICE_ONLINE : 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(det.x, det.y, det.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Expanding radar pulse inside field
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 * (1 - det.pulsePhase)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(det.x, det.y, det.range * det.pulsePhase, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Faint outline of disabled zone
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(det.x, det.y, det.range, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Core sensor node
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = this._deviceAccent(det, inRange);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(det.x, det.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = det.isDisabled() ? PALETTE.DEVICE_DISABLED : PALETTE.DEVICE_WARNING;
    ctx.beginPath();
    ctx.arc(det.x, det.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _deviceAccent(dev, inRange) {
    if (dev.isDisabled()) {
      if (dev.rebootFlicker && Math.sin(this.time * 28) > 0) {
        return PALETTE.DEVICE_WARNING;
      }
      return PALETTE.DEVICE_DISABLED;
    }
    if (inRange) return '#38bdf8';
    return dev.type === 'door' ? PALETTE.DOOR_LOCKED : PALETTE.DEVICE_ONLINE;
  }

  _drawDeviceStatus(ctx, dev, inRange) {
    ctx.save();
    // Circular disable progress arc + numeric countdown
    if (dev.isDisabled()) {
      const progress = dev.getDisableProgress();
      ctx.strokeStyle = dev.rebootFlicker ? PALETTE.DEVICE_WARNING : '#34d399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(dev.x, dev.y, 16, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
      ctx.stroke();

      ctx.fillStyle = dev.rebootFlicker ? PALETTE.DEVICE_WARNING : '#a7f3d0';
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${dev.disableTimer.toFixed(1)}s`, dev.x, dev.y - 21);
    } else if (dev.type === 'door' && dev.holdingForClear) {
      ctx.fillStyle = PALETTE.DEVICE_WARNING;
      ctx.font = 'bold 9px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CLEAR DOOR', dev.x, dev.y - 18);
    } else if (inRange) {
      // Subtle target ring showing this device is within Blackout range
      const r = 15 + Math.sin(this.time * 6) * 1.5;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dev.x, dev.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // Corner target ticks
      const tick = 4;
      ctx.beginPath();
      ctx.moveTo(dev.x - r - tick, dev.y);
      ctx.lineTo(dev.x - r + 1, dev.y);
      ctx.moveTo(dev.x + r - 1, dev.y);
      ctx.lineTo(dev.x + r + tick, dev.y);
      ctx.moveTo(dev.x, dev.y - r - tick);
      ctx.lineTo(dev.x, dev.y - r + 1);
      ctx.moveTo(dev.x, dev.y + r - 1);
      ctx.lineTo(dev.x, dev.y + r + tick);
      ctx.stroke();
    }

    // Device ID tag
    ctx.fillStyle = dev.isDisabled() ? '#94a3b8' : '#cbd5e1';
    ctx.font = '9px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(dev.label, dev.x, dev.y + 23);
    ctx.restore();
  }

  _drawBlackoutField(ctx, player, devices) {
    ctx.save();
    const isActive = player.abilityState === ABILITY_STATES.ACTIVE;
    const isCooldown = player.abilityState === ABILITY_STATES.COOLDOWN;

    // Tether lines from player to devices inside Blackout radius
    for (let i = 0; i < devices.length; i++) {
      const dev = devices[i];
      if (!dev.isWithinRadius(player.x, player.y, player.blackoutRadius)) continue;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = dev.isDisabled()
        ? 'rgba(52, 211, 153, 0.45)'
        : isCooldown
          ? 'rgba(251, 191, 36, 0.25)'
          : 'rgba(56, 189, 248, 0.5)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(dev.x, dev.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Outer Blackout radius boundary
    if (isActive) {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.blackoutRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = isCooldown
        ? 'rgba(251, 191, 36, 0.28)'
        : 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.blackoutRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _drawPlayer(ctx, player, detectionLevel = 0) {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Outer ability readiness / cooldown halo around operative
    const progress = player.getAbilityProgress();
    ctx.strokeStyle =
      player.abilityState === ABILITY_STATES.ACTIVE
        ? '#34d399'
        : player.abilityState === ABILITY_STATES.COOLDOWN
          ? '#fbbf24'
          : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
    ctx.stroke();

    // Soft visibility glow so operative stands out clearly against dark rooms
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, player.radius + 10);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 10, 0, Math.PI * 2);
    ctx.fill();

    // Operative body
    ctx.rotate(player.facingAngle);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = PALETTE.PLAYER_SUIT;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Directional tactical visor
    ctx.fillStyle = PALETTE.PLAYER_CORE;
    ctx.beginPath();
    ctx.arc(5, 0, 4.5, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fill();

    // Core chest node
    ctx.fillStyle =
      player.abilityState === ABILITY_STATES.ACTIVE ? '#34d399' : PALETTE.PLAYER_SUIT;
    ctx.beginPath();
    ctx.arc(-2, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Detection warning arc & exclamation above player
    if (detectionLevel > 0.08) {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.strokeStyle = detectionLevel > 0.55 ? '#f43f5e' : '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        player.radius + 9,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * Math.min(1, detectionLevel)
      );
      ctx.stroke();

      ctx.fillStyle = detectionLevel > 0.55 ? '#f43f5e' : '#fbbf24';
      ctx.font = 'bold 13px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -player.radius - 13);
      ctx.restore();
    }
  }

  _drawParticles(ctx, particles) {
    if (!particles) return;
    ctx.save();

    for (let i = 0; i < particles.rings.length; i++) {
      const r = particles.rings[i];
      const alpha = Math.max(0, 1 - r.life / r.duration);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < particles.sparks.length; i++) {
      const p = particles.sparks[i];
      const alpha = Math.max(0, 1 - p.life / p.duration);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = 'bold 12px Consolas, monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < particles.popups.length; i++) {
      const pop = particles.popups[i];
      const alpha = Math.max(0, 1 - pop.life / pop.duration);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }

    ctx.restore();
  }

  _drawScreenFeedback(ctx, gameState) {
    const empFlash = gameState.empFlashTimer ?? 0;
    if (empFlash > 0 && gameState.player) {
      const alpha = (empFlash / 0.35) * 0.22;
      const grad = ctx.createRadialGradient(
        gameState.player.x,
        gameState.player.y,
        10,
        gameState.player.x,
        gameState.player.y,
        WORLD_WIDTH * 0.75
      );
      grad.addColorStop(0, `rgba(52, 211, 153, ${alpha})`);
      grad.addColorStop(0.35, `rgba(56, 189, 248, ${alpha * 0.65})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }

    const detection = gameState.getDetectionLevel ? gameState.getDetectionLevel() : 0;
    if (detection > 0.05) {
      const edgeAlpha = Math.min(0.42, detection * 0.42);
      const grad = ctx.createRadialGradient(
        WORLD_WIDTH * 0.5,
        WORLD_HEIGHT * 0.5,
        WORLD_HEIGHT * 0.3,
        WORLD_WIDTH * 0.5,
        WORLD_HEIGHT * 0.5,
        WORLD_WIDTH * 0.62
      );
      grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
      grad.addColorStop(1, `rgba(244, 63, 94, ${edgeAlpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
  }
}
