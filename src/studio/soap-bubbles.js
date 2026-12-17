import * as THREE from 'three';

const BUBBLE_MIN = 12;
const BUBBLE_MAX = 16;
const STAGE_RADIUS = 1.35;
const STAGE_Y_MIN = 0.45;
const STAGE_Y_MAX = 2.05;

/** Glossy iridescent soap-bubble material (Fresnel rim + rainbow sheen). */
function createBubbleMaterial(hueShift = 0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHue: { value: hueShift },
      uOpacity: { value: 0.42 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - world.xyz);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uHue;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vView;

      vec3 hsl2rgb(float h, float s, float l) {
        float c = (1.0 - abs(2.0 * l - 1.0)) * s;
        float x = c * (1.0 - abs(mod(h * 6.0, 2.0) - 1.0));
        float m = l - c * 0.5;
        vec3 rgb;
        if (h < 1.0/6.0) rgb = vec3(c, x, 0.0);
        else if (h < 2.0/6.0) rgb = vec3(x, c, 0.0);
        else if (h < 3.0/6.0) rgb = vec3(0.0, c, x);
        else if (h < 4.0/6.0) rgb = vec3(0.0, x, c);
        else if (h < 5.0/6.0) rgb = vec3(x, 0.0, c);
        else rgb = vec3(c, 0.0, x);
        return rgb + m;
      }

      void main() {
        float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.4);
        float rim = smoothstep(0.15, 0.95, fresnel);
        float h = fract(uHue + fresnel * 0.35 + uTime * 0.05);
        // Cyan → pink → lavender rainbow rim
        vec3 iridescent = hsl2rgb(mix(0.52, 0.85, fract(h + rim * 0.2)), 0.55, 0.72);
        vec3 body = vec3(0.92, 0.97, 1.0);
        // Specular highlight blob
        vec3 halfDir = normalize(normalize(vView) + vec3(0.35, 0.85, 0.25));
        float spec = pow(max(dot(normalize(vNormal), halfDir), 0.0), 48.0);
        vec3 col = mix(body, iridescent, rim * 0.85);
        col += vec3(1.0) * spec * 0.85;
        col += iridescent * rim * 0.25;
        float alpha = mix(0.12, uOpacity, rim) + spec * 0.35;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
      }
    `,
  });
}

/**
 * Soft translucent soap bubbles that drift around the stage.
 * @param {THREE.Scene} scene
 * @param {{ onPop?: (point: THREE.Vector3) => void }} [opts]
 */
export function createSoapBubbles(scene, opts = {}) {
  const root = new THREE.Group();
  root.name = 'soapBubbles';
  root.visible = false;
  scene.add(root);

  const sharedGeo = new THREE.SphereGeometry(1, 24, 18);
  /** @type {{ mesh: THREE.Mesh, vel: THREE.Vector3, phase: number, life: number, baseScale: number, mat: THREE.ShaderMaterial }[]} */
  const bubbles = [];
  let enabled = false;
  let time = 0;
  /** @type {((point: THREE.Vector3) => void) | null} */
  let onPop = typeof opts.onPop === 'function' ? opts.onPop : null;

  /**
   * @param {number} [scale]
   * @param {THREE.Vector3} [near]
   */
  function spawnBubble(scale, near) {
    if (bubbles.length >= BUBBLE_MAX) return null;

    const mat = createBubbleMaterial(Math.random());
    mat.uniforms.uOpacity.value = 0.38 + Math.random() * 0.18;

    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.name = 'soapBubble';
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.renderOrder = 8;

    const baseScale = scale ?? 0.04 + Math.random() * 0.07;
    mesh.scale.setScalar(baseScale);

    const ox = near?.x ?? 0;
    const oy = near?.y ?? 1.1;
    const oz = near?.z ?? 0;
    const angle = Math.random() * Math.PI * 2;
    const r = 0.25 + Math.random() * STAGE_RADIUS;
    mesh.position.set(
      ox + Math.cos(angle) * r * (0.55 + Math.random() * 0.45),
      THREE.MathUtils.clamp(oy + (Math.random() - 0.35) * 0.9, STAGE_Y_MIN, STAGE_Y_MAX),
      oz + Math.sin(angle) * r * 0.55 + (Math.random() - 0.5) * 0.4,
    );

    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * 0.12,
      0.04 + Math.random() * 0.08,
      (Math.random() - 0.5) * 0.1,
    );
    const phase = Math.random() * Math.PI * 2;
    const entry = { mesh, vel, phase, life: 1, baseScale, mat };
    bubbles.push(entry);
    root.add(mesh);
    return entry;
  }

  function ensureCount() {
    while (bubbles.length < BUBBLE_MIN) spawnBubble();
  }

  /** @param {boolean} on */
  function setEnabled(on) {
    enabled = Boolean(on);
    root.visible = enabled;
    if (enabled) ensureCount();
  }

  /**
   * @param {number} dt
   * @param {THREE.Object3D} [characterGroup]
   */
  function update(dt, characterGroup) {
    if (!enabled) return;
    time += dt;
    const cx = characterGroup?.position?.x ?? 0;
    const cz = characterGroup?.position?.z ?? 0;

    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.mat.uniforms.uTime.value = time + b.phase;
      if (b.life < 1) {
        b.life -= dt * 3.5;
        const s = Math.max(0.001, b.baseScale * Math.max(0, b.life));
        b.mesh.scale.setScalar(s);
        b.mat.uniforms.uOpacity.value = Math.max(0, b.life) * 0.4;
        if (b.life <= 0) {
          root.remove(b.mesh);
          b.mat.dispose();
          bubbles.splice(i, 1);
          if (enabled && bubbles.length < BUBBLE_MAX) {
            spawnBubble(undefined, new THREE.Vector3(cx, 1.1, cz));
          }
        }
        continue;
      }

      const sway = Math.sin(time * 0.7 + b.phase);
      const bob = Math.cos(time * 0.9 + b.phase * 1.3);
      b.mesh.position.x += (b.vel.x + sway * 0.05) * dt;
      b.mesh.position.y += (b.vel.y + bob * 0.03) * dt;
      b.mesh.position.z += (b.vel.z + Math.sin(time * 0.5 + b.phase) * 0.04) * dt;

      const dx = b.mesh.position.x - cx;
      const dz = b.mesh.position.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist > STAGE_RADIUS * 1.35) {
        b.vel.x -= (dx / dist) * 0.08 * dt;
        b.vel.z -= (dz / dist) * 0.08 * dt;
      }
      if (b.mesh.position.y > STAGE_Y_MAX) b.vel.y = -Math.abs(b.vel.y) * 0.4;
      if (b.mesh.position.y < STAGE_Y_MIN) b.vel.y = Math.abs(b.vel.y) * 0.5 + 0.02;

      const pulse = 0.34 + Math.sin(time * 2.2 + b.phase) * 0.08;
      b.mat.uniforms.uOpacity.value = pulse;
      const shimmer = 1 + Math.sin(time * 1.6 + b.phase) * 0.06;
      b.mesh.scale.setScalar(b.baseScale * shimmer);
    }

    ensureCount();
  }

  /**
   * @param {THREE.Raycaster} raycaster
   */
  function hitTest(raycaster) {
    if (!enabled || !raycaster) return null;
    const meshes = bubbles.filter((b) => b.life >= 1).map((b) => b.mesh);
    if (!meshes.length) return null;
    const hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return null;
    const mesh = hits[0].object;
    const bubbleIndex = bubbles.findIndex((b) => b.mesh === mesh);
    if (bubbleIndex < 0) return null;
    return { point: hits[0].point.clone(), bubbleIndex };
  }

  /**
   * @param {THREE.Vector3} point
   */
  function popAt(point) {
    if (!enabled || !point) return false;
    let best = -1;
    let bestDist = 0.22;
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      if (b.life < 1) continue;
      const d = b.mesh.position.distanceTo(point);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    if (best < 0) return false;
    const b = bubbles[best];
    b.life = 0.99;
    onPop?.(b.mesh.position.clone());
    return true;
  }

  /**
   * @param {THREE.Object3D} [characterGroup]
   */
  function getNearbyWorldPos(characterGroup) {
    const ox = characterGroup?.position?.x ?? 0;
    const oy = (characterGroup?.position?.y ?? 0) + 1.25;
    const oz = characterGroup?.position?.z ?? 0;
    const anchor = new THREE.Vector3(ox, oy, oz);
    if (bubbles.length) {
      let best = bubbles[0];
      let bestD = Infinity;
      for (const b of bubbles) {
        if (b.life < 1) continue;
        const d = b.mesh.position.distanceTo(anchor);
        if (d < bestD) {
          bestD = d;
          best = b;
        }
      }
      return best.mesh.position.clone();
    }
    return new THREE.Vector3(ox + 0.35, oy, oz + 0.25);
  }

  /**
   * @param {(point: THREE.Vector3) => void} cb
   */
  function setOnPop(cb) {
    onPop = typeof cb === 'function' ? cb : null;
  }

  function dispose() {
    for (const b of bubbles) {
      root.remove(b.mesh);
      b.mat.dispose();
    }
    bubbles.length = 0;
    sharedGeo.dispose();
    scene.remove(root);
  }

  return {
    root,
    get enabled() {
      return enabled;
    },
    setEnabled,
    update,
    hitTest,
    popAt,
    getNearbyWorldPos,
    setOnPop,
    dispose,
  };
}
