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
  setHoldPose,
} from '../core/ik.js';
import { starterOutfit, getItem } from '../core/wardrobe-catalog.js';
import { createSpring1D, impulse1D, stepSpring1D } from '../core/springs.js';
import { applyLookdev, collectInteractables, refineZone, LOOKDEV } from './lookdev.js';
import { applyAccessories, updateAccessoryMotion } from './accessories.js';
import { buildCheekAccent, normalizeCheekAccent } from '../core/cheek-accents.js';
import { createWindState, stepWind, windForce, triggerWindGust, setWindStrength } from '../core/wind.js';
import { primaryAccessoryId } from '../core/wardrobe-catalog.js';
import {
  createEmotePlayback,
  startEmote,
  stepEmote,
  createFineTune,
  validateFineTune,
  fineTuneToJoints,
} from '../core/emotes.js';

/** Map our expression ids → VRM preset blend weights */
const VRM_EXPR = {
  neutral: { relaxed: 0.35 },
  happy: { happy: 1 },
  amused: { happy: 0.65, relaxed: 0.25 },
  surprised: { surprised: 1 },
  flustered: { sad: 0.35, surprised: 0.25, aa: 0.15 },
  skeptical: { angry: 0.35, relaxed: 0.2 },
  dizzy: { lookLeft: 0.4, lookRight: 0.0 },
  pout: { angry: 0.45, sad: 0.25 },
  wink: { happy: 0.55, blinkLeft: 1 },
  relaxed: { relaxed: 1 },
};

const LIMB_BONES = {
  head: [VRMHumanBoneName.Head, VRMHumanBoneName.Neck],
  hair: [VRMHumanBoneName.Head],
  face: [VRMHumanBoneName.Head],
  hand: [VRMHumanBoneName.LeftHand, VRMHumanBoneName.LeftLowerArm, VRMHumanBoneName.LeftUpperArm],
  arm: [VRMHumanBoneName.LeftUpperArm, VRMHumanBoneName.LeftLowerArm],
  shoulder: [VRMHumanBoneName.LeftShoulder, VRMHumanBoneName.LeftUpperArm],
  r_hand: [VRMHumanBoneName.RightHand, VRMHumanBoneName.RightLowerArm, VRMHumanBoneName.RightUpperArm],
  r_arm: [VRMHumanBoneName.RightUpperArm, VRMHumanBoneName.RightLowerArm],
};

/**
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

  vrm.scene.position.set(0, 0, 0);
  vrm.scene.rotation.y = Math.PI;

  const lookTarget = new THREE.Object3D();
  group.add(lookTarget);
  if (vrm.lookAt) {
    vrm.lookAt.target = lookTarget;
  }

  const outfit = opts.outfit ?? starterOutfit(id);
  applyLookdev(vrm, id, outfit, {
    blush: outfit.blush,
    hairSheen: outfit.hairSheen,
    fabricShimmer: outfit.fabricShimmer,
    eyeSparkle: outfit.eyeSparkle,
  });
  const accId = primaryAccessoryId(outfit.accessories) || outfit.accessory;
  applyAccessories(
    vrm,
    outfit.accessories ?? outfit.accessory,
    outfit.colors?.accessory ?? '#c45c5c',
    outfit.finishes?.accessory ?? getItem(accId)?.defaultFinish ?? 'silk',
  );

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
    cheekAccentRoot: null,
    expression: createExpressionState('neutral'),
    mood: createMoodState(opts.mood ?? 50),
    poseBlend: createPoseBlend(opts.pose ?? 'relaxed'),
    pull: createPullState({
      origin: { x: 0, y: 1.2, z: 0 },
      holdPose: Boolean(opts.holdPose),
      ...pullConfigForPersonality(id),
    }),
    recoil: createSpring1D({ stiffness: 140, damping: 16 }),
    headTilt: createSpring1D({ stiffness: 90, damping: 12 }),
    hop: createSpring1D({ stiffness: 220, damping: 14, pos: 0 }),
    blushBoost: 0,
    spinVel: 0,
    dizzyUntil: 0,
    blinkTimer: 1.5 + Math.random() * 2,
    blinkAmount: 0,
    worldOffset: { x: 0, z: 0 },
    stagePos: { x: 0, z: 0 },
    stageYaw: 0,
    stageScale: 1,
    _stageTarget: null,
    facing: 0,
    time: 0,
    bindQuats: captureBindPose(vrm),
    _exprWeights: {},
    limbOffsets: {},
    wind: createWindState({ strength: 0.12 }),
    idlePhase: Math.random() * Math.PI * 2,
    microTiltUntil: 0,
    microTiltDir: 0,
    quirkUntil: 0,
    quirkKind: '',
    handLiftL: createSpring1D({ stiffness: 110, damping: 14 }),
    handLiftR: createSpring1D({ stiffness: 110, damping: 14 }),
    shoulderGlance: createSpring1D({ stiffness: 90, damping: 12 }),
    frozen: false,
    fireflyTrack: null,
    fireflyNearUntil: 0,
    emote: createEmotePlayback(),
    fineTune: createFineTune(),
    lowG: false,
    strokeWarmth: 0,
    strokeCooldown: 0,
    _baseSpringGravity: null,
  };

  character.expression.defaultExpression = 'neutral';
  if (id === 'sera') {
    character.expression.defaultExpression = 'skeptical';
  } else if (id === 'lyra') {
    character.expression.defaultExpression = 'relaxed';
  }

  applyCheekAccent(character);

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
  applyLookdev(character.vrm, character.id, outfit, {
    blush: outfit.blush,
    hairSheen: outfit.hairSheen,
    fabricShimmer: outfit.fabricShimmer,
    eyeSparkle: outfit.eyeSparkle,
    hairHighlight: outfit.hairHighlight,
    hairHighlightIntensity: outfit.hairHighlightIntensity,
  });
  const accId = primaryAccessoryId(outfit.accessories) || outfit.accessory;
  applyAccessories(
    character.vrm,
    outfit.accessories ?? outfit.accessory,
    outfit.colors?.accessory ?? '#c45c5c',
    outfit.finishes?.accessory ?? getItem(accId)?.defaultFinish ?? 'silk',
  );
  applyCheekAccent(character);
  character.interactables = collectInteractables(character.vrm);
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 */
function clearCheekAccent(character) {
  if (character.cheekAccentRoot?.parent) character.cheekAccentRoot.parent.remove(character.cheekAccentRoot);
  character.cheekAccentRoot = null;
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 */
function applyCheekAccent(character) {
  clearCheekAccent(character);
  const id = normalizeCheekAccent(character.outfit?.cheekAccent);
  if (id === 'none') return;
  const head = character.vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Head);
  if (!head) return;
  const color = character.outfit?.colors?.accessory ?? '#c87858';
  const group = buildCheekAccent(id, color);
  head.add(group);
  character.cheekAccentRoot = group;
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {string} accentId
 */
export function setCharacterCheekAccent(character, accentId) {
  character.outfit = {
    ...character.outfit,
    cheekAccent: normalizeCheekAccent(accentId),
  };
  applyCheekAccent(character);
}

/**
 * Freeze / unfreeze mid-animation for Photo Mode.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {boolean} frozen
 */
export function setCharacterFrozen(character, frozen) {
  character.frozen = Boolean(frozen);
}

/**
 * Lively springy hop on the pedestal with secondary hair/skirt bounce.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 */
export function hopCharacter(character) {
  const impulse = character.lowG ? 2.2 : 4.2;
  character.hop = impulse1D(character.hop, impulse);
  if (character.lowG) {
    character.hop = { ...character.hop, stiffness: 90, damping: 8 };
  } else {
    character.hop = { ...character.hop, stiffness: 220, damping: 14 };
  }
  character.wind = triggerWindGust(character.wind, character.lowG ? 0.35 : 0.55);
  character.blushBoost = Math.min(1, character.blushBoost + 0.15);
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {boolean} on
 */
export function setCharacterLowG(character, on) {
  character.lowG = Boolean(on);
  applyLowGGravity(character);
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {Partial<import('../core/emotes.js').FineTune>} fineTune
 */
export function setCharacterFineTune(character, fineTune) {
  character.fineTune = validateFineTune({ ...character.fineTune, ...fineTune });
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {string} emoteId
 */
export function playCharacterEmote(character, emoteId) {
  character.emote = startEmote(character.emote, emoteId);
  // Fire first keyframe immediately
  const { state, events } = stepEmote(character.emote, 0);
  character.emote = state;
  applyEmoteEvents(character, events, performance.now() / 1000);
}

/**
 * Continuous headpat stroke — builds warmth / smile / blush.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {number} now
 * @param {number} [amount]
 */
export function strokeCharacter(character, now, amount = 0.08) {
  character.strokeWarmth = Math.min(1, character.strokeWarmth + amount);
  character.strokeCooldown = 0.45;
  character.blushBoost = Math.min(1, character.blushBoost + amount * 0.9);
  character.headTilt = impulse1D(character.headTilt, 0.35 * (Math.random() > 0.5 ? 1 : -1));
  // Soft hair comb — nudge spring bones gently downward/outward
  const head = character.vrm?.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Head);
  if (head) {
    head.rotation.x += 0.012 * amount;
    head.rotation.z += (Math.random() - 0.5) * 0.02 * amount;
  }
  const warmth = character.strokeWarmth;
  const expr = warmth > 0.65 ? 'happy' : warmth > 0.35 ? 'amused' : 'relaxed';
  character.expression = triggerExpression(character.expression, expr, now, 1.2);
  if (warmth > 0.4) {
    character.mood = applyMoodEvent(character.mood, character.id, 'poke', now);
  }
  return warmth;
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {number} blush 0–1
 */
export function setCharacterBlush(character, blush) {
  character.outfit = { ...character.outfit, blush };
  applyLookdev(character.vrm, character.id, character.outfit, {
    blush,
    hairSheen: character.outfit.hairSheen,
    fabricShimmer: character.outfit.fabricShimmer,
    eyeSparkle: character.outfit.eyeSparkle,
  });
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {boolean} hold
 */
export function setCharacterHoldPose(character, hold) {
  character.pull = setHoldPose(character.pull, hold);
  if (!hold) {
    character.limbOffsets = {};
  }
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {number} dt
 * @param {{ pointerNDC?: { x: number, y: number }, now?: number, camera?: THREE.Camera }} [ctx]
 */
export function updateCharacter(character, dt, ctx = {}) {
  const now = ctx.now ?? character.time;
  if (character.frozen) {
    // Still render VRM at last pose; skip simulation clock
    character.vrm.update(0);
    return;
  }
  character.time = now + dt;
  const idle = character.personality.idle;
  const vrm = character.vrm;

  character.mood = stepMood(character.mood, dt);
  character.expression = stepExpression(character.expression, now, dt);
  character.blushBoost = Math.max(0, character.blushBoost - dt * 0.35);

  if (now < character.dizzyUntil) {
    character.expression = triggerExpression(
      character.expression,
      'dizzy',
      now,
      character.dizzyUntil - now,
    );
  }

  character.blinkTimer -= dt;
  let blink = 0;
  if (character.blinkTimer < 0.12 && character.blinkTimer > 0) {
    blink = 1 - character.blinkTimer / 0.12;
  } else if (character.blinkTimer <= 0) {
    blink = 1;
    character.blinkTimer = 2.4 + Math.random() * 3.2;
  }

  applyVrmExpressions(character, blink);

  // Firefly / soap-bubble tease: eyes / head / torso lean toward floating orb
  // Prefer firefly if both present; else bubble; else pointer.
  const fireflyPos = ctx.fireflyWorldPos;
  const bubblePos = ctx.bubbleWorldPos;
  const trackPos = fireflyPos || bubblePos;
  const gazeHeld = now < (character.gazeHoldUntil ?? 0) || ctx.moveMode;
  if (trackPos && character.lookTarget && !gazeHeld) {
    character.lookTarget.position.lerp(trackPos, 0.35);
    character.fireflyTrack = trackPos;
    if (fireflyPos && ctx.fireflyNearFace) {
      character.fireflyNearUntil = now + 0.85;
      character.blushBoost = Math.min(1, character.blushBoost + dt * 1.2);
      character.expression = triggerExpression(character.expression, 'flustered', now, 0.9);
      character.wind = triggerWindGust(character.wind, 0.25);
    } else if (fireflyPos && now < character.fireflyNearUntil) {
      character.expression = triggerExpression(character.expression, 'amused', now, 0.6);
    }
  } else if (ctx.pointerNDC && character.lookTarget && !gazeHeld) {
    const head = vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Head);
    const headPos = new THREE.Vector3();
    head?.getWorldPosition(headPos);
    character.lookTarget.position.set(
      headPos.x + ctx.pointerNDC.x * 0.85,
      headPos.y + ctx.pointerNDC.y * 0.45,
      headPos.z + 1.2,
    );
  }

  character.poseBlend = stepPoseBlend(character.poseBlend, dt);
  const joints = samplePose(character.poseBlend);

  const t = character.time;
  character.idlePhase += dt;
  const breath = Math.sin(t * 1.7) * 0.014 * idle.breath;
  const bounce = Math.abs(Math.sin(t * 2.2)) * 0.008 * idle.bounce;
  const sway = Math.sin(t * 1.05) * 0.028 * idle.sway;
  // Weight shift + shoulder life
  const weight = Math.sin(character.idlePhase * 0.55) * 0.035;
  const shoulderLife = Math.sin(character.idlePhase * 0.8) * 0.02;

  // Emote choreography
  if (!character.emote.done) {
    const stepped = stepEmote(character.emote, dt);
    character.emote = stepped.state;
    applyEmoteEvents(character, stepped.events, now);
  }

  // Stroke warmth decay
  if (character.strokeCooldown > 0) character.strokeCooldown -= dt;
  else character.strokeWarmth = Math.max(0, character.strokeWarmth - dt * 0.22);

  character.hop = stepSpring1D(character.hop, dt);
  const hopScale = character.lowG ? 1.55 : 1;
  const hopY = Math.max(0, character.hop.pos) * hopScale;

  // Lean upper body toward firefly
  if (character.fireflyTrack) {
    const fx = character.fireflyTrack.x - character.group.position.x;
    const fy = character.fireflyTrack.y - 1.35;
    joints.head = addJoint(joints.head, { y: THREE.MathUtils.clamp(fx * 0.55, -0.45, 0.45), x: THREE.MathUtils.clamp(-fy * 0.25, -0.3, 0.3) });
    joints.neck = addJoint(joints.neck, { y: THREE.MathUtils.clamp(fx * 0.3, -0.3, 0.3), x: THREE.MathUtils.clamp(-fy * 0.12, -0.2, 0.2) });
    joints.chest = addJoint(joints.chest, { y: THREE.MathUtils.clamp(fx * 0.12, -0.15, 0.15), x: THREE.MathUtils.clamp(-fy * 0.06, -0.1, 0.1) });
  }

  joints.chest = addJoint(joints.chest, { x: breath * 2, y: shoulderLife });
  joints.spine = addJoint(joints.spine, { y: sway, x: breath + hopY * 0.4 });
  joints.pelvis = addJoint(joints.pelvis, { y: sway * 0.35 + weight, z: weight * 0.4, x: -hopY * 0.35 });
  joints.l_shoulder = addJoint(joints.l_shoulder, { z: shoulderLife * 0.5 + hopY * 0.15 });
  joints.r_shoulder = addJoint(joints.r_shoulder, { z: -shoulderLife * 0.5 - hopY * 0.15 });

  // Occasional micro head tilts
  if (now > character.microTiltUntil && Math.random() < dt * 0.15) {
    character.microTiltUntil = now + 1.8 + Math.random() * 2.5;
    character.microTiltDir = (Math.random() - 0.5) * 0.2;
  }
  if (now < character.microTiltUntil) {
    const fade = Math.min(1, (character.microTiltUntil - now) / 0.5);
    joints.head = addJoint(joints.head, { z: character.microTiltDir * fade, y: character.microTiltDir * 0.4 * fade });
  }

  // Distinct living idle quirks per personality
  applyIdleQuirk(character, joints, now, dt);

  character.handLiftL = stepSpring1D(character.handLiftL, dt);
  character.handLiftR = stepSpring1D(character.handLiftR, dt);
  character.shoulderGlance = stepSpring1D(character.shoulderGlance, dt);
  if (Math.abs(character.handLiftL.pos) > 0.001) {
    joints.l_upperArm = addJoint(joints.l_upperArm, { x: -character.handLiftL.pos * 0.55, z: character.handLiftL.pos * 0.2 });
    joints.l_lowerArm = addJoint(joints.l_lowerArm, { x: -character.handLiftL.pos * 0.35 });
  }
  if (Math.abs(character.handLiftR.pos) > 0.001) {
    joints.r_upperArm = addJoint(joints.r_upperArm, { x: -character.handLiftR.pos * 0.55, z: -character.handLiftR.pos * 0.2 });
    joints.r_lowerArm = addJoint(joints.r_lowerArm, { x: -character.handLiftR.pos * 0.35 });
  }
  if (Math.abs(character.shoulderGlance.pos) > 0.001) {
    joints.head = addJoint(joints.head, { y: character.shoulderGlance.pos * 0.55 });
    joints.neck = addJoint(joints.neck, { y: character.shoulderGlance.pos * 0.35 });
  }

  // Wind → spring bones + soft lean
  character.wind = stepWind(character.wind, dt);
  const wf = windForce(character.wind);
  applySpringWind(character, wf);
  joints.spine = addJoint(joints.spine, { y: wf.x * 0.04, z: wf.z * 0.03 });
  joints.head = addJoint(joints.head, { y: wf.x * 0.03 });

  character.pull = stepPull(character.pull, dt);
  const lean = leanFromPull(character.pull);
  joints.spine = addJoint(joints.spine, { x: lean.pitch * 0.55, y: lean.yaw * 0.65, z: lean.roll * 0.35 });
  joints.chest = addJoint(joints.chest, { x: lean.pitch * 0.3, y: lean.yaw * 0.35 });
  joints.neck = addJoint(joints.neck, { x: lean.pitch * 0.2, y: lean.yaw * 0.45 });
  joints.head = addJoint(joints.head, { x: lean.pitch * 0.15, y: lean.yaw * 0.3 });

  // Limb-specific pull offsets
  applyLimbOffsets(joints, character);

  character.recoil = stepSpring1D(character.recoil, dt);
  character.headTilt = stepSpring1D(character.headTilt, dt);
  joints.spine = addJoint(joints.spine, { x: character.recoil.pos * 0.12, y: character.recoil.pos * 0.04 });
  joints.head = addJoint(joints.head, {
    x: -character.recoil.pos * 0.06 + character.headTilt.pos * 0.15,
    y: character.headTilt.pos * 0.35,
  });

  const params = faceParamsFromWeights(character.expression.weights);
  if ((params.handRaise ?? 0) > 0.05) {
    joints.l_upperArm = addJoint(joints.l_upperArm, {
      x: -0.7 * params.handRaise,
      z: 0.45 * params.handRaise,
      y: 0.25 * params.handRaise,
    });
    joints.l_lowerArm = addJoint(joints.l_lowerArm, { x: -0.8 * params.handRaise });
  }

  // Fine-tune sliders
  const ftJoints = fineTuneToJoints(character.fineTune ?? createFineTune());
  for (const [k, v] of Object.entries(ftJoints)) {
    joints[k] = addJoint(joints[k], v);
  }
  // Continuous stroke lean + smile boost via expression weights already handled
  if (character.strokeWarmth > 0.05) {
    joints.head = addJoint(joints.head, { x: -character.strokeWarmth * 0.08, y: character.headTilt.pos * 0.1 });
  }

  applyHumanoidPose(character, joints);
  applyFineTuneExpressions(character);

  // Smooth Solo/Trio stage layout
  if (character._stageTarget) {
    const st = character._stageTarget;
    const damp = 1 - Math.exp(-6 * dt);
    character.stagePos.x += (st.x - character.stagePos.x) * damp;
    character.stagePos.z += (st.z - character.stagePos.z) * damp;
    character.stageYaw += (st.yaw - character.stageYaw) * damp;
    character.stageScale += (st.scale - character.stageScale) * damp;
  }

  const floatY = character.lowG ? 0.04 + Math.sin(t * 1.1) * 0.03 : 0;
  character.group.position.x = character.stagePos.x + character.worldOffset.x;
  character.group.position.z = character.stagePos.z + character.worldOffset.z;
  character.group.position.y = bounce + hopY + floatY;
  character.group.scale.setScalar(character.stageScale);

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
  character.group.rotation.y = character.stageYaw + character.facing;

  // Live blush emissive boost from tactile reactions
  if (character.blushBoost > 0.01) {
    applyLookdev(character.vrm, character.id, character.outfit, {
      blush: (character.outfit.blush ?? 0.2) + character.blushBoost * 0.5,
      hairSheen: character.outfit.hairSheen,
      fabricShimmer: character.outfit.fabricShimmer,
      eyeSparkle: character.outfit.eyeSparkle,
    });
  }

  updateAccessoryMotion(vrm, dt, character.time);
  vrm.update(dt);
}

function applyLimbOffsets(joints, character) {
  const pull = character.pull;
  if (!pull.limb && !Object.keys(character.limbOffsets).length) return;

  const dx = pull.current.x - pull.origin.x;
  const dy = pull.current.y - pull.origin.y;
  const dz = pull.current.z - pull.origin.z;

  if (pull.limb === 'head' || pull.limb === 'hair' || pull.limb === 'face') {
    joints.head = addJoint(joints.head, { x: -dy * 1.2, y: dx * 1.4, z: dz * 0.4 });
    joints.neck = addJoint(joints.neck, { x: -dy * 0.6, y: dx * 0.7 });
  } else if (pull.limb === 'hand' || pull.limb === 'arm' || pull.limb === 'shoulder') {
    const side = pull.limbSide === 'right' ? 'r' : 'l';
    joints[`${side}_upperArm`] = addJoint(joints[`${side}_upperArm`], {
      x: -dy * 1.6 - 0.2,
      z: (side === 'l' ? 1 : -1) * (0.4 + dx * 1.2),
      y: dx * 0.5,
    });
    joints[`${side}_lowerArm`] = addJoint(joints[`${side}_lowerArm`], { x: -dy * 0.8 });
    joints[`${side}_hand`] = addJoint(joints[`${side}_hand`], { x: dx * 0.3, y: dy * 0.2 });
  }

  // Persist held sculpt offsets — key by limb+side so L/R hands don't overwrite
  if (pull.holdPose && !pull.grabPoint && pull.limb) {
    const key = `${pull.limb}_${pull.limbSide || 'mid'}`;
    character.limbOffsets[key] = { dx, dy, dz, side: pull.limbSide, limb: pull.limb };
  }
  for (const [key, off] of Object.entries(character.limbOffsets)) {
    const limb = off.limb || key.split('_')[0];
    if (pull.grabPoint && pull.limb === limb && (pull.limbSide || 'mid') === (off.side || 'mid')) {
      continue;
    }
    if (limb === 'head' || limb === 'hair' || limb === 'face') {
      joints.head = addJoint(joints.head, { x: -off.dy * 1.2, y: off.dx * 1.4 });
    } else {
      const side = off.side === 'right' ? 'r' : 'l';
      joints[`${side}_upperArm`] = addJoint(joints[`${side}_upperArm`], {
        x: -off.dy * 1.6,
        z: (side === 'l' ? 1 : -1) * (0.4 + off.dx * 1.2),
      });
    }
  }
}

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

  if ((weights.dizzy ?? 0) > 0.2) {
    const w = Math.sin(character.time * 8) * 0.5 + 0.5;
    target.lookLeft = w * weights.dizzy;
    target.lookRight = (1 - w) * weights.dizzy;
  }

  // Headpat: soft closed-eye smile
  if ((weights.happy ?? 0) > 0.6 && character.blushBoost > 0.2) {
    target.blink = Math.max(target.blink, 0.35 * character.blushBoost);
  }

  if (character.id === 'clara') {
    target.happy = Math.max(target.happy, 0.12);
    target.relaxed = Math.max(target.relaxed, 0.3);
  } else if (character.id === 'lyra') {
    target.relaxed = Math.max(target.relaxed, 0.28);
  }

  for (const [name, value] of Object.entries(target)) {
    const cur = character._exprWeights[name] ?? 0;
    const next = cur + (Math.min(1, value) - cur) * Math.min(1, 10 * (1 / 60));
    character._exprWeights[name] = next;
    try {
      mgr.setValue(name, next);
    } catch {
      /* missing preset */
    }
  }
}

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
 * Personality-layered idle quirks (smooth with breath / blink / gaze).
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {import('../core/poses.js').PoseJoints} joints
 * @param {number} now
 * @param {number} dt
 */
function applyIdleQuirk(character, joints, now, dt) {
  const quirk = character.personality?.idle?.quirk || character.id;
  if (now > character.quirkUntil && Math.random() < dt * 0.12) {
    character.quirkUntil = now + 2.2 + Math.random() * 2.8;
    character.quirkKind =
      quirk === 'clara'
        ? Math.random() > 0.45
          ? 'tilt-smile'
          : 'weight'
        : quirk === 'sera'
          ? Math.random() > 0.5
            ? 'chin'
            : 'gaze'
          : Math.random() > 0.4
            ? 'glance'
            : 'sway';
  }
  if (now >= character.quirkUntil) return;
  const life = Math.min(1, (character.quirkUntil - now) / 0.55);
  const fade = Math.sin(Math.min(1, 1 - (character.quirkUntil - now - 0.4) / 1.6) * Math.PI) * life;
  const kind = character.quirkKind;
  if (quirk === 'clara' || kind === 'tilt-smile' || kind === 'weight') {
    if (kind === 'tilt-smile') {
      joints.head = addJoint(joints.head, { z: 0.12 * fade, y: 0.08 * fade });
      joints.neck = addJoint(joints.neck, { z: 0.05 * fade });
      if (fade > 0.55) {
        character.expression = triggerExpression(character.expression, 'happy', now, 0.7);
      }
    } else {
      joints.pelvis = addJoint(joints.pelvis, { y: 0.05 * fade, z: 0.04 * fade });
      joints.spine = addJoint(joints.spine, { y: 0.03 * fade });
    }
  } else if (quirk === 'sera' || kind === 'chin' || kind === 'gaze') {
    if (kind === 'chin') {
      joints.head = addJoint(joints.head, { x: -0.08 * fade, y: -0.05 * fade });
      joints.neck = addJoint(joints.neck, { x: -0.04 * fade });
      joints.chest = addJoint(joints.chest, { x: 0.03 * fade });
    } else {
      const sweep = Math.sin(character.idlePhase * 0.7) * 0.12 * fade;
      joints.head = addJoint(joints.head, { y: sweep });
      joints.neck = addJoint(joints.neck, { y: sweep * 0.6 });
    }
  } else {
    if (kind === 'glance') {
      joints.head = addJoint(joints.head, { y: 0.22 * fade, x: 0.06 * fade });
      joints.neck = addJoint(joints.neck, { y: 0.12 * fade });
      character.blushBoost = Math.min(1, character.blushBoost + dt * 0.35 * fade);
      if (fade > 0.5) {
        character.expression = triggerExpression(character.expression, 'flustered', now, 0.8);
      }
    } else {
      joints.spine = addJoint(joints.spine, { y: Math.sin(character.idlePhase * 0.9) * 0.04 * fade });
      joints.pelvis = addJoint(joints.pelvis, { y: Math.sin(character.idlePhase * 0.7) * 0.03 * fade });
    }
    // Dreamy blink rhythm — slightly longer closed window
    if (character.blinkTimer > 0.2 && character.blinkTimer < 0.35 && Math.random() < dt * 2) {
      character.blinkTimer = 0.18;
    }
  }
}

/**
 * Zone-aware tactile poke / pat / tickle.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {string} zone
 * @param {number} now
 * @param {THREE.Vector3} [hitPoint]
 * @param {{ side?: 'left'|'right' }} [opts]
 */
export function pokeCharacter(character, zone, now, hitPoint = null, opts = {}) {
  let z = zone;
  if (hitPoint) {
    z = refineZone(zone, hitPoint, character.group);
  }

  let side = opts.side;
  if (!side && hitPoint) {
    const local = hitPoint.clone();
    character.group.worldToLocal(local);
    side = local.x >= 0 ? 'right' : 'left';
  }
  side = side === 'right' ? 'right' : 'left';

  const expr = expressionForPoke(z, character.id);
  character.expression = triggerExpression(character.expression, expr, now, 1.8);
  const strength = character.personality.poke.recoil;

  if (z === 'hair' || z === 'head') {
    // Headpat — happy closed-eye smile, tilt toward pointer, blush, hair sway
    character.expression = triggerExpression(character.expression, 'happy', now, 2.0);
    character.headTilt = impulse1D(character.headTilt, 1.6 * (Math.random() > 0.5 ? 1 : -1));
    character.blushBoost = Math.min(1, character.blushBoost + 0.55);
    character.recoil = impulse1D(character.recoil, 0.6 * strength);
    // Juicy elastic micro-bounce — hair / skirt springs + posture
    character.hop = impulse1D(character.hop, 0.28);
    character.wind = triggerWindGust(character.wind, 0.32);
  } else if (z === 'face' || z === 'cheek') {
    // Cheek poke — surprised / pout + blush + recoil
    const faceExpr = character.id === 'sera' ? 'skeptical' : Math.random() > 0.45 ? 'surprised' : 'pout';
    character.expression = triggerExpression(character.expression, faceExpr, now, 1.5);
    character.blushBoost = Math.min(1, character.blushBoost + 0.4);
    character.recoil = impulse1D(character.recoil, 2.2 * strength);
    character.headTilt = impulse1D(character.headTilt, -1.2);
    character.hop = impulse1D(character.hop, 0.22);
    character.wind = triggerWindGust(character.wind, 0.26);
  } else if (z === 'shoulder') {
    // Shoulder tap — glance toward that side with curious/surprised micro-expression
    const glance = side === 'right' ? -1.4 : 1.4;
    character.shoulderGlance = impulse1D(character.shoulderGlance, glance);
    character.headTilt = impulse1D(character.headTilt, glance * 0.35);
    const shoulderExpr =
      character.id === 'sera' ? 'amused' : character.id === 'lyra' ? 'surprised' : 'happy';
    character.expression = triggerExpression(character.expression, shoulderExpr, now, 1.3);
    character.blushBoost = Math.min(1, character.blushBoost + 0.2);
    character.recoil = impulse1D(character.recoil, 1.2 * strength * (side === 'right' ? 1 : -1));
  } else if (z === 'hand' || z === 'arm') {
    // Hand tug — lift/sway that hand with a pleased reaction
    const lift = side === 'right' ? character.handLiftR : character.handLiftL;
    if (side === 'right') character.handLiftR = impulse1D(lift, 1.8);
    else character.handLiftL = impulse1D(lift, 1.8);
    const handExpr = character.id === 'sera' ? 'amused' : character.id === 'lyra' ? 'flustered' : 'happy';
    character.expression = triggerExpression(character.expression, handExpr, now, 1.4);
    character.blushBoost = Math.min(1, character.blushBoost + 0.28);
    character.recoil = impulse1D(character.recoil, 1.0 * strength);
  } else if (z === 'torso' || z === 'waist' || z === 'skirt') {
    // Playful flinch / giggle twist
    character.expression = triggerExpression(
      character.expression,
      character.id === 'sera' ? 'skeptical' : 'amused',
      now,
      1.4,
    );
    character.recoil = impulse1D(character.recoil, 3.2 * strength * (Math.random() > 0.5 ? 1 : -1));
    character.blushBoost = Math.min(1, character.blushBoost + 0.25);
  } else {
    character.recoil = impulse1D(character.recoil, 2.8 * strength);
  }

  character.mood = applyMoodEvent(character.mood, character.id, 'poke', now);

  // Nudge spring bones
  const chest = character.vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Chest);
  if (chest) {
    chest.rotation.x += 0.05 * strength * (Math.random() > 0.5 ? 1 : -1);
    chest.rotation.y += 0.03 * strength * (Math.random() > 0.5 ? 1 : -1);
  }
  const head = character.vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Head);
  if (head && (z === 'hair' || z === 'head' || z === 'face')) {
    head.rotation.z += 0.04 * (Math.random() > 0.5 ? 1 : -1);
  }

  return expr;
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {THREE.Vector3} worldPoint
 * @param {number} now
 * @param {string} [zone]
 * @param {'left'|'right'} [side]
 */
export function startPullCharacter(character, worldPoint, now, zone = 'arm', side = 'left') {
  character.pull = beginPull(character.pull, worldPoint, zone);
  character.pull.limbSide = side;
  let expr = character.id === 'sera' ? 'skeptical' : character.id === 'lyra' ? 'flustered' : 'surprised';
  if (zone === 'face' || zone === 'cheek') {
    expr = character.id === 'sera' ? 'pout' : 'flustered';
    character.blushBoost = Math.min(1, character.blushBoost + 0.35);
  }
  character.expression = triggerExpression(character.expression, expr, now, 0.8);
  character.mood = applyMoodEvent(character.mood, character.id, 'pull', now);
}

export function movePullCharacter(character, worldPoint) {
  character.pull = updatePullTarget(character.pull, worldPoint);
}

export function endPullCharacter(character, now) {
  character.pull = endPull(character.pull);
  character.mood = applyMoodEvent(character.mood, character.id, 'pull', now);
  // Limb release — elastic micro-bounce so spring bones settle with life
  character.hop = impulse1D(character.hop, 0.2);
  character.wind = triggerWindGust(character.wind, 0.3);
}

/**
 * Aim head / eyes toward a world-space point (Move-mode gaze gizmo).
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {THREE.Vector3} worldPoint
 */
export function aimCharacterGaze(character, worldPoint) {
  if (!character?.lookTarget || !worldPoint) return;
  // Match existing lookAt convention: store world-space aim on the look target
  const head = character.vrm?.humanoid?.getNormalizedBoneNode(VRMHumanBoneName.Head);
  const headWp = new THREE.Vector3(0, 1.45, 0);
  if (head) head.getWorldPosition(headWp);
  const aim = worldPoint.clone();
  aim.x = headWp.x + Math.max(-0.7, Math.min(0.7, aim.x - headWp.x));
  aim.y = headWp.y + Math.max(-0.45, Math.min(0.45, aim.y - headWp.y));
  aim.z = headWp.z + Math.max(0.35, Math.min(1.4, Math.abs(aim.z - headWp.z) || 0.9));
  character.lookTarget.position.lerp(aim, 0.6);
  character.gazeHoldUntil = (character.time ?? performance.now() / 1000) + 2.5;

  const dx = character.lookTarget.position.x - headWp.x;
  const dy = character.lookTarget.position.y - headWp.y;
  character.fineTune = validateFineTune({
    ...character.fineTune,
    headTurn: Math.max(-1, Math.min(1, dx * 1.6)),
    headTilt: Math.max(-1, Math.min(1, -dy * 1.25)),
  });
}

/**
 * Snapshot Move-mode limb offsets + fine-tune + expression for Saved Poses.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {string} [poseId]
 */
export function snapshotCharacterPose(character, poseId = 'relaxed') {
  return {
    characterId: character.id,
    limbOffsets: { ...(character.limbOffsets ?? {}) },
    fineTune: validateFineTune(character.fineTune),
    expression: character.expression?.current ?? 'neutral',
    pose: poseId,
  };
}

/**
 * Restore a saved custom pose onto a character.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {{ limbOffsets?: object, fineTune?: object, expression?: string, pose?: string }} saved
 * @param {number} now
 */
export function applyCharacterSavedPose(character, saved, now = performance.now() / 1000) {
  if (!saved) return;
  character.limbOffsets = saved.limbOffsets ? { ...saved.limbOffsets } : {};
  character.fineTune = validateFineTune(saved.fineTune);
  if (saved.pose) setCharacterPose(character, saved.pose, now);
  if (saved.expression) setCharacterExpression(character, saved.expression, now);
}

export function setCharacterPose(character, poseId, now) {
  character.poseBlend = requestPose(character.poseBlend, poseId);
  const event = poseId === 'twirl' ? 'twirl' : 'pose';
  character.mood = applyMoodEvent(character.mood, character.id, event, now);
  if (poseId === 'twirl') {
    character.expression = triggerExpression(character.expression, 'happy', now, 1.5);
  } else if (poseId === 'shy' || poseId === 'curtsy') {
    character.expression = triggerExpression(character.expression, 'flustered', now, 1.2);
  } else if (poseId === 'confident' || poseId === 'showcase' || poseId === 'wave') {
    character.expression = triggerExpression(
      character.expression,
      character.id === 'sera' ? 'amused' : 'happy',
      now,
      1.2,
    );
  } else if (poseId === 'stretch') {
    character.expression = triggerExpression(character.expression, 'relaxed', now, 1.0);
  } else if (poseId === 'cozy' || poseId === 'peace') {
    character.expression = triggerExpression(character.expression, 'happy', now, 1.2);
  } else if (poseId === 'hands-behind') {
    character.expression = triggerExpression(
      character.expression,
      character.id === 'sera' ? 'amused' : 'relaxed',
      now,
      1.1,
    );
  } else if (poseId === 'starlight-reach') {
    character.expression = triggerExpression(character.expression, 'happy', now, 1.3);
  }
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {string} expressionId
 * @param {number} now
 */
export function setCharacterExpression(character, expressionId, now) {
  character.expression = triggerExpression(character.expression, expressionId, now, 4.5);
  if (expressionId === 'flustered') {
    character.blushBoost = Math.min(1, character.blushBoost + 0.6);
  }
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {number} strength 0–1
 */
export function setCharacterWind(character, strength) {
  character.wind = setWindStrength(character.wind, strength);
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {number} [impulse]
 */
export function gustCharacter(character, impulse = 1) {
  character.wind = triggerWindGust(character.wind, impulse);
  // Nudge spring bones immediately
  applySpringWind(character, windForce(character.wind));
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 */
/**
 * Reset VRM spring bones so teleports/stage snaps don't explode hair/skirts.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 */
export function resetSpringBones(character) {
  const mgr = character?.vrm?.springBoneManager;
  if (!mgr) return;
  try {
    if (typeof mgr.reset === 'function') mgr.reset();
    else if (typeof mgr.setInitState === 'function') mgr.setInitState();
  } catch {
    /* spring API variance */
  }
}

export function resetCharacterPose(character) {
  character.limbOffsets = {};
  character.pull = {
    ...character.pull,
    current: { ...character.pull.origin },
    velocity: { x: 0, y: 0, z: 0 },
    grabPoint: null,
    limb: null,
  };
  character.poseBlend = requestPose(character.poseBlend, 'relaxed', 0.4);
  character.facing = 0;
  character.spinVel = 0;
  character.worldOffset = { x: 0, z: 0 };
  resetSpringBones(character);
}

/**
 * Mirror left/right limb sculpt offsets.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 */
export function mirrorCharacterPose(character) {
  const next = {};
  for (const [limb, off] of Object.entries(character.limbOffsets)) {
    const mirrored = { ...off, dx: -off.dx, side: off.side === 'right' ? 'left' : off.side === 'left' ? 'right' : off.side };
    let key = limb;
    if (limb.startsWith('l_') || limb === 'hand' || limb === 'arm' || limb === 'shoulder') {
      // keep generic limb keys; side flip handles arms
    }
    next[key] = mirrored;
  }
  character.limbOffsets = next;
  if (character.pull.limbSide) {
    character.pull.limbSide = character.pull.limbSide === 'right' ? 'left' : 'right';
  }
  character.pull = {
    ...character.pull,
    current: {
      x: character.pull.origin.x - (character.pull.current.x - character.pull.origin.x),
      y: character.pull.current.y,
      z: character.pull.current.z,
    },
  };
}

/**
 * Apply wind force into VRM spring bone fields when available.
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {{ x: number, y: number, z: number, magnitude: number }} wf
 */
function applySpringWind(character, wf) {
  const mgr = character.vrm.springBoneManager;
  if (!mgr) return;
  try {
    const gy = character.lowG ? -0.18 : -1;
    const gravity = new THREE.Vector3(wf.x * 0.35, gy + wf.y * 0.2, wf.z * 0.35);
    if (typeof mgr.setGravity === 'function') {
      mgr.setGravity(gravity);
    } else if (mgr.gravityDir && mgr.gravityPower != null) {
      mgr.gravityDir.copy(gravity).normalize();
      mgr.gravityPower = character.lowG ? 0.25 + wf.magnitude : 1 + wf.magnitude * 1.8;
    } else if (mgr.joints) {
      for (const joint of mgr.joints) {
        if (joint.gravityDir) {
          joint.gravityDir.set(wf.x * 0.4, gy, wf.z * 0.4).normalize();
        }
        if (joint.gravityPower != null) {
          joint.gravityPower = character.lowG ? 0.2 + wf.magnitude * 0.4 : 0.8 + wf.magnitude * 2.2;
        }
      }
    }
  } catch {
    /* spring API variance */
  }
}

function applyLowGGravity(character) {
  const mgr = character.vrm.springBoneManager;
  if (!mgr) return;
  try {
    const gy = character.lowG ? -0.15 : -1;
    const power = character.lowG ? 0.22 : 1;
    if (typeof mgr.setGravity === 'function') {
      mgr.setGravity(new THREE.Vector3(0, gy, 0));
    } else if (mgr.joints) {
      for (const joint of mgr.joints) {
        if (joint.gravityDir) joint.gravityDir.set(0, gy, 0).normalize();
        if (joint.gravityPower != null) joint.gravityPower = power;
      }
    } else if (mgr.gravityDir) {
      mgr.gravityDir.set(0, gy, 0);
      if (mgr.gravityPower != null) mgr.gravityPower = power;
    }
  } catch {
    /* ignore */
  }
}

/**
 * @param {ReturnType<typeof createCharacterFromVRM>} character
 * @param {import('../core/emotes.js').EmoteKeyframe[]} events
 * @param {number} now
 */
function applyEmoteEvents(character, events, now) {
  for (const ev of events) {
    if (ev.pose) character.poseBlend = requestPose(character.poseBlend, ev.pose, 0.45);
    if (ev.expression) {
      character.expression = triggerExpression(character.expression, ev.expression, now, 1.4);
    }
    if (ev.spinVel) character.spinVel += ev.spinVel;
    if (ev.blush) character.blushBoost = Math.min(1, character.blushBoost + ev.blush);
    if (ev.windGust) character.wind = triggerWindGust(character.wind, ev.windGust);
    if (ev.hop) character.hop = impulse1D(character.hop, ev.hop);
    if (ev.sparkle) character._emoteSparkle = true;
  }
}

function applyFineTuneExpressions(character) {
  const mgr = character.vrm.expressionManager;
  if (!mgr) return;
  const ft = character.fineTune;
  if (!ft) return;
  try {
    if (ft.smile > 0.01) {
      const cur = mgr.getValue?.('happy') ?? 0;
      mgr.setValue('happy', Math.min(1, Math.max(cur, ft.smile)));
    }
    if (ft.wink > 0.01) {
      mgr.setValue('blinkLeft', Math.max(mgr.getValue?.('blinkLeft') ?? 0, ft.wink));
      const cur = mgr.getValue?.('happy') ?? 0;
      mgr.setValue('happy', Math.min(1, Math.max(cur, ft.wink * 0.55)));
    }
  } catch {
    /* expression API variance */
  }
}

export function createCharacter() {
  throw new Error('Use createCharacterFromVRM with a loaded VRM');
}

export { LOOKDEV, LIMB_BONES };
