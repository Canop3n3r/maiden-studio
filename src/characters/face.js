import * as THREE from 'three';
import { createSkinMaterial } from './materials.js';

/**
 * Expressive layered face locked to look-dev sheets.
 * Clara: freckles + warm smile · Sera: winged liner · Lyra: heavy blush.
 * @param {import('../core/personalities.js').Personality} personality
 */
export function createFace(personality) {
  const group = new THREE.Group();
  group.name = 'face';
  group.renderOrder = 2;
  const extras = personality.faceExtras ?? {};
  const headScale = personality.proportions.head ?? 1;

  const skinMat = createSkinMaterial(personality.skin);
  const head = new THREE.Mesh(createHeadGeometry(), skinMat);
  head.name = 'headMesh';
  head.castShadow = true;
  head.scale.setScalar(headScale);
  head.renderOrder = 2;
  group.add(head);

  // Soft ear buds
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), skinMat);
    ear.position.set(side * 0.118 * headScale, 0.01, 0.01);
    ear.scale.set(0.55, 0.85, 0.7);
    group.add(ear);
  }

  const eyes = createEyes(personality);
  eyes.group.scale.setScalar(headScale);
  eyes.group.renderOrder = 3;
  group.add(eyes.group);

  const brows = createBrows(personality);
  brows.group.scale.setScalar(headScale);
  group.add(brows.group);

  const lips = createLips(personality, extras.smileTeeth);
  lips.mesh.scale.multiplyScalar(headScale);
  group.add(lips.mesh);

  const blush = createBlush(personality, extras.heavyBlush);
  group.add(blush.left, blush.right);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), skinMat.clone());
  nose.position.set(0, 0.008, 0.108 * headScale);
  nose.scale.set(0.9, 0.7, 1.15);
  group.add(nose);

  let freckles = null;
  if (extras.freckles) {
    freckles = createFreckles(personality);
    group.add(freckles);
  }

  return {
    group,
    skinMat,
    eyes,
    brows,
    lips,
    blush,
    freckles,
    applyExpression(params, gaze = { x: 0, y: 0 }) {
      eyes.group.position.x = gaze.x * 0.01;
      eyes.group.position.y = 0.038 + gaze.y * 0.007;

      // Iris stays centered in each eye; only subtle local gaze shift
      eyes.leftIris.position.x = gaze.x * 0.006;
      eyes.rightIris.position.x = gaze.x * 0.006;
      eyes.leftIris.position.y = gaze.y * 0.005;
      eyes.rightIris.position.y = gaze.y * 0.005;

      const widen = 1 + (params.eyeWiden ?? 0) * 0.28 - (params.eyeSquint ?? 0) * 0.22;
      const lidY = Math.max(0.12, 1.0 - (params.eyeSquint ?? 0) * 0.65) * (params.blink ?? 1);
      eyes.leftLid.scale.y = lidY;
      eyes.rightLid.scale.y = lidY;
      eyes.leftSclera.scale.y = 0.88 * widen;
      eyes.rightSclera.scale.y = 0.88 * widen;

      brows.left.rotation.z = 0.2 + (params.browRaise ?? 0) * 0.32 - (params.browFurrow ?? 0) * 0.45;
      brows.right.rotation.z = -0.2 - (params.browRaise ?? 0) * 0.32 + (params.browFurrow ?? 0) * 0.45;
      brows.left.position.y = 0.082 + (params.browRaise ?? 0) * 0.016 - (params.browFurrow ?? 0) * 0.01;
      brows.right.position.y = brows.left.position.y;

      // Sera default: slight skeptical outer brow lift asymmetry when neutral-skeptical
      if (personality.id === 'sera') {
        brows.right.position.y += 0.004;
        brows.right.rotation.z -= 0.06;
      }

      // Clara rests with a warm soft smile
      const baseSmile = personality.id === 'clara' ? 0.35 : personality.id === 'sera' ? 0.08 : 0.18;
      const smile = Math.max(baseSmile, params.smile ?? 0);
      lips.mesh.scale.x = headScale * (1 + smile * 0.18);
      lips.mesh.scale.y = headScale * (0.95 + smile * 0.2);
      lips.mesh.position.y = -0.048 - smile * 0.004;
      if (lips.teeth) {
        lips.teeth.visible = smile > 0.3;
        lips.teeth.material.opacity = Math.min(1, Math.max(0, (smile - 0.15) * 1.5));
      }

      const blushAmt = (params.blush ?? 0) + (extras.heavyBlush ? 0.35 : 0.08);
      blush.left.material.opacity = Math.min(0.75, 0.1 + blushAmt * 0.55);
      blush.right.material.opacity = blush.left.material.opacity;
      const bScale = (0.95 + blushAmt * 0.4) * headScale;
      blush.left.scale.setScalar(bScale);
      blush.right.scale.setScalar(bScale);
    },
  };
}

function createHeadGeometry() {
  const pts = [
    new THREE.Vector2(0.0, 0.155),
    new THREE.Vector2(0.055, 0.15),
    new THREE.Vector2(0.095, 0.125),
    new THREE.Vector2(0.118, 0.08),
    new THREE.Vector2(0.126, 0.02),
    new THREE.Vector2(0.122, -0.035),
    new THREE.Vector2(0.105, -0.08),
    new THREE.Vector2(0.07, -0.115),
    new THREE.Vector2(0.03, -0.132),
    new THREE.Vector2(0.0, -0.136),
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.computeVertexNormals();
  return geo;
}

function createEyes(personality) {
  const group = new THREE.Group();
  group.position.set(0, 0.038, 0.092);

  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: personality.eyes.sclera,
    roughness: 0.22,
    metalness: 0,
  });
  const irisMat = new THREE.MeshPhysicalMaterial({
    color: personality.eyes.iris,
    roughness: 0.3,
    metalness: 0.04,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
  });
  const irisInnerMat = new THREE.MeshPhysicalMaterial({
    color: personality.eyes.irisInner ?? personality.eyes.iris,
    roughness: 0.25,
    emissive: new THREE.Color(personality.eyes.irisInner ?? personality.eyes.iris),
    emissiveIntensity: 0.08,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#120e10' });
  const highlightMat = new THREE.MeshBasicMaterial({ color: personality.eyes.highlight });
  const lidMat = createSkinMaterial(personality.skin);
  const lashMat = new THREE.MeshBasicMaterial({ color: '#1a1214' });
  const linerMat = new THREE.MeshBasicMaterial({
    color: personality.eyes.liner ?? '#1a1214',
  });

  function eye(side) {
    const g = new THREE.Group();
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.03, 18, 14), scleraMat);
    sclera.scale.set(1.15, 0.88, 0.72);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 14), irisMat);
    iris.position.z = 0.02;
    iris.scale.set(1.05, 1.05, 0.55);

    const irisInner = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), irisInnerMat);
    irisInner.position.z = 0.026;
    irisInner.scale.set(1, 1, 0.5);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 8), pupilMat);
    pupil.position.z = 0.03;

    const highlight = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 8), highlightMat);
    highlight.position.set(side * -0.005 + 0.006, 0.007, 0.034);
    const highlight2 = new THREE.Mesh(new THREE.SphereGeometry(0.003, 8, 8), highlightMat);
    highlight2.position.set(side * -0.004 - 0.004, -0.002, 0.033);

    // Upper lid
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
      lidMat,
    );
    lid.rotation.x = Math.PI;
    lid.position.y = 0.014;
    lid.scale.set(1.12, 0.65, 0.85);

    // Lash line
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0022, 6, 20, Math.PI * 1.1), lashMat);
    lash.rotation.x = 1.1;
    lash.position.set(0, 0.006, 0.022);
    lash.scale.set(1.05, 0.7, 1);

    g.add(sclera, iris, irisInner, pupil, highlight, highlight2, lid, lash);

    // Winged liner for Sera
    if (personality.faceExtras?.wingedLiner) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.0035, 0.002), linerMat);
      wing.position.set(side * 0.028, 0.01, 0.024);
      wing.rotation.z = side * -0.45;
      wing.rotation.y = side * 0.2;
      g.add(wing);
      const wingTip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.0025, 0.002), linerMat);
      wingTip.position.set(side * 0.042, 0.014, 0.02);
      wingTip.rotation.z = side * -0.7;
      g.add(wingTip);
    }

    g.position.x = side * 0.04;
    return { group: g, sclera, iris, lid };
  }

  const left = eye(-1);
  const right = eye(1);
  group.add(left.group, right.group);

  return {
    group,
    leftSclera: left.sclera,
    rightSclera: right.sclera,
    leftIris: left.iris,
    rightIris: right.iris,
    leftLid: left.lid,
    rightLid: right.lid,
  };
}

function createBrows(personality) {
  const mat = new THREE.MeshStandardMaterial({
    color: personality.brows ?? '#3a2418',
    roughness: 0.75,
  });
  const geo = new THREE.CapsuleGeometry(0.0055, 0.042, 4, 8);
  const left = new THREE.Mesh(geo, mat);
  const right = new THREE.Mesh(geo.clone(), mat);
  left.position.set(-0.042, 0.082, 0.1);
  right.position.set(0.042, 0.082, 0.1);
  left.rotation.set(-0.35, 0, 0.2);
  right.rotation.set(-0.35, 0, -0.2);
  // Slightly sharper for Sera
  if (personality.id === 'sera') {
    left.scale.set(0.95, 1, 0.9);
    right.scale.set(0.95, 1, 0.9);
  }
  const group = new THREE.Group();
  group.add(left, right);
  return { group, left, right };
}

function createLips(personality, showTeethDefault) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: personality.skin.lip,
    roughness: 0.32,
    metalness: 0.04,
    clearcoat: 0.35,
  });
  const shape = new THREE.Shape();
  shape.moveTo(-0.03, 0);
  shape.quadraticCurveTo(-0.015, -0.011, 0, -0.007);
  shape.quadraticCurveTo(0.015, -0.011, 0.03, 0);
  shape.quadraticCurveTo(0.014, 0.01, 0, 0.007);
  shape.quadraticCurveTo(-0.014, 0.01, -0.03, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.005);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.048, 0.1);
  mesh.scale.set(1, 0.95, 0.65);

  const teethMat = new THREE.MeshStandardMaterial({
    color: '#f8f4ef',
    roughness: 0.4,
    transparent: true,
    opacity: showTeethDefault ? 0.85 : 0,
  });
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.01, 0.008), teethMat);
  teeth.position.set(0, -0.042, 0.105);
  teeth.visible = Boolean(showTeethDefault);
  mesh.add(teeth);

  return { mesh, mat, teeth };
}

function createBlush(personality, heavy) {
  const matL = new THREE.MeshBasicMaterial({
    color: personality.skin.blush,
    transparent: true,
    opacity: heavy ? 0.42 : 0.14,
    depthWrite: false,
  });
  const matR = matL.clone();
  const geo = new THREE.CircleGeometry(heavy ? 0.034 : 0.028, 18);
  const left = new THREE.Mesh(geo, matL);
  const right = new THREE.Mesh(geo, matR);
  left.position.set(-0.072, -0.012, 0.1);
  right.position.set(0.072, -0.012, 0.1);
  return { left, right };
}

function createFreckles(personality) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: personality.skin.freckle ?? '#a07050',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const spots = [
    [-0.02, 0.0, 0.112],
    [0.018, 0.002, 0.112],
    [-0.035, -0.008, 0.108],
    [0.032, -0.006, 0.108],
    [-0.01, -0.012, 0.11],
    [0.008, -0.01, 0.11],
    [-0.048, -0.002, 0.1],
    [0.045, 0.0, 0.1],
    [0.0, -0.004, 0.114],
    [-0.028, 0.008, 0.108],
    [0.025, 0.01, 0.108],
  ];
  for (const [x, y, z] of spots) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.0035 + Math.random() * 0.002, 8), mat.clone());
    d.position.set(x, y, z);
    group.add(d);
  }
  return group;
}
