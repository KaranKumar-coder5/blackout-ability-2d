/**
 * 2D geometry, collision resolution, and raycast line-of-sight utilities.
 */

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function normalizeAngle(angle) {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiff(a, b) {
  return normalizeAngle(a - b);
}

export function circleIntersectsRect(cx, cy, radius, rect) {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

/**
 * Resolves overlap between a moving circle and an axis-aligned rectangle.
 * Returns updated { x, y, collided }.
 */
export function resolveCircleRect(cx, cy, radius, rect) {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return { x: cx, y: cy, collided: false };
  }

  // Circle center is inside the rectangle: push out along shallowest axis
  if (distSq === 0) {
    const leftPen = cx - rect.x;
    const rightPen = rect.x + rect.w - cx;
    const topPen = cy - rect.y;
    const bottomPen = rect.y + rect.h - cy;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

    if (minPen === leftPen) return { x: rect.x - radius, y: cy, collided: true };
    if (minPen === rightPen) return { x: rect.x + rect.w + radius, y: cy, collided: true };
    if (minPen === topPen) return { x: cx, y: rect.y - radius, collided: true };
    return { x: cx, y: rect.y + rect.h + radius, collided: true };
  }

  const dist = Math.sqrt(distSq);
  const overlap = radius - dist;
  return {
    x: cx + (dx / dist) * overlap,
    y: cy + (dy / dist) * overlap,
    collided: true,
  };
}

/**
 * Distance from point (px, py) to segment (x1, y1)-(x2, y2).
 */
export function distancePointToSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) return distance(px, py, x1, y1);
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  return distance(px, py, x1 + t * vx, y1 + t * vy);
}

/**
 * Liang-Barsky ray vs AABB intersection. Returns fraction t in [0, 1] or null.
 */
export function rayRectIntersection(ox, oy, dx, dy, rect) {
  let tMin = 0;
  let tMax = 1;

  const checks = [
    [-dx, ox - rect.x],
    [dx, rect.x + rect.w - ox],
    [-dy, oy - rect.y],
    [dy, rect.y + rect.h - oy],
  ];

  for (let i = 0; i < 4; i++) {
    const [p, q] = checks[i];
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > tMax) return null;
        if (r > tMin) tMin = r;
      } else {
        if (r < tMin) return null;
        if (r < tMax) tMax = r;
      }
    }
  }
  return tMin;
}

/**
 * Casts a ray from (ox, oy) at angle up to maxDist against an array of rect occluders.
 * Returns { x, y, dist }.
 */
export function castRay(ox, oy, angle, maxDist, occluders) {
  const dx = Math.cos(angle) * maxDist;
  const dy = Math.sin(angle) * maxDist;
  let closestT = 1;

  for (let i = 0; i < occluders.length; i++) {
    const t = rayRectIntersection(ox, oy, dx, dy, occluders[i]);
    if (t !== null && t < closestT) {
      closestT = t;
    }
  }

  return {
    x: ox + dx * closestT,
    y: oy + dy * closestT,
    dist: maxDist * closestT,
  };
}

/**
 * Checks whether a target circle (tx, ty, tr) is visible inside a directional cone
 * with line-of-sight not blocked by occluders.
 */
export function hasLineOfSight(x1, y1, x2, y2, occluders) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  for (let i = 0; i < occluders.length; i++) {
    const t = rayRectIntersection(x1, y1, dx, dy, occluders[i]);
    if (t !== null && t < 0.995) {
      return false;
    }
  }
  return true;
}

export function isCircleInVisionCone(ox, oy, dirAngle, halfFov, range, tx, ty, tr, occluders) {
  const dist = distance(ox, oy, tx, ty);
  if (dist > range + tr * 0.6) return false;
  if (dist < 1e-4) return true;

  const angleToTarget = Math.atan2(ty - oy, tx - ox);
  // Allow slight angular forgiveness proportional to target radius
  const angularMargin = Math.atan2(tr * 0.45, Math.max(dist, 12));
  if (Math.abs(angleDiff(angleToTarget, dirAngle)) > halfFov + angularMargin) {
    return false;
  }

  return hasLineOfSight(ox, oy, tx, ty, occluders);
}
