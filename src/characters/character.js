import * as THREE from 'three';
import { VRMHumanBoneName } from '@pixiv/three-vrm';
import { getPersonality } from '../core/personalities.js';
import {
  createExpressionState,
  stepExpression,
  triggerExpression,
  expressionForPoke,
  faceParamsFromWeights,
} from '../core/expressions.js';
import { createMoodState, applyMoodEvent, stepMood } from '../core/mood.js';
import { createPoseBlend, requestPose, samplePose, stepPoseBlend } from '../core/poses.js';
import {
  createPullState,
  beginPull,
  updatePullTarget,
  endPull,
  stepPull,
  leanFromPull,
  pullConfigForPersonality,
} from '../core/ik.js';
import { starterOutfit } from '../core/wardrobe-catalog.js';
import { createSpring1D, impulse1D, stepSpring1D } from '../core/springs.js';
import { applyLookdev, collectInteractables, LOOKDEV } from './lookdev.js';

/** Map our expression ids → VRM preset blend weights */
const VRM_EXPR = {
  neutral: { relaxed: 0.4 },
  happy: { happy: 1 },
  amused: { happy: 0.65, relaxed: 0.25 },
  surprised: { surprised: 1 },
  flustered: { sad: 0.35, surprised: 0.25, aa: 0.15 },
  skeptical: { angry: 0.35, relaxed: 0.2 },
  dizzy: { confused: 0, lookLeft: 0.4, lookRight: 0.0 },
};

/**
 * Wrap a loaded VRM as a playable Maiden Studio character.
 * @param {'clara'|'sera'|'lyra'} id
 * @param {import('@pixiv/three-vrm').VRM} vrm
 * @param {object} [opts]
 */
export function createCharacterFromVRM(id, vrm, opts = {}) {
  const personality = getPersonality(id);
  if (!personality) throw new Error(`Unknown character ${id}`);

  const group = new THREE.Group();
  group.name = id;
  group.add(vrm.scene);

  // Face -Z toward camera after rotateVRM0; slight ground offset
  vrm.scene.position.set(0, 0, 0);
  vrm.scene.rotation.y = Math.PI; // face camera by default

  const lookTarget = new THREE.Object3D();
  group.add(lookTarget);
  if (vrm.lookAt) {
    vrm.lookAt.target = lookTarget;
  }

  const outfit = opts.outfit ?? starterOutfit(id);
  applyLookdev(vrm, id, outfit);

  /** @type {any} */
  const character = {
    id,
    name: personality.name,
    personality,
    vrm,
    group,
    lookTarget,
    interactables: collectInteractables(vrm),
    outfit,
    expression: createExpressionState('neutral'),
    mood: createMoodState(opts.mood ?? 50),
    poseBlend: createPoseBlend(opts.pose ?? 'relaxed'),
    pull: createPullState({
      origin: { x: 0, y: 1.2, z: 0 },
      ...pullConfigForPersonality(id),
    }),
    recoil: createSpring1D({ stiffness: 140, damping: 16 }),
    spinVel: 0,
    dizzyUntil: 0,
    blinkTimer: 1.5 + Math.random() * 2,
    blinkAmount: 0,
    worldOffset: { x: 0, z: 0 },
    facing: 0,
    time: 0,
    bindQuats: captureBindPose(vrm),
    _exprWeights: {},
  };

  // Soft resting bias (avoid full "happy" which closes eyes on many VRoids)
  character.expression.defaultExpression = 'neutral';
  if (id === 'sera') {
    character.expression.defaultExpression = 'skeptical';
  }

  return character;
}

/**
 * @param {import('@pixiv/three-vrm').VRM} vrm
 */
function captureBindPose(vrm) {
  /** @type {Record<string, THREE.Quaternion>} */
  const bind = {};
  for (const name of Object.values(VRMHumanBoneName)) {
    const node = vrm.humanoid.getNormalizedBoneNode(name);
    if (node) bind[name] = node.quaternion.clone();
  }
  return bind;
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {import('../core/wardrobe-catalog.js').Outfit} outfit
 */
export function setCharacterOutfit(character, outfit) {
  character.outfit = outfit;
  applyLookdev(character.vrm, character.id, outfit);
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {number} dt
 * @param {{ pointerNDC?: { x: number, y: number }, now?: number, camera?: THREE.Camera }} [ctx]
 */
export function updateCharacter(character, dt, ctx = {}) {
  const now = ctx.now ?? character.time;
  character.time = now + dt;
  const idle = character.personality.idle;
  const vrm = character.vrm;

  character.mood = stepMood(character.mood, dt);
  character.expression = stepExpression(character.expression, now, dt);

  if (now < character.dizzyUntil) {
    character.expression = triggerExpression(
      character.expression,
      'dizzy',
      now,
      character.dizzyUntil - now,
    );
  }

  // Blink
  character.blinkTimer -= dt;
  let blink = 0;
  if (character.blinkTimer < 0.12 && character.blinkTimer > 0) {
    blink = 1 - character.blinkTimer / 0.12;
  } else if (character.blinkTimer <= 0) {
    blink = 1;
    character.blinkTimer = 2.4 + Math.random() * 3.2;
  }

  // Drive VRM expression manager
  applyVrmExpressions(character, blink);

  // Gaze — lookAt target in front of face toward pointer
  if (ctx.pointerNDC && character.lookTarget) {
    const head = vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Head);
    const headPos = new THREE.Vector3();
    head?.getWorldPosition(headPos);
    character.lookTarget.position.set(
      headPos.x + ctx.pointerNDC.x * 0.85,
      headPos.y + ctx.pointerNDC.y * 0.45,
      headPos.z + 1.2,
    );
  }

  // Pose blend → humanoid bones
  character.poseBlend = stepPoseBlend(character.poseBlend, dt);
  const joints = samplePose(character.poseBlend);

  // Idle breath / sway
  const t = character.time;
  const breath = Math.sin(t * 1.7) * 0.012 * idle.breath;
  const bounce = Math.abs(Math.sin(t * 2.2)) * 0.008 * idle.bounce;
  const sway = Math.sin(t * 1.05) * 0.025 * idle.sway;

  joints.chest = addJoint(joints.chest, { x: breath * 2 });
  joints.spine = addJoint(joints.spine, { y: sway, x: breath });
  joints.pelvis = addJoint(joints.pelvis, { y: sway * 0.35 });

  // Pull lean
  character.pull = stepPull(character.pull, dt);
  const lean = leanFromPull(character.pull);
  joints.spine = addJoint(joints.spine, { x: lean.pitch * 0.55, y: lean.yaw * 0.65, z: lean.roll * 0.35 });
  joints.chest = addJoint(joints.chest, { x: lean.pitch * 0.3, y: lean.yaw * 0.35 });
  joints.neck = addJoint(joints.neck, { x: lean.pitch * 0.2, y: lean.yaw * 0.45 });
  joints.head = addJoint(joints.head, { x: lean.pitch * 0.15, y: lean.yaw * 0.3 });

  // Recoil
  character.recoil = stepSpring1D(character.recoil, dt);
  joints.spine = addJoint(joints.spine, { x: character.recoil.pos * 0.12 });
  joints.head = addJoint(joints.head, { x: -character.recoil.pos * 0.06 });

  // Flustered hand raise
  const params = faceParamsFromWeights(character.expression.weights);
  if ((params.handRaise ?? 0) > 0.05) {
    joints.l_upperArm = addJoint(joints.l_upperArm, {
      x: -0.7 * params.handRaise,
      z: 0.45 * params.handRaise,
      y: 0.25 * params.handRaise,
    });
    joints.l_lowerArm = addJoint(joints.l_lowerArm, { x: -0.8 * params.handRaise });
  }

  applyHumanoidPose(character, joints);

  // Root motion
  character.group.position.x = character.worldOffset.x;
  character.group.position.z = character.worldOffset.z;
  character.group.position.y = bounce;

  if (Math.abs(character.spinVel) > 0.01) {
    character.facing += character.spinVel * dt;
    character.spinVel *= Math.exp(-1.8 * dt);
    if (Math.abs(character.spinVel) > 4.5) {
      character.dizzyUntil = Math.max(character.dizzyUntil, now + 1.8);
    }
  }
  if (character.poseBlend.spin && character.poseBlend.t < 1) {
    character.facing += dt * 6.5;
  }
  // scene already rotated π; facing adds spin
  character.group.rotation.y = character.facing;

  // Spring bones + expressions + lookAt
  vrm.update(dt);
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {number} blink
 */
function applyVrmExpressions(character, blink) {
  const mgr = character.vrm.expressionManager;
  if (!mgr) return;

  const weights = character.expression.weights;
  /** @type {Record<string, number>} */
  const target = {
    happy: 0,
    angry: 0,
    sad: 0,
    relaxed: 0,
    surprised: 0,
    aa: 0,
    blink: blink,
    blinkLeft: 0,
    blinkRight: 0,
    lookLeft: 0,
    lookRight: 0,
  };

  for (const [expr, amount] of Object.entries(weights)) {
    const map = VRM_EXPR[expr];
    if (!map) continue;
    for (const [k, v] of Object.entries(map)) {
      target[k] = (target[k] ?? 0) + amount * v;
    }
  }

  // Dizzy oscillation
  if ((weights.dizzy ?? 0) > 0.2) {
    const w = Math.sin(character.time * 8) * 0.5 + 0.5;
    target.lookLeft = w * weights.dizzy;
    target.lookRight = (1 - w) * weights.dizzy;
  }

  // Soft resting smile for Clara — keep eyes open (low happy weight)
  if (character.id === 'clara') {
    target.happy = Math.max(target.happy, 0.12);
    target.relaxed = Math.max(target.relaxed, 0.35);
  } else if (character.id === 'lyra') {
    target.relaxed = Math.max(target.relaxed, 0.25);
  }

  for (const [name, value] of Object.entries(target)) {
    const cur = character._exprWeights[name] ?? 0;
    const next = cur + (Math.min(1, value) - cur) * Math.min(1, 10 * (1 / 60));
    character._exprWeights[name] = next;
    try {
      mgr.setValue(name, next);
    } catch {
      /* preset may be missing on some VRMs */
    }
  }
}

/**
 * Map our joint pose keys → VRM humanoid bones.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {Record<string, { x?: number, y?: number, z?: number }>} joints
 */
function applyHumanoidPose(character, joints) {
  const map = {
    pelvis: VRMHumanBoneName.Hips,
    spine: VRMHumanBoneName.Spine,
    chest: VRMHumanBoneName.Chest,
    neck: VRMHumanBoneName.Neck,
    head: VRMHumanBoneName.Head,
    l_shoulder: VRMHumanBoneName.LeftShoulder,
    r_shoulder: VRMHumanBoneName.RightShoulder,
    l_upperArm: VRMHumanBoneName.LeftUpperArm,
    r_upperArm: VRMHumanBoneName.RightUpperArm,
    l_lowerArm: VRMHumanBoneName.LeftLowerArm,
    r_lowerArm: VRMHumanBoneName.RightLowerArm,
    l_hand: VRMHumanBoneName.LeftHand,
    r_hand: VRMHumanBoneName.RightHand,
    l_thigh: VRMHumanBoneName.LeftUpperLeg,
    r_thigh: VRMHumanBoneName.RightUpperLeg,
    l_calf: VRMHumanBoneName.LeftLowerLeg,
    r_calf: VRMHumanBoneName.RightLowerLeg,
    l_foot: VRMHumanBoneName.LeftFoot,
    r_foot: VRMHumanBoneName.RightFoot,
  };

  const euler = new THREE.Euler();
  const q = new THREE.Quaternion();
  const vrm = character.vrm;

  for (const [key, boneName] of Object.entries(map)) {
    const node = vrm.humanoid.getNormalizedBoneNode(boneName);
    const bind = character.bindQuats[boneName];
    if (!node || !bind) continue;
    const j = joints[key] ?? {};
    // VRM bone axes differ; apply as local additive euler in ZXY-ish order
    euler.set(j.x ?? 0, j.y ?? 0, j.z ?? 0, 'XYZ');
    q.setFromEuler(euler);
    node.quaternion.copy(bind).multiply(q);
  }
}

function addJoint(base, extra) {
  return {
    x: (base?.x ?? 0) + (extra.x ?? 0),
    y: (base?.y ?? 0) + (extra.y ?? 0),
    z: (base?.z ?? 0) + (extra.z ?? 0),
  };
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {string} zone
 * @param {number} now
 */
export function pokeCharacter(character, zone, now) {
  const expr = expressionForPoke(zone, character.id);
  character.expression = triggerExpression(character.expression, expr, now, 1.6);
  const strength = character.personality.poke.recoil;
  character.recoil = impulse1D(character.recoil, 2.8 * strength);
  character.mood = applyMoodEvent(character.mood, character.id, 'poke', now);

  // Nudge spring bones by briefly offsetting hips/chest — spring bones follow
  const chest = character.vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Chest);
  if (chest) {
    chest.rotation.x += 0.04 * strength * (Math.random() > 0.5 ? 1 : -1);
  }
  return expr;
}

export function startPullCharacter(character, worldPoint, now) {
  character.pull = beginPull(character.pull, worldPoint);
  const expr = character.id === 'sera' ? 'skeptical' : character.id === 'lyra' ? 'flustered' : 'surprised';
  character.expression = triggerExpression(character.expression, expr, now, 0.8);
  character.mood = applyMoodEvent(character.mood, character.id, 'pull', now);
}

export function movePullCharacter(character, worldPoint) {
  character.pull = updatePullTarget(character.pull, worldPoint);
}

export function endPullCharacter(character, now) {
  character.pull = endPull(character.pull);
  character.mood = applyMoodEvent(character.mood, character.id, 'pull', now);
}

export function setCharacterPose(character, poseId, now) {
  character.poseBlend = requestPose(character.poseBlend, poseId);
  const event = poseId === 'twirl' ? 'twirl' : 'pose';
  character.mood = applyMoodEvent(character.mood, character.id, event, now);
  if (poseId === 'twirl') {
    character.expression = triggerExpression(character.expression, 'happy', now, 1.5);
  } else if (poseId === 'shy') {
    character.expression = triggerExpression(character.expression, 'flustered', now, 1.2);
  } else if (poseId === 'confident' || poseId === 'showcase') {
    character.expression = triggerExpression(
      character.expression,
      character.id === 'sera' ? 'amused' : 'happy',
      now,
      1.2,
    );
  }
}

// Back-compat stub (tests / old imports)
export function createCharacter() {
  throw new Error('Use createCharacterFromVRM with a loaded VRM');
}

export { LOOKDEV };
