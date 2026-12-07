/**
 * Level definitions for G0844: Blackout Ability.
 * Logical world coordinates: 1040 x 640.
 */

import { WORLD_HEIGHT, WORLD_WIDTH } from './constants.js';
import { createDevice } from './entities/devices.js';
import { ShiftingWall } from './entities/shiftingWall.js';

function createBorderWalls(thickness = 20) {
  return [
    { x: 0, y: 0, w: WORLD_WIDTH, h: thickness },
    { x: 0, y: WORLD_HEIGHT - thickness, w: WORLD_WIDTH, h: thickness },
    { x: 0, y: thickness, w: thickness, h: WORLD_HEIGHT - thickness * 2 },
    { x: WORLD_WIDTH - thickness, y: thickness, w: thickness, h: WORLD_HEIGHT - thickness * 2 },
  ];
}

export const LEVEL_CONFIGS = [
  {
    id: 1,
    code: 'SECTOR 01',
    name: 'LEVEL 1 // LOW-HAZARD TRAINING ROOM',
    objective: 'Learn Blackout range & timing, disable devices, and reach the exit',
    timeLimit: null, // Untimed training room
    parTime: 35,
    parBlackouts: 3,
    playerSpawn: { x: 90, y: 515 },
    exitZone: { x: 920, y: 55, w: 75, h: 75 },
    abilityTuning: {
      blackoutRadius: 155,
      blackoutDuration: 3.8,
      blackoutCooldown: 5.0,
    },
    walls: [
      ...createBorderWalls(20),
      // Bay A -> Bay B divider (open passage y: 390..530)
      { x: 300, y: 20, w: 24, h: 370 },
      { x: 300, y: 530, w: 24, h: 90 },
      // Training cover block in Bay A
      { x: 170, y: 220, w: 48, h: 110 },
      // Bay B internal baffle (forces right lane past laser)
      { x: 324, y: 260, w: 220, h: 24 },
      // Bay B -> Bay C divider (door slot y: 130..220)
      { x: 680, y: 20, w: 24, h: 110 },
      { x: 680, y: 220, w: 24, h: 400 },
      // Bay C internal divider guiding toward exit
      { x: 704, y: 340, w: 195, h: 24 },
      { x: 790, y: 20, w: 24, h: 100 },
    ],
    shiftingWalls: [],
    devices: [
      {
        id: 'l1-cam-1',
        type: 'camera',
        label: 'CAM-01',
        x: 346,
        y: 318,
        baseAngle: 0.42,
        sweepArc: Math.PI * 0.34,
        sweepSpeed: 0.8,
        phaseOffset: 0.3,
        fov: Math.PI / 4.4,
        range: 185,
      },
      {
        id: 'l1-laser-1',
        type: 'laser',
        label: 'LSR-01',
        x: 544,
        y: 272,
        angle: 0,
        maxLength: 140,
      },
      {
        id: 'l1-door-1',
        type: 'door',
        label: 'MAG-01',
        rect: { x: 680, y: 130, w: 24, h: 90 },
      },
      {
        id: 'l1-det-1',
        type: 'detector',
        label: 'SNS-01',
        x: 882,
        y: 205,
        range: 92,
      },
    ],
    circuitLines: [
      [
        { x: 346, y: 318 },
        { x: 346, y: 284 },
        { x: 544, y: 284 },
      ],
      [
        { x: 544, y: 272 },
        { x: 612, y: 272 },
        { x: 612, y: 175 },
        { x: 680, y: 175 },
      ],
      [
        { x: 704, y: 175 },
        { x: 882, y: 175 },
        { x: 882, y: 205 },
      ],
      [
        { x: 882, y: 205 },
        { x: 957, y: 205 },
        { x: 957, y: 130 },
      ],
    ],
    hints: [
      {
        rect: { x: 20, y: 20, w: 280, h: 600 },
        text: 'TRAINING 1/4: Use WASD or Arrow Keys to move. Approach the glowing doorway ahead.',
      },
      {
        rect: { x: 300, y: 284, w: 380, h: 336 },
        text: 'TRAINING 2/4: Keep CAM-01 inside your cyan Blackout ring, then press SPACE or E to disable it.',
      },
      {
        rect: { x: 324, y: 20, w: 356, h: 264 },
        text: 'TRAINING 3/4: Stand near the corner so Blackout disables both LSR-01 and the orange MAG-01 door.',
      },
      {
        rect: { x: 704, y: 20, w: 316, h: 600 },
        text: 'TRAINING 4/4: Wait for Blackout to recharge, disable SNS-01, and enter the green Exit.',
      },
    ],
  },
  {
    id: 2,
    code: 'SECTOR 02',
    name: 'LEVEL 2 // SHIFTING GEOMETRY',
    objective: 'Sync Blackout pulses with shifting walls & reach the vault exit before time expires',
    timeLimit: 85,
    parTime: 55,
    parBlackouts: 5,
    playerSpawn: { x: 75, y: 95 },
    exitZone: { x: 930, y: 530, w: 75, h: 75 },
    abilityTuning: {
      blackoutRadius: 155,
      blackoutDuration: 3.6,
      blackoutCooldown: 5.5,
    },
    walls: [
      ...createBorderWalls(20),
      // West divider (track y: 180..460)
      { x: 220, y: 20, w: 24, h: 160 },
      { x: 220, y: 460, w: 24, h: 160 },
      // Central core island
      { x: 400, y: 245, w: 185, h: 150 },
      // Upper route barrier above Mag-Door 1
      { x: 500, y: 20, w: 24, h: 115 },
      // East divider (track y: 120..520)
      { x: 720, y: 20, w: 24, h: 100 },
      { x: 720, y: 520, w: 24, h: 100 },
      // East Vault south barrier (Mag-Door 2 at x: 840..940)
      { x: 744, y: 410, w: 96, h: 24 },
      { x: 940, y: 410, w: 80, h: 24 },
    ],
    shiftingWalls: [
      {
        id: 'l2-shift-1',
        rectA: { x: 220, y: 180, w: 24, h: 170 },
        rectB: { x: 220, y: 290, w: 24, h: 170 },
        holdDuration: 2.5,
        moveDuration: 1.0,
        phaseOffset: 0,
      },
      {
        id: 'l2-shift-2',
        rectA: { x: 480, y: 395, w: 24, h: 115 },
        rectB: { x: 480, y: 505, w: 24, h: 115 },
        holdDuration: 2.4,
        moveDuration: 0.95,
        phaseOffset: 1.4,
      },
      {
        id: 'l2-shift-3',
        rectA: { x: 720, y: 120, w: 24, h: 260 },
        rectB: { x: 720, y: 260, w: 24, h: 260 },
        holdDuration: 2.8,
        moveDuration: 1.1,
        phaseOffset: 0.7,
      },
      {
        id: 'l2-shift-4',
        rectA: { x: 278, y: 80, w: 105, h: 24 },
        rectB: { x: 278, y: 175, w: 105, h: 24 },
        holdDuration: 2.2,
        moveDuration: 0.9,
        phaseOffset: 1.1,
      },
    ],
    devices: [
      {
        id: 'l2-laser-1',
        type: 'laser',
        label: 'LSR-01',
        x: 20,
        y: 305,
        angle: 0,
        maxLength: 205,
        pulsePeriod: 3.0,
        pulseOnRatio: 0.55,
      },
      {
        id: 'l2-cam-1',
        type: 'camera',
        label: 'CAM-01',
        x: 270,
        y: 225,
        baseAngle: 0.42,
        sweepArc: Math.PI * 0.44,
        sweepSpeed: 1.05,
        phaseOffset: 0.2,
        fov: Math.PI / 4.2,
        range: 185,
      },
      {
        id: 'l2-cam-2',
        type: 'camera',
        label: 'CAM-02',
        x: 492,
        y: 44,
        baseAngle: Math.PI * 0.66,
        sweepArc: Math.PI * 0.42,
        sweepSpeed: 1.15,
        phaseOffset: 1.0,
        fov: Math.PI / 4.4,
        range: 185,
      },
      {
        id: 'l2-door-1',
        type: 'door',
        label: 'MAG-01',
        rect: { x: 500, y: 135, w: 24, h: 110 },
      },
      {
        id: 'l2-det-1',
        type: 'detector',
        label: 'SNS-01',
        x: 355,
        y: 515,
        range: 92,
      },
      {
        id: 'l2-laser-2',
        type: 'laser',
        label: 'LSR-02',
        x: 590,
        y: 395,
        angle: Math.PI * 0.5,
        maxLength: 230,
        pulsePeriod: 2.8,
        pulseOnRatio: 0.55,
        phaseOffset: 1.2,
      },
      {
        id: 'l2-det-2',
        type: 'detector',
        label: 'SNS-02',
        x: 865,
        y: 288,
        range: 92,
      },
      {
        id: 'l2-cam-3',
        type: 'camera',
        label: 'CAM-03',
        x: 992,
        y: 218,
        baseAngle: Math.PI * 0.85,
        sweepArc: Math.PI * 0.38,
        sweepSpeed: 1.0,
        phaseOffset: 0.5,
        fov: Math.PI / 4.2,
        range: 200,
      },
      {
        id: 'l2-door-2',
        type: 'door',
        label: 'MAG-02',
        rect: { x: 840, y: 410, w: 100, h: 24 },
      },
    ],
    circuitLines: [
      [
        { x: 20, y: 305 },
        { x: 140, y: 305 },
        { x: 140, y: 225 },
        { x: 270, y: 225 },
      ],
      [
        { x: 492, y: 44 },
        { x: 512, y: 44 },
        { x: 512, y: 135 },
      ],
      [
        { x: 355, y: 515 },
        { x: 590, y: 515 },
        { x: 590, y: 395 },
      ],
      [
        { x: 865, y: 288 },
        { x: 890, y: 288 },
        { x: 890, y: 410 },
      ],
      [
        { x: 890, y: 434 },
        { x: 890, y: 567 },
        { x: 930, y: 567 },
      ],
    ],
    hints: [
      {
        rect: { x: 20, y: 20, w: 200, h: 600 },
        text: 'SECTOR 02: Amber walls shift on a cycle. Watch their warning glow before crossing!',
      },
      {
        rect: { x: 244, y: 20, w: 476, h: 600 },
        text: 'Choose Upper Route (CAM-02 + MAG-01) or Lower Route (SNS-01 + pulsing LSR-02), then sync with the East shifting gate.',
      },
      {
        rect: { x: 744, y: 20, w: 276, h: 600 },
        text: 'Final Vault: Disable SNS-02 & MAG-02 together with Blackout to reach the Exit before time expires!',
      },
    ],
  },
];

export function instantiateLevel(levelIndex) {
  const config = LEVEL_CONFIGS[levelIndex];
  if (!config) {
    throw new Error(`Invalid level index: ${levelIndex}`);
  }

  return {
    ...config,
    walls: config.walls.map((w) => ({ ...w })),
    shiftingWalls: (config.shiftingWalls || []).map((sw) => new ShiftingWall(sw)),
    devices: config.devices.map((d) => createDevice(d)),
    exitZone: { ...config.exitZone },
    playerSpawn: { ...config.playerSpawn },
  };
}
