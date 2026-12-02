import { ARENA, ENEMY_TYPES, PLAYER, waveComposition } from './config.js';

let sequence = 0;
const spawnLanes = [[0,-1],[1,0],[-1,0],[0,1]];

export function spawnEnemy(type, wave, rng, center = { x: 0, z: 0 }, position = null) {
  const spec = ENEMY_TYPES[type];
  if (!spec) throw new Error(`Unknown enemy archetype: ${type}`);
  const lane = spawnLanes[Math.floor(rng() * spawnLanes.length)];
  const distance = spec.boss ? 22 : 25 + rng() * 9;
  const x = position?.x ?? Math.max(-35, Math.min(35, center.x + lane[0] * distance + (rng() - 0.5) * 7));
  const z = position?.z ?? Math.max(-35, Math.min(35, center.z + lane[1] * distance + (rng() - 0.5) * 7));
  const multiplier = spec.boss || wave < 4 ? 1 : 1.1 ** (wave - 3);
  return { id: ++sequence, type, x, z, hp: spec.hp * multiplier, maxHp: spec.hp * multiplier, alive: true, boss: Boolean(spec.boss), bossSummons: 0, cooldown: 0.6 + rng() * 1.1, phase: rng() * Math.PI * 2, hurt: 0 };
}

export function spawnWave(wave, rng, center) {
  return waveComposition(wave).map(type => spawnEnemy(type, wave, rng, center));
}

export function spawnGuards(boss, wave, rng) {
  if (!boss.alive || !boss.boss) return [];
  const thresholdsCrossed = Math.min(3, Math.floor((1 - boss.hp / boss.maxHp) / 0.25 + 1e-8));
  const guards = [];
  while (boss.bossSummons < thresholdsCrossed) {
    boss.bossSummons += 1;
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2 + rng() * 0.25;
      guards.push(spawnEnemy('walker', wave, rng, boss, { x: boss.x + Math.cos(angle) * 4, z: boss.z + Math.sin(angle) * 4 }));
    }
  }
  return guards;
}

export function damageZombie(enemy, amount) {
  if (!enemy.alive || amount <= 0) return false;
  enemy.hp = Math.max(0, enemy.hp - amount);
  enemy.hurt = 0.16;
  if (enemy.hp !== 0) return false;
  enemy.alive = false;
  return true;
}

function keepInArena(enemy, obstacles) {
  enemy.x = Math.max(-ARENA.edge, Math.min(ARENA.edge, enemy.x));
  enemy.z = Math.max(-ARENA.edge, Math.min(ARENA.edge, enemy.z));
  for (const object of obstacles) {
    const dx = enemy.x - object.x, dz = enemy.z - object.z, d = Math.hypot(dx, dz), min = object.radius + 0.48;
    if (d < min) { enemy.x = object.x + dx / (d || 1) * min; enemy.z = object.z + dz / (d || 1) * min; }
  }
}

export function updateZombies(state, dt, obstacles, onPlayerDamage, rng) {
  const added = [];
  for (const enemy of state.zombies) {
    if (!enemy.alive) continue;
    const spec = ENEMY_TYPES[enemy.type];
    const dx = state.player.x - enemy.x, dz = state.player.z - enemy.z, distance = Math.hypot(dx, dz) || 1;
    enemy.cooldown = Math.max(0, enemy.cooldown - dt);
    enemy.hurt = Math.max(0, enemy.hurt - dt);
    const ranged = enemy.type === 'spitter';
    const desired = ranged ? (distance > 11 ? 1 : distance < 8 ? -0.7 : 0) : distance > spec.radius + 0.35 ? 1 : 0;
    const speed = spec.speed * (enemy.boss && enemy.hp < enemy.maxHp * 0.5 ? 1.4 : 1);
    enemy.x += dx / distance * speed * desired * dt;
    enemy.z += dz / distance * speed * desired * dt;
    keepInArena(enemy, obstacles);
    enemy.phase += dt;
    if (ranged && distance < spec.range && enemy.cooldown === 0) {
      const length = Math.hypot(dx, dz) || 1;
      state.projectiles.push({ x: enemy.x, z: enemy.z, vx: dx / length * 7, vz: dz / length * 7, life: 3.4, damage: spec.damage, type: 'acid' });
      enemy.cooldown = 2.45;
    } else if (!ranged && distance < spec.radius + 1.2 && enemy.cooldown === 0) {
      onPlayerDamage(spec.damage, enemy.type);
      enemy.cooldown = spec.attack;
      if (enemy.type === 'bloater') {
        enemy.alive = false;
        for (const target of state.zombies) {
          if (target.alive && target !== enemy && Math.hypot(target.x - enemy.x, target.z - enemy.z) < spec.blast) {
            if (damageZombie(target, spec.damage)) { state.waveKills += 1; state.score += ENEMY_TYPES[target.type].score * state.combo; }
          }
        }
        state.waveKills += 1;
        state.score += spec.score * state.combo;
        state.effects.push({ kind: 'blast', x: enemy.x, z: enemy.z, life: 0.65 });
      }
    }
    if (enemy.boss) added.push(...spawnGuards(enemy, state.wave, rng));
  }
  state.zombies.push(...added);
  for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
    const shot = state.projectiles[i];
    shot.x += shot.vx * dt; shot.z += shot.vz * dt; shot.life -= dt;
    if (Math.hypot(shot.x - state.player.x, shot.z - state.player.z) < 0.75) { onPlayerDamage(shot.damage, shot.type); shot.life = 0; }
    if (shot.life <= 0 || Math.abs(shot.x) > ARENA.size / 2 || Math.abs(shot.z) > ARENA.size / 2) state.projectiles.splice(i, 1);
  }
}

export function detonatePhotonBomb(state, player, rng) {
  if (player.bombCooldown > 0) return false;
  player.bombCooldown = PLAYER.bombCooldown;
  state.effects.push({ kind: 'blast', x: player.x, z: player.z, life: 0.8 });
  for (const enemy of state.zombies) {
    if (!enemy.alive) continue;
    const distance = Math.hypot(enemy.x - player.x, enemy.z - player.z);
    if (distance <= PLAYER.bombRadius && damageZombie(enemy, PLAYER.bombDamage * (1 - distance / (PLAYER.bombRadius * 3)))) {
      const points = ENEMY_TYPES[enemy.type].score * state.combo;
      state.score += points; state.waveKills += 1;
    }
  }
  return true;
}
