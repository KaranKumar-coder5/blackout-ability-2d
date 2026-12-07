# G0844: Blackout Ability

A 2D top-down HTML5 stealth browser game built with vanilla JavaScript (ES modules), HTML5 Canvas, CSS3, and the Web Audio API.

## Overview

Infiltrate high-security facilities using your **Blackout Ability** — a localized EMP pulse that temporarily disables nearby electronic security systems within a limited radius (`155px`) for a brief window (`3.6s`–`3.8s`) followed by a cooldown (`5.0s`–`5.5s`). Plan your positioning, watch device reboot timers, and slip past security before power returns.

## Sectors

- **Sector 01 — Low-Hazard Training Room:** Introduces movement, Blackout range tethers, sweeping security cameras, laser sensors, fail-secure mag-lock doors, and proximity motion scanners in a guided, untimed training facility.
- **Sector 02 — Shifting Geometry:** Adds timed shifting walls with pre-shift warning telegraphs, pulsing lasers, overlapping security systems, and an `85s` countdown constraint.

## Controls

| Input | Action |
| :--- | :--- |
| `WASD` / `Arrow Keys` | Move operative |
| `Space` / `E` | Activate Blackout EMP pulse |
| `R` | Quick restart current sector |
| `Esc` | Pause / Resume (or close Briefing) |
| `M` | Toggle Web Audio sound |
| Touch D-Pad + `BLACKOUT` button | Mobile / touch controls |

## Running Locally

Start the zero-dependency local static server:

```bash
npm run serve
```

Then open `http://127.0.0.1:4173` in your browser.

## Testing

Run the automated unit, simulation, level solvability, and DOM wiring test suite:

```bash
npm test
```

## Project Structure

- `index.html` — Tactical HUD, stage canvas, overlays (Menu, Briefing, Pause, Sector Complete, Game Over, Victory), and touch controls.
- `css/styles.css` — Dark tactical UI theme, animations, alert states, and responsive/mobile styles.
- `js/constants.js` — World dimensions, game/ability/device states, scoring, and color palette.
- `js/math.js` — Vector math, circle-rect collision resolution, segment distance, and raycast line-of-sight.
- `js/audio.js` — Procedural Web Audio API synthesizer.
- `js/input.js` — Unified keyboard and touch input manager.
- `js/particles.js` — EMP shockwaves, sparks, and floating status popups.
- `js/entities/player.js` — Operative movement, collision, and Blackout state machine.
- `js/entities/devices.js` — `SecurityCamera`, `LaserSensor`, `ElectronicDoor`, and `DetectionSystem`.
- `js/entities/shiftingWall.js` — Cycling shifting geometry with warning telegraphs.
- `js/levels.js` — Sector 01 and Sector 02 definitions and level instantiation.
- `js/renderer.js` — 2D Canvas renderer for environment, circuits, vision cones, EMP feedback, and operative.
- `js/game.js` — DOM-free simulation loop, scoring, timers, and state transitions.
- `js/main.js` — DOM bootstrap, HUD updates, overlay flow, and `requestAnimationFrame` loop.
- `tests/run-tests.mjs` — Automated Node.js test suite (`40` tests).
- `tests/serve.mjs` — Minimal zero-dependency HTTP static server.
