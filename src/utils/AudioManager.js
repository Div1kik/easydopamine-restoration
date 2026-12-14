import { Storage } from './Storage.js';

class AudioManagerClass {
  constructor() {
    this.ctx = null;
    this.lastSoundTime = {};
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.pendingTrack = null;
    this.isMusicPlaying = false;
    this.wasPlayingBeforeHide = false;
    this.isAdPaused = false;

    const unlock = () => {
      this.unlockAudio();
      if (this.pendingTrack && !this.isMusicPlaying && !this.isMusicMuted() && !this.isAdPaused) {
        this.playEraMusic(this.pendingTrack);
      }
    };

    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });

    const pauseAudio = () => {
      if (this.isMusicPlaying) {
        this.wasPlayingBeforeHide = true;
        this.stopMusic();
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    };

    const resumeAudio = () => {
      if (document.hidden || this.isAdPaused) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.wasPlayingBeforeHide && !this.isMusicMuted()) {
        this.wasPlayingBeforeHide = false;
        this.playEraMusic(this.currentTrack || this.pendingTrack || 'menu');
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseAudio();
      else resumeAudio();
    });
    window.addEventListener('pagehide', pauseAudio);
    window.addEventListener('blur', pauseAudio);
    window.addEventListener('focus', resumeAudio);
  }

  suspendForAd() {
    this.isAdPaused = true;
    if (this.isMusicPlaying) {
      this.wasPlayingBeforeHide = true;
      this.stopMusic();
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeAfterAd() {
    this.isAdPaused = false;
    if (document.hidden) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.wasPlayingBeforeHide && !this.isMusicMuted()) {
      this.wasPlayingBeforeHide = false;
      this.playEraMusic(this.currentTrack || this.pendingTrack || 'menu');
    }
  }

  // Явная обработка событий VK Mini Apps (п. 2.2.5 правил):
  // при сворачивании приложения звук должен замолкать, при возврате — оживать.
  handleViewHide() {
    this.pauseForBackground();
  }

  handleViewRestore() {
    this.resumeFromBackground();
  }

  pauseForBackground() {
    if (this.isMusicPlaying) {
      this.wasPlayingBeforeHide = true;
      this.stopMusic();
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeFromBackground() {
    if (document.hidden || this.isAdPaused) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.wasPlayingBeforeHide && !this.isMusicMuted()) {
      this.wasPlayingBeforeHide = false;
      this.playEraMusic(this.currentTrack || this.pendingTrack || 'menu');
    }
  }

  init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    const isM = this.isMusicMuted();
    this.musicGain.gain.setValueAtTime(isM ? 0.0 : 0.28, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    const isS = this.isSfxDisabled();
    this.sfxGain.gain.setValueAtTime(isS ? 0.0 : 0.85, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);
  }

  unlockAudio() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended' && !this.isAdPaused && !document.hidden) {
      this.ctx.resume().catch(() => {});
    }
  }

  isSfxDisabled() {
    return Storage.isSfxMuted ? Storage.isSfxMuted() : false;
  }

  isMusicMuted() {
    return Storage.isMusicMuted ? Storage.isMusicMuted() : false;
  }

  toggleMusic() {
    this.unlockAudio();
    const willBeMuted = !this.isMusicMuted();
    if (Storage.setMusicMuted) Storage.setMusicMuted(willBeMuted);

    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(willBeMuted ? 0.0 : 0.28, this.ctx.currentTime);
    }
    if (!willBeMuted && !this.isMusicPlaying && this.pendingTrack && !this.isAdPaused) {
      this.playEraMusic(this.pendingTrack);
    } else if (willBeMuted && this.isMusicPlaying) {
      this.stopMusic();
    }
    return !willBeMuted;
  }

  toggleSfx() {
    this.unlockAudio();
    const willBeMuted = !this.isSfxDisabled();
    if (Storage.setSfxMuted) Storage.setSfxMuted(willBeMuted);

    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(willBeMuted ? 0.0 : 0.85, this.ctx.currentTime);
    }
    return !willBeMuted;
  }

  isMusicOn() {
    return !this.isMusicMuted();
  }

  isSfxOn() {
    return !this.isSfxDisabled();
  }

  throttle(key, minIntervalMs = 80) {
    const now = performance.now();
    if (this.lastSoundTime[key] && now - this.lastSoundTime[key] < minIntervalMs) {
      return false;
    }
    this.lastSoundTime[key] = now;
    return true;
  }

  createNoiseBuffer(durationSec = 0.3) {
    if (!this.ctx) return null;
    const bufferSize = Math.floor(this.ctx.sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  getToolPitchMult() {
    const skin = Storage.getActiveToolSkin ? Storage.getActiveToolSkin() : 'default';
    if (skin === 'gold') return 1.25;
    if (skin === 'jade') return 0.85;
    if (skin === 'damascus') return 1.15;
    if (skin === 'ruby') return 0.95;
    return 1.0;
  }

  playScrape(tier = 1) {
    this.playScrub(tier);
  }

  playScrub(tier = 1) {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx || !this.throttle('scraper', 150 + Math.random() * 90)) return;

    const t = this.ctx.currentTime;
    const pm = this.getToolPitchMult();
    const dur = 0.075 + Math.random() * 0.03;
    const noiseBuffer = this.createNoiseBuffer(dur);
    if (!noiseBuffer) return;

    // Скрип: короткий шероховатый шум через полосовой фильтр с лёгким уходом вниз
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const bpf = this.ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    const base = (950 + Math.min(tier, 4) * 120) * pm;
    bpf.frequency.setValueAtTime(base * (0.85 + Math.random() * 0.3), t);
    bpf.frequency.exponentialRampToValueAtTime(base * (0.7 + Math.random() * 0.2), t + dur);
    bpf.Q.setValueAtTime(1.1 + Math.random() * 0.5, t);

    const hpf = this.ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.setValueAtTime(220, t);

    const nGain = this.ctx.createGain();
    const peak = 0.11 + Math.random() * 0.04;
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(peak, t + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    noise.connect(bpf);
    bpf.connect(hpf);
    hpf.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + dur);

    // короткий металлический отзвук лезвия — «дзинь»
    const osc = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const ring = (2200 + Math.random() * 900) * pm;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(ring, t);
    osc.frequency.exponentialRampToValueAtTime(ring * 0.62, t + 0.045);
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(0.022 + Math.random() * 0.01, t + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.05);
    osc.connect(g2);
    g2.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  playBrush(tier = 1) {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx || !this.throttle('brush', 210 + Math.random() * 90)) return;

    const t = this.ctx.currentTime;
    const pm = this.getToolPitchMult();
    const dur = tier >= 4 ? 0.13 : 0.17;
    const noiseBuffer = this.createNoiseBuffer(dur);
    if (!noiseBuffer) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    const f0 = (tier >= 4 ? 2600 : 1500) * pm * (0.85 + Math.random() * 0.3);
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.linearRampToValueAtTime(f0 * 0.75, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.075 + Math.random() * 0.02, t + 0.035);
    gain.gain.linearRampToValueAtTime(0.0001, t + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + dur);
  }

  playSpray(tier = 1) {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx || !this.throttle('spray', 220 + Math.random() * 80)) return;

    const t = this.ctx.currentTime;
    const pm = this.getToolPitchMult();
    const dur = 0.15 + Math.random() * 0.05;
    const noiseBuffer = this.createNoiseBuffer(dur);
    if (!noiseBuffer) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const bpf = this.ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.Q.value = 0.8;
    const f0 = (3200 + Math.random() * 800) * pm;
    bpf.frequency.setValueAtTime(f0, t);
    bpf.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.07 + Math.random() * 0.02, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    noise.connect(bpf);
    bpf.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + dur);
  }

  playCloth(tier = 1) {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx || !this.throttle('cloth', 220 + Math.random() * 110)) return;

    const t = this.ctx.currentTime;
    const pm = this.getToolPitchMult();
    const dur = 0.17 + Math.random() * 0.05;
    const noiseBuffer = this.createNoiseBuffer(dur);
    if (!noiseBuffer) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    const f0 = (950 + Math.random() * 250) * pm;
    lpf.frequency.setValueAtTime(f0, t);
    lpf.frequency.linearRampToValueAtTime(f0 * 0.6, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.085 + Math.random() * 0.02, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    noise.connect(lpf);
    lpf.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + dur);
  }

  playShopBell() {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx) return;

    const times = [0.00, 0.08, 0.16];
    const freqs = [784.0, 880.0, 1046.5];
    freqs.forEach((freq, i) => {
      const t = this.ctx.currentTime + times[i];
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1800, t);

      osc.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  playRub() {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx || !this.throttle('rub', 70)) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.12);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playCoin() {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx) return;

    const freqs = [987.77, 1318.51];
    freqs.forEach((freq, i) => {
      const t = this.ctx.currentTime + i * 0.06;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playStarChime(step = 0) {
    this.playTaskChime(step);
  }

  playTaskChime(step = 0) {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50];
    const freq = notes[step % notes.length];
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.41);
  }

  playShine() {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx) return;

    const freqs = [1046.50, 659.25, 783.99, 1046.50];
    freqs.forEach((freq, idx) => {
      const delay = idx * 0.08;
      const t = this.ctx.currentTime + delay;

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.40);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.40);
    });
  }

  playClick() {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(900, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.04);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playBreakSnap() {
    if (this.isSfxDisabled() || this.isAdPaused) return;
    this.unlockAudio();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.05);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  playMusic(era = 'menu') {
    this.playEraMusic(era);
  }

  // Реверберация: импульс из затухающего шума. Даёт «объём помещения»,
  // без которого синтезированная музыка звучит сухо и дёшево.
  ensureReverb() {
    if (!this.ctx) return null;
    if (this.reverbSend) return this.reverbSend;

    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 2.4);
    const ir = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8);
      }
    }

    const conv = this.ctx.createConvolver();
    conv.buffer = ir;

    const wet = this.ctx.createGain();
    wet.gain.value = 0.32;
    conv.connect(wet);
    wet.connect(this.musicGain);

    const send = this.ctx.createGain();
    send.gain.value = 1;
    send.connect(conv);

    this.reverbSend = send;
    return send;
  }

  playEraMusic(era = 'menu') {
    this.unlockAudio();
    if (!this.ctx) return;
    this.pendingTrack = era;
    if (this.isMusicMuted() || this.isAdPaused) return;
    if (this.currentTrack === era && this.isMusicPlaying) return;

    this.stopMusic();
    this.currentTrack = era;
    this.isMusicPlaying = true;

    // Гармонические палитры: аккорды (полутоны от тоники) + мелодические ступени
    const ERAS = {
      menu:        { root: 196.00, chords: [[0, 7, 12], [0, 3, 7], [-2, 5, 10], [0, 5, 12]], melody: [12, 15, 19, 22] },
      egypt:       { root: 174.61, chords: [[0, 1, 7], [0, 5, 8], [0, 3, 7], [0, 1, 5]], melody: [12, 13, 19, 20] },
      antique:     { root: 164.81, chords: [[0, 4, 7], [0, 3, 7], [-2, 3, 8], [0, 5, 7]], melody: [12, 16, 19, 24] },
      europe:      { root: 164.81, chords: [[0, 4, 7], [0, 5, 9], [0, 3, 7], [0, 4, 9]], melody: [12, 16, 21, 24] },
      japan:       { root: 196.00, chords: [[0, 2, 7], [0, 5, 7], [0, 2, 9], [0, 3, 7]], melody: [12, 14, 19, 21] },
      aztec:       { root: 174.61, chords: [[0, 3, 7], [0, 5, 10], [0, 3, 8], [0, 5, 7]], melody: [12, 15, 19, 22] },
      vikings:     { root: 164.81, chords: [[0, 5, 7], [0, 3, 10], [0, 7, 12], [0, 5, 8]], melody: [12, 17, 19, 24] },
      renaissance: { root: 196.00, chords: [[0, 4, 7], [0, 5, 9], [0, 4, 12], [0, 3, 7]], melody: [12, 16, 19, 21] }
    };

    const cfg = ERAS[era] || ERAS.menu;
    const send = this.ensureReverb();
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const semiToFreq = (semi) => cfg.root * Math.pow(2, semi / 12);

    let chordIdx = 0;
    if (!this._musicSources) this._musicSources = [];

    const track = (node, endTime) => {
      this._musicSources.push({ node, end: endTime });
      return node;
    };

    const scheduleChord = (t, dur) => {
      const chord = cfg.chords[chordIdx % cfg.chords.length];
      chordIdx++;

      // Пэд: каждый тон — двумя расстроенными голосами с медленным фильтром
      chord.forEach((semi, i) => {
        const freq = semiToFreq(semi);
        [-8, 8].forEach((det) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.value = freq;
          osc.detune.value = det;

          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(600 + i * 120, t);
          lp.frequency.linearRampToValueAtTime(1500 + i * 200, t + dur * 0.45);
          lp.frequency.linearRampToValueAtTime(700 + i * 120, t + dur);

          const g = this.ctx.createGain();
          const peak = 0.035 / (i * 0.6 + 1);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(peak, t + dur * 0.4);
          g.gain.linearRampToValueAtTime(0.0001, t + dur);

          osc.connect(lp);
          lp.connect(g);
          g.connect(this.musicGain);
          if (send) g.connect(send);

          osc.start(t);
          osc.stop(t + dur + 0.1);
          track(osc, t + dur + 0.1);
        });
      });

      // Бас-дрон
      const bass = this.ctx.createOscillator();
      bass.type = 'sine';
      bass.frequency.value = semiToFreq(chord[0]) / 2;
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.05, t + dur * 0.3);
      bg.gain.linearRampToValueAtTime(0.0001, t + dur);
      bass.connect(bg);
      bg.connect(this.musicGain);
      bass.start(t);
      bass.stop(t + dur + 0.1);
      track(bass, t + dur + 0.1);

      // Редкая высокая нота — «дыхание» темы
      if (Math.random() < 0.75) {
        const mt = t + Math.random() * dur * 0.55;
        const d = 2.4;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = semiToFreq(pick(cfg.melody));
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, mt);
        g.gain.linearRampToValueAtTime(0.028, mt + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, mt + d);
        osc.connect(g);
        g.connect(this.musicGain);
        if (send) g.connect(send);
        osc.start(mt);
        osc.stop(mt + d + 0.05);
        track(osc, mt + d + 0.05);
      }
    };

    const CHORD_DUR = 9;
    const tick = () => {
      if (!this.isMusicPlaying || this.isMusicMuted() || this.isAdPaused) return;

      // чистим отработавшие источники, чтобы массив не рос
      const now = this.ctx.currentTime;
      this._musicSources = this._musicSources.filter((s) => s.end > now - 1);

      // хвост длиннее шага — аккорды перекрываются, переход плавный
      scheduleChord(now + 0.15, CHORD_DUR + 3);

      this.musicStepTimer = setTimeout(tick, CHORD_DUR * 1000);
    };

    tick();
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicStepTimer) {
      clearTimeout(this.musicStepTimer);
      this.musicStepTimer = null;
    }
    if (this._musicSources && this._musicSources.length) {
      this._musicSources.forEach((s) => {
        try { s.node.stop(); } catch {}
      });
      this._musicSources = [];
    }
  }
}

export const AudioManager = new AudioManagerClass();
