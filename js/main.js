/**
 * DOM bootstrap: render loop, HUD, overlays, and input wiring for G0844.
 */

import { ABILITY_STATES, GAME_STATES, WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';
import { Game } from './game.js';
import { GameRenderer } from './renderer.js';
import { InputManager } from './input.js';
import { SoundEngine } from './audio.js';

const byId = (id) => document.getElementById(id);

const dom = {
  canvas: byId('game-canvas'),
  hudBar: document.querySelector('.hud-bar'),
  levelName: byId('hud-level-name'),
  objective: byId('hud-objective'),
  score: byId('hud-score'),
  timerLabel: byId('hud-timer-label'),
  timer: byId('hud-timer'),
  timerCard: byId('timer-card'),
  abilityState: byId('hud-ability-state'),
  abilityCard: byId('ability-card'),
  abilityTrack: byId('hud-ability-track'),
  abilityBar: byId('hud-ability-bar'),
  devicesInRange: byId('hud-devices-in-range'),
  abilityTimer: byId('hud-ability-timer'),
  alertPill: byId('hud-alert-pill'),
  stealthCard: byId('stealth-card'),
  banner: byId('stage-banner'),
  muteIcon: byId('mute-icon'),
  touchBlackout: byId('btn-touch-blackout'),
  touchBlackoutSub: byId('touch-blackout-sub'),
};

const audio = new SoundEngine();
const input = new InputManager();
const game = new Game({ audio });
const renderer = new GameRenderer(dom.canvas);

// Crisp rendering on high-DPI screens.
const dpr = Math.min(2, window.devicePixelRatio || 1);
dom.canvas.width = Math.round(WORLD_WIDTH * dpr);
dom.canvas.height = Math.round(WORLD_HEIGHT * dpr);
renderer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

const overlays = {
  menu: byId('overlay-menu'),
  instructions: byId('overlay-instructions'),
  pause: byId('overlay-pause'),
  complete: byId('overlay-level-complete'),
  gameover: byId('overlay-gameover'),
  victory: byId('overlay-victory'),
};

let instructionReturn = 'menu';
let lastFrame = performance.now();

input.attach();

/* -------------------------------------------------------------------- */
/* Overlay helpers                                                       */
/* -------------------------------------------------------------------- */

function hideOverlays() {
  Object.values(overlays).forEach((el) => el.classList.remove('active'));
}

function showOverlay(name) {
  hideOverlays();
  if (overlays[name]) overlays[name].classList.add('active');
}

function renderStats(container, rows) {
  container.innerHTML = '';
  rows.forEach(([label, value]) => {
    const row = document.createElement('div');
    row.className = 'stat-row';
    const l = document.createElement('span');
    l.textContent = label;
    const v = document.createElement('span');
    v.textContent = value;
    row.append(l, v);
    container.append(row);
  });
}

function formatScore(value) {
  return String(Math.max(0, Math.round(value))).padStart(4, '0');
}

function scoreRows(stats) {
  const rows = [
    ['Sector', stats.levelName.replace('LEVEL ', 'SECTOR ')],
    ['Time', `${stats.time.toFixed(1)}s`],
    ['Devices disabled', `${stats.devicesDisabled} / ${stats.totalDevices}`],
    ['Blackout pulses', String(stats.blackouts)],
  ];
  if (stats.breakdown) {
    rows.push(['Clear bonus', `+${stats.breakdown.base}`]);
    rows.push(['Device bonus', `+${stats.breakdown.deviceBonus}`]);
    rows.push(['Time bonus', `+${stats.breakdown.timeBonus}`]);
    rows.push(['Efficiency bonus', `+${stats.breakdown.efficiencyBonus}`]);
    rows.push(['Sector score', String(stats.breakdown.total)]);
    rows.push(['Operation score', String(stats.runScore)]);
  }
  return rows;
}

/* -------------------------------------------------------------------- */
/* Flow control                                                          */
/* -------------------------------------------------------------------- */

function startSector(index) {
  hideOverlays();
  input.reset();
  audio.unlock();
  game.runScore = 0;
  game.startLevel(index);
  lastFrame = performance.now();
}

function restartCurrent() {
  if (game.state === GAME_STATES.MENU || game.state === GAME_STATES.VICTORY) return;
  hideOverlays();
  input.reset();
  game.restartLevel();
  lastFrame = performance.now();
}

function openMenu() {
  hideOverlays();
  input.reset();
  game.returnToMenu();
  showOverlay('menu');
}

function pauseGame() {
  if (game.state !== GAME_STATES.PLAYING) return;
  game.pause();
  input.reset();
  showOverlay('pause');
}

function resumeGame() {
  if (game.state !== GAME_STATES.PAUSED) return;
  hideOverlays();
  input.reset();
  game.resume();
  lastFrame = performance.now();
}

function togglePause() {
  if (game.state === GAME_STATES.PLAYING) pauseGame();
  else if (game.state === GAME_STATES.PAUSED) resumeGame();
}

function openInstructions(from) {
  if (from === 'pause') {
    pauseGame();
    instructionReturn = 'pause';
  } else if (from === 'playing') {
    pauseGame();
    instructionReturn = 'pause';
  } else {
    instructionReturn = 'menu';
  }
  showOverlay('instructions');
}

function closeInstructions() {
  if (instructionReturn === 'pause' && game.state === GAME_STATES.PAUSED) {
    showOverlay('pause');
  } else {
    showOverlay('menu');
  }
}

function onLevelComplete() {
  const stats = game.stats;
  byId('complete-title').textContent =
    game.levelIndex === 0 ? 'SECTOR 01 CLEARED' : 'SECTOR 02 CLEARED';
  renderStats(byId('complete-stats'), scoreRows(stats));
  byId('btn-next-level').textContent = `PROCEED TO SECTOR 0${game.levelIndex + 2}`;
  byId('btn-next-level').style.display = 'inline-block';
  showOverlay('complete');
}

function onGameOver() {
  byId('gameover-reason').textContent = game.failureReason;
  renderStats(byId('gameover-stats'), [
    ['Sector', game.level.name.replace('LEVEL ', 'SECTOR ')],
    ['Time survived', `${game.elapsed.toFixed(1)}s`],
    ['Devices disabled', `${game.disabledThisLevel.size} / ${game.level.devices.length}`],
    ['Blackout pulses', String(game.blackoutsUsed)],
    ['Operation score', String(game.runScore)],
  ]);
  byId('gameover-title').textContent = game.failureReason.includes('COUNTDOWN')
    ? 'TIME EXPIRED'
    : 'DETECTED';
  showOverlay('gameover');
}

function onVictory() {
  const stats = game.stats;
  renderStats(byId('victory-stats'), [
    ['Sectors breached', '2 / 2'],
    ['Final sector time', `${stats.time.toFixed(1)}s`],
    ['Devices disabled (final)', `${stats.devicesDisabled} / ${stats.totalDevices}`],
    ['Final sector score', String(stats.score)],
    ['Total operation score', String(stats.runScore)],
  ]);
  showOverlay('victory');
}

/* -------------------------------------------------------------------- */
/* HUD                                                                   */
/* -------------------------------------------------------------------- */

function updateHud() {
  const hasLevel = Boolean(game.level && game.player);
  const score = game.getDisplayScore();
  dom.score.textContent = formatScore(score);

  let hintText = '';
  let showBanner = false;

  if (hasLevel) {
    dom.levelName.textContent = game.level.name;
    dom.objective.textContent = game.level.objective;

    if (game.level.timeLimit !== null) {
      const remaining = Math.max(0, game.timeRemaining);
      dom.timerLabel.textContent = 'COUNTDOWN';
      dom.timer.textContent = `${remaining.toFixed(1)}s`;
      dom.timerCard.classList.toggle('warning', remaining <= 15);
    } else {
      dom.timerLabel.textContent = 'TIME';
      dom.timer.textContent = `${game.elapsed.toFixed(1)}s`;
      dom.timerCard.classList.remove('warning');
    }

    const label = game.getAbilityLabel();
    const progress = game.player.getAbilityProgress();
    dom.abilityState.textContent = label.text;
    dom.abilityState.classList.remove('state-ready', 'state-active', 'state-cooldown');
    dom.abilityState.classList.add(
      label.state === ABILITY_STATES.ACTIVE
        ? 'state-active'
        : label.state === ABILITY_STATES.COOLDOWN
          ? 'state-cooldown'
          : 'state-ready'
    );
    dom.abilityBar.classList.remove('ready', 'active', 'cooldown');
    dom.abilityBar.classList.add(
      label.state === ABILITY_STATES.ACTIVE
        ? 'active'
        : label.state === ABILITY_STATES.COOLDOWN
          ? 'cooldown'
          : 'ready'
    );
    const pct = Math.round(progress * 100);
    dom.abilityBar.style.width = `${pct}%`;
    if (dom.abilityTrack) dom.abilityTrack.setAttribute('aria-valuenow', String(pct));
    dom.abilityTimer.textContent = label.hint;
    const inRangeCount = game.countDevicesInRange();
    dom.devicesInRange.textContent = `${inRangeCount} IN RANGE`;
    dom.devicesInRange.classList.toggle('has-targets', inRangeCount > 0);

    if (game.state === GAME_STATES.PLAYING && game.hintText) {
      hintText = game.hintText;
      showBanner = true;
    }

    const touchState =
      label.state === ABILITY_STATES.ACTIVE
        ? 'active'
        : label.state === ABILITY_STATES.COOLDOWN
          ? 'cooldown'
          : 'ready';
    dom.touchBlackout.classList.toggle('active-state', touchState === 'active');
    dom.touchBlackout.classList.toggle('cooldown-state', touchState === 'cooldown');
    dom.touchBlackoutSub.textContent = label.text;
  } else {
    dom.timerLabel.textContent = 'TIME';
    dom.timer.textContent = '00.0s';
    dom.timerCard.classList.remove('warning');
    dom.abilityState.textContent = 'READY';
    dom.abilityState.classList.remove('state-active', 'state-cooldown');
    dom.abilityState.classList.add('state-ready');
    dom.abilityBar.className = 'ability-bar-fill ready';
    dom.abilityBar.style.width = '100%';
    if (dom.abilityTrack) dom.abilityTrack.setAttribute('aria-valuenow', '100');
    dom.abilityTimer.textContent = 'SPACE / E';
    dom.devicesInRange.textContent = '0 IN RANGE';
    dom.devicesInRange.classList.remove('has-targets');
    dom.touchBlackout.classList.remove('active-state', 'cooldown-state');
    dom.touchBlackoutSub.textContent = 'READY';
  }

  if (showBanner) {
    if (dom.banner.textContent !== hintText) dom.banner.textContent = hintText;
    dom.banner.classList.remove('hidden');
  } else {
    dom.banner.classList.add('hidden');
  }

  const detection = game.state === GAME_STATES.PLAYING ? game.getDetectionLevel() : 0;
  dom.hudBar.classList.toggle('alert', detection > 0.35);
  if (dom.alertPill && dom.stealthCard) {
    dom.alertPill.classList.remove('calm', 'caution', 'danger');
    if (detection > 0.45) {
      dom.alertPill.textContent = 'ALERT!';
      dom.alertPill.classList.add('danger');
      dom.stealthCard.classList.add('warning');
    } else if (detection > 0.08) {
      dom.alertPill.textContent = 'CAUTION';
      dom.alertPill.classList.add('caution');
      dom.stealthCard.classList.remove('warning');
    } else {
      dom.alertPill.textContent = 'STEALTH';
      dom.alertPill.classList.add('calm');
      dom.stealthCard.classList.remove('warning');
    }
  }
  dom.muteIcon.textContent = audio.muted ? '🔇' : '🔊';
}

/* -------------------------------------------------------------------- */
/* Render loop                                                           */
/* -------------------------------------------------------------------- */

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;

  if (game.state === GAME_STATES.PLAYING) {
    game.update(dt, input.getMovementVector());
    if (game.state === GAME_STATES.LEVEL_COMPLETE) onLevelComplete();
    else if (game.state === GAME_STATES.GAME_OVER) onGameOver();
    else if (game.state === GAME_STATES.VICTORY) onVictory();
  }

  renderer.render(game, game.state === GAME_STATES.PLAYING ? dt : 0.016);
  updateHud();
  requestAnimationFrame(frame);
}

/* -------------------------------------------------------------------- */
/* Input wiring                                                          */
/* -------------------------------------------------------------------- */

input.on('interact', () => {
  if (game.state !== GAME_STATES.PLAYING) return;
  audio.unlock();
  game.tryBlackout();
});

input.on('pause', () => {
  if (overlays.instructions.classList.contains('active')) {
    closeInstructions();
    return;
  }
  togglePause();
});

input.on('restart', () => {
  restartCurrent();
});

input.on('mute', () => {
  audio.toggleMute();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === GAME_STATES.PLAYING) pauseGame();
});

// Menu level cards
document.querySelectorAll('.level-card').forEach((card) => {
  card.addEventListener('click', () => {
    startSector(Number(card.dataset.level) || 0);
  });
});

byId('btn-start-l1').addEventListener('click', () => startSector(0));
byId('btn-show-instructions').addEventListener('click', () => openInstructions('menu'));
byId('btn-close-instructions').addEventListener('click', closeInstructions);

byId('btn-mute').addEventListener('click', (e) => {
  audio.unlock();
  audio.toggleMute();
  e.currentTarget.blur();
});
byId('btn-help').addEventListener('click', (e) => {
  openInstructions('playing');
  e.currentTarget.blur();
});
byId('btn-restart-hud').addEventListener('click', (e) => {
  restartCurrent();
  e.currentTarget.blur();
});
byId('btn-pause').addEventListener('click', (e) => {
  togglePause();
  e.currentTarget.blur();
});

byId('btn-resume').addEventListener('click', resumeGame);
byId('btn-pause-restart').addEventListener('click', restartCurrent);
byId('btn-pause-instructions').addEventListener('click', () => openInstructions('pause'));
byId('btn-pause-menu').addEventListener('click', openMenu);

byId('btn-next-level').addEventListener('click', () => {
  if (game.nextLevel()) {
    hideOverlays();
    input.reset();
    lastFrame = performance.now();
  }
});
byId('btn-replay-level').addEventListener('click', restartCurrent);
byId('btn-complete-menu').addEventListener('click', openMenu);
byId('btn-retry').addEventListener('click', restartCurrent);
byId('btn-gameover-menu').addEventListener('click', openMenu);
byId('btn-play-again').addEventListener('click', () => startSector(0));
byId('btn-victory-menu').addEventListener('click', openMenu);

// Touch controls
document.querySelectorAll('.dpad-btn').forEach((btn) => {
  const dir = btn.dataset.dir;
  const set = (active) => {
    input.setTouchDirection(dir, active);
    btn.classList.toggle('active', active);
  };
  btn.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    set(true);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) => {
    btn.addEventListener(type, () => set(false));
  });
});

const blackoutPress = (event) => {
  event.preventDefault();
  audio.unlock();
  input.requestBlackout();
};
dom.touchBlackout.addEventListener('pointerdown', blackoutPress);

// Safety: releasing pointer anywhere clears held touch directions.
window.addEventListener('pointerup', () => {
  input.clearTouchDirs();
  document.querySelectorAll('.dpad-btn').forEach((btn) => btn.classList.remove('active'));
});

showOverlay('menu');
updateHud();
requestAnimationFrame(frame);

// Exposed only behind ?debug=1 for manual/browser QA tooling.
if (new URLSearchParams(window.location.search).has('debug')) {
  window.__blackout = { game, input, audio, renderer, startSector, togglePause };
}
