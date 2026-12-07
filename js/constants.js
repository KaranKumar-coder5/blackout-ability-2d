/**
 * Core configuration constants, palette, states, and gameplay tuning for G0844: Blackout Ability.
 */

export const WORLD_WIDTH = 1040;
export const WORLD_HEIGHT = 640;

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

export const ABILITY_STATES = Object.freeze({
  READY: 'READY',
  ACTIVE: 'ACTIVE',
  COOLDOWN: 'COOLDOWN',
});

export const DEVICE_STATES = Object.freeze({
  ONLINE: 'ONLINE',
  DISABLED: 'DISABLED',
});

export const PLAYER_CONFIG = Object.freeze({
  RADIUS: 13,
  SPEED: 215, // pixels per second
  BLACKOUT_RADIUS: 155,
  BLACKOUT_DURATION: 3.6, // seconds electronics stay disabled
  BLACKOUT_COOLDOWN: 5.5, // seconds after blackout ends before reuse
});

export const SCORE_CONFIG = Object.freeze({
  LEVEL_CLEAR_BASE: 1000,
  DEVICE_DISABLED_BONUS: 120,
  TIME_BONUS_PER_SECOND: 18,
  BLACKOUT_EFFICIENCY_BONUS: 200,
});

export const PALETTE = Object.freeze({
  BG_FLOOR: '#070d18',
  GRID_LINE: 'rgba(56, 189, 248, 0.06)',
  CIRCUIT_TRACE: 'rgba(56, 189, 248, 0.14)',
  CIRCUIT_ACTIVE: 'rgba(56, 189, 248, 0.45)',
  CIRCUIT_DISABLED: 'rgba(100, 116, 139, 0.2)',
  WALL_FILL: '#111c2e',
  WALL_EDGE: '#2b4263',
  WALL_HIGHLIGHT: '#38bdf8',
  SHIFT_TRACK: 'rgba(251, 191, 36, 0.14)',
  SHIFT_FILL: '#1e293b',
  SHIFT_EDGE: '#f59e0b',
  SHIFT_WARNING: '#f43f5e',
  PLAYER_CORE: '#e0f2fe',
  PLAYER_SUIT: '#38bdf8',
  PLAYER_RING: 'rgba(56, 189, 248, 0.35)',
  BLACKOUT_PREVIEW: 'rgba(56, 189, 248, 0.22)',
  BLACKOUT_ACTIVE: 'rgba(52, 211, 153, 0.28)',
  DEVICE_ONLINE: '#f43f5e',
  DEVICE_WARNING: '#fbbf24',
  DEVICE_DISABLED: '#64748b',
  CONE_FILL: 'rgba(244, 63, 94, 0.18)',
  CONE_EDGE: 'rgba(244, 63, 94, 0.65)',
  LASER_BEAM: '#fb7185',
  DOOR_LOCKED: '#f97316',
  DOOR_OPEN: '#34d399',
  MOTION_RING: 'rgba(251, 191, 36, 0.2)',
  EXIT_GLOW: '#34d399',
});
