/**
 * Brain Trainer — audio.js
 * Audio manager using Web Audio API for sound effects;
 * gracefully silent if audio is unavailable or disabled.
 */

const AudioManager = (() => {
  let ctx        = null;
  let prefs      = null;
  let bgNode     = null;  // background music oscillator composite
  let bgGain     = null;
  let masterGain = null;
  let fxGain     = null;
  let initialized= false;

  /* ── Prefs shorthand ── */
  function loadPrefs() {
    prefs = Storage.audio.get();
  }

  /* ── Init AudioContext on first user gesture ── */
  function ensureContext() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = ctx.createGain();
      masterGain.connect(ctx.destination);

      fxGain = ctx.createGain();
      fxGain.connect(masterGain);

      bgGain = ctx.createGain();
      bgGain.connect(masterGain);

      applyVolumes();
      return true;
    } catch {
      return false;
    }
  }

  function applyVolumes() {
    if (!ctx) return;
    loadPrefs();
    masterGain.gain.value = prefs.masterVolume ?? 0.7;
    fxGain.gain.value     = prefs.effectsEnabled ? (prefs.effectsVolume ?? 0.8) : 0;
    bgGain.gain.value     = prefs.musicEnabled   ? (prefs.musicVolume   ?? 0.4) : 0;
  }

  /* ============================================================
     SOUND SYNTHESIS (no external audio files needed)
     Every effect is generated programmatically via Web Audio API
     ============================================================ */

  /** Play a short tone burst */
  function tone(frequency, duration, type = 'sine', gainValue = 0.3, delay = 0) {
    if (!ensureContext()) return;
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(fxGain);

    osc.type            = type;
    osc.frequency.value = frequency;
    gain.gain.value     = gainValue;

    const t = ctx.currentTime + delay;
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  /** White noise burst */
  function noise(duration, gainValue = 0.15) {
    if (!ensureContext()) return;
    const bufferSize = ctx.sampleRate * duration;
    const buffer     = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data       = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type  = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value         = 0.5;

    const gain = ctx.createGain();
    gain.gain.value = gainValue;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(fxGain);

    const t = ctx.currentTime;
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    source.start(t);
    source.stop(t + duration + 0.01);
  }

  /* ============================================================
     NAMED SOUND EFFECTS
     ============================================================ */

  const SFX = {
    click() {
      tone(800,  0.06, 'square', 0.15);
      tone(1200, 0.04, 'square', 0.08, 0.06);
    },

    success() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.15, 'sine', 0.25, i * 0.08));
    },

    fail() {
      tone(300, 0.2, 'sawtooth', 0.2);
      tone(200, 0.3, 'sawtooth', 0.15, 0.15);
    },

    reward() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.12, 'sine', 0.3, i * 0.06));
      tone(2093, 0.3, 'sine', 0.2, 0.4);
    },

    levelUp() {
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.1, 'triangle', 0.3, i * 0.07));
      tone(2093, 0.5, 'sine', 0.35, 0.55);
    },

    countdown() {
      tone(880,  0.08, 'triangle', 0.2);
    },

    countdownFinal() {
      tone(1174, 0.12, 'triangle', 0.3);
      tone(1318, 0.08, 'triangle', 0.2, 0.1);
    },

    balloonPop() {
      noise(0.12, 0.35);
      tone(200, 0.1, 'sawtooth', 0.1, 0.02);
    },

    trainArrive() {
      [220, 330, 440, 330, 220].forEach((f, i) => tone(f, 0.1, 'sawtooth', 0.18, i * 0.08));
    },

    trainMove() {
      // rhythmic clickety-clack
      [150, 180].forEach((f, i) => tone(f, 0.04, 'square', 0.1, i * 0.15));
    },

    switchFlip() {
      tone(600, 0.05, 'square', 0.15);
      tone(400, 0.05, 'square', 0.1, 0.06);
    },

    drag() {
      tone(400, 0.04, 'sine', 0.1);
    },

    drop() {
      tone(700, 0.06, 'triangle', 0.15);
      tone(500, 0.08, 'triangle', 0.1, 0.05);
    },

    gameOver() {
      [440, 392, 349, 294, 262].forEach((f, i) => tone(f, 0.18, 'triangle', 0.25, i * 0.12));
    },

    achievement() {
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => {
        tone(f, 0.1, 'sine', 0.3, i * 0.05);
      });
    },

    notification() {
      tone(880, 0.08, 'sine', 0.2);
      tone(1100, 0.06, 'sine', 0.15, 0.1);
    },

    newHighScore() {
      // Fanfare
      [523, 659, 784, 784, 1047].forEach((f, i) => tone(f, 0.15, 'triangle', 0.35, i * 0.1));
      [1047, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.15, 'sine', 0.4, 0.6 + i * 0.1));
    },
  };

  /* ============================================================
     BACKGROUND MUSIC (simple ambient loop)
     ============================================================ */

  let bgInterval   = null;
  let bgPlaying    = false;

  const SCALE = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88]; // C major

  function startBgMusic() {
    if (!ensureContext() || bgPlaying || !prefs.musicEnabled) return;
    bgPlaying   = true;
    let step    = 0;
    const notes = [0, 2, 4, 2, 4, 6, 4, 2];

    bgInterval = setInterval(() => {
      if (!prefs.musicEnabled) return;
      const freq = SCALE[notes[step % notes.length]];
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(bgGain);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      osc.start(t);
      osc.stop(t + 1.85);
      step++;
    }, 800);
  }

  function stopBgMusic() {
    bgPlaying = false;
    if (bgInterval) { clearInterval(bgInterval); bgInterval = null; }
  }

  /* ============================================================
     PUBLIC API
     ============================================================ */

  function init() {
    loadPrefs();
    // Attach click handler to start AudioContext on first interaction
    document.addEventListener('click', () => {
      if (!initialized) {
        initialized = true;
        ensureContext();
        if (prefs.musicEnabled) startBgMusic();
      }
    }, { once: true });
  }

  function play(name) {
    loadPrefs();
    if (!prefs.effectsEnabled) return;
    if (!ensureContext()) return;
    try { SFX[name]?.(); } catch { /* silent fail */ }
  }

  function setMasterVolume(v) {
    prefs.masterVolume = v;
    Storage.audio.set({ masterVolume: v });
    if (masterGain) masterGain.gain.value = v;
  }

  function setMusicVolume(v) {
    prefs.musicVolume = v;
    Storage.audio.set({ musicVolume: v });
    if (bgGain) bgGain.gain.value = prefs.musicEnabled ? v : 0;
  }

  function setFxVolume(v) {
    prefs.effectsVolume = v;
    Storage.audio.set({ effectsVolume: v });
    if (fxGain) fxGain.gain.value = prefs.effectsEnabled ? v : 0;
  }

  function toggleMusic(enabled) {
    prefs.musicEnabled = enabled;
    Storage.audio.set({ musicEnabled: enabled });
    if (bgGain) bgGain.gain.value = enabled ? (prefs.musicVolume ?? 0.4) : 0;
    if (enabled && !bgPlaying) startBgMusic();
    if (!enabled) stopBgMusic();
  }

  function toggleFx(enabled) {
    prefs.effectsEnabled = enabled;
    Storage.audio.set({ effectsEnabled: enabled });
    if (fxGain) fxGain.gain.value = enabled ? (prefs.effectsVolume ?? 0.8) : 0;
  }

  function getPrefs() { return { ...prefs }; }

  return {
    init,
    play,
    startBgMusic,
    stopBgMusic,
    setMasterVolume,
    setMusicVolume,
    setFxVolume,
    toggleMusic,
    toggleFx,
    getPrefs,
    SFX,
  };
})();

window.AudioManager = AudioManager;
