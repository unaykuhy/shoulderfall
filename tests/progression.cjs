const assert = require('node:assert/strict');

async function main() {
  const [{ COMBO, ENEMY_TYPES, PLAYER, WEAPONS, waveComposition }, { createRandom },
    { createPlayer, damagePlayer, updatePlayer }, { detonatePhotonBomb, spawnEnemy, spawnGuards, spawnWave },
    { createWeapons, reloadWeapon, selectWeapon, updateWeapons }, { damageZombie }] = await Promise.all([
    import('../game/src/config.js'), import('../game/src/random.js'), import('../game/src/player.js'),
    import('../game/src/zombies.js'), import('../game/src/weapons.js'), import('../game/src/zombies.js'),
  ]);

  assert.deepEqual(Array.from({ length: 10 }, (_, index) => waveComposition(index + 1).length),
    [8, 14, 22, 27, 33, 39, 46, 55, 66, 80]);
  assert.equal(waveComposition(5).filter(type => type === 'gatebreaker').length, 1);
  assert.equal(waveComposition(10).filter(type => type === 'finalboss').length, 1);
  assert.equal(ENEMY_TYPES.finalboss.hp, 1600);
  assert.equal(PLAYER.lives, 3);
  assert.equal(COMBO.cap, 8);
  for (const type of Object.keys(ENEMY_TYPES)) {
    const enemy = spawnEnemy(type, 1, createRandom(type.length), { x: 0, z: 8 });
    assert.equal(enemy.type, type);
    assert.ok(enemy.hp > 0 && enemy.maxHp === enemy.hp, `${type} has a live health pool`);
  }

  const seedA = createRandom(19), seedB = createRandom(19);
  assert.deepEqual(Array.from({ length: 12 }, seedA), Array.from({ length: 12 }, seedB));
  const boss = spawnWave(5, createRandom(8), { x: 0, z: 8 }).find(enemy => enemy.type === 'gatebreaker');
  assert.equal(boss.maxHp, 1000);
  const guardBatches = [];
  for (const fraction of [0.75, 0.5, 0.25]) {
    boss.hp = boss.maxHp * fraction;
    guardBatches.push(spawnGuards(boss, 5, createRandom(fraction * 100)));
    assert.equal(spawnGuards(boss, 5, createRandom(1)).length, 0, 'a crossed summon threshold fires once');
  }
  assert.deepEqual(guardBatches.map(batch => batch.length), [5, 5, 5]);
  assert.ok(guardBatches.flat().every(enemy => enemy.type === 'walker'));

  const player = createPlayer();
  assert.equal(damagePlayer(player, 20), true);
  assert.equal(player.shield, 40);
  assert.equal(player.hp, 100);
  player.invulnerable = 0;
  assert.equal(damagePlayer(player, 50), true);
  assert.equal(player.shield, 0);
  assert.equal(player.hp, 90);
  const startZ = player.z;
  updatePlayer(player, new Set(), new Set(['shift']), 0.24, [], []);
  assert.ok(Math.abs(Math.abs(player.z - startZ) - PLAYER.dashLength) < 0.02);
  assert.equal(player.dashCooldown, PLAYER.dashCooldown);
  const bombTarget = spawnEnemy('walker', 1, createRandom(29), player, { x: player.x + 2, z: player.z });
  const bombState = { zombies: [bombTarget], effects: [], score: 0, waveKills: 0, combo: 1 };
  assert.equal(detonatePhotonBomb(bombState, player, createRandom(30)), true);
  assert.equal(bombState.waveKills, 1);

  const loadout = createWeapons();
  const fired = [];
  assert.equal(loadout.magazine[1], 6);
  assert.equal(loadout.reserve[1], 30);
  assert.equal(loadout.magazine[2], 12);
  assert.equal(loadout.reserve[2], 48);
  selectWeapon(loadout, 1);
  updateWeapons(loadout, 0.7, true, spec => fired.push(spec.name));
  assert.deepEqual(fired, ['Scatter']);
  assert.equal(loadout.magazine[1], 5);
  loadout.magazine[1] = 0;
  assert.equal(reloadWeapon(loadout), true);
  updateWeapons(loadout, WEAPONS[1].reload, false, () => {});
  assert.equal(loadout.magazine[1], 6);
  assert.equal(loadout.reserve[1], 24);

  const target = spawnWave(1, createRandom(4), { x: 0, z: 8 })[0];
  assert.equal(damageZombie(target, ENEMY_TYPES.walker.hp), true);
  assert.equal(target.alive, false);
  process.stdout.write('progression: waves, bosses, summons, combat values, movement, ammo and seeded runs passed\n');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
