import * as THREE from 'three';
import { makeBokehTexture, makePetalTexture, softPointsMaterial } from './particle-textures.js';

export const BACKDROPS = Object.freeze([
  {
    id: 'warm-sunset',
    name: 'Warm Sunset Loft',
    bgTop: '#6a3a3a',
    bgBottom: '#2a1818',
    fog: '#4a2a28',
    fogDensity: 0.018,
    key: '#ffd0a8',
    fill: '#c07080',
    rim: '#ffb090',
    floor: '#3a2420',
    hemiSky: '#ffe0c8',
    hemiGround: '#2a1418',
    pedestal: '#5a3830',
    ring: '#e8b878',
    exposure: 1.25,
    moteColor: '#ffd8b0',
    moteCount: 48,
  },
  {
    id: 'starlight',
    name: 'Starlight Terrace',
    bgTop: '#0a1020',
    bgBottom: '#1a2848',
    fog: '#101828',
    fogDensity: 0.02,
    key: '#d0e4ff',
    fill: '#506888',
    rim: '#a8c8ff',
    floor: '#121a28',
    hemiSky: '#c8d8f8',
    hemiGround: '#080e18',
    pedestal: '#1a2438',
    ring: '#a0b8e0',
    exposure: 1.15,
    moteColor: '#c8dcff',
    moteCount: 72,
  },
  {
    id: 'pastel-dressing',
    name: 'Soft Pastel Dressing Room',
    bgTop: '#e8d0d8',
    bgBottom: '#d0c0e0',
    fog: '#d8c8d8',
    fogDensity: 0.016,
    key: '#fff0f4',
    fill: '#d0a8c0',
    rim: '#f0d0e8',
    floor: '#c8b0c0',
    hemiSky: '#fff4f8',
    hemiGround: '#a888a0',
    pedestal: '#e0c8d0',
    ring: '#f0c0d0',
    exposure: 1.3,
    moteColor: '#fff0f8',
    moteCount: 40,
  },
  {
    id: 'portrait',
    name: 'Portrait Studio',
    bgTop: '#2a2830',
    bgBottom: '#18161c',
    fog: '#1e1c22',
    fogDensity: 0.024,
    key: '#fff4ea',
    fill: '#887868',
    rim: '#d8c8b8',
    floor: '#222028',
    hemiSky: '#f5f0ea',
    hemiGround: '#141218',
    pedestal: '#2e2c34',
    ring: '#c8b898',
    exposure: 1.22,
    moteColor: '#f0e8d8',
    moteCount: 28,
  },
  {
    id: 'sakura-courtyard',
    name: 'Sakura Courtyard',
    bgTop: '#4a2848',
    bgBottom: '#2a1830',
    fog: '#3a2040',
    fogDensity: 0.017,
    key: '#ffd8c8',
    fill: '#d090a8',
    rim: '#ffb0c8',
    floor: '#3a2838',
    hemiSky: '#ffe8f0',
    hemiGround: '#281820',
    pedestal: '#5a3848',
    ring: '#f0a8c0',
    exposure: 1.28,
    moteColor: '#ffd0e0',
    moteCount: 56,
  },
]);

function buildSunsetLoft() {
  const g = new THREE.Group();
  g.name = 'warm-sunset';
  const archMat = new THREE.MeshStandardMaterial({
    color: '#c87848',
    roughness: 0.45,
    metalness: 0.35,
    emissive: '#ff9040',
    emissiveIntensity: 0.25,
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.08, 12, 48, Math.PI), archMat);
  arch.position.set(0, 1.1, -2.2);
  arch.rotation.z = Math.PI;
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), archMat);
  pillarL.position.set(-2.35, 1.1, -2.15);
  const pillarR = pillarL.clone();
  pillarR.position.x = 2.35;
  const sill = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.08, 0.5),
    new THREE.MeshStandardMaterial({ color: '#6a4030', roughness: 0.7 }),
  );
  sill.position.set(0, 0.12, -1.8);
  g.add(arch, pillarL, pillarR, sill);
  return g;
}

function buildStarlightTerrace() {
  const g = new THREE.Group();
  g.name = 'starlight';
  // Crescent moon high in the sky (never in front of cast)
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 24, 20),
    new THREE.MeshStandardMaterial({
      color: '#e8f0ff',
      emissive: '#a0c0ff',
      emissiveIntensity: 0.6,
      roughness: 0.4,
    }),
  );
  moon.position.set(-1.85, 3.35, -4.2);
  const crescent = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#0a1020' }),
  );
  crescent.position.set(-1.55, 3.4, -4.0);

  const starGeo = new THREE.BufferGeometry();
  const starN = 80;
  const starPos = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 10;
    starPos[i * 3 + 1] = 1.8 + Math.random() * 4;
    starPos[i * 3 + 2] = -3.2 - Math.random() * 4;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    softPointsMaterial(makeBokehTexture(64), { color: '#d0e4ff', size: 0.07, opacity: 0.9 }),
  );

  // Balustrade strictly BEHIND the pedestal — every vertex at world z < -1.15
  const railGroup = new THREE.Group();
  railGroup.position.set(0, 0.48, 0);
  const railMat = new THREE.MeshStandardMaterial({
    color: '#8098c8',
    metalness: 0.55,
    roughness: 0.32,
    emissive: '#6080c0',
    emissiveIntensity: 0.28,
  });
  const railRadius = 1.85;
  const railZ = -1.35; // center of arc depth (behind pedestal edge ~0.8)
  const pts = [];
  for (let i = 0; i <= 32; i++) {
    // Sweep π…2π so the arc opens toward +Z (camera) while geometry stays at -Z
    const ang = Math.PI + (i / 32) * Math.PI;
    const x = Math.cos(ang) * railRadius;
    const z = railZ + Math.sin(ang) * railRadius; // sin(π…2π) ≤ 0 → z ≤ railZ
    pts.push(new THREE.Vector3(x, 0, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.018, 8, false), railMat);
  railGroup.add(rail);
  // Vertical balusters along the rear arc only
  for (let i = 0; i <= 10; i++) {
    const ang = Math.PI + (i / 10) * Math.PI;
    const bx = Math.cos(ang) * railRadius;
    const bz = railZ + Math.sin(ang) * railRadius;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.42, 8), railMat);
    post.position.set(bx, -0.12, bz);
    railGroup.add(post);
  }
  g.add(moon, crescent, stars, railGroup);
  return g;
}

function buildPastelDressingRoom() {
  const g = new THREE.Group();
  g.name = 'pastel-dressing';
  // Elegant oval vanity mirror well behind the pedestal
  const mirrorZ = -2.35;
  const mirrorY = 1.35;
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 48),
    new THREE.MeshStandardMaterial({
      color: '#fff8fc',
      roughness: 0.15,
      metalness: 0.35,
      emissive: '#ffe8f4',
      emissiveIntensity: 0.18,
    }),
  );
  glass.position.set(0, mirrorY, mirrorZ);
  glass.scale.set(1.0, 1.28, 1);

  const frameMat = new THREE.MeshStandardMaterial({
    color: '#e8c8d4',
    roughness: 0.4,
    metalness: 0.25,
    emissive: '#ffd0e0',
    emissiveIntensity: 0.12,
  });
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.028, 12, 64), frameMat);
  frame.position.set(0, mirrorY, mirrorZ + 0.01);
  frame.scale.set(1.0, 1.28, 1);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff8e8',
    emissive: '#ffe0a0',
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), bulbMat);
    bulb.position.set(Math.cos(a) * 0.82, mirrorY + Math.sin(a) * 0.82 * 1.28, mirrorZ + 0.04);
    g.add(bulb);
  }

  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.05, 0.28),
    new THREE.MeshStandardMaterial({ color: '#e8c8d0', roughness: 0.55 }),
  );
  shelf.position.set(0, 0.48, -1.85);
  g.add(glass, frame, shelf);
  return g;
}

function buildPortraitCyclorama() {
  const g = new THREE.Group();
  g.name = 'portrait';
  // Seamless curved cove — no hard vertical plane edges
  const cove = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({
      color: '#34323a',
      roughness: 0.94,
      metalness: 0,
      side: THREE.BackSide,
    }),
  );
  cove.position.set(0, -0.15, -0.6);
  cove.scale.set(1, 0.92, 1.05);
  g.add(cove);
  return g;
}

/** Warm twilight sakura courtyard — lanterns + drifting petals stay behind the cast. */
function buildSakuraCourtyard() {
  const g = new THREE.Group();
  g.name = 'sakura-courtyard';

  // Full 360° soft twilight dome — no hard left/right horizon seam
  const skyUniforms = {
    topColor: { value: new THREE.Color('#6a3858') },
    midColor: { value: new THREE.Color('#4a2848') },
    bottomColor: { value: new THREE.Color('#2a1830') },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(12, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 bottomColor;
        varying vec3 vWorld;
        void main() {
          float h = clamp((vWorld.y + 0.5) / 8.0, 0.0, 1.0);
          vec3 col = mix(bottomColor, midColor, smoothstep(0.0, 0.42, h));
          col = mix(col, topColor, smoothstep(0.42, 1.0, h));
          // Soft horizon haze — seamless in every azimuth
          float haze = 1.0 - smoothstep(0.8, 2.4, abs(vWorld.y - 0.6));
          col = mix(col, midColor, haze * 0.22);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  sky.position.set(0, 1.0, 0);
  sky.renderOrder = -2;

  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#fff0d0',
    emissive: '#ffb070',
    emissiveIntensity: 0.75,
    roughness: 0.45,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#6a3030',
    roughness: 0.55,
    metalness: 0.15,
  });
  // Paper lanterns strictly behind the pedestal (z ≤ -2.0)
  for (const [x, y, z] of [
    [-1.6, 1.55, -2.35],
    [1.55, 1.7, -2.45],
    [-0.85, 2.05, -2.8],
    [0.9, 1.95, -2.9],
    [0, 2.25, -3.15],
  ]) {
    const lantern = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), lanternMat);
    body.scale.set(1, 1.25, 1);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.04, 10), frameMat);
    cap.position.y = 0.14;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.35, 6), frameMat);
    cord.position.y = 0.32;
    lantern.add(body, cap, cord);
    lantern.position.set(x, y, z);
    g.add(lantern);
  }

  // Soft textured blossom sprites (not square pixels)
  const petalGeo = new THREE.BufferGeometry();
  const n = 48;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 4.5;
    pos[i * 3 + 1] = 0.6 + Math.random() * 2.8;
    pos[i * 3 + 2] = -1.6 - Math.random() * 2.4;
  }
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const petals = new THREE.Points(
    petalGeo,
    softPointsMaterial(makePetalTexture(64), { color: '#ffd0e0', size: 0.09, opacity: 0.88 }),
  );
  petals.userData.sakuraPetals = true;
  g.add(sky, petals);
  return g;
}

/**
 * Soft vertical gradient (legacy helper).
 */
function makeGradientTexture(top, bottom) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Seamless radial cyclorama gradient — no hard vertical edges at any orbit angle.
 */
function makeRadialGradientTexture(center, edge) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.05, size * 0.5, size * 0.5, size * 0.72);
  g.addColorStop(0, center);
  g.addColorStop(0.55, center);
  g.addColorStop(1, edge);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // Soft vertical vignette blend
  const vg = ctx.createLinearGradient(0, 0, 0, size);
  vg.addColorStop(0, 'rgba(0,0,0,0.15)');
  vg.addColorStop(0.45, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Studio scene with soft 3-point lighting, pedestal, motes, backdrops.
 * @param {HTMLCanvasElement} canvas
 */
export function createStudio(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#1e1c22', 0.022);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
  camera.position.set(0, 1.05, 3.4);
  camera.lookAt(0, 0.95, 0);

  const ambient = new THREE.AmbientLight('#c8c0b8', 0.26);
  scene.add(ambient);

  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(2.4, 3.6, 2.8);
  key.castShadow = true;
  // Silky soft shadows — tight frustum around the turntable
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.4;
  key.shadow.camera.far = 10;
  key.shadow.camera.left = -1.8;
  key.shadow.camera.right = 1.8;
  key.shadow.camera.top = 2.6;
  key.shadow.camera.bottom = -0.6;
  key.shadow.bias = -0.00012;
  key.shadow.normalBias = 0.018;
  key.shadow.radius = 2.5;
  scene.add(key);

  const fill = new THREE.DirectionalLight('#c8c0b8', 0.85);
  fill.position.set(-2.8, 2.0, 1.4);
  scene.add(fill);

  const rim = new THREE.DirectionalLight('#f0ece8', 1.35);
  rim.position.set(-0.4, 2.4, -3.0);
  scene.add(rim);

  const hemi = new THREE.HemisphereLight('#f5f2ee', '#3a3a40', 0.55);
  scene.add(hemi);

  const bounce = new THREE.DirectionalLight('#ffe8d8', 0.25);
  bounce.position.set(0, -1.5, 1.5);
  scene.add(bounce);

  // Pedestal (scales wider for Trio Stage)
  const pedestal = new THREE.Group();
  let pedestalScale = 1;
  const diskMat = new THREE.MeshStandardMaterial({
    color: '#5a585c',
    roughness: 0.32,
    metalness: 0.28,
  });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.08, 64), diskMat);
  disk.receiveShadow = true;
  disk.position.y = 0.04;
  pedestal.add(disk);
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#d4c4a8',
    roughness: 0.28,
    metalness: 0.55,
    emissive: '#d4c4a8',
    emissiveIntensity: 0.12,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.014, 10, 64), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.082;
  pedestal.add(ring);
  // Soft studio rim glow that tracks environment palette
  const rimGlowMat = new THREE.MeshBasicMaterial({
    color: '#f0d8b0',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rimGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.028, 10, 64), rimGlowMat);
  rimGlowRing.rotation.x = Math.PI / 2;
  rimGlowRing.position.y = 0.081;
  rimGlowRing.renderOrder = 2;
  pedestal.add(rimGlowRing);
  // Soft reflective sheen disk
  const sheen = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 48),
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.15,
      metalness: 0.65,
      transparent: true,
      opacity: 0.18,
    }),
  );
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.y = 0.082;
  pedestal.add(sheen);
  scene.add(pedestal);

  /** @param {number} scale */
  function setPedestalScale(scale) {
    pedestalScale = Math.max(0.5, scale);
    pedestal.scale.set(pedestalScale, 1, pedestalScale);
  }

  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.084;
  scene.add(contactShadow);

  // Seamless wide cyclorama — world-space gradient shader (no UV seam)
  const backdropUniforms = {
    topColor: { value: new THREE.Color('#2a2830') },
    bottomColor: { value: new THREE.Color('#18161c') },
  };
  const backdropMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: backdropUniforms,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorld;
      void main() {
        float h = clamp((vWorld.y + 1.5) / 7.5, 0.0, 1.0);
        float r = length(vWorld.xz) / 14.0;
        vec3 col = mix(bottomColor, topColor, smoothstep(0.0, 1.0, h));
        col = mix(col, bottomColor, smoothstep(0.25, 1.05, r) * 0.4);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const backdrop = new THREE.Mesh(new THREE.SphereGeometry(14, 64, 32), backdropMat);
  backdrop.position.y = 1.0;
  scene.add(backdrop);

  // Soft-edged floor disc — fades into cyclorama (no hard circular cut)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 256;
  floorCanvas.height = 256;
  {
    const ctx = floorCanvas.getContext('2d');
    const grd = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.55, 'rgba(255,255,255,0.85)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 256, 256);
  }
  const floorAlpha = new THREE.CanvasTexture(floorCanvas);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(8.5, 64),
    new THREE.MeshStandardMaterial({
      color: '#222028',
      roughness: 0.82,
      metalness: 0.08,
      transparent: true,
      alphaMap: floorAlpha,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Floating dust / sparkle motes
  const moteGeo = new THREE.BufferGeometry();
  const moteMax = 80;
  const motePositions = new Float32Array(moteMax * 3);
  const motePhases = new Float32Array(moteMax);
  for (let i = 0; i < moteMax; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 3.2;
    motePositions[i * 3 + 1] = 0.3 + Math.random() * 2.2;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
    motePhases[i] = Math.random() * Math.PI * 2;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = softPointsMaterial(makeBokehTexture(64), {
    color: '#f0e8d8',
    size: 0.055,
    opacity: 0.6,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);
  let moteCount = 28;

  // Layered scenic stage props per environment
  const stageRoot = new THREE.Group();
  stageRoot.name = 'stageProps';
  scene.add(stageRoot);

  /** @type {Record<string, THREE.Group>} */
  const stages = {
    'warm-sunset': buildSunsetLoft(),
    starlight: buildStarlightTerrace(),
    'pastel-dressing': buildPastelDressingRoom(),
    portrait: buildPortraitCyclorama(),
    'sakura-courtyard': buildSakuraCourtyard(),
  };
  for (const g of Object.values(stages)) {
    g.visible = false;
    stageRoot.add(g);
  }

  // Volumetric floor glow plane
  const floorGlow = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 48),
    new THREE.MeshBasicMaterial({
      color: '#ffb070',
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    }),
  );
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = 0.09;
  scene.add(floorGlow);

  let backdropId = 'portrait';
  let time = 0;
  let keyLightAngle = 42; // degrees around Y
  let rimGlow = 0.65;
  const keyRadius = Math.hypot(2.4, 2.8);
  const keyHeight = 3.6;
  const baseRimIntensity = 1.35;

  function applyKeyLightAngle(deg) {
    keyLightAngle = ((deg % 360) + 360) % 360;
    const rad = (keyLightAngle * Math.PI) / 180;
    key.position.set(Math.sin(rad) * keyRadius, keyHeight, Math.cos(rad) * keyRadius);
  }

  function applyRimGlow(amount) {
    rimGlow = Math.min(1, Math.max(0, amount));
    rim.intensity = baseRimIntensity * (0.35 + rimGlow * 1.4);
    floorGlow.material.opacity = (backdropId === 'portrait' ? 0.06 : backdropId === 'starlight' ? 0.14 : 0.12) * (0.5 + rimGlow);
  }

  function setBackdrop(id) {
    const def = BACKDROPS.find((b) => b.id === id) ?? BACKDROPS[3];
    backdropId = def.id;
    scene.background = new THREE.Color(def.bgBottom);
    scene.fog.color.set(def.fog);
    scene.fog.density = def.fogDensity;
    key.color.set(def.key);
    fill.color.set(def.fill);
    rim.color.set(def.rim);
    hemi.color.set(def.hemiSky);
    hemi.groundColor.set(def.hemiGround);
    backdropUniforms.topColor.value.set(def.bgTop);
    backdropUniforms.bottomColor.value.set(def.bgBottom);
    floor.material.color.set(def.floor);
    diskMat.color.set(def.pedestal);
    ringMat.color.set(def.ring);
    moteMat.color.set(def.moteColor);
    moteCount = def.moteCount;
    renderer.toneMappingExposure = def.exposure;
    floorGlow.material.color.set(def.rim);
    floorGlow.material.opacity = def.id === 'portrait' ? 0.06 : def.id === 'starlight' ? 0.14 : 0.12;
    // Glow pedestal ring on starlight
    ringMat.emissive = new THREE.Color(def.ring);
    ringMat.emissiveIntensity =
      def.id === 'starlight' ? 0.45 : def.id === 'sakura-courtyard' ? 0.35 : def.id === 'warm-sunset' ? 0.2 : 0.08;
    rimGlowMat.color.set(def.ring);
    rimGlowMat.opacity =
      def.id === 'starlight' ? 0.32 : def.id === 'sakura-courtyard' ? 0.3 : def.id === 'pastel-dressing' ? 0.26 : 0.2;
    // Sakura uses its own seamless dome — hide global cyclorama to avoid left-edge seams
    backdrop.visible = def.id !== 'sakura-courtyard';
    for (const [sid, g] of Object.entries(stages)) {
      g.visible = sid === def.id;
    }
  }

  setBackdrop('portrait');
  applyKeyLightAngle(keyLightAngle);
  applyRimGlow(rimGlow);

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (w < 1 || h < 1) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  resize();

  return {
    renderer,
    scene,
    camera,
    key,
    fill,
    rim,
    pedestal,
    setPedestalScale,
    get pedestalScale() {
      return pedestalScale;
    },
    contactShadow,
    get backdropId() {
      return backdropId;
    },
    get keyLightAngle() {
      return keyLightAngle;
    },
    get rimGlow() {
      return rimGlow;
    },
    setBackdrop,
    setKeyLightAngle: applyKeyLightAngle,
    setRimGlow: applyRimGlow,
    resize,
    update(dt) {
      time += dt;
      const pos = moteGeo.attributes.position;
      for (let i = 0; i < moteMax; i++) {
        const visible = i < moteCount;
        const baseY = 0.35 + (i % 12) * 0.16;
        if (!visible) {
          pos.setY(i, -10);
          continue;
        }
        const phase = motePhases[i] + time * (0.35 + (i % 5) * 0.05);
        pos.setX(i, Math.sin(phase) * (0.6 + (i % 7) * 0.12) + ((i % 5) - 2) * 0.35);
        pos.setY(i, baseY + Math.sin(phase * 1.3) * 0.12);
        pos.setZ(i, Math.cos(phase * 0.8) * 0.5 + ((i % 3) - 1) * 0.4);
      }
      pos.needsUpdate = true;
      moteMat.opacity = 0.35 + Math.sin(time * 0.7) * 0.12;

      // Drift sakura courtyard petals gently when that stage is active
      const sakura = stages['sakura-courtyard'];
      if (sakura?.visible) {
        sakura.traverse((obj) => {
          if (!obj.userData?.sakuraPetals) return;
          const attr = obj.geometry?.attributes?.position;
          if (!attr) return;
          for (let i = 0; i < attr.count; i++) {
            let y = attr.getY(i) - dt * (0.12 + (i % 5) * 0.03);
            let x = attr.getX(i) + Math.sin(time * 0.6 + i) * dt * 0.08;
            if (y < 0.35) {
              y = 2.8 + Math.random() * 0.6;
              x = (Math.random() - 0.5) * 4.5;
              attr.setZ(i, -1.6 - Math.random() * 2.4);
            }
            attr.setX(i, x);
            attr.setY(i, y);
          }
          attr.needsUpdate = true;
        });
      }
    },
    updateContactShadow(target) {
      contactShadow.position.x = target.position.x;
      contactShadow.position.z = target.position.z;
      const scale = 0.95 + Math.min(0.35, Math.abs(target.position.y) * 2);
      contactShadow.scale.setScalar(scale);
      shadowMat.opacity = 0.36 / scale;
    },
  };
}
