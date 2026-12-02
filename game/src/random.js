// Small seeded generator shared by wave spawns and cosmetic simulation choices.
export function createRandom(seed = 1) {
  let value = (Number(seed) >>> 0) || 1;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromLocation(search = globalThis.location?.search ?? '') {
  const text = new URLSearchParams(search).get('seed');
  if (!text) return 0;
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}
