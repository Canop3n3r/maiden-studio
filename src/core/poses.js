/**
 * Named pose targets as joint Euler offsets (radians) relative to bind pose.
 */

/**
 * @typedef {Record<string, { x?: number, y?: number, z?: number }>} PoseJoints
 * @typedef {{ id: string, name: string, joints: PoseJoints, spin?: boolean }} PoseDef
 */

const ARMS_DOWN = {
  l_shoulder: { z: 0.35, x: 0.08 },
  r_shoulder: { z: -0.35, x: 0.08 },
  l_upperArm: { x: 0.2, z: 1.15 },
  r_upperArm: { x: 0.2, z: -1.15 },
  l_lowerArm: { x: 0.15 },
  r_lowerArm: { x: 0.15 },
  l_hand: { x: 0.1 },
  r_hand: { x: 0.1 },
};

/** @type {PoseDef[]} */
export const POSES = Object.freeze([
  {
    id: 'relaxed',
    name: 'Natural Idle',
    joints: {
      spine: { x: 0.04 },
      chest: { x: -0.02 },
      neck: { x: 0.05 },
      head: { y: 0.08 },
      ...ARMS_DOWN,
      l_thigh: { x: -0.04 },
      r_thigh: { x: 0.02 },
    },
  },
  {
    id: 'wave',
    name: 'Playful Wave',
    joints: {
      spine: { x: -0.04, y: -0.08 },
      chest: { y: -0.1 },
      neck: { y: -0.15 },
      head: { y: -0.2, z: 0.05 },
      l_shoulder: { z: 0.3, x: 0.05 },
      r_shoulder: { z: -0.55, x: -0.4 },
      r_upperArm: { x: -1.6, z: -0.3, y: 0.2 },
      r_lowerArm: { x: -0.35 },
      r_hand: { z: 0.4 },
      l_upperArm: { x: 0.2, z: 1.0 },
      l_lowerArm: { x: 0.12 },
      weight: { x: -0.03 },
    },
  },
  {
    id: 'confident',
    name: 'Confident Hip-Pop',
    joints: {
      pelvis: { y: 0.1, z: 0.06 },
      spine: { x: -0.06 },
      chest: { x: 0.08 },
      neck: { x: -0.04 },
      head: { y: -0.1, x: -0.05 },
      l_shoulder: { z: 0.25 },
      r_shoulder: { z: -0.4, x: -0.25 },
      r_upperArm: { x: -0.95, z: -0.45 },
      r_lowerArm: { x: -0.55 },
      l_upperArm: { x: 0.25, z: 1.0 },
      l_thigh: { x: -0.1 },
      r_thigh: { x: 0.08 },
      weight: { x: 0.05 },
    },
  },
  {
    id: 'shy',
    name: 'Shy Peace',
    joints: {
      spine: { x: 0.12 },
      chest: { x: 0.06 },
      neck: { x: 0.15, y: 0.25 },
      head: { y: 0.35, x: 0.12 },
      l_shoulder: { z: 0.35, x: 0.25 },
      r_shoulder: { z: -0.2 },
      l_upperArm: { x: -0.55, z: 0.45, y: 0.3 },
      l_lowerArm: { x: -0.8 },
      l_hand: { x: -0.2, y: 0.4 },
      r_upperArm: { x: -0.9, z: -0.55, y: -0.2 },
      r_lowerArm: { x: -0.4 },
      r_hand: { z: 0.35, y: 0.2 },
      l_thigh: { x: 0.05, z: 0.06 },
      r_thigh: { x: 0.05, z: -0.06 },
    },
  },
  {
    id: 'twirl',
    name: 'Twirl Spin',
    spin: true,
    joints: {
      pelvis: { y: 0 },
      spine: { x: -0.08 },
      chest: { x: 0.1 },
      neck: { x: -0.05 },
      head: { y: 0.4 },
      l_shoulder: { z: 0.5, x: -0.3 },
      r_shoulder: { z: -0.5, x: -0.3 },
      l_upperArm: { x: -1.1, z: 0.6, y: -0.4 },
      r_upperArm: { x: -1.1, z: -0.6, y: 0.4 },
      l_lowerArm: { x: -0.4 },
      r_lowerArm: { x: -0.4 },
      l_thigh: { x: -0.15 },
      r_thigh: { x: 0.1 },
      skirt: { y: 0.8 },
    },
  },
  {
    id: 'curtsy',
    name: 'Elegant Curtsy',
    joints: {
      pelvis: { y: 0.05 },
      spine: { x: 0.18 },
      chest: { x: 0.1 },
      neck: { x: 0.2 },
      head: { x: 0.15, y: 0.1 },
      l_shoulder: { z: 0.4, x: 0.15 },
      r_shoulder: { z: -0.4, x: 0.15 },
      l_upperArm: { x: -0.4, z: 0.85 },
      r_upperArm: { x: -0.4, z: -0.85 },
      l_lowerArm: { x: -0.9 },
      r_lowerArm: { x: -0.9 },
      l_hand: { y: 0.3 },
      r_hand: { y: -0.3 },
      l_thigh: { x: 0.35, z: 0.12 },
      r_thigh: { x: 0.15, z: -0.08 },
      l_calf: { x: 0.55 },
      r_calf: { x: 0.2 },
    },
  },
  {
    id: 'stretch',
    name: 'Big Stretch',
    joints: {
      spine: { x: -0.15 },
      chest: { x: 0.2 },
      neck: { x: -0.25 },
      head: { x: -0.15 },
      l_shoulder: { z: 0.55, x: -0.45 },
      r_shoulder: { z: -0.55, x: -0.45 },
      l_upperArm: { x: -1.7, z: 0.25 },
      r_upperArm: { x: -1.7, z: -0.25 },
      l_lowerArm: { x: -0.15 },
      r_lowerArm: { x: -0.15 },
      l_thigh: { x: -0.05 },
      r_thigh: { x: 0.08 },
    },
  },
  {
    id: 'cozy',
    name: 'Cozy Sway',
    joints: {
      pelvis: { y: 0.06 },
      spine: { x: 0.08, y: 0.1 },
      chest: { x: 0.04, y: 0.08 },
      neck: { x: 0.08, y: 0.12 },
      head: { y: 0.18, x: 0.05 },
      l_shoulder: { z: 0.4, x: 0.2 },
      r_shoulder: { z: -0.25 },
      l_upperArm: { x: -0.35, z: 0.9, y: 0.35 },
      l_lowerArm: { x: -1.0 },
      l_hand: { x: -0.15, y: 0.25 },
      r_upperArm: { x: 0.25, z: -1.05 },
      r_lowerArm: { x: 0.2 },
      l_thigh: { x: 0.04, z: 0.05 },
      r_thigh: { x: 0.02, z: -0.04 },
    },
  },
  {
    id: 'showcase',
    name: 'Showcase',
    joints: {
      pelvis: { y: 0.12 },
      spine: { x: -0.1 },
      chest: { x: 0.12 },
      neck: { x: -0.08 },
      head: { y: 0.15, x: -0.06 },
      l_shoulder: { z: 0.45, x: -0.15 },
      r_shoulder: { z: -0.45, x: -0.15 },
      l_upperArm: { x: -0.35, z: 0.55 },
      r_upperArm: { x: -0.35, z: -0.55 },
      l_lowerArm: { x: -0.25 },
      r_lowerArm: { x: -0.25 },
      l_thigh: { x: -0.12, z: 0.08 },
      r_thigh: { x: 0.08, z: -0.1 },
      l_calf: { x: 0.15 },
    },
  },
  {
    id: 'peace',
    name: 'Peace Sign',
    joints: {
      spine: { x: -0.04, y: -0.06 },
      chest: { y: -0.08, x: 0.04 },
      neck: { y: -0.12, x: -0.04 },
      head: { y: -0.18, z: 0.06 },
      l_shoulder: { z: 0.28 },
      r_shoulder: { z: -0.5, x: -0.35 },
      l_upperArm: { x: 0.22, z: 1.05 },
      r_upperArm: { x: -1.45, z: -0.25, y: 0.35 },
      r_lowerArm: { x: -0.55 },
      r_hand: { z: 0.55, y: 0.25, x: -0.15 },
      l_lowerArm: { x: 0.12 },
      l_thigh: { x: -0.04 },
      r_thigh: { x: 0.04 },
    },
  },
  {
    id: 'hands-behind',
    name: 'Hands Behind Back',
    joints: {
      spine: { x: -0.06 },
      chest: { x: 0.1 },
      neck: { x: -0.05 },
      head: { y: 0.1, x: -0.04 },
      l_shoulder: { z: 0.55, x: 0.35 },
      r_shoulder: { z: -0.55, x: 0.35 },
      l_upperArm: { x: 0.45, z: 0.95, y: 0.55 },
      r_upperArm: { x: 0.45, z: -0.95, y: -0.55 },
      l_lowerArm: { x: -0.75 },
      r_lowerArm: { x: -0.75 },
      l_hand: { y: 0.25 },
      r_hand: { y: -0.25 },
      l_thigh: { x: -0.06, z: 0.04 },
      r_thigh: { x: 0.05, z: -0.05 },
    },
  },
  {
    id: 'starlight-reach',
    name: 'Starlight Reach',
    joints: {
      spine: { x: -0.12, y: 0.08 },
      chest: { x: 0.16, y: 0.1 },
      neck: { x: -0.2, y: 0.12 },
      head: { x: -0.18, y: 0.2 },
      l_shoulder: { z: 0.35, x: -0.2 },
      r_shoulder: { z: -0.6, x: -0.55 },
      l_upperArm: { x: -0.25, z: 0.85 },
      r_upperArm: { x: -1.85, z: -0.15, y: 0.2 },
      r_lowerArm: { x: -0.2 },
      r_hand: { x: -0.15, z: 0.2 },
      l_lowerArm: { x: -0.15 },
      l_thigh: { x: -0.08 },
      r_thigh: { x: 0.1 },
      weight: { x: -0.04 },
    },
  },
]);

/**
 * @param {string} id
 * @returns {PoseDef | undefined}
 */
export function getPose(id) {
  return POSES.find((p) => p.id === id);
}

/**
 * @param {PoseJoints} a
 * @param {PoseJoints} b
 * @param {number} t
 * @returns {PoseJoints}
 */
export function lerpPoses(a, b, t) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  /** @type {PoseJoints} */
  const out = {};
  for (const key of keys) {
    const ja = a[key] ?? {};
    const jb = b[key] ?? {};
    out[key] = {
      x: (ja.x ?? 0) + ((jb.x ?? 0) - (ja.x ?? 0)) * t,
      y: (ja.y ?? 0) + ((jb.y ?? 0) - (ja.y ?? 0)) * t,
      z: (ja.z ?? 0) + ((jb.z ?? 0) - (ja.z ?? 0)) * t,
    };
  }
  return out;
}

/**
 * @param {number} t
 */
export function smoothstep(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/**
 * @typedef {{ from: PoseJoints, to: PoseJoints, t: number, duration: number, activeId: string, spin: boolean }} PoseBlendState
 */

/**
 * @param {string} [poseId]
 * @returns {PoseBlendState}
 */
export function createPoseBlend(poseId = 'relaxed') {
  const pose = getPose(poseId) ?? POSES[0];
  return {
    from: { ...pose.joints },
    to: { ...pose.joints },
    t: 1,
    duration: 0.55,
    activeId: pose.id,
    spin: Boolean(pose.spin),
  };
}

/**
 * @param {PoseBlendState} state
 * @param {string} poseId
 * @param {number} [duration]
 * @returns {PoseBlendState}
 */
export function requestPose(state, poseId, duration = 0.55) {
  const pose = getPose(poseId);
  if (!pose) return state;
  const current = samplePose(state);
  return {
    from: current,
    to: { ...pose.joints },
    t: 0,
    duration,
    activeId: pose.id,
    spin: Boolean(pose.spin),
  };
}

/**
 * @param {PoseBlendState} state
 * @returns {PoseJoints}
 */
export function samplePose(state) {
  return lerpPoses(state.from, state.to, smoothstep(state.t));
}

/**
 * @param {PoseBlendState} state
 * @param {number} dt
 * @returns {PoseBlendState}
 */
export function stepPoseBlend(state, dt) {
  if (state.t >= 1) return state;
  const nextT = Math.min(1, state.t + dt / Math.max(0.05, state.duration));
  return { ...state, t: nextT };
}
