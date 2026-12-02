import { ARENA, PLAYER } from './config.js';

export function createPlayer() {
  return { x: 0, z: 8, aimX: 0, aimZ: -1, hp: PLAYER.hp, maxHp: PLAYER.hp, shield: PLAYER.shield, maxShield: PLAYER.shield, dash: 0, dashCooldown: 0, bombCooldown: 0, invulnerable: 0, vx: 0, vz: 0 };
}

function resolveMovement(player, dx, dz, obstacles = []) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
  for (let n = 0; n < steps; n += 1) {
    player.x = Math.max(-ARENA.edge, Math.min(ARENA.edge, player.x + dx / steps));
    player.z = Math.max(-ARENA.edge, Math.min(ARENA.edge, player.z + dz / steps));
    for (const item of obstacles) {
      const ox = player.x - item.x, oz = player.z - item.z, d = Math.hypot(ox, oz), gap = 0.52 + item.radius;
      if (d < gap) { const scale = gap / (d || 1); player.x = item.x + ox * scale; player.z = item.z + oz * scale; }
    }
  }
}

export function updatePlayer(player, keys, pressed, dt, obstacles = [], effects = []) {
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.bombCooldown = Math.max(0, player.bombCooldown - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  let sx = Number(keys.has('d')) - Number(keys.has('a'));
  let sz = Number(keys.has('s')) - Number(keys.has('w'));
  // WASD is expressed relative to Warden Ryn's current aim, with no diagonal speed bonus.
  const forward = { x: player.aimX, z: player.aimZ };
  const right = { x: -player.aimZ, z: player.aimX };
  let mx = right.x * sx - forward.x * sz;
  let mz = right.z * sx - forward.z * sz;
  const length = Math.hypot(mx, mz);
  if (length > 0) { mx /= length; mz /= length; }
  if (pressed.has('shift') && player.dashCooldown === 0) {
    player.dashCooldown = PLAYER.dashCooldown;
    player.dash = PLAYER.dashSeconds;
    player.invulnerable = Math.max(player.invulnerable, 0.38);
    if (length === 0) { mx = forward.x; mz = forward.z; }
    player.vx = mx; player.vz = mz;
    effects.push({ kind: 'dash', x: player.x, z: player.z, life: 0.45 });
  }
  let dx = mx * PLAYER.speed * dt, dz = mz * PLAYER.speed * dt;
  if (player.dash > 0) {
    const boost = Math.min(dt, player.dash) * (PLAYER.dashLength / PLAYER.dashSeconds);
    dx = player.vx * boost; dz = player.vz * boost;
    player.dash = Math.max(0, player.dash - dt);
  }
  resolveMovement(player, dx, dz, obstacles);
}

export function damagePlayer(player, amount) {
  if (player.invulnerable > 0 || player.hp <= 0 || amount <= 0) return false;
  const shielded = Math.min(player.shield, amount);
  player.shield -= shielded;
  player.hp = Math.max(0, player.hp - amount + shielded);
  player.invulnerable = 0.52;
  return true;
}
