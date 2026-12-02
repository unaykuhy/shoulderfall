import { ENEMY_TYPES } from './config.js';

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** Resolve each pellet against the nearest target along its sampled aim ray. */
export function fireShot(game, weapon, rng, onDamage) {
  const player = game.player;
  let hits = 0;
  const base = Math.atan2(player.aimZ, player.aimX);
  for (let pellet = 0; pellet < weapon.pellets; pellet += 1) {
    const spread = (rng() - 0.5) * weapon.spread * 2;
    const angle = base + spread;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    let target = null;
    let nearest = weapon.range;
    for (const enemy of game.zombies) {
      if (!enemy.alive) continue;
      const ox = enemy.x - player.x;
      const oz = enemy.z - player.z;
      const distance = ox * dx + oz * dz;
      if (distance < 0 || distance > nearest) continue;
      const lateral = Math.abs(ox * dz - oz * dx);
      if (lateral <= ENEMY_TYPES[enemy.type].radius + 0.34) {
        nearest = distance;
        target = enemy;
      }
    }
    const end = target
      ? { x: target.x, z: target.z }
      : { x: player.x + dx * weapon.range, z: player.z + dz * weapon.range };
    game.tracers.push({
      x1: player.x, z1: player.z, x2: end.x, z2: end.z,
      life: 0.12, color: game.weapons.selected === 1 ? 0xffe2a4 : 0xd9f36a,
    });
    if (target && onDamage(target, weapon.damage)) hits += 1;
  }
  return hits;
}

/** Prepare repeatable 1280×720 judging frames from live simulation entities. */
export function setupShot(name, game, actions) {
  if (name === 'start') {
    actions.showMode('menu');
    return;
  }
  if (name !== 'play' && name !== 'dash' && name !== 'end') return;

  actions.startRun();
  const wave = name === 'dash' ? 8 : 5;
  actions.startWave(wave);
  game.score = name === 'dash' ? 26500 : 12850;
  game.kills = name === 'dash' ? 184 : 92;
  game.combo = 5;
  game.comboClock = 3;
  game.player.hp = name === 'end' ? 0 : 85;
  game.player.shield = name === 'end' ? 0 : 60;
  game.player.x = 0;
  game.player.z = 10;
  game.player.aimX = 0;
  game.player.aimZ = -1;

  const enemies = game.zombies.filter(enemy => enemy.type !== 'gatebreaker' && enemy.type !== 'finalboss');
  enemies.forEach((enemy, index) => {
    const column = index % 11;
    const row = Math.floor(index / 11);
    enemy.x = (column - 5) * 1.9;
    enemy.z = -2.2 - row * 2.2;
  });
  const boss = game.zombies.find(enemy => enemy.type === 'gatebreaker');
  if (boss) { boss.x = 1.2; boss.z = -4.2; }

  if (name === 'dash') {
    game.zombies.filter(enemy => enemy.type === 'brute').forEach((enemy, index) => {
      enemy.x = -7.5 + index * 5;
      enemy.z = -2.4 - (index % 2) * 1.1;
    });
    game.player.x = 1.5;
    game.player.dash = 0.16;
    game.player.dashCooldown = 2.84;
    game.player.vx = 0.92;
    game.player.vz = -0.39;
    game.effects.push({ kind: 'dash', x: -1.8, z: 9.4, life: 0.32, color: 0x9de8d4 });
  }

  game.banner = name === 'dash' ? 'WAVE 8 · BRUTE SURGE' : 'WAVE 5 · GATEBREAKER';
  game.objective = name === 'dash' ? 'Survive the horde' : 'Break the Gatebreaker';
  game.objectiveDetail = name === 'dash' ? 'Brutes incoming · dash clear' : 'Boss wave · keep moving';
  if (name === 'end') {
    game.lives = 0;
    actions.showMode('gameover');
  }
}

export function clampAim(point, player, radius = 38) {
  const x = clamp(point.x, player.x - radius, player.x + radius);
  const z = clamp(point.z, player.z - radius, player.z + radius);
  const dx = x - player.x;
  const dz = z - player.z;
  const length = Math.hypot(dx, dz) || 1;
  return { x: dx / length, z: dz / length };
}
