import { COMBO, ENEMY_TYPES, GAME_SEED, PLAYER, WAVE, WEAPONS as WEAPON_SETTINGS } from './config.js';
import { createRandom, seedFromLocation } from './random.js';
import { createInput } from './input.js';
import { createPlayer, damagePlayer, updatePlayer } from './player.js';
import { damageZombie, detonatePhotonBomb, spawnEnemy, spawnWave, updateZombies } from './zombies.js';
import { createWeapons, reloadWeapon, resetWeapons, selectWeapon, updateWeapons } from './weapons.js';
import { createRenderer } from './render.js';
import { createHUD } from './hud.js';
import { createAudio } from './audio.js';
import { fireShot, setupShot } from './shots.js';

const canvas = document.querySelector('#world');
const rng = createRandom(seedFromLocation() || GAME_SEED);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const hud = createHUD();
const audio = createAudio();

const game = {
  mode: 'menu', elapsed: 0, score: 0, kills: 0, combo: 1, comboClock: 0,
  lives: PLAYER.lives, wave: 0, waveKills: 0, waveTotal: 0, waveDelay: 0,
  player: createPlayer(), zombies: [], entities: [], projectiles: [], effects: [],
  particles: [], tracers: [], weapons: createWeapons(), rng, world: renderer.world,
  objective: 'Hold the plaza', objectiveDetail: 'Eliminate all hostiles',
};
input.mouseX = canvas.clientWidth / 2;
input.mouseY = canvas.clientHeight / 2;

function syncEnemyViews() {
  game.entities = game.zombies;
  for (const enemy of game.zombies) enemy.max ??= enemy.maxHp;
}

function releaseInput() {
  input.active = false;
  input.releasePointer();
}

function setMode(mode) {
  game.mode = mode;
  hud.showMode(mode);
  if (mode !== 'playing') releaseInput();
  else input.active = true;
}

function clearCombat() {
  game.zombies = [];
  game.entities = game.zombies;
  game.projectiles.length = 0;
  game.particles.length = 0;
  game.tracers.length = 0;
  game.effects.length = 0;
}

function startWave(number) {
  game.zombies = spawnWave(number, rng, game.player);
  game.wave = number;
  game.waveKills = 0;
  game.waveTotal = game.zombies.length;
  game.waveDelay = 0;
  game.projectiles.length = 0;
  syncEnemyViews();
  if (number === 5) {
    game.objective = 'Break the Gatebreaker';
    game.objectiveDetail = 'Boss wave · keep moving';
    hud.showToast('GATEBREAKER INBOUND', 1900);
  } else if (number === WAVE.final) {
    game.objective = 'Defeat FinalBoss';
    game.objectiveDetail = 'Final wave · no retreat';
    hud.showToast('FINAL BOSS · NO RETREAT', 1900);
  } else {
    game.objective = 'Hold the plaza';
    game.objectiveDetail = 'Eliminate all hostiles';
    hud.showToast(`WAVE ${String(number).padStart(2, '0')} · INCOMING`, 1500);
  }
  hud.update(game);
}

function startRun() {
  releaseInput();
  game.elapsed = 0;
  game.score = 0;
  game.kills = 0;
  game.combo = 1;
  game.comboClock = 0;
  game.lives = PLAYER.lives;
  game.wave = 0;
  game.waveKills = 0;
  game.waveTotal = 0;
  game.waveDelay = 0;
  game.player = createPlayer();
  resetWeapons(game.weapons);
  clearCombat();
  audio.unlock();
  setMode('playing');
  startWave(1);
  input.active = true;
  hud.update(game);
}

function endRun(mode) {
  if (game.mode === 'gameover' || game.mode === 'victory') return;
  setMode(mode);
  hud.setBoss(null);
  hud.update(game);
}

function loseLife(amount, source) {
  if (!damagePlayer(game.player, amount)) return;
  audio.hit();
  hud.flashDamage();
  game.combo = 1;
  game.comboClock = 0;
  if (game.player.hp > 0) return;

  game.lives -= 1;
  if (game.lives <= 0) {
    endRun('gameover');
    return;
  }
  game.player.hp = PLAYER.hp;
  game.player.shield = PLAYER.shield;
  game.player.x = 0;
  game.player.z = 12;
  game.player.invulnerable = 1.8;
  hud.showToast(source === 'acid' ? 'WARDEN RECOVERED · ACID HIT' : 'WARDEN RECOVERED', 1500);
}

function scoreKill(enemy, multiplier = 1) {
  game.waveKills += 1;
  game.kills += 1;
  game.combo = game.comboClock > 0 ? Math.min(COMBO.cap, game.combo + 1) : 1;
  game.comboClock = COMBO.seconds;
  game.score += Math.round(ENEMY_TYPES[enemy.type].score * game.combo * multiplier);
  game.effects.push({ kind: 'impact', x: enemy.x, z: enemy.z, life: 0.32, color: 0xd9f36a });
  audio.kill();
}

function damageEnemy(enemy, amount) {
  if (!enemy?.alive) return false;
  const killed = damageZombie(enemy, amount);
  if (killed) scoreKill(enemy);
  else game.effects.push({ kind: 'impact', x: enemy.x, z: enemy.z, life: 0.16, color: 0xff9d79 });
  return killed;
}

function shoot(spec) {
  const hits = fireShot(game, spec, rng, damageEnemy);
  audio.fire(game.weapons.selected);
  if (hits) game.weapons.hits = (game.weapons.hits || 0) + hits;
}

function useBomb() {
  const previousKills = game.waveKills;
  const triggered = detonatePhotonBomb(game, game.player, rng);
  if (!triggered) return;
  hud.flashBomb();
  audio.bomb();
  game.kills += game.waveKills - previousKills;
}

function chooseWeapon(number) {
  selectWeapon(game.weapons, number);
  game.player.weapon = game.weapons.selected;
  if (game.weapons.magazine[number] === 0 && game.weapons.reserve[number] > 0) reloadWeapon(game.weapons);
}

function togglePause() {
  if (game.mode === 'playing') setMode('paused');
  else if (game.mode === 'paused') setMode('playing');
}

function updateAim() {
  renderer.updateCamera(game);
  if (document.pointerLockElement === canvas && (input.lookX || input.lookY)) {
    input.mouseX = Math.max(0, Math.min(canvas.clientWidth, input.mouseX + input.lookX));
    input.mouseY = Math.max(0, Math.min(canvas.clientHeight, input.mouseY + input.lookY));
  }
  const target = renderer.worldAt(input.mouseX, input.mouseY);
  const dx = target.x - game.player.x;
  const dz = target.z - game.player.z;
  const length = Math.hypot(dx, dz) || 1;
  game.player.aimX = dx / length;
  game.player.aimZ = dz / length;
}

function updateEffects(dt) {
  for (let i = game.effects.length - 1; i >= 0; i -= 1) {
    const effect = game.effects[i];
    effect.life -= dt;
    if (effect.life <= 0) game.effects.splice(i, 1);
  }
  for (let i = game.tracers.length - 1; i >= 0; i -= 1) {
    game.tracers[i].life -= dt;
    if (game.tracers[i].life <= 0) game.tracers.splice(i, 1);
  }
}

function update(dt) {
  if (game.previewMode || game.mode !== 'playing') return;
  const frameTime = Math.min(dt, 0.05);
  game.elapsed += frameTime;
  updateAim();
  updatePlayer(game.player, input.keys, input.pressed, frameTime, game.world.obstacles, game.effects);
  game.player.weapon = game.weapons.selected;

  if (input.pressed.has('1')) chooseWeapon(0);
  if (input.pressed.has('2')) chooseWeapon(1);
  if (input.pressed.has('3')) chooseWeapon(2);
  if (input.pressed.has('wheelUp')) chooseWeapon((game.weapons.selected + 2) % 3);
  if (input.pressed.has('wheelDown')) chooseWeapon((game.weapons.selected + 1) % 3);
  if (input.pressed.has('r')) reloadWeapon(game.weapons);
  if (input.pressed.has('e')) useBomb();

  updateWeapons(game.weapons, frameTime, input.firing, shoot);
  const previousKills = game.waveKills;
  const beforeSummons = game.zombies.length;
  updateZombies(game, frameTime, game.world.obstacles, loseLife, rng);
  game.waveTotal += game.zombies.length - beforeSummons;
  game.kills += game.waveKills - previousKills;
  syncEnemyViews();
  updateEffects(frameTime);
  game.comboClock = Math.max(0, game.comboClock - frameTime);
  if (game.comboClock === 0) game.combo = 1;

  const remaining = game.zombies.some(enemy => enemy.alive);
  if (!remaining && game.waveDelay <= 0) {
    game.waveDelay = 2.2;
    hud.showToast(game.wave === WAVE.final ? 'FINAL BREACH CLEARED' : `WAVE ${game.wave} CLEARED`, 1800);
  }
  if (game.waveDelay > 0) {
    game.waveDelay -= frameTime;
    if (game.waveDelay <= 0) {
      if (game.wave >= WAVE.final) endRun('victory');
      else startWave(game.wave + 1);
    }
  }
}

document.querySelector('#start-btn')?.addEventListener('click', startRun);
document.querySelector('#redeploy-btn')?.addEventListener('click', startRun);
document.querySelector('#resume-btn')?.addEventListener('click', togglePause);
document.querySelector('#how-btn')?.addEventListener('click', () => setMode('how'));
document.querySelector('#best-btn')?.addEventListener('click', () => {
  hud.showToast(`PERSONAL BEST · ${String(Number(localStorage.getItem('shoulderfall-best') || 0)).padStart(6, '0')}`, 1800);
});
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => setMode('menu')));
document.querySelectorAll('.weapon').forEach(button => button.addEventListener('click', () => chooseWeapon(Number(button.dataset.weapon))));
window.addEventListener('keydown', event => {
  if ((event.key === 'p' || event.key === 'P' || event.key === 'Escape') && (game.mode === 'playing' || game.mode === 'paused')) togglePause();
  if (event.key.toLowerCase() === 'm') {
    game.muted = !game.muted;
    audio.setEnabled(!game.muted);
    hud.showToast(game.muted ? 'AUDIO MUTED' : 'AUDIO ONLINE', 900);
  }
  if (event.key.toLowerCase() === 'r' && (game.mode === 'gameover' || game.mode === 'victory')) startRun();
  if (event.key === 'Escape' && (game.mode === 'gameover' || game.mode === 'victory')) setMode('menu');
});
canvas.addEventListener('pointerdown', event => {
  if (input.active && event.button === 0 && document.pointerLockElement !== canvas) {
    const lock = canvas.requestPointerLock?.();
    lock?.catch?.(() => {});
  }
});

function debugSpawn(type, x = 0, z = -12) {
  const enemy = spawnEnemy(type, game.wave || 1, rng, game.player, { x, z });
  enemy.max = enemy.maxHp;
  game.zombies.push(enemy);
  game.waveTotal += 1;
  syncEnemyViews();
  return enemy;
}

window.shoulderfall = {
  start: startRun,
  restart: startRun,
  pause: togglePause,
  fire: () => shoot({ ...WEAPON_SPEC(), pellets: 1, spread: 0 }),
  spawn: debugSpawn,
  damage: (type, amount) => damageEnemy(game.zombies.find(enemy => enemy.type === type && enemy.alive), amount),
  forceWave: number => startWave(Math.max(1, Math.min(WAVE.final, Number(number) || 1))),
  win: () => endRun('victory'),
  lose: () => { game.player.hp = 0; game.lives = 0; endRun('gameover'); },
  killAll: () => game.zombies.forEach(enemy => { if (enemy.alive && damageZombie(enemy, enemy.hp)) scoreKill(enemy); }),
  getState: () => ({
    mode: game.mode, wave: game.wave, score: game.score, kills: game.kills,
    lives: game.lives, hostiles: game.zombies.filter(enemy => enemy.alive).map(({ type, hp, x, z }) => ({ type, hp, x, z })),
    waveTotal: game.waveTotal, waveKills: game.waveKills, hp: game.player.hp, shield: game.player.shield,
    weapon: game.weapons.selected, shots: game.weapons.shots, ammo: [...game.weapons.magazine], reserve: [...game.weapons.reserve],
    player: { x: game.player.x, z: game.player.z, aimX: game.player.aimX, aimZ: game.player.aimZ },
  }),
};

function WEAPON_SPEC() {
  return WEAPON_SETTINGS[game.weapons.selected];
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  setupShot(shot, game, { startRun, startWave, showMode: setMode });
  game.previewMode = ['start', 'play', 'dash', 'end'].includes(shot);
}
else setMode('menu');

let previousTime = performance.now();
function frame(time) {
  const dt = Math.min(0.05, (time - previousTime) / 1000);
  previousTime = time;
  update(dt);
  renderer.draw(game, dt);
  hud.update(game);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
