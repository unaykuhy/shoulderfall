// SHOULDERFALL combat values; world distances use metres and seconds.
export const ARENA = Object.freeze({ size: 80, edge: 37, name: 'Plaza Gerbang', zones: ['North Gate', 'Central Plaza', 'East Market', 'West Garden'] });
export const PLAYER = Object.freeze({ speed: 6, hp: 100, shield: 60, lives: 3, dashSeconds: 0.24, dashLength: 8, dashCooldown: 3, bombCooldown: 20, bombRadius: 12, bombDamage: 80 });
export const ENEMY_TYPES = Object.freeze({
  walker: Object.freeze({ name: 'Walker', hp: 30, speed: 2, damage: 10, score: 100, radius: 0.82, attack: 1.15 }),
  runner: Object.freeze({ name: 'Runner', hp: 20, speed: 5, damage: 15, score: 150, radius: 0.62, attack: 0.78 }),
  spitter: Object.freeze({ name: 'Spitter', hp: 40, speed: 1.5, damage: 20, score: 200, radius: 0.8, attack: 2.2, range: 21 }),
  bloater: Object.freeze({ name: 'Bloater', hp: 60, speed: 1.8, damage: 40, score: 250, radius: 1.1, attack: 2.4, blast: 5.8 }),
  brute: Object.freeze({ name: 'Brute', hp: 200, speed: 1.2, damage: 30, score: 450, radius: 1.25, attack: 1.3 }),
  gatebreaker: Object.freeze({ name: 'Gatebreaker', hp: 1000, speed: 1.5, damage: 30, score: 2500, radius: 2.35, attack: 1.55, boss: true }),
  finalboss: Object.freeze({ name: 'FinalBoss', hp: 1600, speed: 1.7, damage: 35, score: 5000, radius: 2.65, attack: 1.25, boss: true }),
});
export const WEAPONS = Object.freeze([
  Object.freeze({ name: 'Pulse Rifle', capacity: Infinity, reserve: Infinity, damage: 15, interval: 0.16, pellets: 1, spread: 0, range: 39, reload: 0 }),
  Object.freeze({ name: 'Scatter', capacity: 6, reserve: 30, damage: 12, interval: 0.65, pellets: 7, spread: 0.09, range: 15, reload: 1.5 }),
  Object.freeze({ name: 'Sidearm', capacity: 12, reserve: 48, damage: 20, interval: 0.22, pellets: 1, spread: 0.006, range: 34, reload: 0.85 }),
]);
export const COMBO = Object.freeze({ cap: 8, seconds: 4.5 });
export const WAVE = Object.freeze({ final: 10 });
export const GAME_SEED = 20312026;

const opening = [
  ['walker','walker','runner','walker','walker','spitter','walker','runner'],
  ['walker','runner','runner','spitter','walker','bloater','walker','runner','walker','spitter','runner','walker','bloater','walker'],
  ['walker','runner','spitter','runner','brute','walker','bloater','runner','walker','runner','spitter','walker','runner','brute','walker','bloater','runner','walker','spitter','runner','walker','runner'],
];
const namedWaves = {
  4: ['runner','runner','spitter','walker','bloater','brute','walker','spitter','runner','walker','runner','spitter','brute','walker','bloater','runner','walker','spitter','runner','walker','brute','runner','walker','spitter','runner','walker','bloater'],
  5: ['gatebreaker','walker','walker','runner','spitter','walker','walker','brute','runner','walker','spitter','runner','walker','bloater','walker','runner','brute','walker','spitter','runner','walker','bloater','runner','walker','spitter','walker','runner','brute','walker','spitter','runner','walker','bloater'],
  6: ['runner','runner','spitter','brute','walker','bloater','runner','spitter','walker','brute','runner','walker','spitter','walker','bloater','runner','brute','walker','runner','spitter','walker','brute','runner','bloater','walker','runner','spitter','walker','brute','runner','walker','spitter','bloater','runner','walker','runner','brute','walker','spitter'],
};

// Stable set counts keep every run's enemy totals readable and testable.
export function waveComposition(number) {
  const wave = Math.max(1, Math.min(10, Math.trunc(number)));
  if (opening[wave - 1]) return [...opening[wave - 1]];
  if (namedWaves[wave]) return [...namedWaves[wave]];
  const totals = { 7: 46, 8: 55, 9: 66, 10: 80 };
  const count = totals[wave] - (wave === 10 ? 1 : 0);
  const pool = ['walker','runner','walker','spitter','walker','brute','runner','bloater'];
  const list = [];
  for (let i = 0; i < count; i += 1) list.push(pool[(i * 5 + wave * 3) % pool.length]);
  if (wave === 10) list.unshift('finalboss');
  return list;
}
