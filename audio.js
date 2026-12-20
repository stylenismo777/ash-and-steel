(() => {
  'use strict';

  // ============================================================================
  // ПРОЦЕДУРНЫЙ ЗВУК И МУЗЫКА (WEB AUDIO API)
  // ============================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.sfxVolume = 0.85;
      this.musicEnabled = true;
      this.musicVolume = 0.45;

      // Эмбиент-музыка арены
      this.musicGain = null;
      this.musicNodes = [];
      this.musicTimer = null;
      this.musicStarted = false;
    }

    applySettings(st) {
      this.sfxEnabled = !!st.sfxEnabled;
      this.sfxVolume = st.sfxVolume;
      this.musicEnabled = !!st.musicEnabled;
      this.musicVolume = st.musicVolume;
      this.updateMusicGain();
    }

    ensureContext() {
      if (!this.sfxEnabled && !this.musicEnabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.musicEnabled && !this.musicStarted) {
        this.startMusic();
      }
      return this.ctx;
    }

    startMusic() {
      if (!this.ctx || this.musicStarted) return;
      this.musicStarted = true;

      const ac = this.ctx;
      const master = ac.createGain();
      const targetVol = this.musicEnabled ? this.musicVolume * 0.14 : 0.0001;
      master.gain.setValueAtTime(targetVol, ac.currentTime);

      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, ac.currentTime);
      lp.connect(master);
      master.connect(ac.destination);
      this.musicGain = master;

      // Глубокий тёмный дрон (A1 + E2)
      for (const [freq, type, level] of [
        [55, 'sawtooth', 0.35],
        [82.41, 'triangle', 0.28]
      ]) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ac.currentTime);
        g.gain.setValueAtTime(level, ac.currentTime);
        osc.connect(g);
        g.connect(lp);
        osc.start();
        this.musicNodes.push(osc);
      }

      // Редкие мрачные минорные ноты (A-minor)
      const notes = [110, 130.81, 146.83, 164.81, 196.0, 220.0];
      this.musicTimer = setInterval(() => {
        if (!this.ctx || !this.musicGain || !this.musicEnabled || this.musicVolume <= 0.01) return;
        if (this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const f = notes[Math.floor(Math.random() * notes.length)];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.22, now + 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);
        osc.connect(g);
        g.connect(lp);
        osc.start(now);
        osc.stop(now + 3.2);
      }, 3400);
    }

    updateMusicGain() {
      if (!this.ctx) return;
      if (this.musicEnabled && !this.musicStarted) {
        this.startMusic();
      }
      if (!this.musicGain) return;
      const now = this.ctx.currentTime;
      const target = this.musicEnabled ? Math.max(0.0001, this.musicVolume * 0.14) : 0.0001;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(target, now, 0.08);
    }

    playNoise(duration, filterFreq, gainVal, type = 'bandpass', pitchDrop = 0) {
      if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
      const ac = this.ensureContext();
      if (!ac) return;
      const scaledGain = Math.max(0.002, gainVal * this.sfxVolume);
      const now = ac.currentTime;
      const bufferSize = Math.max(1, Math.floor(ac.sampleRate * duration));
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.4);
      }
      const src = ac.createBufferSource();
      src.buffer = buffer;

      const filter = ac.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(filterFreq, now);
      if (pitchDrop) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * pitchDrop), now + duration);
      }

      const gain = ac.createGain();
      gain.gain.setValueAtTime(scaledGain, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
    }

    playTone(freqStart, freqEnd, duration, type, gainVal) {
      if (!this.sfxEnabled || this.sfxVolume <= 0.001) return;
      const ac = this.ensureContext();
      if (!ac) return;
      const scaledGain = Math.max(0.002, gainVal * this.sfxVolume);
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(scaledGain, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playByName(name) {
      switch (name) {
        case 'swing':
          this.playNoise(0.16, 680, 0.12, 'bandpass', 0.4);
          break;
        case 'swingHeavy':
          this.playNoise(0.24, 420, 0.18, 'bandpass', 0.4);
          break;
        case 'hit':
          this.playTone(145, 38, 0.15, 'triangle', 0.25);
          this.playNoise(0.14, 900, 0.22, 'lowpass', 0.35);
          break;
        case 'hitHeavy':
          this.playTone(115, 38, 0.22, 'triangle', 0.34);
          this.playNoise(0.16, 820, 0.25, 'lowpass', 0.35);
          break;
        case 'block':
          this.playTone(320, 140, 0.14, 'square', 0.14);
          this.playNoise(0.12, 1800, 0.2, 'bandpass', 0.6);
          break;
        case 'parry':
          this.playTone(1320, 880, 0.35, 'triangle', 0.22);
          this.playTone(1960, 1420, 0.28, 'sine', 0.16);
          this.playNoise(0.1, 3200, 0.18, 'highpass', 0.8);
          break;
        case 'guardBreak':
          this.playTone(190, 52, 0.34, 'sawtooth', 0.22);
          this.playNoise(0.24, 600, 0.24, 'lowpass', 0.3);
          break;
        case 'dodge':
          this.playNoise(0.13, 360, 0.12, 'lowpass', 0.5);
          break;
        case 'potion':
          this.playTone(340, 520, 0.18, 'sine', 0.12);
          setTimeout(() => this.playTone(460, 680, 0.22, 'sine', 0.12), 110);
          break;
        case 'death':
          this.playTone(110, 36, 0.85, 'sawtooth', 0.22);
          this.playTone(164, 55, 0.9, 'triangle', 0.18);
          break;
        case 'victory':
          this.playTone(220, 220, 0.4, 'triangle', 0.14);
          setTimeout(() => this.playTone(330, 330, 0.6, 'triangle', 0.16), 140);
          break;
        case 'bow':
          this.playTone(520, 210, 0.11, 'triangle', 0.14);
          this.playNoise(0.1, 1400, 0.11, 'bandpass', 0.6);
          break;
        case 'fireball':
          this.playTone(220, 95, 0.24, 'sawtooth', 0.12);
          this.playNoise(0.24, 520, 0.16, 'lowpass', 0.5);
          break;
        case 'fireHit':
          this.playTone(130, 42, 0.25, 'sawtooth', 0.22);
          this.playNoise(0.22, 740, 0.24, 'lowpass', 0.35);
          break;
        case 'armorClank':
          this.playTone(640, 290, 0.12, 'square', 0.11);
          this.playNoise(0.08, 2200, 0.14, 'bandpass', 0.7);
          break;
        case 'bossRoar':
          this.playTone(95, 42, 0.75, 'sawtooth', 0.22);
          this.playTone(142, 62, 0.8, 'triangle', 0.18);
          break;
        default:
          break;
      }
    }
  }

  window.SoundEngine = SoundEngine;
})();
