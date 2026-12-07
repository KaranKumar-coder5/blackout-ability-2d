/**
 * Particle, EMP shockwave ring, and floating status popup manager.
 */

export class ParticleSystem {
  constructor() {
    this.sparks = [];
    this.rings = [];
    this.popups = [];
  }

  clear() {
    this.sparks.length = 0;
    this.rings.length = 0;
    this.popups.length = 0;
  }

  spawnShockwave(x, y, maxRadius, color = '#38bdf8') {
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius,
      life: 0,
      duration: 0.48,
      color,
    });
  }

  spawnSparks(x, y, count = 10, color = '#38bdf8') {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 35 + Math.random() * 95;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        duration: 0.35 + Math.random() * 0.35,
        size: 1.8 + Math.random() * 2.2,
        color,
      });
    }
  }

  spawnPopup(x, y, text, color = '#34d399') {
    this.popups.push({
      x,
      y,
      text,
      color,
      life: 0,
      duration: 1.05,
    });
  }

  update(dt) {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.life += dt;
      const t = Math.min(1, ring.life / ring.duration);
      ring.radius = 12 + (ring.maxRadius - 12) * (1 - Math.pow(1 - t, 3));
      if (ring.life >= ring.duration) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      if (p.life >= p.duration) {
        this.sparks.splice(i, 1);
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life += dt;
      pop.y -= 26 * dt;
      if (pop.life >= pop.duration) {
        this.popups.splice(i, 1);
      }
    }
  }
}
