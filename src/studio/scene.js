import * as THREE from 'three';

export const BACKDROPS = Object.freeze([
  {
    id: 'warm-loft',
    name: 'Warm Loft',
    bg: '#2a1f24',
    fog: '#2a1f24',
    key: '#ffd4b8',
    fill: '#8a6a7a',
    rim: '#ffb090',
    floor: '#3a2a28',
  },
  {
    id: 'moonlit',
    name: 'Moonlit Courtyard',
    bg: '#121820',
    fog: '#121820',
    key: '#c8d8f0',
    fill: '#3a4a6a',
    rim: '#90b0e0',
    floor: '#1a2230',
  },
  {
    id: 'cyclorama',
    name: 'Minimal Cyclorama',
    bg: '#6a6a6e',
    fog: '#6a6a6e',
    key: '#ffffff',
    fill: '#b0a8a0',
    rim: '#e8e4e0',
    floor: '#5a5a5e',
  },
]);

/**
 * Studio scene: three-point lights, pedestal, floor contact shadow, backdrops.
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
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#6a6a6e', 0.028);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 1.25, 3.4);
  camera.lookAt(0, 1.05, 0);

  // Lights
  const ambient = new THREE.AmbientLight('#b0a098', 0.35);
  scene.add(ambient);

  const key = new THREE.DirectionalLight('#ffd4b8', 2.1);
  key.position.set(2.2, 3.4, 2.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.camera.left = -2;
  key.shadow.camera.right = 2;
  key.shadow.camera.top = 3;
  key.shadow.camera.bottom = -1;
  key.shadow.bias = -0.0002;
  scene.add(key);

  const fill = new THREE.DirectionalLight('#8a6a7a', 0.7);
  fill.position.set(-2.5, 1.8, 1.2);
  scene.add(fill);

  const rim = new THREE.DirectionalLight('#ffb090', 1.2);
  rim.position.set(-0.5, 2.2, -2.8);
  scene.add(rim);

  const hemi = new THREE.HemisphereLight('#ffe8d8', '#2a1820', 0.45);
  scene.add(hemi);

  // Pedestal turntable
  const pedestal = new THREE.Group();
  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 0.75, 0.08, 48),
    new THREE.MeshStandardMaterial({ color: '#4a3a38', roughness: 0.55, metalness: 0.15 }),
  );
  disk.receiveShadow = true;
  disk.position.y = 0.04;
  pedestal.add(disk);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.015, 8, 48),
    new THREE.MeshStandardMaterial({ color: '#c4a882', roughness: 0.4, metalness: 0.35 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.085;
  pedestal.add(ring);
  scene.add(pedestal);

  // Soft contact shadow (blob)
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.086;
  scene.add(contactShadow);

  // Backdrop cyclorama wall
  const backdropMat = new THREE.MeshStandardMaterial({
    color: '#2a1f24',
    roughness: 0.95,
    metalness: 0,
  });
  const backdrop = new THREE.Mesh(new THREE.SphereGeometry(8, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), backdropMat);
  backdrop.position.y = -0.5;
  backdrop.scale.set(1, 0.85, 1);
  scene.add(backdrop);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(6, 48),
    new THREE.MeshStandardMaterial({ color: '#3a2a28', roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  let backdropId = 'warm-loft';

  function setBackdrop(id) {
    const def = BACKDROPS.find((b) => b.id === id) ?? BACKDROPS[0];
    backdropId = def.id;
    scene.background = new THREE.Color(def.bg);
    scene.fog.color.set(def.fog);
    key.color.set(def.key);
    fill.color.set(def.fill);
    rim.color.set(def.rim);
    backdropMat.color.set(def.bg);
    floor.material.color.set(def.floor);
    disk.material.color.set(new THREE.Color(def.floor).lerp(new THREE.Color('#1a1010'), 0.2));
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
    /**
     * @param {THREE.Object3D} target
     */
    updateContactShadow(target) {
      contactShadow.position.x = target.position.x;
      contactShadow.position.z = target.position.z;
      const scale = 0.85 + Math.min(0.4, Math.abs(target.position.y) * 2);
      contactShadow.scale.setScalar(scale);
      shadowMat.opacity = 0.32 / scale;
    },
  };
}
