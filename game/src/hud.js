const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const pad = value => String(Math.max(0, Math.floor(value || 0))).padStart(6, '0');

/** Update the authored HTML cockpit without coupling it to the simulation. */
export function createHUD() {
  const ui = {
    overlay: $('#overlay'),
    hud: $('#hud'),
    bottom: $('#bottom-hud'),
    how: $('#how-overlay'),
    pause: $('#pause-overlay'),
    end: $('#end-overlay'),
    boss: $('#boss-hud'),
    reticle: $('#reticle'),
    toast: $('#toast'),
    score: $('#score'),
    combo: $('#combo'),
    wave: $('#wave'),
    wavebar: $('#wavebar'),
    hostiles: $('#hostiles'),
    waveName: $('#wave-name'),
    hpbar: $('#hpbar'),
    shieldbar: $('#shieldbar'),
    hptext: $('#hptext'),
    shieldtext: $('#shieldtext'),
    lives: $('#lives'),
    dashbar: $('#dashbar'),
    bombbar: $('#bombbar'),
    dashState: $('#dash-state'),
    bombState: $('#bomb-state'),
    ammo: [$('#ammo0'), $('#ammo1'), $('#ammo2')],
    bossbar: $('#bossbar'),
    bossLabel: $('#boss-hp-label'),
    objective: $('#objective'),
    objectiveSub: $('#objective-sub'),
    flash: $('#screen-flash'),
    damageFlash: $('#damage-flash'),
    pauseChip: $('#pause-chip'),
  };
  let lastBoss = null;
  let toastTimer = 0;

  function showToast(message, milliseconds = 1400) {
    if (!ui.toast) return;
    ui.toast.textContent = message;
    ui.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { ui.toast.hidden = true; }, milliseconds);
  }

  function showMode(mode) {
    const ended = mode === 'gameover' || mode === 'over' || mode === 'victory';
    if (ui.overlay) ui.overlay.hidden = mode !== 'menu';
    if (ui.how) ui.how.hidden = mode !== 'how';
    if (ui.pause) ui.pause.hidden = mode !== 'paused';
    if (ui.end) ui.end.hidden = !ended;
    if (ui.hud) ui.hud.hidden = mode !== 'playing' && mode !== 'paused';
    if (ui.bottom) ui.bottom.hidden = mode !== 'playing' && mode !== 'paused';
    if (ui.reticle) ui.reticle.hidden = mode !== 'playing';
    if (ui.pauseChip) ui.pauseChip.hidden = mode !== 'paused';
    if (mode !== 'playing' && ui.boss) ui.boss.hidden = true;
    if (ended) {
      const success = mode === 'victory';
      $('#end-kicker').textContent = success ? 'OPERATION COMPLETE' : 'WARDEN DOWN · OPERATION FAILED';
      $('#end-title').textContent = success ? 'THE LINE HOLDS' : 'THE PLAZA FALLS';
      $('#end-copy').textContent = success ? 'Dawn belongs to the living.' : 'The gate has fallen. The city goes dark.';
      $('#end-icon').textContent = success ? '✦' : '✕';
      $('#end-title').parentElement.dataset.result = mode;
    }
  }

  function setBoss(entity) {
    lastBoss = entity || null;
    if (!ui.boss) return;
    ui.boss.hidden = !entity;
    if (entity) {
      const full = Math.max(1, entity.max || entity.hp);
      const ratio = Math.max(0, Math.min(1, entity.hp / full));
      const finalBoss = entity.type === 'finalboss' || entity.type === 'FinalBoss';
      const name = ui.boss.querySelector('.boss-name span:first-child');
      if (name) name.textContent = finalBoss ? '☠ FINAL BOSS' : '☠ GATEBREAKER';
      ui.bossbar.style.width = `${ratio * 100}%`;
      ui.bossLabel.textContent = `${Math.max(0, Math.ceil(entity.hp))} / ${full}`;
    }
  }

  function update(game) {
    const p = game.player;
    if (!p) return;
    if (ui.score) ui.score.textContent = pad(game.score);
    if (ui.combo) ui.combo.innerHTML = `COMBO <b>x${Math.max(1, Math.min(8, game.combo || 1))}</b>`;
    if (ui.wave) ui.wave.textContent = `WAVE ${String(Math.max(1, game.wave || 1)).padStart(2, '0')}`;

    const enemies = (game.entities || []).filter(entity => !entity.dead && entity.hp > 0);
    const queued = game.queue?.length || 0;
    const defeated = game.kills || 0;
    const total = Math.max(1, defeated + enemies.length + queued);
    if (ui.wavebar) ui.wavebar.style.width = `${Math.min(100, defeated / total * 100)}%`;
    if (ui.hostiles) ui.hostiles.textContent = String(enemies.length + queued).padStart(2, '0');
    if (ui.waveName) {
      if (game.wave === 5) ui.waveName.textContent = 'GATEBREAKER RISING';
      else if (game.wave === 10) ui.waveName.textContent = 'FINAL BREACH';
      else if (game.wave >= 6) ui.waveName.textContent = 'THE LAST STAND';
      else if (game.wave >= 3) ui.waveName.textContent = 'MARKET DISTRICT';
      else ui.waveName.textContent = 'THE OUTER RING';
    }

    const hp = Math.max(0, Math.min(100, p.hp));
    const shield = Math.max(0, Math.min(60, p.shield));
    if (ui.hpbar) ui.hpbar.style.width = `${hp}%`;
    if (ui.shieldbar) ui.shieldbar.style.width = `${shield / 60 * 100}%`;
    if (ui.hptext) ui.hptext.textContent = String(Math.ceil(hp));
    if (ui.shieldtext) ui.shieldtext.textContent = String(Math.ceil(shield));
    if (ui.lives) {
      const count = Number.isFinite(game.lives) ? game.lives : 3;
      const label = ui.lives.querySelector('b');
      if (label) label.textContent = String(Math.max(0, count)).padStart(2, '0');
    }

    const dashCooldown = Math.max(0, p.dashCooldown || p.dashCd || 0);
    const bombCooldown = Math.max(0, p.bombCooldown || p.bombCd || 0);
    if (ui.dashbar) ui.dashbar.style.width = `${(1 - dashCooldown / 3) * 100}%`;
    if (ui.bombbar) ui.bombbar.style.width = `${(1 - bombCooldown / 20) * 100}%`;
    if (ui.dashState) ui.dashState.textContent = dashCooldown > 0 ? `${dashCooldown.toFixed(1)}s` : 'READY';
    if (ui.bombState) ui.bombState.textContent = bombCooldown > 0 ? `${bombCooldown.toFixed(1)}s` : 'READY';

    const weapons = game.weapons || [];
    const selected = p.weapon ?? weapons.selected ?? 0;
    const magazine = Array.isArray(weapons.magazine) ? weapons.magazine : null;
    const reserve = Array.isArray(weapons.reserve) ? weapons.reserve : null;
    const legacy = Array.isArray(weapons) ? weapons : null;
    const ammo = index => {
      if (magazine) return [magazine[index], reserve[index]];
      if (legacy?.[index]) return [legacy[index].mag, legacy[index].reserve];
      return null;
    };
    if (ui.ammo[0]) ui.ammo[0].textContent = '∞';
    const ammoOne = ammo(1), ammoTwo = ammo(2);
    if (ui.ammo[1] && ammoOne) ui.ammo[1].innerHTML = `${String(ammoOne[0]).padStart(2, '0')} <i>/ ${String(ammoOne[1]).padStart(2, '0')}</i>`;
    if (ui.ammo[2] && ammoTwo) ui.ammo[2].innerHTML = `${String(ammoTwo[0]).padStart(2, '0')} <i>/ ${String(ammoTwo[1]).padStart(2, '0')}</i>`;
    const slots = $$('.weapon');
    slots.forEach((slot, index) => slot.classList.toggle('active', index === selected));

    if (weapons.reloadTimer > 0) showToast(`RELOADING ${selected === 1 ? 'SCATTER' : 'SIDEARM'}`, 400);
    const boss = enemies.find(entity => entity.boss || entity.type === 'gatebreaker' || entity.type === 'finalboss' || entity.type === 'Gatebreaker' || entity.type === 'FinalBoss');
    if (boss !== lastBoss) setBoss(boss);
    else if (boss && ui.boss) setBoss(boss);

    const wave = game.wave || 1;
    const focus = wave === 5 ? 'BREAK THE GATEBREAKER' : wave === 10 ? 'DEFEAT THE FINAL BOSS' : 'HOLD THE PLAZA';
    if (ui.objective) ui.objective.textContent = focus;
    if (ui.objectiveSub) ui.objectiveSub.textContent = `${enemies.length + queued} HOSTILES REMAIN`;
    if (ui.end?.hidden === false) {
      $('#final-score').textContent = pad(game.score);
      $('#final-wave').textContent = String(Math.max(1, game.wave || 1)).padStart(2, '0');
      $('#final-kills').textContent = String(game.kills || 0).padStart(2, '0');
      const best = Math.max(Number(localStorage.getItem('shoulderfall-best') || 0), game.score || 0);
      localStorage.setItem('shoulderfall-best', String(best));
      $('#best-score').textContent = pad(best);
    }
  }

  function toggleInstructions() {
    if (ui.how) ui.how.hidden = !ui.how.hidden;
  }

  function flashDamage() {
    if (!ui.damageFlash) return;
    ui.damageFlash.classList.add('on');
    setTimeout(() => ui.damageFlash.classList.remove('on'), 120);
  }

  function flashBomb() {
    if (!ui.flash) return;
    ui.flash.classList.add('on');
    setTimeout(() => ui.flash.classList.remove('on'), 180);
  }

  return { update, showMode, setBoss, showToast, toggleInstructions, flashDamage, flashBomb };
}
