import { WEAPONS } from './config.js';

export function createWeapons() {
  return { selected: 0, magazine: [Infinity, 6, 12], reserve: [Infinity, 30, 48], fireTimer: 0, reloadTimer: 0, shots: 0 };
}

export function selectWeapon(loadout, index) {
  if (!Number.isInteger(index) || index < 0 || index >= WEAPONS.length) return false;
  if (loadout.selected !== index) { loadout.selected = index; loadout.fireTimer = 0; }
  return true;
}

export function reloadWeapon(loadout) {
  const slot = loadout.selected;
  const spec = WEAPONS[slot];
  if (!Number.isFinite(spec.capacity) || loadout.reloadTimer > 0 || loadout.magazine[slot] >= spec.capacity || loadout.reserve[slot] <= 0) return false;
  loadout.reloadTimer = spec.reload;
  return true;
}

export function finishReload(loadout) {
  const slot = loadout.selected;
  const spec = WEAPONS[slot];
  const need = Math.max(0, spec.capacity - loadout.magazine[slot]);
  const amount = Math.min(need, loadout.reserve[slot]);
  loadout.magazine[slot] += amount;
  loadout.reserve[slot] -= amount;
}

export function updateWeapons(loadout, dt, firing, onFire) {
  loadout.fireTimer = Math.max(0, loadout.fireTimer - dt);
  if (loadout.reloadTimer > 0) {
    loadout.reloadTimer = Math.max(0, loadout.reloadTimer - dt);
    if (loadout.reloadTimer === 0) finishReload(loadout);
    return;
  }
  if (!firing || loadout.fireTimer > 0) return;
  const spec = WEAPONS[loadout.selected];
  if (Number.isFinite(spec.capacity) && loadout.magazine[loadout.selected] === 0) { reloadWeapon(loadout); return; }
  loadout.fireTimer = spec.interval;
  if (Number.isFinite(spec.capacity)) loadout.magazine[loadout.selected] -= 1;
  loadout.shots += 1;
  onFire(spec);
}

export function resetWeapons(loadout) {
  loadout.selected = 0;
  loadout.magazine = [Infinity, 6, 12];
  loadout.reserve = [Infinity, 30, 48];
  loadout.fireTimer = 0;
  loadout.reloadTimer = 0;
  loadout.shots = 0;
}
