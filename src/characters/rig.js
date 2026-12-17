import * as THREE from 'three';

/**
 * Modular skeletal rig with a natural relaxed bind pose (arms down, slight lean).
 * @param {{ height?: number, shoulder?: number, hip?: number }} proportions
 */
export function createRig(proportions = {}) {
  const h = proportions.height ?? 1;
  const shoulderW = (proportions.shoulder ?? 1) * 0.2;
  const hipW = (proportions.hip ?? 1) * 0.15;

  const root = new THREE.Group();
  root.name = 'rigRoot';

  const pelvis = bone('pelvis', root, [0, 0.9 * h, 0]);
  const spine = bone('spine', pelvis, [0, 0.11 * h, 0]);
  const chest = bone('chest', spine, [0, 0.15 * h, 0]);
  const neck = bone('neck', chest, [0, 0.17 * h, 0]);
  const head = bone('head', neck, [0, 0.09 * h, 0]);

  const lShoulder = bone('l_shoulder', chest, [shoulderW, 0.11 * h, 0]);
  const rShoulder = bone('r_shoulder', chest, [-shoulderW, 0.11 * h, 0]);

  // Arms hang down in bind pose
  const lUpperArm = bone('l_upperArm', lShoulder, [0.06, -0.02, 0]);
  lUpperArm.rotation.z = 0.22;
  lUpperArm.rotation.x = 0.08;
  const rUpperArm = bone('r_upperArm', rShoulder, [-0.06, -0.02, 0]);
  rUpperArm.rotation.z = -0.22;
  rUpperArm.rotation.x = 0.08;

  const lLowerArm = bone('l_lowerArm', lUpperArm, [0.01, -0.28 * h, 0]);
  lLowerArm.rotation.x = -0.12;
  const rLowerArm = bone('r_lowerArm', rUpperArm, [-0.01, -0.28 * h, 0]);
  rLowerArm.rotation.x = -0.12;

  const lHand = bone('l_hand', lLowerArm, [0, -0.24 * h, 0]);
  const rHand = bone('r_hand', rLowerArm, [0, -0.24 * h, 0]);

  const lThigh = bone('l_thigh', pelvis, [hipW * 0.55, -0.04, 0]);
  lThigh.rotation.z = 0.04;
  const rThigh = bone('r_thigh', pelvis, [-hipW * 0.55, -0.04, 0]);
  rThigh.rotation.z = -0.04;

  const lCalf = bone('l_calf', lThigh, [0, -0.38 * h, 0]);
  const rCalf = bone('r_calf', rThigh, [0, -0.38 * h, 0]);
  const lFoot = bone('l_foot', lCalf, [0, -0.36 * h, 0.02]);
  const rFoot = bone('r_foot', rCalf, [0, -0.36 * h, 0.02]);

  const hairRoot = bone('hairRoot', head, [0, 0.1, -0.01]);
  const skirtRoot = bone('skirtRoot', pelvis, [0, -0.02, 0.02]);
  const cloakRoot = bone('cloakRoot', chest, [0, 0.06, -0.06]);

  const bones = {
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    l_shoulder: lShoulder,
    r_shoulder: rShoulder,
    l_upperArm: lUpperArm,
    r_upperArm: rUpperArm,
    l_lowerArm: lLowerArm,
    r_lowerArm: rLowerArm,
    l_hand: lHand,
    r_hand: rHand,
    l_thigh: lThigh,
    r_thigh: rThigh,
    l_calf: lCalf,
    r_calf: rCalf,
    l_foot: lFoot,
    r_foot: rFoot,
    hairRoot,
    skirtRoot,
    cloakRoot,
  };

  const bind = {};
  for (const [name, b] of Object.entries(bones)) {
    if (name === 'root') continue;
    bind[name] = { x: b.rotation.x, y: b.rotation.y, z: b.rotation.z };
  }

  return { root, bones, bind, proportions: { height: h, shoulder: shoulderW, hip: hipW } };
}

function bone(name, parent, pos) {
  const b = new THREE.Object3D();
  b.name = name;
  b.position.set(pos[0], pos[1], pos[2]);
  parent.add(b);
  return b;
}

/**
 * @param {ReturnType<typeof createRig>} rig
 * @param {Record<string, { x?: number, y?: number, z?: number }>} joints
 */
export function applyPoseOffsets(rig, joints) {
  for (const [name, bind] of Object.entries(rig.bind)) {
    const j = joints[name] ?? {};
    const boneObj = rig.bones[name];
    if (!boneObj) continue;
    boneObj.rotation.set(bind.x + (j.x ?? 0), bind.y + (j.y ?? 0), bind.z + (j.z ?? 0));
  }
}
