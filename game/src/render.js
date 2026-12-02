import * as THREE from '../vendor/three.module.min.js';
import { createWorld } from './world.js';

const mobPalette = {
  walker: { skin: 0xaaa78a, cloth: 0x454e43, eyes: 0xe8a35a },
  runner: { skin: 0xb68469, cloth: 0x572f32, eyes: 0xf17157 },
  spitter: { skin: 0x8da77b, cloth: 0x394d3c, eyes: 0xa9ed80 },
  bloater: { skin: 0xb0a44f, cloth: 0x55503a, eyes: 0xdfd572 },
  brute: { skin: 0xa45d55, cloth: 0x463b39, eyes: 0xff8a64 },
  gatebreaker: { skin: 0xb5504a, cloth: 0x342c31, eyes: 0xff8270 },
  finalboss: { skin: 0x8c6fa8, cloth: 0x29243a, eyes: 0xe1afff },
};

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function makeMaterial(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...opts });
}

function mesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, mat);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function capsule(parent, radius, length, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const item = mesh(parent, new THREE.CapsuleGeometry(radius, length, 3, 7), mat, x, y, z);
  item.rotation.set(rx, ry, rz);
  return item;
}

function buildWarden() {
  const body = new THREE.Group();
  const armor = makeMaterial(0x647a68, { metalness: 0.21, roughness: 0.58 });
  const plate = makeMaterial(0x293c36, { metalness: 0.24, roughness: 0.48 });
  const cloth = makeMaterial(0x394944);
  const skin = makeMaterial(0xb5b697);
  const optic = makeMaterial(0xd4ef9a, { emissive: 0x8cae52, emissiveIntensity: 1.4, metalness: 0.18, roughness: 0.25 });
  const steel = makeMaterial(0xa3aa91, { metalness: 0.52, roughness: 0.44 });
  capsule(body, 0.38, 0.62, armor, 0, 1.16, 0);
  mesh(body, new THREE.BoxGeometry(0.65, 0.25, 0.42), plate, 0, 1.48, 0.01);
  mesh(body, new THREE.SphereGeometry(0.27, 12, 10), skin, 0, 1.92, 0.02);
  mesh(body, new THREE.BoxGeometry(0.39, 0.115, 0.09), optic, 0, 1.94, 0.263);
  mesh(body, new THREE.BoxGeometry(0.43, 0.66, 0.23), plate, 0, 1.17, 0.35);
  for (const side of [-1, 1]) {
    capsule(body, 0.12, 0.58, plate, side * 0.2, 0.47, 0.03, 0, 0, side * 0.05);
    capsule(body, 0.14, 0.31, armor, side * 0.48, 1.31, -0.02, 0, 0, side * 0.2);
    capsule(body, 0.085, 0.42, cloth, side * 0.2, 0.32, -0.02, 0, 0, side * 0.05);
  }
  mesh(body, new THREE.BoxGeometry(0.12, 0.15, 0.62), steel, 0.34, 1.28, -0.35);
  mesh(body, new THREE.BoxGeometry(0.1, 0.14, 0.3), plate, 0.34, 1.2, -0.08);
  const barrel = mesh(body, new THREE.CylinderGeometry(0.035, 0.045, 0.38, 8), steel, 0.34, 1.3, -0.79);
  barrel.rotation.x = Math.PI / 2;
  body.userData.visor = optic;
  return body;
}

function buildEnemy(type, shared) {
  const cfg = mobPalette[type] || mobPalette.walker;
  const group = new THREE.Group();
  const hide = makeMaterial(cfg.skin, { roughness: 0.94 });
  const rags = makeMaterial(cfg.cloth, { roughness: 1 });
  const bone = shared.bone;
  const eyes = makeMaterial(cfg.eyes, { emissive: cfg.eyes, emissiveIntensity: type === 'walker' ? 0.38 : 1.15, roughness: 0.22 });
  const plate = makeMaterial(type === 'finalboss' ? 0x5c4c72 : 0x57544d, { metalness: 0.24, roughness: 0.62 });
  const scale = type === 'finalboss' ? 1.55 : type === 'gatebreaker' ? 1.36 : type === 'brute' ? 1.27 : type === 'runner' ? 0.88 : 1;
  group.scale.setScalar(scale);
  const forwardLean = type === 'runner' ? 0.28 : type === 'brute' || type.endsWith('boss') ? -0.05 : 0.08;
  const core = capsule(group, type === 'bloater' ? 0.52 : 0.39, type === 'bloater' ? 0.56 : 0.7, hide, 0, 1.1, 0.02, forwardLean);
  core.scale.x = type === 'bloater' ? 1.25 : 1;
  mesh(group, new THREE.BoxGeometry(0.54, 0.62, 0.2), rags, 0, 1.03, 0.34).rotation.x = forwardLean;
  const headSize = type === 'gatebreaker' || type === 'finalboss' ? 0.31 : 0.255;
  const headY = type === 'brute' ? 2.02 : 1.96;
  mesh(group, new THREE.SphereGeometry(headSize, 12, 10), hide, 0, headY, 0.05);
  for (const side of [-1, 1]) {
    mesh(group, new THREE.SphereGeometry(0.045, 8, 6), eyes, side * 0.095, headY + 0.02, 0.273);
    capsule(group, type === 'brute' ? 0.155 : 0.105, type === 'runner' ? 0.56 : 0.45, hide,
      side * (type === 'brute' ? 0.54 : 0.45), 1.1, -0.01, 0, 0, side * (type === 'runner' ? 0.48 : 0.17));
    capsule(group, 0.085, 0.44, bone, side * 0.18, 0.36, -0.06, 0, 0, side * 0.04);
  }
  if (type === 'spitter') {
    const sac = mesh(group, new THREE.SphereGeometry(0.29, 12, 8), eyes, 0.18, 1.32, 0.38);
    sac.scale.set(1.25, 0.75, 1.35);
    for (let i = 0; i < 3; i += 1) {
      const bubble = mesh(group, new THREE.SphereGeometry(0.12, 8, 6), hide, -0.33 + i * 0.24, 1.51 + (i % 2) * 0.2, 0.2);
      bubble.scale.y = 1.35;
    }
  }
  if (type === 'brute' || type === 'gatebreaker' || type === 'finalboss') {
    mesh(group, new THREE.BoxGeometry(0.76, 0.32, 0.25), plate, 0, 1.56, 0.23);
    for (const side of [-1, 1]) {
      const pauldron = mesh(group, new THREE.SphereGeometry(type === 'brute' ? 0.31 : 0.38, 10, 8), plate, side * 0.55, 1.55, 0.02);
      pauldron.scale.set(1.12, 0.7, 0.88);
      const spike = mesh(group, new THREE.ConeGeometry(0.14, 0.48, 5), shared.paleBone, side * 0.57, 1.93, -0.02);
      spike.rotation.z = side * -0.45;
    }
  }
  if (type === 'gatebreaker' || type === 'finalboss') {
    const haloMat = makeMaterial(type === 'finalboss' ? 0xcba0ff : 0xff8263, {
      emissive: type === 'finalboss' ? 0x7745b9 : 0xa52e29,
      emissiveIntensity: 0.72,
      metalness: 0.25,
    });
    const crown = mesh(group, new THREE.TorusGeometry(0.56, 0.09, 6, 28), haloMat, 0, 2.32, 0.02);
    crown.rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      const horn = mesh(group, new THREE.ConeGeometry(0.16, 0.73, 5), haloMat, side * 0.38, 2.43, 0);
      horn.rotation.z = side * 0.55;
    }
    const emblem = mesh(group, new THREE.OctahedronGeometry(0.23, 0), haloMat, 0, 1.56, 0.43);
    emblem.scale.set(0.8, 1.25, 0.4);
  }

  const bar = new THREE.Group();
  const bg = mesh(bar, new THREE.PlaneGeometry(1.45, 0.105), shared.barBack, 0, 0, 0);
  bg.position.z = -0.01;
  const fill = mesh(bar, new THREE.PlaneGeometry(1.42, 0.07), shared.barFill, -0.01, 0, 0.01);
  fill.userData.healthFill = true;
  bar.position.set(0, type === 'finalboss' ? 3.9 : type === 'gatebreaker' ? 3.25 : 2.65, 0.01);
  group.add(bar);
  group.userData.healthBar = bar;
  group.userData.healthFill = fill;
  group.userData.core = core;
  group.userData.eyeMaterial = eyes;
  return group;
}

function aimView(camera, renderer, target) {
  renderer.setSize(target.clientWidth || innerWidth, target.clientHeight || innerHeight, false);
  camera.aspect = (target.clientWidth || innerWidth) / Math.max(1, target.clientHeight || innerHeight);
  camera.updateProjectionMatrix();
}

/** WebGL scene, camera, mouse-plane projection and visual state synchronization. */
export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x10191b, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(53, 1, 0.1, 170);
  const world = createWorld(scene);
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const raycaster = new THREE.Raycaster();
  const reusable = new THREE.Vector3();
  const enemyViews = new Map();
  const projectileViews = new Map();
  const particleViews = new Map();
  const traceViews = new Map();
  const shared = {
    bone: makeMaterial(0xb8b293),
    paleBone: makeMaterial(0xe1d4a2),
    barBack: makeMaterial(0x2a1719, { side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false }),
    barFill: makeMaterial(0xde685c, { side: THREE.DoubleSide, transparent: true, depthWrite: false }),
  };
  const warden = buildWarden();
  warden.name = 'Warden Ryn';
  scene.add(warden);
  const shotGlow = makeMaterial(0xe6e98a, { emissive: 0x91b462, emissiveIntensity: 0.85, metalness: 0.18 });
  const acidGlow = makeMaterial(0x8fe380, { emissive: 0x49ad61, emissiveIntensity: 1.3 });
  const flareGlow = makeMaterial(0xe8a65d, { emissive: 0x8d3f2b, emissiveIntensity: 1.05 });
  const sparkGlow = makeMaterial(0xd7e99d, { emissive: 0x87994c, emissiveIntensity: 0.72 });
  const bulletGeometry = new THREE.SphereGeometry(0.16, 8, 7);
  const particles = [];
  const trails = [];

  function resize() { aimView(camera, renderer, canvas); }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  function worldAt(sx, sy) {
    const width = canvas.clientWidth || innerWidth;
    const height = canvas.clientHeight || innerHeight;
    camera.updateMatrixWorld();
    raycaster.setFromCamera(new THREE.Vector2((sx / width) * 2 - 1, 1 - (sy / height) * 2), camera);
    const point = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, point)) return { x: point.x, z: point.z };
    return { x: warden.position.x, z: warden.position.z - 18 };
  }

  function updateCamera(game) {
    const p = game.player;
    const ax = Number.isFinite(p.aimX) ? p.aimX : 0;
    const az = Number.isFinite(p.aimZ) ? p.aimZ : -1;
    const length = Math.hypot(ax, az) || 1;
    const nx = ax / length;
    const nz = az / length;
    const cameraTarget = new THREE.Vector3(p.x + nx * 2.5, 1.38, p.z + nz * 2.5);
    camera.position.set(p.x - nx * 7.7, 6.1, p.z - nz * 7.7);
    camera.lookAt(cameraTarget);
    camera.updateMatrixWorld();
    warden.position.set(p.x, 0, p.z);
    warden.rotation.y = Math.atan2(nx, nz);
  }

  function cleanup(map, liveSet) {
    for (const [key, item] of map) {
      if (liveSet.has(key)) continue;
      scene.remove(item);
      map.delete(key);
    }
  }

  function drawEntities(game, now) {
    const live = new Set();
    for (const entity of game.entities || game.zombies || []) {
      if (entity.dead || entity.alive === false || entity.hp <= 0) continue;
      live.add(entity.id);
      let view = enemyViews.get(entity.id);
      if (!view) {
        view = buildEnemy(entity.type, shared);
        scene.add(view);
        enemyViews.set(entity.id, view);
      }
      view.position.set(entity.x, Math.sin(now * 4 + (Number(entity.id) || 0)) * 0.035, entity.z);
      view.rotation.y = Math.atan2(game.player.x - entity.x, game.player.z - entity.z);
      const fraction = clamp(entity.hp / Math.max(1, entity.maxHp || entity.max || entity.hp), 0, 1);
      view.userData.healthBar.visible = fraction < 0.995;
      view.userData.healthFill.scale.x = Math.max(0.001, fraction);
      view.userData.healthFill.position.x = -0.71 + fraction * 0.71;
      view.scale.setScalar(entity.type === 'finalboss' ? 1.55 : entity.type === 'gatebreaker' ? 1.36 : entity.type === 'brute' ? 1.27 : entity.type === 'runner' ? 0.88 : 1);
      if ((entity.flash || entity.hurt || 0) > 0) view.userData.core.material.emissive.setHex(0xffa08f);
      else view.userData.core.material.emissive.setHex(0x000000);
    }
    cleanup(enemyViews, live);
  }

  function drawProjectiles(game) {
    const live = new Set();
    for (const [index, projectile] of (game.projectiles || []).entries()) {
      const key = projectile.id ?? index;
      live.add(key);
      let view = projectileViews.get(key);
      if (!view) {
        view = mesh(scene, bulletGeometry, projectile.type === 'acid' ? acidGlow : flareGlow);
        projectileViews.set(key, view);
      }
      view.position.set(projectile.x, projectile.y ?? 0.9, projectile.z);
      const vx = projectile.vx ?? 0;
      const vz = projectile.vz ?? 0;
      view.rotation.y = Math.atan2(vx, vz);
      view.scale.set(0.9, 0.9, 1.55);
    }
    cleanup(projectileViews, live);
  }

  function drawEffects(game, dt, now) {
    const live = new Set();
    for (const [index, particle] of (game.particles || []).entries()) {
      const key = particle.id ?? particle;
      live.add(key);
      let view = particleViews.get(key);
      if (!view) {
        const tint = particle.color && typeof particle.color === 'number' ? particle.color : 0xd6e89c;
        view = mesh(scene, new THREE.SphereGeometry(0.14, 6, 5), makeMaterial(tint, { emissive: tint, emissiveIntensity: 0.42 }));
        particleViews.set(key, view);
      }
      const size = particle.size ? clamp(particle.size * 0.035, 0.45, 1.75) : 1;
      view.scale.setScalar(size);
      view.position.set(particle.x, 0.45 + (particle.life ?? 0) * 1.8, particle.z);
    }
    cleanup(particleViews, live);

    for (const [index, trail] of (game.tracers || []).entries()) {
      if (trail.id === undefined) trail.id = `trail-${index}-${now.toFixed(3)}`;
      const key = trail.id;
      live.add(key);
      let line = traceViews.get(key);
      const start = new THREE.Vector3(trail.x1, 1.16, trail.z1);
      const end = new THREE.Vector3(trail.x2, 0.25, trail.z2);
      if (!line) {
        const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
        line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: trail.color || 0xc9dc82, transparent: true, opacity: 0.95 }));
        scene.add(line);
        traceViews.set(key, line);
      } else {
        line.geometry.setFromPoints([start, end]);
        line.material.opacity = clamp((trail.life ?? 0.1) / 0.1, 0, 1);
      }
    }
    cleanup(traceViews, live);

    const geometry = new THREE.SphereGeometry(0.18, 8, 6);
    const seenEffects = new Set();
    for (const effect of game.effects || []) {
      seenEffects.add(effect);
      if (!effect._view) {
        const effectMaterial = makeMaterial(effect.color ?? 0xd5e28e, { emissive: effect.color ?? 0xd5e28e, emissiveIntensity: 0.8, transparent: true, opacity: 0.65 });
        effect._view = mesh(scene, geometry, effectMaterial);
      }
      effect._view.position.set(effect.pos?.x ?? effect.x ?? 0, effect.pos?.y ?? 0.4, effect.pos?.z ?? effect.z ?? 0);
      const lifetime = effect.maxLife || (effect.kind === 'blast' ? 0.8 : effect.kind === 'bomb' ? 0.8 : 0.45);
      const age = lifetime ? clamp(effect.life / lifetime, 0, 1) : 1;
      const expansion = effect.kind === 'bomb' || effect.kind === 'blast' ? 1 + (1 - age) * 11 : 1 + (1 - age) * 1.7;
      effect._view.scale.setScalar(expansion);
      effect._view.material.opacity = age * 0.7;
      if (effect.kind === 'bomb') effect._view.position.y = 0.42 + (1 - age) * 0.1;
    }
    for (const effect of game._renderEffects || []) {
      if (seenEffects.has(effect)) continue;
      if (effect._view) scene.remove(effect._view);
    }
    game._renderEffects = [...(game.effects || [])];
    for (const effect of particles) {
      effect.life -= dt;
      effect.group.scale.multiplyScalar(1 + dt * 3.2);
      effect.material.opacity = Math.max(0, effect.life / effect.maxLife);
      if (effect.life <= 0) {
        scene.remove(effect.group);
        particles.splice(particles.indexOf(effect), 1);
      }
    }
    for (const trail of trails) {
      trail.life -= dt;
      trail.line.material.opacity = Math.max(0, trail.life / 0.16);
      if (trail.life <= 0) {
        scene.remove(trail.line);
        trails.splice(trails.indexOf(trail), 1);
      }
    }
  }

  function draw(game, dt = 1 / 60) {
    const now = game.elapsed ?? performance.now() / 1000;
    updateCamera(game);
    drawEntities(game, now);
    drawProjectiles(game);
    drawEffects(game, dt, now);
    renderer.render(scene, camera);
  }

  return { scene, camera, world, renderer, worldAt, updateCamera, draw };
}
