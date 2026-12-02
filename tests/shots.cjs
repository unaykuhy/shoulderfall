const assert = require('node:assert/strict');

async function main() {
  const [{ ENEMY_TYPES, WEAPONS }, { createRandom }, { createWeapons }, { spawnWave, damageZombie }, { fireShot, setupShot }] = await Promise.all([
    import('../game/src/config.js'), import('../game/src/random.js'), import('../game/src/weapons.js'),
    import('../game/src/zombies.js'), import('../game/src/shots.js'),
  ]);

  for (const slot of [0, 1, 2]) {
    const target = { id: slot + 1, type: 'walker', x: 0, z: 0, hp: 1, maxHp: 1, alive: true };
    const game = {
      player: { x: 0, z: 8, aimX: 0, aimZ: -1 },
      zombies: [target], tracers: [], weapons: createWeapons(),
    };
    game.weapons.selected = slot;
    const damage = (enemy, amount) => damageZombie(enemy, Math.max(amount, ENEMY_TYPES.walker.hp));
    const count = fireShot(game, { ...WEAPONS[slot], range: 40 }, createRandom(9), damage);
    assert.equal(count, 1, `${WEAPONS[slot].name} should eliminate a target in its lane`);
    assert.ok(game.tracers.length >= 1, 'a muzzle trail is produced for every pellet');
  }

  function freshGame() {
    return {
      mode: 'menu', score: 0, kills: 0, combo: 1, comboClock: 0, lives: 3,
      wave: 0, waveKills: 0, waveTotal: 0, player: { x: 0, z: 8, aimX: 0, aimZ: -1 },
      zombies: [], projectiles: [], effects: [], tracers: [], weapons: createWeapons(),
    };
  }
  for (const [name, wave] of [['start', 0], ['play', 5], ['dash', 8], ['end', 5]]) {
    const game = freshGame();
    const rng = createRandom(44);
    const actions = {
      startRun() { game.mode = 'playing'; game.zombies = []; game.waveTotal = 0; },
      startWave(number) { game.wave = number; game.zombies = spawnWave(number, rng, game.player); game.waveTotal = game.zombies.length; },
      showMode(mode) { game.mode = mode; },
    };
    setupShot(name, game, actions);
    assert.equal(game.wave, wave);
    if (name !== 'start') assert.ok(game.zombies.length > 0);
    if (name === 'play') assert.ok(game.zombies.some(enemy => enemy.type === 'gatebreaker'));
    if (name === 'dash') assert.ok(!game.zombies.some(enemy => enemy.boss));
    if (name === 'end') { assert.equal(game.mode, 'gameover'); assert.equal(game.lives, 0); }
  }
  process.stdout.write('shots: three weapon hits and four deterministic judging setups passed\n');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
