/**
 * METAL SLUG SOUND & MUSIC ENGINE
 * Powered by Web Audio API & Web Speech Synthesis
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.masterGain = null;
    this.isMutedBgm = false;
    this.isMutedSfx = false; // SFX unmuted by default
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.speechAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;
    this.bgmAudio = null;
    this.menuBgmAudio = null;
    this.havocBgmAudio = null;
    // Narrator cooldown (ms) so the lector doesn't spam rapid-fire announcements
    this.lastSpeakTime = 0;
    this.speakCooldown = 1500;

    // Muzyka z assets/music.json (wczytywana w game.js przed startem)
    this.musicTracks = []; // [{id, name, file, type, loop, volume}]
    this.currentTrackId = null;
    this.currentTrackType = 'normal'; // 'normal' | 'boss'

    // Default comfortable sound levels (Master: 25%, BGM: 35%, SFX: 55%)
    // Keeps music and narrator from overpowering the game.
    this.masterVolume = 1.0;
    this.bgmVolume = 0.35;
    this.menuVolume = 0.35;
    this.sfxVolume = 1.0;

    // Load persisted preferences if available
    try {
      if (typeof localStorage !== 'undefined') {
        const savedMaster = localStorage.getItem('wujasowo_master_vol');
        if (savedMaster !== null) this.masterVolume = Math.max(0, Math.min(1, parseFloat(savedMaster)));
        const savedBgm = localStorage.getItem('wujasowo_bgm_vol');
        if (savedBgm !== null) this.bgmVolume = Math.max(0, Math.min(1, parseFloat(savedBgm)));
        const savedSfx = localStorage.getItem('wujasowo_sfx_vol');
        if (savedSfx !== null) this.sfxVolume = Math.max(0, Math.min(1, parseFloat(savedSfx)));
      }
    } catch (e) {}
  }

  init() {
    if (this.ctx) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
        this.sfxGain.connect(this.masterGain);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
        this.bgmGain.connect(this.masterGain);
      }
    } catch (e) {
      console.warn("AudioContext init error:", e);
      this.ctx = null;
    }

    // Load the uploaded game theme MP3
    try {
      this.bgmAudio = document.getElementById('bgm-theme');
      if (!this.bgmAudio && typeof Audio !== 'undefined') {
        this.bgmAudio = new Audio('assets/theme.mp3');
      }
      if (this.bgmAudio) {
        this.bgmAudio.loop = true;
        this.bgmAudio.volume = Math.max(0, Math.min(1, this.masterVolume * this.bgmVolume));
      }
    } catch (e) {
      console.warn("BGM audio init error:", e);
    }

    // Load the menu / hero selection MP3
    try {
      this.menuBgmAudio = document.getElementById('bgm-menu');
      if (!this.menuBgmAudio && typeof Audio !== 'undefined') {
        this.menuBgmAudio = new Audio('assets/cybernetic-dawn.mp3');
      }
      if (this.menuBgmAudio) {
        this.menuBgmAudio.loop = true;
        this.menuBgmAudio.volume = Math.max(0, Math.min(1, this.masterVolume * this.menuVolume));
      }
    } catch (e) {
      console.warn("Menu BGM audio init error:", e);
    }

    // Load the Havoc boss fight MP3
    try {
      this.havocBgmAudio = document.getElementById('bgm-havoc');
      if (!this.havocBgmAudio && typeof Audio !== 'undefined') {
        this.havocBgmAudio = new Audio('assets/havoc-boss.mp3');
      }
      if (this.havocBgmAudio) {
        this.havocBgmAudio.loop = true;
        this.havocBgmAudio.volume = Math.max(0, Math.min(1, this.masterVolume * this.bgmVolume));
      }
    } catch (e) {
      console.warn("Havoc boss BGM audio init error:", e);
    }

    // Warm up speech synthesis voices
    try {
      if (this.speechAvailable && window.speechSynthesis) {
        window.speechSynthesis.getVoices();
      }
    } catch (e) {}

    // Pre-generate a single noise buffer for BGM noise (hi-hat/snare/kick) so we
    // don't allocate a new AudioBuffer every ~93ms during scheduleBgmLoop.
    try {
      if (this.ctx) {
        const noiseDuration = 0.5; // seconds, enough to cover any single noise hit
        const bufferSize = Math.ceil(this.ctx.sampleRate * noiseDuration);
        this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
    } catch (e) {
      console.warn("Noise buffer init error:", e);
      this.noiseBuffer = null;
    }
  }

  ensureContext() {
    try {
      if (!this.ctx) this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return Boolean(this.ctx);
    } catch (e) {
      return false;
    }
  }

  // Announcer Voice Synthesizer — DISABLED (no voice narration, SFX only)
  speak(text) {
    // Voice narration disabled — keep only sound effects
    return;
  }

  // --- Sound Effects Generation ---

  playPistol() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(750, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.09);

    // Click snap
    this.playNoise(0.04, 0.4, 2500, 'bandpass');
  }

  // --- UNIQUE HERO WEAPON SFX ---

  // Badziejek's Blue Futuristic Plasma Rifle
  playPlasmaBlue() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1100, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.08);

    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.09);

    this.playNoise(0.04, 0.35, 4500, 'bandpass');
  }

  // Alsoomese's Heavy Pink Laser Cannon
  playLaserPink() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1600, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.16);

    gain.gain.setValueAtTime(0.65, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.17);

    // High energy electric sizzle
    this.playNoise(0.15, 0.45, 2200, 'highpass');
  }

  // Marewik's Tactical Heavy Green Rifle
  playPlasmaGreen() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.12);

    gain.gain.setValueAtTime(0.55, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.13);

    this.playNoise(0.08, 0.5, 1200, 'lowpass');
  }

  // Special Ability Power-Up Activation SFX
  playSpecialActivate() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.35);

    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.41);

    this.playNoise(0.3, 0.5, 3000, 'bandpass');
  }

  playMachineGun() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(950, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.07);

    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.07);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.07);

    this.playNoise(0.05, 0.5, 3200, 'highpass');
  }

  playShotgun() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    // Sub-bass heavy impact
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.35);

    gain.gain.setValueAtTime(1.0, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.35);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.36);

    // Blast wave noise
    this.playNoise(0.3, 0.9, 1200, 'lowpass');
  }

  playRocket() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(600, t + 0.25);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.25);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.26);

    this.playNoise(0.25, 0.5, 800, 'bandpass');
  }

  playGrenadeThrow() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(1200, t + 0.15);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.16);
  }

  playKnife() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.12);

    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.13);

    this.playNoise(0.08, 0.4, 4000, 'highpass');
  }

  playExplosion(intensity = 1.0) {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    // Bass rumble
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120 * intensity, t);
    osc.frequency.exponentialRampToValueAtTime(25, t + 0.4 * intensity);

    gain.gain.setValueAtTime(0.8 * intensity, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4 * intensity);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.45 * intensity);

    // Fiery noise roar
    this.playNoise(0.4 * intensity, 0.8 * intensity, 600, 'lowpass');
  }

  playSlugCannon() {
    if (this.isMutedSfx) return;
    this.playShotgun();
    this.playExplosion(1.4);
  }

  playJump() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.12);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.13);
  }

  playItemPickup() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const notes = [440, 554, 659, 880];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.05);

      gain.gain.setValueAtTime(0.3, t + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, t + idx * 0.05 + 0.08);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t + idx * 0.05);
      osc.stop(t + idx * 0.05 + 0.09);
    });
  }

  playPowSalute() {
    if (this.isMutedSfx) return;
    this.ensureContext();
    this.speak("Thank you!");
    this.playItemPickup();
  }

  playVehicleEnter() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    // Mechanical engine rev & clank
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.25);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.31);
    this.speak("OK!");
  }

  playEnemyHit() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.06);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.07);
  }

  playEnemyDeath() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(450, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.18);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.19);
  }

  playBossAlarm() {
    if (this.isMutedSfx || !this.ensureContext() || !this.ctx) return;
    const t = this.ctx.currentTime;

    for (let i = 0; i < 4; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(650, t + i * 0.25);
      osc.frequency.setValueAtTime(400, t + i * 0.25 + 0.12);

      gain.gain.setValueAtTime(0.4, t + i * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.01, t + i * 0.25 + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t + i * 0.25);
      osc.stop(t + i * 0.25 + 0.23);
    }
  }

  playNoise(duration, gainVal, filterFreq, filterType = 'lowpass') {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start();
  }

  // --- Wczytaj definicje muzyki z assets/music.json (wywoływane z game.js) ---
  loadMusic(musicData) {
    this.musicTracks = musicData.music || [];
    console.log('[AUDIO] Wczytano utwory muzyczne:', this.musicTracks.length);
  }

  // Znajdź utwór po id
  getTrack(trackId) {
    return this.musicTracks.find(t => t.id === trackId) || null;
  }

  // Znajdź pierwszy utwór danego typu (normal / boss)
  getTrackByType(type) {
    return this.musicTracks.find(t => t.type === type) || null;
  }

  // Odtwórz utwór danego typu (normal lub boss)
  playMusicByType(type) {
    this.currentTrackType = type;
    const track = this.getTrackByType(type);
    if (!track) {
      console.warn(`[AUDIO] Brak utworu typu ${type} w music.json`);
      return;
    }
    this.playTrack(track);
  }

  // Odtwórz konkretny utwór
  playTrack(track) {
    if (this.isMutedBgm) return;
    this.ensureContext();

    this.currentTrackId = track.id;

    // Zatrzymaj poprzednią muzykę
    this.stopBgm();
    this.stopBossBgm();

    const url = track.file;
    let audioEl = null;

    // Użyj odpowiedniego elementu audio w zależności od typu
    if (track.type === 'boss') {
      audioEl = this.havocBgmAudio;
    } else {
      audioEl = this.bgmAudio;
    }

    if (!audioEl) {
      audioEl = new Audio(url);
      if (track.type === 'boss') {
        this.havocBgmAudio = audioEl;
      } else {
        this.bgmAudio = audioEl;
      }
    } else {
      audioEl.src = url;
    }

    audioEl.loop = track.loop !== false;
    audioEl.volume = Math.max(0, Math.min(1, (track.volume || 0.35) * this.masterVolume * this.bgmVolume));

    const playPromise = audioEl.play();
    if (playPromise !== undefined) {
      playPromise.catch(err => {
        console.warn(`[AUDIO] Odtwarzanie ${track.id} zablokowane lub nieudane:`, err);
        this.scheduleBgmLoop();
      });
    }
    this.bgmPlaying = true;
  }

  // --- Background Music Theme (Uploaded Game Theme MP3) ---

  startBgm() {
    // Odtwórz muzykę typu normal (plansza)
    this.playMusicByType('normal');
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmAudio) {
      this.bgmAudio.pause();
    }
    if (this.menuBgmAudio) {
      this.menuBgmAudio.pause();
    }
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // --- Menu / Hero Selection Background Music (Cybernetic Dawn) ---

  startMenuBgm() {
    if (this.isMutedBgm) return;
    this.ensureContext();
    if (!this.menuBgmAudio) {
      this.menuBgmAudio = document.getElementById('bgm-menu') || (typeof Audio !== 'undefined' ? new Audio('assets/cybernetic-dawn.mp3') : null);
    }
    if (this.menuBgmAudio) {
      this.menuBgmAudio.loop = true;
      this.menuBgmAudio.volume = Math.max(0, Math.min(1, this.masterVolume * this.menuVolume));
      const playPromise = this.menuBgmAudio.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          console.warn("Menu MP3 playback was blocked by browser or failed:", err);
        });
      }
    }
  }

  stopMenuBgm() {
    if (this.menuBgmAudio) {
      this.menuBgmAudio.pause();
    }
  }

  // --- Havoc Boss Background Music ---
  startBossBgm() {
    // Odtwórz muzykę typu boss
    this.playMusicByType('boss');
  }

  stopBossBgm() {
    if (this.havocBgmAudio) {
      this.havocBgmAudio.pause();
    }
  }

  scheduleBgmLoop() {
    if (!this.bgmPlaying || this.isMutedBgm || !this.ctx) return;

    const GC = window.GAME_CONFIG || {};
    const audioCfg = GC.audio || {};
    const tempo = audioCfg.bgmTempo !== undefined ? audioCfg.bgmTempo : 138; // BPM
    const stepDuration = 60 / tempo / 4; // 16th notes (seconds)

    // Bassline riff progression (Metal Slug military action groove)
    const bassPattern = [
      110, 110, 110, 130.81, 146.83, 146.83, 130.81, 110,
      98, 98, 98, 110, 130.81, 130.81, 123.47, 98,
      110, 110, 110, 130.81, 164.81, 164.81, 146.83, 130.81,
      82.41, 82.41, 98, 110, 123.47, 130.81, 146.83, 164.81
    ];

    const currentStep = this.bgmStep % bassPattern.length;
    const freq = bassPattern[currentStep];
    const t = this.ctx.currentTime;

    // Bass synth
    if (freq > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + stepDuration * 0.9);

      osc.connect(gain);
      gain.connect(this.bgmGain);

      osc.start(t);
      osc.stop(t + stepDuration);
    }

    // Drum beat: kick on 0, 4, 8, 12; snare on 4, 12; hi-hat every 2
    const beat = this.bgmStep % 16;
    if (beat === 0 || beat === 8) {
      // Kick drum
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(140, t);
      kickOsc.frequency.exponentialRampToValueAtTime(35, t + 0.1);

      kickGain.gain.setValueAtTime(0.4, t);
      kickGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);

      kickOsc.connect(kickGain);
      kickGain.connect(this.bgmGain);

      kickOsc.start(t);
      kickOsc.stop(t + 0.11);
    }

    if (beat === 4 || beat === 12) {
      // Snare drum
      this.playBgmNoise(0.12, 0.25, 1800);
    }

    if (beat % 2 === 0) {
      // Hi-hat
      this.playBgmNoise(0.04, 0.1, 7000);
    }

    this.bgmStep++;
    this.bgmTimer = setTimeout(() => {
      this.scheduleBgmLoop();
    }, stepDuration * 1000);
  }

  playBgmNoise(duration, volume, filterFreq) {
    if (!this.ctx || this.isMutedBgm) return;
    if (!this.noiseBuffer) return; // noise buffer failed to init

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);

    noise.start();
  }

  toggleBgm() {
    this.isMutedBgm = !this.isMutedBgm;
    if (this.isMutedBgm) {
      this.stopBgm();
    } else {
      this.startBgm();
    }
    return !this.isMutedBgm;
  }

  toggleSfx() {
    this.isMutedSfx = !this.isMutedSfx;
    return !this.isMutedSfx;
  }

  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, parseFloat(val) || 0));
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      } catch (e) {}
    }
    if (this.bgmAudio) {
      this.bgmAudio.volume = Math.max(0, Math.min(1, this.masterVolume * this.bgmVolume));
    }
    if (this.menuBgmAudio) {
      this.menuBgmAudio.volume = Math.max(0, Math.min(1, this.masterVolume * this.menuVolume));
    }
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('wujasowo_master_vol', this.masterVolume);
    } catch (e) {}
    return this.masterVolume;
  }

  setBgmVolume(val) {
    this.bgmVolume = Math.max(0, Math.min(1, parseFloat(val) || 0));
    if (this.ctx && this.bgmGain) {
      try {
        this.bgmGain.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);
      } catch (e) {}
    }
    if (this.bgmAudio) {
      this.bgmAudio.volume = Math.max(0, Math.min(1, this.masterVolume * this.bgmVolume));
    }
    if (this.menuBgmAudio) {
      this.menuBgmAudio.volume = Math.max(0, Math.min(1, this.masterVolume * this.menuVolume));
    }
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('wujasowo_bgm_vol', this.bgmVolume);
    } catch (e) {}
    return this.bgmVolume;
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, parseFloat(val) || 0));
    if (this.ctx && this.sfxGain) {
      try {
        this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      } catch (e) {}
    }
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('wujasowo_sfx_vol', this.sfxVolume);
    } catch (e) {}
    return this.sfxVolume;
  }

  changeVolume(delta) {
    return this.setMasterVolume(this.masterVolume + delta);
  }

  getMasterVolume() { return this.masterVolume; }
  getBgmVolume() { return this.bgmVolume; }
  getSfxVolume() { return this.sfxVolume; }
}

// Global Sound Instance
const audio = new SoundEngine();
if (typeof window !== 'undefined') {
  window.audio = audio;
}
