(() => {
  'use strict';

  // ============================================================================
  // ПРОЦЕДУРНЫЙ ЗВУК И МУЗЫКА (WEB AUDIO API)
  // ============================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterVol = 1.0;
      this.sfxEnabled = true;
      this.sfxVolume = 0.85;
      this.combatVol = 1.0;
      this.skillsVol = 1.0;
      this.envVol = 1.0;
      this.musicEnabled = true;
      this.musicVol = 0.45;
      this.musicVolume = 0.45;

      // Эмбиент-музыка арены
      this.musicGain = null;
      this.musicNodes = [];
      this.musicTimer = null;
      this.musicStarted = false;

      // Кэшированный шумовой буфер (избегаем аллокации AudioBuffer на каждый звук)
      this._noiseBuffer = null;
      this._noiseBufferCtx = null;
    }

    applySettings(st) {
      if (!st) return;
      this.masterVol = typeof st.masterVol === 'number' ? st.masterVol : 1.0;
      this.sfxEnabled = !!st.sfxEnabled;
      this.sfxVolume = typeof st.sfxVolume === 'number' ? st.sfxVolume : 0.85;
      const fallbackSfx = typeof st.sfxVolume === 'number' ? st.sfxVolume : 1.0;
      this.combatVol = typeof st.combatVol === 'number' ? st.combatVol : fallbackSfx;
      this.skillsVol = typeof st.skillsVol === 'number' ? st.skillsVol : fallbackSfx;
      this.envVol = typeof st.envVol === 'number' ? st.envVol : fallbackSfx;
      this.musicEnabled = !!st.musicEnabled;
      this.musicVol = typeof st.musicVol === 'number'
        ? st.musicVol
        : typeof st.musicVolume === 'number'
          ? st.musicVolume
          : 0.45;
      this.musicVolume = this.musicVol;
      this.updateMusicGain();
    }

    getChannelForSound(name) {
      const s = String(name || '');
      switch (s) {
        case 'swing':
        case 'swingHeavy':
        case 'hit':
        case 'hitHeavy':
        case 'block':
        case 'parry':
        case 'guardBreak':
        case 'bow':
        case 'bowShot':
        case 'armorClank':
          return 'combat';
        case 'fireball':
        case 'fireHit':
        case 'bossRoar':
        case 'necroSummon':
        case 'minePlant':
        case 'mineBeep':
        case 'mineBlast':
        case 'bombWhistle':
        case 'gravOrb':
        case 'gravPush':
        case 'gravPress':
        case 'gravSnap':
          return 'skills';
        case 'dodge':
        case 'potion':
        case 'death':
        case 'victory':
        case 'uiClick':
          return 'env';
        default: {
          const low = s.toLowerCase();
          if (
            low.startsWith('jjk') ||
            low.includes('domain') ||
            low.includes('skill') ||
            low.includes('summon') ||
            low.includes('magic') ||
            low.includes('ult') ||
            low.includes('explosion') ||
            low.includes('roar')
          ) {
            return 'skills';
          }
          if (
            low.includes('hit') ||
            low.includes('swing') ||
            low.includes('block') ||
            low.includes('parry') ||
            low.includes('armor')
          ) {
            return 'combat';
          }
          return 'env';
        }
      }
    }

    getChannelVolume(channel) {
      if (channel === 'combat') return this.combatVol;
      if (channel === 'skills') return this.skillsVol;
      if (channel === 'env') return this.envVol;
      if (channel === 'music') return this.musicVol;
      return 1.0;
    }

    getEffectiveSfxVolume(channel) {
      if (!this.sfxEnabled) return 0;
      const v = this.masterVol * this.getChannelVolume(channel);
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    getEffectiveMusicVolume() {
      if (!this.musicEnabled) return 0;
      const v = this.masterVol * this.musicVol;
      return v < 0 ? 0 : v > 1 ? 1 : v;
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
      const effMusic = this.getEffectiveMusicVolume();
      const targetVol = effMusic > 0.001 ? effMusic * 0.14 : 0.0001;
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
        if (!this.ctx || !this.musicGain || this.getEffectiveMusicVolume() <= 0.005) return;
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
      const effMusic = this.getEffectiveMusicVolume();
      const target = effMusic > 0.001 ? Math.max(0.0001, effMusic * 0.14) : 0.0001;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(target, now, 0.08);
    }

    getNoiseBuffer(ac) {
      if (this._noiseBuffer && this._noiseBufferCtx === ac) {
        return this._noiseBuffer;
      }
      const length = Math.max(1, Math.floor(ac.sampleRate * 2.0));
      const buffer = ac.createBuffer(1, length, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this._noiseBuffer = buffer;
      this._noiseBufferCtx = ac;
      return buffer;
    }

    playNoise(duration, filterFreq, gainVal, type = 'bandpass', pitchDrop = 0, volMul = null) {
      const mul = volMul !== null ? volMul : this.getEffectiveSfxVolume('combat');
      if (!this.sfxEnabled || mul <= 0.001) return;
      const ac = this.ensureContext();
      if (!ac) return;
      const scaledGain = Math.max(0.002, gainVal * mul);
      const now = ac.currentTime;
      const noiseBuf = this.getNoiseBuffer(ac);
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const dur = Math.max(0.01, duration);
      if (dur > noiseBuf.duration) {
        src.loop = true;
      }
      const maxOffset = Math.max(0, noiseBuf.duration - dur - 0.02);
      const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

      const filter = ac.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(filterFreq, now);
      if (pitchDrop) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * pitchDrop), now + dur);
      }

      const gain = ac.createGain();
      gain.gain.setValueAtTime(scaledGain, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now, offset, dur + 0.02);
    }

    playTone(freqStart, freqEnd, duration, type, gainVal, volMul = null) {
      const mul = volMul !== null ? volMul : this.getEffectiveSfxVolume('combat');
      if (!this.sfxEnabled || mul <= 0.001) return;
      const ac = this.ensureContext();
      if (!ac) return;
      const scaledGain = Math.max(0.002, gainVal * mul);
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

    play(name) {
      return this.playByName(name);
    }

    playChannelTest(channel) {
      this.ensureContext();
      if (channel === 'master') {
        const mul = this.sfxEnabled ? this.masterVol : 0;
        if (mul <= 0.001) return;
        this.playTone(980, 660, 0.22, 'triangle', 0.2, mul);
        this.playNoise(0.08, 2400, 0.14, 'highpass', 0.8, mul);
        return;
      }
      if (channel === 'combat') {
        this.playByName('hit');
      } else if (channel === 'skills') {
        this.playByName('fireHit');
      } else if (channel === 'env') {
        this.playByName('potion');
      }
    }

    playByName(name) {
      const channel = this.getChannelForSound(name);
      const mul = this.getEffectiveSfxVolume(channel);
      if (mul <= 0.001) return;

      switch (name) {
        case 'swing':
          this.playNoise(0.16, 680, 0.12, 'bandpass', 0.4, mul);
          break;
        case 'swingHeavy':
          this.playNoise(0.24, 420, 0.18, 'bandpass', 0.4, mul);
          break;
        case 'hit':
          this.playTone(145, 38, 0.15, 'triangle', 0.25, mul);
          this.playNoise(0.14, 900, 0.22, 'lowpass', 0.35, mul);
          break;
        case 'hitHeavy':
          this.playTone(115, 38, 0.22, 'triangle', 0.34, mul);
          this.playNoise(0.16, 820, 0.25, 'lowpass', 0.35, mul);
          break;
        case 'block':
          this.playTone(320, 140, 0.14, 'square', 0.14, mul);
          this.playNoise(0.12, 1800, 0.2, 'bandpass', 0.6, mul);
          break;
        case 'parry':
          this.playTone(1320, 880, 0.35, 'triangle', 0.22, mul);
          this.playTone(1960, 1420, 0.28, 'sine', 0.16, mul);
          this.playNoise(0.1, 3200, 0.18, 'highpass', 0.8, mul);
          break;
        case 'guardBreak':
          this.playTone(190, 52, 0.34, 'sawtooth', 0.22, mul);
          this.playNoise(0.24, 600, 0.24, 'lowpass', 0.3, mul);
          break;
        case 'dodge':
          this.playNoise(0.13, 360, 0.12, 'lowpass', 0.5, mul);
          break;
        case 'potion':
          this.playTone(340, 520, 0.18, 'sine', 0.12, mul);
          setTimeout(() => this.playTone(460, 680, 0.22, 'sine', 0.12, mul), 110);
          break;
        case 'death':
          this.playTone(110, 36, 0.85, 'sawtooth', 0.22, mul);
          this.playTone(164, 55, 0.9, 'triangle', 0.18, mul);
          break;
        case 'victory':
          this.playTone(220, 220, 0.4, 'triangle', 0.14, mul);
          setTimeout(() => this.playTone(330, 330, 0.6, 'triangle', 0.16, mul), 140);
          break;
        case 'bow':
        case 'bowShot':
          this.playTone(520, 210, 0.11, 'triangle', 0.14, mul);
          this.playNoise(0.1, 1400, 0.11, 'bandpass', 0.6, mul);
          break;
        case 'fireball':
          this.playTone(220, 95, 0.24, 'sawtooth', 0.12, mul);
          this.playNoise(0.24, 520, 0.16, 'lowpass', 0.5, mul);
          break;
        case 'fireHit':
          this.playTone(130, 42, 0.25, 'sawtooth', 0.22, mul);
          this.playNoise(0.22, 740, 0.24, 'lowpass', 0.35, mul);
          break;
        case 'necroSummon':
          this.playTone(170, 72, 0.42, 'sawtooth', 0.16, mul);
          this.playTone(255, 110, 0.38, 'triangle', 0.13, mul);
          break;
        case 'armorClank':
          this.playTone(640, 290, 0.12, 'square', 0.11, mul);
          this.playNoise(0.08, 2200, 0.14, 'bandpass', 0.7, mul);
          break;
        case 'bossRoar':
          this.playTone(95, 42, 0.75, 'sawtooth', 0.22, mul);
          this.playTone(142, 62, 0.8, 'triangle', 0.18, mul);
          break;
        case 'minePlant':
          // Чёткий механический щелчок затвора + тихий шип фитиля
          this.playTone(760, 290, 0.055, 'square', 0.13, mul);
          this.playNoise(0.14, 3400, 0.075, 'highpass', 0.65, mul);
          break;
        case 'mineBeep':
          // Характерный нарастающий тревожный писк мины
          this.playTone(980, 1460, 0.12, 'square', 0.15, mul);
          setTimeout(() => this.playTone(1320, 1920, 0.13, 'square', 0.17, mul), 130);
          setTimeout(() => this.playTone(1680, 2320, 0.12, 'sawtooth', 0.18, mul), 260);
          break;
        case 'mineBlast':
          // Жирный басовый подрыв с ударным треском
          this.playTone(118, 32, 0.42, 'sawtooth', 0.34, mul);
          this.playTone(72, 26, 0.48, 'triangle', 0.3, mul);
          this.playNoise(0.36, 620, 0.32, 'lowpass', 0.24, mul);
          break;
        case 'bombWhistle':
          // Свист падающей с неба шипастой бомбы
          this.playTone(1240, 310, 0.48, 'sine', 0.12, mul);
          this.playNoise(0.42, 1800, 0.07, 'bandpass', 0.35, mul);
          break;
        case 'gravOrb':
          // Глубокий басовый гравитационный импульс
          this.playTone(155, 58, 0.2, 'sine', 0.24, mul);
          this.playTone(310, 118, 0.14, 'triangle', 0.14, mul);
          this.playNoise(0.11, 520, 0.09, 'lowpass', 0.4, mul);
          break;
        case 'gravPush':
          // Тяжёлый грави-толчок с резонансом
          this.playTone(135, 38, 0.32, 'sawtooth', 0.25, mul);
          this.playTone(260, 74, 0.26, 'triangle', 0.22, mul);
          this.playNoise(0.22, 920, 0.2, 'bandpass', 0.35, mul);
          break;
        case 'gravPress':
          // Низкий вибрирующий гравитационный гул пресса
          this.playTone(84, 52, 0.34, 'sawtooth', 0.16, mul);
          this.playTone(62, 44, 0.36, 'sine', 0.22, mul);
          this.playNoise(0.26, 360, 0.11, 'lowpass', 0.45, mul);
          break;
        case 'gravSnap':
          // Мощный сингулярный хлопок ульты «Сжатие Пространства»
          this.playTone(540, 42, 0.44, 'sawtooth', 0.32, mul);
          this.playTone(96, 28, 0.52, 'sine', 0.36, mul);
          this.playNoise(0.32, 1450, 0.28, 'bandpass', 0.26, mul);
          break;
        case 'uiClick':
          this.playTone(540, 420, 0.06, 'triangle', 0.08, mul);
          break;
        default:
          break;
      }
    }
  }

  window.SoundEngine = SoundEngine;
})();
