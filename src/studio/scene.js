import * as THREE from 'three';

export const BACKDROPS = Object.freeze([
  {
    id: 'warm-loft',
    name: 'Warm Loft',
    bg: '#3a2a2e',
    fog: '#3a2a2e',
    key: '#ffe0c8',
    fill: '#a87888',
    rim: '#ffc0a0',
    floor: '#4a3430',
    hemiSky: '#ffe8d8',
    hemiGround: '#2a1820',
  },
  {
    id: 'moonlit',
    name: 'Moonlit Courtyard',
    bg: '#151c28',
    fog: '#151c28',
    key: '#d0e0f8',
    fill: '#4a5a7a',
    rim: '#a0c0f0',
    floor: '#1a2230',
    hemiSky: '#c8d8f0',
    hemiGround: '#0a1018',
  },
  {
    id: 'cyclorama',
    name: 'Minimal Cyclorama',
    bg: '#7a7a80',
    fog: '#7a7a80',
    key: '#ffffff',
    fill: '#c8c0b8',
    rim: '#f0ece8',
    floor: '#686870',
    hemiSky: '#f5f2ee',
    hemiGround: '#3a3a40',
  },
]);

/**
 * Studio scene with soft 3-point lighting, pedestal, contact shadow, backdrops.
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
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#7a7a80', 0.022);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
  camera.position.set(0, 1.2, 2.9);
  camera.lookAt(0, 1.05, 0);

  const ambient = new THREE.AmbientLight('#c8c0b8', 0.28);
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

  // Soft bounce from below
  const bounce = new THREE.DirectionalLight('#ffe8d8', 0.25);
  bounce.position.set(0, -1.5, 1.5);
  scene.add(bounce);

  // Pedestal with subtle reflection feel
  const pedestal = new THREE.Group();
  const diskMat = new THREE.MeshStandardMaterial({
    color: '#5a585c',
    roughness: 0.35,
    metalness: 0.25,
  });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.07, 64), diskMat);
  disk.receiveShadow = true;
  disk.position.y = 0.035;
  pedestal.add(disk);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.77, 0.012, 10, 64),
    new THREE.MeshStandardMaterial({ color: '#d4c4a8', roughness: 0.35, metalness: 0.45 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.075;
  pedestal.add(ring);
  scene.add(pedestal);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.076;
  scene.add(contactShadow);

  const backdropMat = new THREE.MeshStandardMaterial({
    color: '#7a7a80',
    roughness: 0.95,
    metalness: 0,
  });
  const backdrop = new THREE.Mesh(
    new THREE.SphereGeometry(9, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.58),
    backdropMat,
  );
  backdrop.position.y = -0.4;
  backdrop.scale.set(1, 0.88, 1);
  scene.add(backdrop);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(7, 64),
    new THREE.MeshStandardMaterial({ color: '#686870', roughness: 0.85, metalness: 0.05 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  let backdropId = 'cyclorama';

  function setBackdrop(id) {
    const def = BACKDROPS.find((b) => b.id === id) ?? BACKDROPS[2];
    backdropId = def.id;
    scene.background = new THREE.Color(def.bg);
    scene.fog.color.set(def.fog);
    key.color.set(def.key);
    fill.color.set(def.fill);
    rim.color.set(def.rim);
    hemi.color.set(def.hemiSky);
    hemi.groundColor.set(def.hemiGround);
    backdropMat.color.set(def.bg);
    floor.material.color.set(def.floor);
    diskMat.color.set(new THREE.Color(def.floor).lerp(new THREE.Color('#1a1010'), 0.15));
  }

  setBackdrop('cyclorama');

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
    updateContactShadow(target) {
      contactShadow.position.x = target.position.x;
      contactShadow.position.z = target.position.z;
      const scale = 0.9 + Math.min(0.35, Math.abs(target.position.y) * 2);
      contactShadow.scale.setScalar(scale);
      shadowMat.opacity = 0.34 / scale;
    },
  };
}
