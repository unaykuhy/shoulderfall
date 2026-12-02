import * as THREE from '../vendor/three.module.min.js';

const colors = {
  slate: 0x4b5e58, pale: 0x9ba594, dark: 0x192623,
  brass: 0xb5a269, moss: 0x42594c, inlay: 0x93b989,
};

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.83, ...options });
}

function addBox(parent, x, y, z, w, h, d, mat, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, x, y, z, radius, height, mat, sides = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius, height, sides), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildPillar(parent, x, z, stone, trim, dark) {
  const pillar = new THREE.Group();
  pillar.position.set(x, 0, z);
  parent.add(pillar);
  addCylinder(pillar, 0, 0.28, 0, 1.5, 0.55, trim, 8);
  addCylinder(pillar, 0, 2.35, 0, 1.05, 3.65, stone, 8);
  addCylinder(pillar, 0, 4.28, 0, 1.28, 0.38, trim, 8);
  addCylinder(pillar, 0, 0.6, 0, 1.25, 0.2, dark, 8);
  const stripe = addCylinder(pillar, 0, 2.85, 0, 1.065, 0.1, dark, 8);
  stripe.material = dark;
  const sigil = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.25, 0),
    material(colors.inlay, { emissive: 0x3b744d, emissiveIntensity: 0.5, metalness: 0.25 }),
  );
  sigil.position.set(0, 3.12, 1.06);
  sigil.scale.set(0.65, 1.2, 0.35);
  pillar.add(sigil);
  return pillar;
}

function buildGate(parent, x, z, rotation, stone, trim, accent) {
  const gate = new THREE.Group();
  gate.position.set(x, 0, z);
  gate.rotation.y = rotation;
  parent.add(gate);
  for (const side of [-1, 1]) {
    addBox(gate, side * 6.2, 3.1, 0, 2.1, 6.2, 2.5, stone);
    addBox(gate, side * 6.2, 6.28, 0, 2.45, 0.42, 2.9, trim);
    addBox(gate, side * 5.35, 1.2, 0.15, 0.22, 1.8, 0.22, accent);
  }
  addBox(gate, 0, 6.2, 0, 10.6, 0.55, 2.45, stone);
  const lintel = addBox(gate, 0, 6.58, 0, 8.2, 0.22, 2.5, trim);
  lintel.rotation.z = 0.015;
  for (let i = -2; i <= 2; i += 1) addBox(gate, i * 1.4, 2.5, -0.1, 0.08, 4.6, 0.12, accent, false);
}

function buildFountain(parent, stone, trim, water) {
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 5.05, 0.58, 48), stone);
  basin.position.y = 0.03;
  basin.receiveShadow = true;
  parent.add(basin);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.12, 48), water);
  liquid.position.y = 0.38;
  parent.add(liquid);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(4.85, 0.18, 8, 48), trim);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.32;
  parent.add(lip);
  addCylinder(parent, 0, 0.95, 0, 1.35, 0.65, trim, 12);
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.72, 1),
    material(0xb6d298, { emissive: 0x577245, emissiveIntensity: 1.2, metalness: 0.15, roughness: 0.24 }),
  );
  crystal.position.y = 1.78;
  crystal.scale.y = 1.45;
  crystal.castShadow = true;
  parent.add(crystal);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.045, 6, 48), material(colors.brass, { emissive: 0x544021, emissiveIntensity: 0.35 }));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.08;
  parent.add(halo);
}

/** Construct Plaza Gerbang as an 80 m square arena with four breached approaches. */
export function createWorld(scene) {
  scene.background = new THREE.Color(0x10191b);
  scene.fog = new THREE.FogExp2(0x10191b, 0.0085);

  const ground = material(0x46544a, { roughness: 0.96 });
  const paving = material(0x59655a, { roughness: 0.9 });
  const stone = material(colors.slate, { roughness: 0.92 });
  const trim = material(colors.pale, { roughness: 0.76 });
  const dark = material(colors.dark);
  const brass = material(colors.brass, { metalness: 0.32, roughness: 0.56 });
  const water = material(0x385f59, { roughness: 0.24, metalness: 0.15, emissive: 0x173b32, emissiveIntensity: 0.22 });

  const hemisphere = new THREE.HemisphereLight(0xc5d4be, 0x202a27, 1.65);
  scene.add(hemisphere);
  const key = new THREE.DirectionalLight(0xd9e1c7, 2.65);
  key.position.set(-18, 31, -13);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 88 });
  key.shadow.bias = -0.00025;
  scene.add(key);
  const hearth = new THREE.PointLight(0xc1dc83, 32, 30, 2);
  hearth.position.set(0, 4.2, 0);
  scene.add(hearth);

  const plaza = new THREE.Group();
  plaza.name = 'Plaza Gerbang — four quarters';
  scene.add(plaza);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), ground);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  plaza.add(floor);

  // Broad cross-lanes and concentric inlaid stone make player movement easy to read.
  for (const offset of [-34, -26, -18, -10, -2, 6, 14, 22, 30, 38]) {
    const seam = addBox(plaza, offset, 0.012, 0, 0.045, 0.018, 78, brass, false);
    seam.material = offset % 16 === 2 ? brass : paving;
    addBox(plaza, 0, 0.013, offset, 78, 0.018, 0.045, paving, false);
  }
  for (const radius of [7.3, 12.8, 20.5]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.045, 4, 96), brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.035;
    plaza.add(ring);
  }
  buildFountain(plaza, stone, trim, water);

  // Two ruined colonnade supports per quarter give the plaza its eight pillars.
  const pillarPositions = [
    [-16, -25], [16, -25], [-25, -10], [-25, 17],
    [25, -10], [25, 17], [-16, 27], [16, 27],
  ];
  pillarPositions.forEach(([x, z]) => buildPillar(plaza, x, z, stone, trim, dark));

  const mossBed = material(colors.moss, { roughness: 1 });
  for (const x of [-31, 31]) {
    for (const z of [-23, 0, 23]) {
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.35, 0.4, 8), dark);
      planter.position.set(x, 0.18, z);
      planter.receiveShadow = true;
      plaza.add(planter);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.12, 8), mossBed);
      soil.position.set(x, 0.44, z);
      plaza.add(soil);
      for (let i = 0; i < 4; i += 1) {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.22 + i * 0.035, 0.48 + (i % 2) * 0.4, 5), mossBed);
        shard.position.set(x + Math.cos(i * 1.7) * 1.15, 0.72, z + Math.sin(i * 1.7) * 1.15);
        shard.castShadow = true;
        plaza.add(shard);
      }
    }
  }

  const spawnPoints = [
    { x: 0, z: -34 }, { x: 34, z: 0 }, { x: -34, z: -1 }, { x: 1, z: 34 },
  ];
  const gateParams = [[0, -38, 0], [38, 0, Math.PI / 2], [-38, 0, -Math.PI / 2], [0, 38, Math.PI]];
  gateParams.forEach(([x, z, angle]) => buildGate(plaza, x, z, angle, stone, trim, brass));

  // Small ward lamps punctuate the combat lanes without obscuring targets.
  const glow = material(0xe5c77c, { emissive: 0xe6a84d, emissiveIntensity: 1.25, roughness: 0.3 });
  const lampLocations = [[-9, -26], [9, -26], [-12, -8], [12, -8], [-12, 16], [12, 16], [-8, 29], [8, 29]];
  for (const [x, z] of lampLocations) {
    addCylinder(plaza, x, 1.05, z, 0.18, 2.1, dark, 6);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 1), glow);
    flame.position.set(x, 2.28, z);
    flame.scale.y = 1.55;
    plaza.add(flame);
    const light = new THREE.PointLight(0xffba64, 3.6, 7, 2);
    light.position.set(x, 2.35, z);
    plaza.add(light);
  }

  const obstaclePositions = [
    ...pillarPositions.map(([x, z]) => ({ x, z, radius: 1.6 })),
    ...[-31, 31].flatMap(x => [-23, 0, 23].map(z => ({ x, z, radius: 3.35 }))),
    { x: 0, z: 0, radius: 4.25 },
  ];
  return {
    root: plaza,
    arenaSize: 80,
    zones: ['North Gate', 'East Market', 'South Walk', 'West Garden'],
    spawnPoints,
    obstacles: obstaclePositions,
  };
}
