/**
 * Pure spring-damper physics (no rendering).
 * Used for hair/cloth secondary motion and pull recoil.
 */

/**
 * @typedef {{ pos: number, vel: number, target: number, stiffness: number, damping: number, mass?: number }} Spring1D
 * @typedef {{ x: number, y: number, z: number }} Vec3
 * @typedef {{ pos: Vec3, vel: Vec3, target: Vec3, stiffness: number, damping: number, mass?: number }} Spring3D
 */

/**
 * @param {Partial<Spring1D> & { pos?: number, target?: number }} opts
 * @returns {Spring1D}
 */
export function createSpring1D(opts = {}) {
  return {
    pos: opts.pos ?? 0,
    vel: opts.vel ?? 0,
    target: opts.target ?? opts.pos ?? 0,
    stiffness: opts.stiffness ?? 80,
    damping: opts.damping ?? 12,
    mass: opts.mass ?? 1,
  };
}

/**
 * @param {Partial<Spring3D> & { pos?: Vec3, target?: Vec3 }} opts
 * @returns {Spring3D}
 */
export function createSpring3D(opts = {}) {
  const p = opts.pos ?? { x: 0, y: 0, z: 0 };
  const t = opts.target ?? { ...p };
  return {
    pos: { x: p.x, y: p.y, z: p.z },
    vel: opts.vel ? { ...opts.vel } : { x: 0, y: 0, z: 0 },
    target: { x: t.x, y: t.y, z: t.z },
    stiffness: opts.stiffness ?? 90,
    damping: opts.damping ?? 14,
    mass: opts.mass ?? 1,
  };
}

/**
 * Semi-implicit Euler integration for a 1D spring.
 * @param {Spring1D} spring
 * @param {number} dt seconds
 * @returns {Spring1D}
 */
export function stepSpring1D(spring, dt) {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const m = spring.mass || 1;
  const force = -spring.stiffness * (spring.pos - spring.target) - spring.damping * spring.vel;
  const acc = force / m;
  const vel = spring.vel + acc * clampedDt;
  const pos = spring.pos + vel * clampedDt;
  return { ...spring, pos, vel };
}

/**
 * @param {Spring3D} spring
 * @param {number} dt
 * @returns {Spring3D}
 */
export function stepSpring3D(spring, dt) {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const m = spring.mass || 1;
  const force = {
    x: -spring.stiffness * (spring.pos.x - spring.target.x) - spring.damping * spring.vel.x,
    y: -spring.stiffness * (spring.pos.y - spring.target.y) - spring.damping * spring.vel.y,
    z: -spring.stiffness * (spring.pos.z - spring.target.z) - spring.damping * spring.vel.z,
  };
  const vel = {
    x: spring.vel.x + (force.x / m) * clampedDt,
    y: spring.vel.y + (force.y / m) * clampedDt,
    z: spring.vel.z + (force.z / m) * clampedDt,
  };
  const pos = {
    x: spring.pos.x + vel.x * clampedDt,
    y: spring.pos.y + vel.y * clampedDt,
    z: spring.pos.z + vel.z * clampedDt,
  };
  return { ...spring, pos, vel };
}

/**
 * Apply an impulse (instant velocity change) along one axis.
 * @param {Spring1D} spring
 * @param {number} impulse
 * @returns {Spring1D}
 */
export function impulse1D(spring, impulse) {
  const m = spring.mass || 1;
  return { ...spring, vel: spring.vel + impulse / m };
}

/**
 * @param {Spring3D} spring
 * @param {Vec3} impulse
 * @returns {Spring3D}
 */
export function impulse3D(spring, impulse) {
  const m = spring.mass || 1;
  return {
    ...spring,
    vel: {
      x: spring.vel.x + impulse.x / m,
      y: spring.vel.y + impulse.y / m,
      z: spring.vel.z + impulse.z / m,
    },
  };
}

/**
 * Chain of 1D springs (hair/cloth segments). Each follows previous + rest offset.
 * @param {number} count
 * @param {{ stiffness?: number, damping?: number, rest?: number }} opts
 * @returns {Spring1D[]}
 */
export function createSpringChain(count, opts = {}) {
  const rest = opts.rest ?? 0;
  return Array.from({ length: count }, (_, i) =>
    createSpring1D({
      pos: rest * i,
      target: rest * i,
      stiffness: opts.stiffness ?? 60 + i * 4,
      damping: opts.damping ?? 10 + i * 0.5,
      mass: 1 + i * 0.08,
    }),
  );
}

/**
 * Step a chain so segment i targets previous.pos + restOffset.
 * @param {Spring1D[]} chain
 * @param {number} rootTarget
 * @param {number} restOffset
 * @param {number} dt
 * @returns {Spring1D[]}
 */
export function stepSpringChain(chain, rootTarget, restOffset, dt) {
  const next = [];
  for (let i = 0; i < chain.length; i++) {
    const target = i === 0 ? rootTarget : next[i - 1].pos + restOffset;
    next.push(stepSpring1D({ ...chain[i], target }, dt));
  }
  return next;
}

/**
 * Distance between spring position and target.
 * @param {Spring3D} spring
 */
export function springDisplacement(spring) {
  const dx = spring.pos.x - spring.target.x;
  const dy = spring.pos.y - spring.target.y;
  const dz = spring.pos.z - spring.target.z;
  return Math.hypot(dx, dy, dz);
}
