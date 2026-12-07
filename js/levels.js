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
