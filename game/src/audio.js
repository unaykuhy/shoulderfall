// Short synthesized cues keep the build self-contained and offline.
export function createAudio() {
  let context = null;
  let active = true;
  const AudioContextType = globalThis.AudioContext || globalThis.webkitAudioContext;
  function ping(frequency, duration, shape = 'sine') {
    if (!active || !AudioContextType) return;
    try {
      context ??= new AudioContextType();
      if (context.state === 'suspended') context.resume();
      const oscillator = context.createOscillator();
      const volume = context.createGain();
      oscillator.type = shape;
      oscillator.frequency.setValueAtTime(frequency, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(35, frequency * 0.58), context.currentTime + duration);
      volume.gain.setValueAtTime(0.035, context.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
      oscillator.connect(volume); volume.connect(context.destination);
      oscillator.start(); oscillator.stop(context.currentTime + duration);
    } catch { /* Audio can be unavailable in muted or headless browser sessions. */ }
  }
  return {
    unlock: () => ping(1, 0.01),
    fire(slot) { ping(slot === 1 ? 140 : slot === 2 ? 390 : 260, 0.06, 'triangle'); },
    hit() { ping(95, 0.16, 'sawtooth'); },
    kill() { ping(740, 0.1); },
    bomb() { ping(62, 0.35, 'sawtooth'); },
    setEnabled(value) { active = Boolean(value); },
  };
}
