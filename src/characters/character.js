import * as THREE from 'three';
import { createRig, applyPoseOffsets } from './rig.js';
import { createFace } from './face.js';
import { createBody } from './body.js';
import { applyOutfit } from './wardrobe-meshes.js';
import { getPersonality } from '../core/personalities.js';
import { createExpressionState, stepExpression, triggerExpression, faceParamsFromWeights, expressionForPoke } from '../core/expressions.js';
import { createMoodState, applyMoodEvent, stepMood } from '../core/mood.js';
import { createPoseBlend, requestPose, samplePose, stepPoseBlend } from '../core/poses.js';
import { createPullState, beginPull, updatePullTarget, endPull, stepPull, leanFromPull, pullConfigForPersonality } from '../core/ik.js';
import { starterOutfit } from '../core/wardrobe-catalog.js';
import { createSpring1D, impulse1D, stepSpring1D } from '../core/springs.js';

/**
 * Full playable character instance.
 * @param {'clara'|'sera'|'lyra'} id
 * @param {object} [opts]
 */
export function createCharacter(id, opts = {}) {
  const personality = getPersonality(id);
  if (!personality) throw new Error(`Unknown character ${id}`);

  const group = new THREE.Group();
  group.name = id;

  const rig = createRig(personality.proportions);
  group.add(rig.root);

  const face = createFace(personality);
  rig.bones.head.add(face.group);

  const body = createBody(rig, personality);

  /** @type {any} */
  const character = {
    id,
    name: personality.name,
    personality,
    group,
    rig,
    face,
    body,
    interactables: [...body.interact],
    wardrobe: {
      hair: null,
      top: null,
      bottom: null,
      outerwear: null,
      footwear: null,
      accessory: null,
      necklace: null,
    },
    secondary: [],
    outfit: null,
    expression: createExpressionState('neutral'),
    mood: createMoodState(opts.mood ?? 50),
    poseBlend: createPoseBlend(opts.pose ?? 'relaxed'),
    pull: createPullState({
      origin: { x: 0, y: 1.2 * personality.proportions.height, z: 0 },
      ...pullConfigForPersonality(id),
    }),
    recoil: createSpring1D({ stiffness: 140, damping: 16 }),
    spinVel: 0,
    dizzyUntil: 0,
    blinkTimer: 1 + Math.random() * 2,
    blinkAmount: 1,
    gaze: { x: 0, y: 0 },
    worldOffset: { x: 0, z: 0 },
    facing: 0,
    time: 0,
  };

  // Face hit proxies
  face.group.traverse((o) => {
    if (o.isMesh) {
      o.userData.zone = o.name?.includes('blush') ? 'cheek' : 'face';
      if (o === face.group.children[0]) o.userData.zone = 'head';
      o.userData.interact = true;
      character.interactables.push(o);
    }
  });

  applyOutfit(character, opts.outfit ?? starterOutfit(id));

  return character;
}

/**
 * Rebuild interactable list after wardrobe change.
 * @param {ReturnType<typeof createCharacter>} character
 */
export function refreshInteractables(character) {
  character.interactables = [...character.body.interact];
  character.group.traverse((o) => {
    if (o.isMesh && o.userData.interact) {
      if (!character.interactables.includes(o)) character.interactables.push(o);
    }
  });
}

/**
 * @param {ReturnType<typeof createCharacter>} character
 * @param {import('../core/wardrobe-catalog.js').Outfit} outfit
 */
export function setCharacterOutfit(character, outfit) {
  applyOutfit(character, outfit);
  refreshInteractables(character);
}

/**
 * @param {ReturnType<typeof createCharacter>} character
 * @param {number} dt
 * @param {{ pointerNDC?: { x: number, y: number }, now?: number }} [ctx]
 */
export function updateCharacter(character, dt, ctx = {}) {
  const now = ctx.now ?? character.time;
  character.time = now + dt;
  const idle = character.personality.idle;

  // Mood drift
  character.mood = stepMood(character.mood, dt);

  // Expressions
  character.expression = stepExpression(character.expression, now, dt);
  if (now < character.dizzyUntil) {
    character.expression = triggerExpression(character.expression, 'dizzy', now, character.dizzyUntil - now);
  }

  // Blink
  character.blinkTimer -= dt;
  let blink = 1;
  if (character.blinkTimer < 0.12 && character.blinkTimer > 0) {
    blink = Math.max(0.08, character.blinkTimer / 0.12);
  } else if (character.blinkTimer <= 0) {
    blink = 0.08;
    character.blinkTimer = 2.2 + Math.random() * 3.5;
  }

  // Gaze toward pointer
  if (ctx.pointerNDC) {
    character.gaze.x += (ctx.pointerNDC.x * 0.9 - character.gaze.x) * Math.min(1, 8 * dt);
    character.gaze.y += (ctx.pointerNDC.y * 0.5 - character.gaze.y) * Math.min(1, 8 * dt);
  }

  const params = faceParamsFromWeights(character.expression.weights);
  params.blink = blink;
  character.face.applyExpression(params, character.gaze);

  // Pose blend
  character.poseBlend = stepPoseBlend(character.poseBlend, dt);
  const joints = samplePose(character.poseBlend);

  // Idle motion
  const t = character.time;
  const breath = Math.sin(t * 1.7) * 0.015 * idle.breath;
  const bounce = Math.abs(Math.sin(t * 2.4)) * 0.012 * idle.bounce;
  const sway = Math.sin(t * 1.1) * 0.03 * idle.sway;

  joints.chest = addJoint(joints.chest, { x: breath * 2 });
  joints.spine = addJoint(joints.spine, { y: sway, x: breath });
  joints.pelvis = addJoint(joints.pelvis, { y: sway * 0.4 });
  joints.head = addJoint(joints.head, {
    y: character.gaze.x * 0.25 + (params.headTurn ?? 0),
    x: -character.gaze.y * 0.15,
  });
  joints.neck = addJoint(joints.neck, {
    y: character.gaze.x * 0.12,
    x: -character.gaze.y * 0.08,
  });

  // Flustered hand raise for Lyra-style
  if ((params.handRaise ?? 0) > 0.05) {
    joints.l_upperArm = addJoint(joints.l_upperArm, {
      x: -0.8 * params.handRaise,
      z: 0.5 * params.handRaise,
      y: 0.3 * params.handRaise,
    });
    joints.l_lowerArm = addJoint(joints.l_lowerArm, { x: -0.9 * params.handRaise });
  }

  // Pull IK lean
  character.pull = stepPull(character.pull, dt);
  const lean = leanFromPull(character.pull);
  joints.spine = addJoint(joints.spine, { x: lean.pitch * 0.6, y: lean.yaw * 0.7, z: lean.roll * 0.4 });
  joints.chest = addJoint(joints.chest, { x: lean.pitch * 0.35, y: lean.yaw * 0.4 });
  joints.neck = addJoint(joints.neck, { x: lean.pitch * 0.25, y: lean.yaw * 0.5 });
  joints.head = addJoint(joints.head, { x: lean.pitch * 0.2, y: lean.yaw * 0.35 });

  // Recoil spring
  character.recoil = stepSpring1D(character.recoil, dt);
  joints.spine = addJoint(joints.spine, { x: character.recoil.pos * 0.15 });
  joints.head = addJoint(joints.head, { x: -character.recoil.pos * 0.08 });

  applyPoseOffsets(character.rig, joints);

  // Root motion: position / facing / bob
  character.group.position.x = character.worldOffset.x;
  character.group.position.z = character.worldOffset.z;
  character.group.position.y = bounce;

  // Spin velocity decay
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
  character.group.rotation.y = character.facing;

  // Secondary hair/cloth
  const impulse = character.recoil.vel * 0.002 + character.spinVel * 0.01 + lean.stretch * 0.15;
  for (const sec of character.secondary) {
    sec.update?.(dt, impulse + Math.sin(t * 2 + (sec.kind?.length ?? 0)) * 0.02 * idle.sway);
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
 * @param {ReturnType<typeof createCharacter>} character
 * @param {string} zone
 * @param {number} now
 */
export function pokeCharacter(character, zone, now) {
  const expr = expressionForPoke(zone, character.id);
  character.expression = triggerExpression(character.expression, expr, now, 1.6);
  const strength = character.personality.poke.recoil;
  character.recoil = impulse1D(character.recoil, 2.8 * strength);
  character.mood = applyMoodEvent(character.mood, character.id, 'poke', now);

  // Local secondary impulse
  for (const sec of character.secondary) {
    if (sec.kind === 'hair' && (zone === 'hair' || zone === 'head')) {
      sec.update?.(1 / 60, 0.35 * strength);
    }
    if ((sec.kind === 'skirt' || sec.kind === 'cloak') && (zone === 'skirt' || zone === 'cloak' || zone === 'waist')) {
      sec.update?.(1 / 60, 0.4 * strength);
    }
  }

  return expr;
}

/**
 * @param {ReturnType<typeof createCharacter>} character
 * @param {{ x: number, y: number, z: number }} worldPoint
 * @param {number} now
 */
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

/**
 * @param {ReturnType<typeof createCharacter>} character
 * @param {string} poseId
 * @param {number} now
 */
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
