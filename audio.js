// Web Audio mixer for Mapusa Alive: real Margao360 audio loops (loaded via base64 .txt for sandbox compatibility) + synthesized poder horn & bell chimes.
const TRACKS = {
  ambience: "assets/audio/ambience.txt",
  crowd: "assets/audio/crowd.txt",
  rain: "assets/audio/rain.txt",
  bells: "assets/audio/local-bells.txt",
  shops: "assets/audio/local-shops.txt",
  scooter: "assets/audio/local-scooter.txt",
  carnival: "assets/audio/carnival.txt",
  shigmo: "assets/audio/shigmo.txt",
  narkasur: "assets/audio/narkasur.txt",
  lanterns: "assets/audio/lanterns.txt",
  milagres: "assets/audio/ganesh.txt",
  zatra: "assets/audio/ganesh.txt",
  christmas: "assets/audio/christmas.txt"
};

function b64ToBuffer(b64) {
  const s = atob(b64.trim());
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out.buffer;
}

export function createAudioEngine() {
  let ctx = null;
  let musicGain = null;
  let ambGain = null;
  let sfxGain = null;
  let enabled = false;
  let musicVol = 0.72;
  let ambVol = 0.50;
  let activeMusic = null;
  let activeMode = "everyday";
  let rainActive = false;
  const buffers = new Map();
  const loops = new Map();

  function boot() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    musicGain = ctx.createGain();
    ambGain = ctx.createGain();
    sfxGain = ctx.createGain();
    musicGain.gain.value = enabled ? musicVol : 0;
    ambGain.gain.value = enabled ? ambVol : 0;
    sfxGain.gain.value = enabled ? 0.65 : 0;
    musicGain.connect(ctx.destination);
    ambGain.connect(ctx.destination);
    sfxGain.connect(ctx.destination);
  }

  async function loadBuffer(key) {
    if (!ctx || !TRACKS[key]) return null;
    if (buffers.has(key)) return buffers.get(key);
    try {
      const res = await fetch(TRACKS[key]);
      if (!res.ok) return null;
      const arr = b64ToBuffer(await res.text());
      const buf = await ctx.decodeAudioData(arr);
      buffers.set(key, buf);
      return buf;
    } catch {
      return null;
    }
  }

  async function ensureLoop(key, targetGain, initialVol = 0) {
    if (loops.has(key)) return loops.get(key);
    const buf = await loadBuffer(key);
    if (!buf || !ctx) return null;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = initialVol;
    src.connect(g);
    g.connect(targetGain);
    src.start();
    const entry = { src, gain: g };
    loops.set(key, entry);
    return entry;
  }

  async function syncMix() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const amb = await ensureLoop("ambience", ambGain, 0);
    if (amb) amb.gain.gain.setTargetAtTime(rainActive ? 0.25 : 0.65, t, 0.4);
    const crowd = await ensureLoop("crowd", ambGain, 0);
    if (crowd) {
      const busy = ["friday", "milagres", "zatra", "carnival", "shigmo", "narkasur"].includes(activeMode);
      crowd.gain.gain.setTargetAtTime(busy ? 0.55 : 0.16, t, 0.4);
    }
    const rain = await ensureLoop("rain", ambGain, 0);
    if (rain) rain.gain.gain.setTargetAtTime(rainActive ? 0.85 : 0.0, t, 0.35);

    const desiredMusic = TRACKS[activeMode] ? activeMode : null;
    if (activeMusic && activeMusic !== desiredMusic && loops.has(activeMusic)) {
      loops.get(activeMusic).gain.gain.setTargetAtTime(0, t, 0.45);
    }
    if (desiredMusic) {
      const m = await ensureLoop(desiredMusic, musicGain, 0);
      if (m) m.gain.gain.setTargetAtTime(0.68, t, 0.45);
    }
    activeMusic = desiredMusic;
  }

  async function toggle(on) {
    enabled = Boolean(on);
    boot();
    if (!ctx) return false;
    if (enabled && ctx.state === "suspended") {
      try { await ctx.resume(); } catch {}
    }
    const t = ctx.currentTime;
    musicGain.gain.setTargetAtTime(enabled ? musicVol : 0, t, 0.2);
    ambGain.gain.setTargetAtTime(enabled ? ambVol : 0, t, 0.2);
    sfxGain.gain.setTargetAtTime(enabled ? 0.65 : 0, t, 0.15);
    if (enabled) syncMix();
    return enabled;
  }

  function setMode(mode) {
    activeMode = mode;
    if (enabled) syncMix();
  }

  function setRain(on) {
    rainActive = Boolean(on);
    if (enabled) syncMix();
  }

  function setVolume(channel, value) {
    const v = Math.max(0, Math.min(1, Number(value)));
    if (channel === "music") {
      musicVol = v;
      if (musicGain && enabled) musicGain.gain.setTargetAtTime(v, ctx.currentTime, 0.1);
    } else {
      ambVol = v;
      if (ambGain && enabled) ambGain.gain.setTargetAtTime(v, ctx.currentTime, 0.1);
    }
  }

  function playHorn() {
    boot();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    for (const [offset, f0, f1] of [[0, 415, 385], [0.18, 430, 392]]) {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(f0, now + offset);
      osc.frequency.exponentialRampToValueAtTime(f1, now + offset + 0.12);
      osc2.frequency.setValueAtTime(f0 * 1.49, now + offset);
      filt.type = "bandpass";
      filt.frequency.value = 1150;
      filt.Q.value = 1.6;
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.28, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);
      osc.connect(filt);
      osc2.connect(filt);
      filt.connect(g);
      g.connect(enabled ? sfxGain : ctx.destination);
      osc.start(now + offset);
      osc2.start(now + offset);
      osc.stop(now + offset + 0.16);
      osc2.stop(now + offset + 0.16);
    }
  }

  function playBell() {
    if (!enabled || !ctx) return;
    const now = ctx.currentTime;
    const freqs = [293.66, 587.33, 880, 1174.66];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f * (i === 2 ? 1.015 : 1);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14 / (i + 1), now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 2.8 / (1 + i * 0.4));
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 2.9);
    });
  }

  return { toggle, setMode, setRain, setVolume, playHorn, playBell, get enabled() { return enabled; } };
}
