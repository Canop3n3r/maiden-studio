import * as THREE from 'three';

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
]);

/**
 * Soft gradient backdrop via canvas texture on a large sphere.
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
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 14;
  key.shadow.camera.left = -2.5;
  key.shadow.camera.right = 2.5;
  key.shadow.camera.top = 3.5;
  key.shadow.camera.bottom = -1.5;
  key.shadow.bias = -0.00015;
  key.shadow.normalBias = 0.02;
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

  // Pedestal
  const pedestal = new THREE.Group();
  const diskMat = new THREE.MeshStandardMaterial({
    color: '#5a585c',
    roughness: 0.32,
    metalness: 0.28,
  });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.08, 64), diskMat);
  disk.receiveShadow = true;
  disk.position.y = 0.04;
  pedestal.add(disk);
  const ringMat = new THREE.MeshStandardMaterial({ color: '#d4c4a8', roughness: 0.3, metalness: 0.5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.014, 10, 64), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.082;
  pedestal.add(ring);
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

  const backdropMat = new THREE.MeshBasicMaterial({ map: makeGradientTexture('#2a2830', '#18161c') });
  const backdrop = new THREE.Mesh(
    new THREE.SphereGeometry(10, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.62),
    backdropMat,
  );
  backdrop.position.y = -0.5;
  backdrop.scale.set(1, 0.9, 1);
  scene.add(backdrop);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 64),
    new THREE.MeshStandardMaterial({ color: '#222028', roughness: 0.82, metalness: 0.08 }),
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
  const moteMat = new THREE.PointsMaterial({
    color: '#f0e8d8',
    size: 0.028,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);
  let moteCount = 28;

  let backdropId = 'portrait';
  let time = 0;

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
    if (backdropMat.map) backdropMat.map.dispose();
    backdropMat.map = makeGradientTexture(def.bgTop, def.bgBottom);
    backdropMat.needsUpdate = true;
    floor.material.color.set(def.floor);
    diskMat.color.set(def.pedestal);
    ringMat.color.set(def.ring);
    moteMat.color.set(def.moteColor);
    moteCount = def.moteCount;
    renderer.toneMappingExposure = def.exposure;
  }

  setBackdrop('portrait');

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
    contactShadow,
    get backdropId() {
      return backdropId;
    },
    setBackdrop,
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
