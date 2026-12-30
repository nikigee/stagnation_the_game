import type { MusicMode, SfxName, UserSettings } from '@/core/Types';
import menuThemeUrl from '@/assets/soundtrack/menu_theme.mp3';
import riteOfPassageUrl from '@/assets/soundtrack/Rite Of Passage.mp3';
import silentWhispersUrl from '@/assets/soundtrack/silent_whispers.mp3';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private rainGain: GainNode | null = null;

  private menuAudio: HTMLAudioElement | null = null;
  private menuFadeTimer: number | null = null;
  private menuFadeLevel = 0;

  private riteAudio: HTMLAudioElement | null = null;
  private riteFadeTimer: number | null = null;
  private riteFadeLevel = 0;

  private whispersAudio: HTMLAudioElement | null = null;
  private whispersFadeTimer: number | null = null;
  private whispersFadeLevel = 0;

  private mode: MusicMode = 'menu';
  private rainLevel = 0.06;
  private step = 0;
  private timer: number | null = null;

  private masterVol = 0.7;
  private musicVol = 0.65;
  private sfxVol = 0.85;
  private muted = false;

  applySettings(settings: UserSettings): void {
    this.masterVol = settings.masterVolume;
    this.musicVol = settings.musicVolume;
    this.sfxVol = settings.sfxVolume;
    this.muted = settings.muted;
    this.syncGains();
    this.syncMenuAudioVolume();
    this.syncRiteAudioVolume();
    this.syncWhispersAudioVolume();
  }

  private isWhispersMode(mode: MusicMode): boolean {
    return mode === 'eiffel_lounge' || mode === 'conspiracy_debrief';
  }

  init(): void {
    try {
      this.ensureMenuAudio();
      this.ensureRiteAudio();
      if (this.mode === 'menu') {
        this.startMenuTheme();
      } else if (this.mode === 'c208_hologram') {
        this.startRiteTheme();
      } else if (this.isWhispersMode(this.mode)) {
        this.startWhispersTheme();
      }
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          void this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;

      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.syncGains();
      this.startRain();
      this.startSequencer();
    } catch {
      // Never block gameplay if audio is unavailable
    }
  }

  private ensureMenuAudio(): void {
    if (this.menuAudio || typeof Audio === 'undefined') return;
    try {
      const audio = new Audio(menuThemeUrl);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      this.menuAudio = audio;
    } catch {
      // Ignore audio creation errors in non-browser environments
    }
  }

  private getMenuTargetVolume(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.masterVol * this.musicVol * 0.85));
  }

  private syncMenuAudioVolume(): void {
    if (!this.menuAudio) return;
    this.menuAudio.muted = this.muted;
    this.menuAudio.volume = Math.max(0, Math.min(1, this.getMenuTargetVolume() * this.menuFadeLevel));
  }

  private fadeMenuAudio(targetLevel: number, durationMs: number, pauseOnZero = false): void {
    if (this.menuFadeTimer !== null) {
      window.clearInterval(this.menuFadeTimer);
      this.menuFadeTimer = null;
    }
    if (!this.menuAudio) return;

    const startLevel = this.menuFadeLevel;
    const steps = Math.max(1, Math.round(durationMs / 40));
    let currentStep = 0;

    this.menuFadeTimer = window.setInterval(() => {
      currentStep++;
      const t = Math.min(1, currentStep / steps);
      this.menuFadeLevel = startLevel + (targetLevel - startLevel) * t;
      this.syncMenuAudioVolume();

      if (t >= 1) {
        if (this.menuFadeTimer !== null) {
          window.clearInterval(this.menuFadeTimer);
          this.menuFadeTimer = null;
        }
        if (pauseOnZero && targetLevel === 0 && this.menuAudio) {
          this.menuAudio.pause();
        }
      }
    }, 40);
  }

  private startMenuTheme(): void {
    this.ensureMenuAudio();
    if (!this.menuAudio) return;
    try {
      if (this.menuAudio.paused) {
        const playPromise = this.menuAudio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise
            .then(() => {
              if (this.mode === 'menu') {
                this.fadeMenuAudio(1, 650);
              }
            })
            .catch(() => {
              // Autoplay blocked until first user interaction; init() will retry
            });
          return;
        }
      }
      this.fadeMenuAudio(1, 500);
    } catch {
      // Ignore playback errors
    }
  }

  private stopMenuTheme(): void {
    if (!this.menuAudio) return;
    this.fadeMenuAudio(0, 450, true);
  }

  private ensureRiteAudio(): void {
    if (this.riteAudio || typeof Audio === 'undefined') return;
    try {
      const audio = new Audio(riteOfPassageUrl);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      this.riteAudio = audio;
    } catch {
      // Ignore audio creation errors in non-browser environments
    }
  }

  private getRiteTargetVolume(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.masterVol * this.musicVol * 0.85));
  }

  private syncRiteAudioVolume(): void {
    if (!this.riteAudio) return;
    this.riteAudio.muted = this.muted;
    this.riteAudio.volume = Math.max(0, Math.min(1, this.getRiteTargetVolume() * this.riteFadeLevel));
  }

  private fadeRiteAudio(targetLevel: number, durationMs: number, pauseOnZero = false): void {
    if (this.riteFadeTimer !== null) {
      window.clearInterval(this.riteFadeTimer);
      this.riteFadeTimer = null;
    }
    if (!this.riteAudio) return;

    const startLevel = this.riteFadeLevel;
    const steps = Math.max(1, Math.round(durationMs / 40));
    let currentStep = 0;

    this.riteFadeTimer = window.setInterval(() => {
      currentStep++;
      const t = Math.min(1, currentStep / steps);
      this.riteFadeLevel = startLevel + (targetLevel - startLevel) * t;
      this.syncRiteAudioVolume();

      if (t >= 1) {
        if (this.riteFadeTimer !== null) {
          window.clearInterval(this.riteFadeTimer);
          this.riteFadeTimer = null;
        }
        if (pauseOnZero && targetLevel === 0 && this.riteAudio) {
          this.riteAudio.pause();
        }
      }
    }, 40);
  }

  private startRiteTheme(): void {
    this.ensureRiteAudio();
    if (!this.riteAudio) return;
    try {
      if (this.riteAudio.paused) {
        const playPromise = this.riteAudio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise
            .then(() => {
              if (this.mode === 'c208_hologram') {
                this.fadeRiteAudio(1, 750);
              }
            })
            .catch(() => {
              // Autoplay blocked until first user interaction; init() will retry
            });
          return;
        }
      }
      this.fadeRiteAudio(1, 600);
    } catch {
      // Ignore playback errors
    }
  }

  private stopRiteTheme(): void {
    if (!this.riteAudio) return;
    this.fadeRiteAudio(0, 500, true);
  }

  private ensureWhispersAudio(): void {
    if (this.whispersAudio || typeof Audio === 'undefined') return;
    try {
      const audio = new Audio(silentWhispersUrl);
      audio.loop = true;
      audio.preload = 'metadata';
      audio.volume = 0;
      this.whispersAudio = audio;
    } catch {
      // Ignore audio creation errors in non-browser environments
    }
  }

  private getWhispersTargetVolume(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.masterVol * this.musicVol * 0.85));
  }

  private syncWhispersAudioVolume(): void {
    if (!this.whispersAudio) return;
    this.whispersAudio.muted = this.muted;
    this.whispersAudio.volume = Math.max(
      0,
      Math.min(1, this.getWhispersTargetVolume() * this.whispersFadeLevel),
    );
  }

  private fadeWhispersAudio(targetLevel: number, durationMs: number, pauseOnZero = false): void {
    if (this.whispersFadeTimer !== null) {
      window.clearInterval(this.whispersFadeTimer);
      this.whispersFadeTimer = null;
    }
    if (!this.whispersAudio) return;

    const startLevel = this.whispersFadeLevel;
    const steps = Math.max(1, Math.round(durationMs / 40));
    let currentStep = 0;

    this.whispersFadeTimer = window.setInterval(() => {
      currentStep++;
      const t = Math.min(1, currentStep / steps);
      this.whispersFadeLevel = startLevel + (targetLevel - startLevel) * t;
      this.syncWhispersAudioVolume();

      if (t >= 1) {
        if (this.whispersFadeTimer !== null) {
          window.clearInterval(this.whispersFadeTimer);
          this.whispersFadeTimer = null;
        }
        if (pauseOnZero && targetLevel === 0 && this.whispersAudio) {
          this.whispersAudio.pause();
        }
      }
    }, 40);
  }

  private startWhispersTheme(): void {
    this.ensureWhispersAudio();
    if (!this.whispersAudio) return;
    try {
      if (this.whispersAudio.paused) {
        const playPromise = this.whispersAudio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise
            .then(() => {
              if (this.isWhispersMode(this.mode)) {
                this.fadeWhispersAudio(1, 800);
              }
            })
            .catch(() => {
              // Autoplay blocked until first user interaction; init() will retry
            });
          return;
        }
      }
      this.fadeWhispersAudio(1, 600);
    } catch {
      // Ignore playback errors
    }
  }

  private stopWhispersTheme(): void {
    if (!this.whispersAudio) return;
    this.fadeWhispersAudio(0, 550, true);
  }

  private syncGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = this.muted ? 0 : this.masterVol * 0.55;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVol, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.04);
  }

  setMode(nextMode: MusicMode): void {
    if (this.mode !== nextMode) {
      this.mode = nextMode;
      this.step = 0;
      if (nextMode === 'menu') {
        this.startMenuTheme();
      } else {
        this.stopMenuTheme();
      }
      if (nextMode === 'c208_hologram') {
        this.startRiteTheme();
      } else {
        this.stopRiteTheme();
      }
      if (this.isWhispersMode(nextMode)) {
        this.startWhispersTheme();
      } else {
        this.stopWhispersTheme();
      }
    }
  }

  setRainLevel(level: number): void {
    this.rainLevel = Math.max(0, Math.min(0.25, level));
    try {
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(this.rainLevel, this.ctx.currentTime, 0.25);
      }
    } catch {
      // Ignore
    }
  }

  private startRain(): void {
    if (!this.ctx || !this.musicGain) return;
    try {
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.65;

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = this.rainLevel;

      src.connect(filter);
      filter.connect(this.rainGain);
      this.rainGain.connect(this.musicGain);
      src.start();
    } catch {
      // Ignore
    }
  }

  private startSequencer(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      try {
        if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;

        if (this.mode === 'menu') {
          // Menu music uses the dedicated menu_theme.mp3 track; keep procedural synth muted
          if (!this.menuAudio) {
            if (this.step % 16 === 0) {
              const roots = [55, 49, 65.41, 61.74];
              const f = roots[Math.floor(this.step / 16) % roots.length];
              this.tone(f, 'sawtooth', 2.2, 0.045, 260, 'music');
              this.tone(f * 2, 'triangle', 1.9, 0.025, 520, 'music');
            }
            if (this.step % 8 === 4) {
              const shimmer = [220, 261.63, 329.63, 293.66];
              this.tone(shimmer[Math.floor(this.step / 8) % shimmer.length], 'sine', 0.45, 0.02, 1100, 'music');
            }
          }
        } else if (this.mode === 'cinematic') {
          if (this.step % 16 === 0) {
            const drone = [41.2, 43.65, 36.71, 49];
            const f = drone[Math.floor(this.step / 16) % drone.length];
            this.tone(f, 'sawtooth', 2.4, 0.055, 220, 'music');
            this.tone(f * 1.5, 'triangle', 2.1, 0.03, 420, 'music');
          }
          if (this.step % 12 === 6) {
            const bells = [329.63, 293.66, 261.63, 246.94];
            this.tone(bells[Math.floor(this.step / 12) % bells.length], 'sine', 0.65, 0.022, 950, 'music');
          }
        } else if (this.mode === 'grotto_ambient') {
          // Skye's calm ambient cyberpunk club groove
          if (this.step % 8 === 0) {
            const chords = [65.41, 73.42, 55, 61.74];
            const f = chords[Math.floor(this.step / 8) % chords.length];
            this.tone(f, 'triangle', 1.15, 0.055, 380, 'music');
            this.tone(f * 2, 'sine', 0.9, 0.025, 760, 'music');
          }
          if (this.step % 4 === 2) {
            const chillArp = [196, 246.94, 293.66, 261.63, 220, 261.63, 329.63, 246.94];
            this.tone(chillArp[Math.floor(this.step / 4) % chillArp.length], 'sine', 0.35, 0.024, 980, 'music');
          }
          if (this.step % 8 === 0) {
            this.kick(now);
          }
        } else if (this.mode === 'explore') {
          if (this.step % 8 === 0) {
            const notes = [55, 65.41, 49, 61.74];
            const f = notes[Math.floor(this.step / 8) % notes.length];
            this.tone(f, 'sawtooth', 1.25, 0.05, 310, 'music');
            this.tone(f * 1.5, 'triangle', 1.25, 0.026, 480, 'music');
          }
        } else if (this.mode === 'apartment') {
          if (this.step % 12 === 0) {
            const drone = [49, 51.91, 46.25, 55];
            const f = drone[Math.floor(this.step / 12) % drone.length];
            this.tone(f, 'triangle', 1.6, 0.055, 240, 'music');
          }
          if (this.step % 6 === 3) {
            this.tone(440, 'sine', 0.07, 0.015, 900, 'music');
          }
        } else if (this.mode === 'combat') {
          const bass = [55, 55, 55, 55, 65.41, 65.41, 61.74, 49];
          const bf = bass[Math.floor(this.step / 2) % bass.length];
          this.tone(bf, 'sawtooth', 0.12, 0.13, 760, 'music');
          if (this.step % 2 === 0) {
            const arp = [220, 261.63, 329.63, 293.66, 220, 392, 329.63, 261.63];
            this.tone(arp[(this.step / 2) % arp.length], 'square', 0.085, 0.048, 1550, 'music');
          }
          if (this.step % 4 === 0) this.kick(now);
          if (this.step % 4 === 2) this.noise(0.06, 1850, 0.075, 'music');
          if (this.step % 2 === 1) this.noise(0.025, 4800, 0.025, 'music');
        } else if (this.mode === 'victory') {
          if (this.step % 16 === 0) {
            const chord = [110, 130.81, 164.81, 196];
            for (const f of chord) {
              this.tone(f, 'triangle', 2.0, 0.028, 700, 'music');
            }
          }
        } else if (this.mode === 'mitch_confession') {
          // Slow, melancholy low-passed electric-piano / synth pad motif for Maria's confession
          if (this.step % 24 === 0) {
            const pads = [
              [110, 164.81, 196],      // Am7 pad
              [87.31, 130.81, 174.61], // Fmaj pad
              [73.42, 130.81, 164.81], // Dm9 pad
              [82.41, 123.47, 146.83], // Em7 pad
            ];
            const chord = pads[Math.floor(this.step / 24) % pads.length];
            for (const f of chord) {
              this.tone(f, 'triangle', 3.0, 0.032, 390, 'music');
            }
          }
          if (this.step % 12 === 6) {
            const epNotes = [329.63, 293.66, 261.63, 246.94, 220, 261.63, 293.66, 246.94];
            const note = epNotes[Math.floor(this.step / 12) % epNotes.length];
            this.tone(note, 'sine', 1.1, 0.026, 650, 'music');
            this.tone(note * 0.5, 'triangle', 1.2, 0.018, 420, 'music');
          }
        } else if (this.mode === 'combat_zone_ambient') {
          // Sparse, desolate Combat Zone darkwave bass + faint industrial pulse
          if (this.step % 16 === 0) {
            const notes = [41.2, 43.65, 36.71, 49];
            const f = notes[Math.floor(this.step / 16) % notes.length];
            this.tone(f, 'sawtooth', 1.8, 0.048, 220, 'music');
            this.tone(f * 2, 'triangle', 1.4, 0.02, 380, 'music');
          }
          if (this.step % 8 === 4) {
            this.noise(0.04, 1400, 0.018, 'music');
          }
          if (this.step % 16 === 10) {
            const bells = [246.94, 220, 196, 261.63];
            this.tone(bells[Math.floor(this.step / 16) % bells.length], 'sine', 0.55, 0.018, 760, 'music');
          }
        } else if (this.mode === 'c208_hologram') {
          // Dedicated Rite Of Passage.mp3 track; keep procedural synth muted when available
          if (!this.riteAudio && this.step % 16 === 0) {
            const pads = [98, 130.81, 146.83, 196];
            const f = pads[Math.floor(this.step / 16) % pads.length];
            this.tone(f, 'triangle', 2.2, 0.03, 520, 'music');
          }
        } else if (this.mode === 'la_pitt_market') {
          // Gritty rain-slick underworld bazaar groove: pulsing low bass + neon synth arpeggio
          if (this.step % 8 === 0) {
            const roots = [55, 61.74, 49, 65.41];
            const f = roots[Math.floor(this.step / 8) % roots.length];
            this.tone(f, 'sawtooth', 1.0, 0.055, 340, 'music');
            this.tone(f * 2, 'triangle', 0.7, 0.024, 620, 'music');
          }
          if (this.step % 4 === 2) {
            const bazaarArp = [220, 246.94, 293.66, 261.63, 196, 246.94, 329.63, 293.66];
            this.tone(
              bazaarArp[Math.floor(this.step / 4) % bazaarArp.length],
              'triangle',
              0.24,
              0.026,
              1150,
              'music',
            );
          }
          if (this.step % 8 === 0) this.kick(now);
          if (this.step % 8 === 4) this.noise(0.035, 3400, 0.025, 'music');
        } else if (this.mode === 'la_pitt_metro') {
          // Hollow damp subterranean Paris Metro drone + echoing metallic drips & psychic shimmer
          if (this.step % 16 === 0) {
            const metroDrone = [36.71, 41.2, 32.7, 38.89];
            const f = metroDrone[Math.floor(this.step / 16) % metroDrone.length];
            this.tone(f, 'triangle', 2.3, 0.06, 210, 'music');
            this.tone(f * 1.5, 'sine', 1.8, 0.022, 360, 'music');
          }
          if (this.step % 12 === 5) {
            const drips = [523.25, 493.88, 392, 440];
            this.tone(drips[Math.floor(this.step / 12) % drips.length], 'sine', 0.35, 0.018, 1200, 'music');
          }
          if (this.step % 24 === 14) {
            this.noise(0.08, 1600, 0.015, 'music');
          }
        } else if (this.mode === 'rave_club') {
          // Heavy underground four-on-the-floor techno pulse for "The Rave" trap
          const bass = [49, 49, 55, 49, 61.74, 61.74, 55, 49];
          const bf = bass[this.step % bass.length];
          this.tone(bf, 'sawtooth', 0.11, 0.14, 920, 'music');
          if (this.step % 2 === 0) this.kick(now);
          if (this.step % 4 === 2) this.noise(0.06, 2100, 0.085, 'music');
          if (this.step % 2 === 1) {
            const acid = [196, 293.66, 246.94, 392, 329.63, 293.66, 246.94, 440];
            this.tone(acid[Math.floor(this.step / 2) % acid.length], 'square', 0.075, 0.055, 1950, 'music');
          }
        } else if (this.mode === 'boss_bituitus') {
          // High-stakes Corpo-Psychic Boss Theme: driving octave bass + urgent violet Shroud lead
          const bass = [55, 110, 55, 110, 65.41, 130.81, 61.74, 123.47];
          const bf = bass[this.step % bass.length];
          this.tone(bf, 'sawtooth', 0.11, 0.135, 980, 'music');
          if (this.step % 2 === 0) {
            const lead = [329.63, 392, 440, 392, 493.88, 440, 392, 329.63];
            this.tone(lead[(this.step / 2) % lead.length], 'square', 0.09, 0.052, 1850, 'music');
          }
          if (this.step % 4 === 0) this.kick(now);
          if (this.step % 4 === 2) this.noise(0.07, 1750, 0.085, 'music');
          if (this.step % 8 === 6) {
            // Psychic Shroud harmonic swell
            this.tone(220, 'triangle', 0.28, 0.045, 1400, 'music');
            this.tone(311.13, 'sine', 0.24, 0.03, 1600, 'music');
          }
        } else if (this.mode === 'eiffel_lounge') {
          // Dedicated silent_whispers.mp3 track; keep procedural synth muted when available
          if (!this.whispersAudio) {
            if (this.step % 24 === 0) {
              const loungeChords = [
                [130.81, 155.56, 196, 233.08], // Cm7
                [116.54, 146.83, 174.61, 220], // Bbmaj7
                [103.83, 130.81, 155.56, 196], // Abmaj7
                [98, 123.47, 146.83, 185],     // G7#5 noir resolve
              ];
              const chord = loungeChords[Math.floor(this.step / 24) % loungeChords.length];
              for (const f of chord) {
                this.tone(f, 'triangle', 2.9, 0.026, 480, 'music');
              }
            }
            if (this.step % 12 === 6) {
              const glassLead = [392, 349.23, 311.13, 293.66, 311.13, 392, 466.16, 392];
              const n = glassLead[Math.floor(this.step / 12) % glassLead.length];
              this.tone(n, 'sine', 0.95, 0.022, 1050, 'music');
            }
            if (this.step % 12 === 0) {
              this.noise(0.03, 5200, 0.012, 'music');
            }
          }
        } else if (this.mode === 'conspiracy_debrief') {
          // Keeps silent_whispers.mp3 flowing seamlessly across the Eiffel roundtable; fallback only if audio unavailable
          if (!this.whispersAudio) {
            if (this.step % 16 === 0) {
              const bass = [49, 46.25, 43.65, 49];
              const f = bass[Math.floor(this.step / 16) % bass.length];
              this.tone(f, 'sawtooth', 1.9, 0.044, 240, 'music');
              this.tone(f * 2, 'triangle', 1.6, 0.02, 420, 'music');
            }
            if (this.step % 8 === 4) {
              const pings = [293.66, 329.63, 261.63, 246.94];
              this.tone(pings[Math.floor(this.step / 8) % pings.length], 'sine', 0.32, 0.02, 920, 'music');
            }
            if (this.step % 16 === 12) {
              this.noise(0.035, 3800, 0.014, 'music');
            }
          }
        } else if (this.mode === 'notre_dame_siege') {
          // Gothic rain-lashed Notre Dame cathedral siege: solemn minor organ + tense marching pulse
          if (this.step % 16 === 0) {
            const organChords = [
              [73.42, 110, 146.83],    // Dm gothic
              [65.41, 98, 130.81],     // C5
              [58.27, 87.31, 116.54],  // Bb5
              [55, 82.41, 110],        // A5 resolve
            ];
            const chord = organChords[Math.floor(this.step / 16) % organChords.length];
            for (const f of chord) {
              this.tone(f, 'sawtooth', 2.0, 0.032, 420, 'music');
            }
          }
          if (this.step % 4 === 0) {
            const bass = [73.42, 73.42, 65.41, 58.27];
            this.tone(bass[Math.floor(this.step / 4) % bass.length], 'triangle', 0.24, 0.075, 480, 'music');
          }
          if (this.step % 8 === 0) this.kick(now);
          if (this.step % 8 === 4) this.noise(0.045, 2200, 0.03, 'music');
          if (this.step % 8 === 6) {
            const chimes = [293.66, 329.63, 349.23, 261.63];
            this.tone(chimes[Math.floor(this.step / 8) % chimes.length], 'sine', 0.42, 0.022, 1150, 'music');
          }
        } else if (this.mode === 'boss_vercingetorix') {
          // Apocalyptic Shroud Cathedral Boss Theme: pounding octave bass + violet organ + soaring lead
          const bass = [73.42, 146.83, 73.42, 146.83, 58.27, 116.54, 65.41, 130.81];
          this.tone(bass[this.step % bass.length], 'sawtooth', 0.11, 0.14, 1100, 'music');
          if (this.step % 2 === 0) {
            const lead = [293.66, 349.23, 440, 523.25, 440, 392, 349.23, 329.63];
            this.tone(lead[(this.step / 2) % lead.length], 'square', 0.095, 0.056, 2100, 'music');
          }
          if (this.step % 16 === 0) {
            this.tone(146.83, 'sawtooth', 1.8, 0.038, 640, 'music');
            this.tone(220, 'triangle', 1.7, 0.03, 920, 'music');
          }
          if (this.step % 4 === 0) this.kick(now);
          if (this.step % 4 === 2) this.noise(0.075, 1650, 0.09, 'music');
          if (this.step % 2 === 1) this.noise(0.025, 5200, 0.028, 'music');
        } else if (this.mode === 'c208_pursuit') {
          // High-adrenaline unstoppable cyber-assassin escape: slicing breakbeat + urgent synth pulse
          const sub = [49, 49, 98, 49, 55, 55, 110, 49];
          this.tone(sub[this.step % sub.length], 'sawtooth', 0.09, 0.15, 1300, 'music');
          if (this.step % 2 === 0) this.kick(now);
          if (this.step % 4 === 2) this.noise(0.06, 2600, 0.1, 'music');
          if (this.step % 2 === 1) this.noise(0.03, 6200, 0.045, 'music');
          const bladeArp = [392, 415.3, 587.33, 415.3, 392, 622.25, 587.33, 415.3];
          this.tone(bladeArp[this.step % bladeArp.length], 'square', 0.065, 0.05, 2800, 'music');
        } else if (this.mode === 'baystate_map') {
          // Calm, hypnotic tactical holomap dark-synth ambience (deep sub pads + soft radar sonar pings)
          if (this.step % 16 === 0) {
            const pads = [
              [65.41, 98.0, 155.56],    // Cm9 dark shimmer
              [58.27, 87.31, 138.59],   // Bbm6
              [51.91, 77.78, 123.47],   // Abmaj7
              [61.74, 92.5, 146.83],    // Bdim/G7 tension
            ];
            const chord = pads[Math.floor(this.step / 16) % pads.length];
            for (const f of chord) {
              this.tone(f, 'triangle', 2.2, 0.036, 520, 'music');
            }
          }
          if (this.step % 8 === 0) {
            const bass = [65.41, 65.41, 58.27, 51.91];
            this.tone(bass[Math.floor(this.step / 8) % bass.length], 'sine', 0.55, 0.055, 340, 'music');
          }
          if (this.step % 16 === 6) {
            const arp = [392.0, 466.16, 523.25, 311.13];
            this.tone(arp[Math.floor(this.step / 16) % arp.length], 'sine', 0.45, 0.018, 1400, 'music');
          }
          if (this.step % 32 === 22) {
            // Subtle distant holomap sonar ping
            this.tone(783.99, 'sine', 0.35, 0.014, 1800, 'music');
          }
        } else if (this.mode === 'vtol_crossing') {
          // Midnight Atlantic VTOL cabin camp ambience: warm twin-turbine sub-hum + mellow nocturnal synth pads
          if (this.step % 16 === 0) {
            const cabinChords = [
              [55.0, 82.41, 130.81, 164.81],   // Am9 warm nocturnal
              [48.99, 73.42, 123.47, 146.83],  // G6 drift
              [43.65, 65.41, 110.0, 130.81],   // Fmaj7 melancholy
              [41.2, 65.41, 98.0, 123.47],     // Em7 resolve
            ];
            const chord = cabinChords[Math.floor(this.step / 16) % cabinChords.length];
            for (const f of chord) {
              this.tone(f, 'triangle', 2.3, 0.032, 380, 'music');
            }
          }
          if (this.step % 4 === 0) {
            // Steady twin-engine turbine thrum through fuselage bulkhead
            this.tone(55.0, 'sine', 0.56, 0.048, 190, 'music');
          }
          if (this.step % 16 === 8) {
            const notes = [220.0, 261.63, 246.94, 196.0];
            this.tone(notes[Math.floor(this.step / 16) % notes.length], 'sine', 0.65, 0.016, 900, 'music');
          }
        } else if (this.mode === 'baystate_streets') {
          // Night-City synthwave pulse: driving minor-key arpeggio + sub-bass + glittering neon chords
          const bassLine = [65.41, 65.41, 77.78, 65.41, 51.91, 51.91, 58.27, 48.99];
          if (this.step % 2 === 0) {
            const bf = bassLine[Math.floor(this.step / 4) % bassLine.length];
            this.tone(bf, 'sawtooth', 0.14, 0.068, 460, 'music');
          }
          if (this.step % 16 === 0) {
            const neonPads = [
              [130.81, 155.56, 196.0, 233.08], // Cm7
              [103.83, 130.81, 155.56, 196.0], // Abmaj7
              [116.54, 146.83, 174.61, 233.08], // Bbadd9
              [98.0, 123.47, 146.83, 196.0],   // G7sus / dark turnaround
            ];
            const chord = neonPads[Math.floor(this.step / 16) % neonPads.length];
            for (const f of chord) {
              this.tone(f, 'triangle', 1.85, 0.026, 820, 'music');
            }
          }
          if (this.step % 4 === 2) {
            const arp = [261.63, 311.13, 392.0, 466.16, 392.0, 311.13, 293.66, 233.08];
            this.tone(
              arp[Math.floor(this.step / 4) % arp.length],
              'triangle',
              0.24,
              0.028,
              1500,
              'music',
            );
          }
          if (this.step % 8 === 0) this.kick(now);
          if (this.step % 8 === 4) this.noise(0.045, 2200, 0.032, 'music');
        } else if (this.mode === 'all_foods_factory') {
          // Gritty Maelstrom industrial dark-techno: pounding distorted bass & metallic clanks
          const riff = [41.2, 41.2, 48.99, 41.2, 43.65, 41.2, 36.71, 41.2];
          if (this.step % 2 === 0) {
            this.tone(riff[(this.step / 2) % riff.length], 'sawtooth', 0.13, 0.11, 520, 'music');
          }
          if (this.step % 4 === 0) this.kick(now);
          if (this.step % 4 === 2) this.noise(0.07, 1300, 0.068, 'music');
          if (this.step % 8 === 6) {
            this.tone(164.81, 'square', 0.09, 0.035, 980, 'music');
          }
        } else if (this.mode === 'dex_penthouse') {
          // Warm velvet luxury high-rise synth overlooking Baystate skyline
          if (this.step % 16 === 0) {
            const lounge = [
              [65.41, 98.0, 123.47, 164.81],   // Cmaj9
              [55.0, 82.41, 110.0, 146.83],    // Am9
              [58.27, 87.31, 116.54, 155.56],  // Bbmaj7
              [48.99, 73.42, 110.0, 146.83],   // G13sus
            ];
            const chord = lounge[Math.floor(this.step / 16) % lounge.length];
            for (const f of chord) {
              this.tone(f, 'triangle', 2.2, 0.032, 540, 'music');
            }
          }
          if (this.step % 8 === 4) {
            const notes = [293.66, 329.63, 261.63, 246.94];
            this.tone(notes[Math.floor(this.step / 8) % notes.length], 'sine', 0.55, 0.022, 920, 'music');
          }
        } else if (this.mode === 'short_circuit_bar') {
          // Moody rooftop netrunner bar: cool electric-cyan downtempo pulse + muffled lo-fi chords
          const bass = [55.0, 55.0, 65.41, 55.0, 49.0, 49.0, 58.27, 46.25];
          if (this.step % 4 === 0) {
            const bf = bass[Math.floor(this.step / 4) % bass.length];
            this.tone(bf, 'triangle', 0.36, 0.055, 320, 'music');
          }
          if (this.step % 16 === 0) {
            const pad = [
              [110.0, 130.81, 164.81, 196.0],   // Am7
              [98.0, 123.47, 146.83, 185.0],    // Gmaj7
              [87.31, 110.0, 130.81, 164.81],   // Fmaj7
              [82.41, 103.83, 123.47, 146.83],  // E7
            ];
            const chord = pad[Math.floor(this.step / 16) % pad.length];
            for (const f of chord) {
              this.tone(f, 'sine', 2.0, 0.024, 680, 'music');
            }
          }
          if (this.step % 8 === 6) {
            const arp = [329.63, 392.0, 293.66, 349.23];
            this.tone(arp[Math.floor(this.step / 8) % arp.length], 'sine', 0.22, 0.018, 1200, 'music');
          }
          if (this.step % 16 === 8) {
            this.noise(0.035, 1800, 0.022, 'music');
          }
        }

        this.step++;
      } catch {
        // Ignore
      }
    }, 135);
  }

  private tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol: number,
    cutoff = 2000,
    bus: 'music' | 'sfx' = 'sfx',
  ): void {
    if (!this.ctx || this.muted) return;
    const dest = bus === 'music' ? this.musicGain : this.sfxGain;
    if (!dest) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      g.gain.setValueAtTime(Math.max(0.0001, vol), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + dur);
    } catch {
      // Ignore
    }
  }

  private kick(now: number): void {
    if (!this.ctx || !this.musicGain) return;
    try {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);
      g.gain.setValueAtTime(0.25, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.12);
    } catch {
      // Ignore
    }
  }

  private noise(
    dur: number,
    highpassFreq: number,
    vol: number,
    bus: 'music' | 'sfx' = 'sfx',
  ): void {
    if (!this.ctx || this.muted) return;
    const dest = bus === 'music' ? this.musicGain : this.sfxGain;
    if (!dest) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = highpassFreq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.0001, vol), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(dest);
      src.start(now);
    } catch {
      // Ignore
    }
  }

  playSfx(name: SfxName): void {
    this.init();
    switch (name) {
      case 'codec':
        this.tone(1320, 'sine', 0.06, 0.12);
        window.setTimeout(() => this.tone(1760, 'sine', 0.08, 0.12), 65);
        break;
      case 'pistol':
        this.noise(0.055, 1350, 0.15);
        this.tone(220, 'triangle', 0.05, 0.14, 900);
        break;
      case 'shotgun':
        this.noise(0.24, 300, 0.36);
        this.tone(86, 'sawtooth', 0.18, 0.26, 360);
        break;
      case 'smg':
        this.noise(0.045, 1650, 0.14);
        this.tone(275, 'square', 0.04, 0.1, 1200);
        break;
      case 'alarm':
        this.tone(720, 'sawtooth', 0.14, 0.12, 1600);
        window.setTimeout(() => this.tone(540, 'sawtooth', 0.16, 0.11, 1400), 150);
        break;
      case 'wind':
        this.noise(0.45, 420, 0.16);
        this.tone(110, 'sine', 0.35, 0.07, 450);
        break;
      case 'phone_ring':
        this.tone(880, 'sine', 0.11, 0.11);
        window.setTimeout(() => this.tone(1174.66, 'sine', 0.11, 0.11), 120);
        window.setTimeout(() => this.tone(880, 'sine', 0.14, 0.11), 250);
        break;
      case 'virus_surge':
        this.noise(0.28, 1200, 0.24);
        this.tone(180, 'sawtooth', 0.35, 0.19, 1800);
        window.setTimeout(() => this.tone(920, 'square', 0.22, 0.15, 2400), 90);
        break;
      case 'knife':
        this.noise(0.075, 2500, 0.16);
        this.tone(680, 'triangle', 0.06, 0.09, 1800);
        break;
      case 'laser':
        this.tone(980, 'sawtooth', 0.12, 0.14, 1900);
        break;
      case 'laser_lock':
        this.tone(1520, 'square', 0.05, 0.1, 2200);
        window.setTimeout(() => this.tone(1980, 'square', 0.06, 0.1, 2400), 60);
        break;
      case 'psy_charge':
        this.tone(190, 'sine', 0.34, 0.14, 900);
        window.setTimeout(() => this.tone(330, 'triangle', 0.25, 0.12, 1400), 110);
        break;
      case 'psy_blast':
        this.tone(220, 'sine', 0.32, 0.22, 1200);
        this.tone(440, 'triangle', 0.26, 0.15, 1650);
        this.noise(0.14, 600, 0.16);
        break;
      case 'impact':
        this.noise(0.15, 180, 0.26);
        this.tone(72, 'sine', 0.18, 0.26, 260);
        break;
      case 'hurt_heavy':
        this.noise(0.22, 130, 0.36);
        this.tone(54, 'sawtooth', 0.22, 0.3, 190);
        this.tone(420, 'square', 0.06, 0.14, 140);
        break;
      case 'pickup':
        this.tone(587.33, 'triangle', 0.07, 0.12);
        window.setTimeout(() => this.tone(880, 'triangle', 0.13, 0.12), 75);
        break;
      case 'hack':
        this.tone(920, 'square', 0.045, 0.09);
        window.setTimeout(() => this.tone(1240, 'square', 0.045, 0.09), 55);
        window.setTimeout(() => this.tone(1560, 'triangle', 0.09, 0.11), 110);
        break;
      case 'door':
        this.tone(280, 'triangle', 0.12, 0.11, 800);
        this.noise(0.12, 700, 0.08);
        break;
      case 'stim':
        this.noise(0.14, 2400, 0.12);
        this.tone(520, 'sine', 0.14, 0.11);
        window.setTimeout(() => this.tone(780, 'sine', 0.18, 0.11), 90);
        break;
      case 'dash':
        this.noise(0.1, 1600, 0.13);
        this.tone(320, 'triangle', 0.09, 0.08, 1200);
        break;
      case 'reload':
        this.tone(410, 'square', 0.04, 0.08);
        window.setTimeout(() => this.tone(620, 'square', 0.05, 0.09), 110);
        break;
      case 'ricochet':
        this.tone(1400, 'sine', 0.06, 0.06, 2400);
        break;
      case 'ui_click':
        this.tone(840, 'triangle', 0.035, 0.07);
        break;
      case 'convoy_rumble':
        this.tone(44, 'sawtooth', 0.65, 0.22, 160);
        this.tone(62, 'triangle', 0.55, 0.18, 210);
        this.noise(0.5, 140, 0.14);
        break;
      case 'psycho_laugh':
        this.tone(540, 'sawtooth', 0.07, 0.14, 1600);
        window.setTimeout(() => this.tone(720, 'square', 0.06, 0.12, 1900), 75);
        window.setTimeout(() => this.tone(480, 'sawtooth', 0.07, 0.14, 1500), 150);
        window.setTimeout(() => this.tone(810, 'square', 0.08, 0.13, 2100), 225);
        window.setTimeout(() => this.tone(390, 'sawtooth', 0.11, 0.12, 1200), 310);
        break;
      case 'cash_transfer':
        this.tone(880, 'sine', 0.08, 0.12, 2400);
        window.setTimeout(() => this.tone(1174.66, 'triangle', 0.08, 0.12, 2600), 70);
        window.setTimeout(() => this.tone(1318.51, 'sine', 0.09, 0.12, 2800), 140);
        window.setTimeout(() => this.tone(1760, 'sine', 0.18, 0.14, 3200), 210);
        break;
      case 'scream_echo':
        this.tone(980, 'sawtooth', 0.18, 0.13, 1800);
        window.setTimeout(() => this.tone(830, 'triangle', 0.24, 0.1, 1400), 110);
        window.setTimeout(() => this.tone(640, 'sine', 0.3, 0.07, 1000), 230);
        break;
      case 'mri_hum':
        this.tone(68, 'sawtooth', 0.42, 0.14, 240);
        this.tone(136, 'triangle', 0.38, 0.09, 420);
        break;
      case 'trauma_beacon':
        this.tone(1480, 'square', 0.07, 0.12, 2400);
        window.setTimeout(() => this.tone(1975.53, 'sine', 0.09, 0.13, 2800), 90);
        window.setTimeout(() => this.tone(1480, 'square', 0.07, 0.12, 2400), 200);
        break;
      case 'av_thrusters':
        this.tone(54, 'sawtooth', 0.6, 0.2, 190);
        this.noise(0.55, 220, 0.18);
        window.setTimeout(() => this.tone(72, 'triangle', 0.45, 0.14, 260), 160);
        break;
      case 'cqc_disarm':
        this.noise(0.08, 2200, 0.2);
        this.tone(160, 'triangle', 0.09, 0.18, 680);
        window.setTimeout(() => this.tone(980, 'sine', 0.07, 0.11, 2200), 75);
        break;
      case 'cyber_upload':
        this.tone(740, 'square', 0.05, 0.09, 2400);
        window.setTimeout(() => this.tone(1110, 'square', 0.05, 0.09, 2600), 60);
        window.setTimeout(() => this.tone(1480, 'sine', 0.08, 0.11, 3000), 120);
        window.setTimeout(() => this.tone(1960, 'sine', 0.14, 0.12, 3400), 185);
        break;
      case 'distant_gunfire':
        this.noise(0.07, 450, 0.08);
        window.setTimeout(() => this.noise(0.06, 520, 0.06), 110);
        window.setTimeout(() => this.noise(0.08, 400, 0.07), 230);
        break;
      case 'news_alert':
        this.tone(1046.5, 'triangle', 0.06, 0.11, 2600);
        window.setTimeout(() => this.tone(1318.5, 'triangle', 0.06, 0.11, 2800), 70);
        window.setTimeout(() => this.tone(1567.98, 'sine', 0.12, 0.12, 3200), 145);
        break;
      case 'rifle':
        // Punchy FN-RAL 7.62mm battle rifle crack
        this.noise(0.095, 780, 0.26);
        this.tone(145, 'sawtooth', 0.085, 0.22, 680);
        this.tone(310, 'square', 0.045, 0.12, 1500);
        break;
      case 'rpg_launch':
        // Whooshing rocket booster ignition
        this.noise(0.38, 460, 0.28);
        this.tone(180, 'sawtooth', 0.28, 0.2, 720);
        window.setTimeout(() => this.noise(0.28, 920, 0.2), 110);
        break;
      case 'explosion_massive':
        // Deep concussive blast for RPG striking the penthouse
        this.noise(0.65, 110, 0.44);
        this.tone(48, 'sawtooth', 0.55, 0.38, 220);
        this.tone(92, 'triangle', 0.42, 0.28, 340);
        window.setTimeout(() => this.noise(0.45, 220, 0.26), 140);
        break;
      case 'glass_shatter':
        // Sparkling high-frequency panoramic window blowout
        this.noise(0.24, 3400, 0.3);
        this.tone(2400, 'triangle', 0.08, 0.15, 4200);
        window.setTimeout(() => {
          this.noise(0.22, 4200, 0.22);
          this.tone(1850, 'sine', 0.1, 0.12, 3800);
        }, 70);
        window.setTimeout(() => this.noise(0.18, 2900, 0.16), 155);
        break;
      case 'water_splash':
        // Heavy plunge into the Seine River
        this.noise(0.48, 320, 0.3);
        this.tone(110, 'sine', 0.3, 0.18, 420);
        window.setTimeout(() => this.noise(0.35, 650, 0.18), 160);
        break;
      case 'rave_bass':
        // Heavy sub-bass drop entering The Rave
        this.tone(55, 'sawtooth', 0.42, 0.28, 240);
        this.tone(110, 'square', 0.22, 0.14, 620);
        break;
      case 'boss_phase':
        // Shroud Phase 2 overload siren + harmonic pulse
        this.tone(165, 'sawtooth', 0.45, 0.24, 900);
        this.tone(330, 'triangle', 0.38, 0.18, 1600);
        window.setTimeout(() => {
          this.tone(493.88, 'sawtooth', 0.32, 0.2, 2000);
          this.noise(0.22, 1100, 0.18);
        }, 140);
        break;
      case 'av_landing':
        // Luxury corporate AV thruster deceleration whine
        this.tone(82, 'triangle', 0.55, 0.18, 320);
        this.noise(0.5, 360, 0.16);
        break;
      case 'elevator_ding':
        // Crisp high-altitude luxury brass elevator chime
        this.tone(1046.5, 'sine', 0.22, 0.14, 3400);
        window.setTimeout(() => this.tone(1318.51, 'sine', 0.45, 0.13, 3600), 160);
        break;
      case 'lighter_flick':
        // Metallic Zippo strike & flame whoosh under NO SMOKING sign
        this.noise(0.045, 3600, 0.16);
        window.setTimeout(() => {
          this.tone(920, 'triangle', 0.03, 0.09, 2600);
          this.noise(0.14, 900, 0.1);
        }, 55);
        break;
      case 'holo_beep':
        // ForeignLegion tactical tablet live-feed activation chime
        this.tone(880, 'square', 0.05, 0.09, 2200);
        window.setTimeout(() => this.tone(1320, 'sine', 0.11, 0.11, 2800), 70);
        break;
      case 'railgun':
        // Hyper-velocity M-88 electromagnetic tungsten discharge
        this.tone(920, 'sawtooth', 0.06, 0.16, 3600);
        this.noise(0.14, 1400, 0.34);
        this.tone(76, 'sawtooth', 0.22, 0.3, 420);
        window.setTimeout(() => this.tone(1850, 'sine', 0.09, 0.1, 4000), 40);
        break;
      case 'plasma_teleport':
        // C208 plasma-sphere dimensional arrival distortion
        this.tone(140, 'sawtooth', 0.45, 0.24, 900);
        this.tone(560, 'sine', 0.32, 0.2, 2400);
        this.noise(0.32, 1600, 0.24);
        window.setTimeout(() => {
          this.tone(980, 'triangle', 0.22, 0.22, 3200);
          this.tone(58, 'sawtooth', 0.42, 0.32, 260);
          this.noise(0.26, 480, 0.3);
        }, 160);
        break;
      case 'katana_slash':
        // Razor-sharp mono-katana metallic cleave & shimmer
        this.noise(0.09, 3400, 0.26);
        this.tone(1280, 'triangle', 0.08, 0.16, 3600);
        window.setTimeout(() => this.tone(2150, 'sine', 0.09, 0.12, 4200), 35);
        break;
      case 'codec_static':
        // Dead frequency white-noise burst & flatline drop after Mitch's plane explodes
        this.noise(0.55, 700, 0.32);
        this.tone(440, 'sine', 0.42, 0.14, 1200);
        window.setTimeout(() => this.noise(0.4, 1200, 0.2), 180);
        break;
      case 'jet_flyby':
        // Low-altitude airliner & EU fighter jet afterburner roar
        this.noise(0.75, 240, 0.3);
        this.tone(95, 'sawtooth', 0.65, 0.22, 460);
        window.setTimeout(() => this.tone(62, 'triangle', 0.55, 0.2, 300), 210);
        break;
      case 'console_hack':
        // Hijack relay severed confirmation chime
        this.tone(784, 'square', 0.055, 0.11, 2400);
        window.setTimeout(() => this.tone(1046.5, 'square', 0.055, 0.11, 2600), 65);
        window.setTimeout(() => this.tone(1567.98, 'triangle', 0.14, 0.14, 3400), 130);
        break;
      case 'map_hover':
        // Crisp low-volume tactical sector hover tick
        this.tone(1120, 'sine', 0.032, 0.045, 2600);
        break;
      case 'map_zoom':
        // Soft holomap optic lens shift hum
        this.tone(520, 'triangle', 0.048, 0.055, 1600);
        window.setTimeout(() => this.tone(680, 'sine', 0.04, 0.04, 1900), 28);
        break;
    }
  }
}
