/* ============================================================
   OUR STORY — АУДИОДВИЖОК
   Вся музыка и звуки генерируются процедурно через WebAudio:
   вечернее эмбиент-пад, птицы, шаги, звуки диалогов.
   Никаких внешних аудиофайлов.
   ============================================================ */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = localStorage.getItem(GAME_CONFIG.muteKey) === '1';
    this._pad = null;
    this._birdTimer = null;
  }

  /* Вызывать после первого действия пользователя (клик) */
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    if (!this.muted) this.startAmbient();
  }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem(GAME_CONFIG.muteKey, m ? '1' : '0');
    if (this.master) this.master.gain.linearRampToValueAtTime(m ? 0 : 0.5, this.ctx.currentTime + 0.15);
  }
  toggleMute() { this.setMuted(!this.muted); return this.muted; }

  /* ---------- Технический тон ---------- */
  _tone(freq, dur, type, vol, delay, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  /* ---------- Эмбиент: тёплый вечерний пад ---------- */
  startAmbient() {
    if (!this.ctx || this._pad) return;
    const chords = [
      [220.0, 261.63, 329.63],   // Am
      [174.61, 220.0, 261.63],   // F
      [196.0, 246.94, 293.66],   // G
      [164.81, 220.0, 261.63],   // Am/E
    ];
    let chordIdx = 0;
    const mk = () => {
      const nodes = [];
      const t0 = this.ctx.currentTime;
      chords[chordIdx % chords.length].forEach((f, i) => {
        [-4, 3].forEach(det => {
          const o = this.ctx.createOscillator();
          o.type = 'triangle';
          o.frequency.value = f * (i === 0 ? 0.5 : 1);
          o.detune.value = det;
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 0.4;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0, t0);
          g.gain.linearRampToValueAtTime(0.028, t0 + 2.8);
          // медленное «дыхание»
          const lfo = this.ctx.createOscillator();
          lfo.frequency.value = 0.07 + Math.random() * 0.05;
          const lfoG = this.ctx.createGain(); lfoG.gain.value = 0.012;
          lfo.connect(lfoG); lfoG.connect(g.gain);
          o.connect(lp); lp.connect(g); g.connect(this.master);
          o.start(t0); lfo.start(t0);
          nodes.push(o, lfo, g);
        });
      });
      return nodes;
    };
    const swap = () => {
      const old = this._pad ? this._pad.nodes : null;
      const nodes = mk();
      this._pad = { nodes };
      if (old) old.forEach(n => { try { if (n.gain) n.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 3); n.stop && n.stop(this.ctx.currentTime + 3.2); } catch (e) {} });
      chordIdx++;
    };
    swap();
    this._padTimer = setInterval(swap, 9000);
    // птицы — редкие короткие трели
    const bird = () => {
      if (!this.muted) {
        const f = U.rand(2100, 3400);
        this._tone(f, 0.09, 'sine', 0.02, 0, f * 1.4);
        this._tone(f * 1.15, 0.07, 'sine', 0.016, 0.11, f * 0.9);
      }
      this._birdTimer = setTimeout(bird, U.rand(2500, 8000));
    };
    this._birdTimer = setTimeout(bird, 2000);
  }

  stopAmbient() {
    clearInterval(this._padTimer);
    clearTimeout(this._birdTimer);
    if (this._pad) this._pad.nodes.forEach(n => { try { n.stop && n.stop(); } catch (e) {} });
    this._pad = null;
  }

  /* ---------- SFX ---------- */
  blip() { this._tone(U.rand(640, 720), 0.045, 'square', 0.02); }
  confirm() { this._tone(523, 0.09, 'square', 0.03); this._tone(784, 0.12, 'square', 0.03, 0.08); }
  step() { this._tone(U.rand(95, 120), 0.05, 'sine', 0.018, 0, 70); }
  pickup() { [523, 659, 784].forEach((f, i) => this._tone(f, 0.1, 'triangle', 0.035, i * 0.07)); }
  success() { [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.16, 'triangle', 0.04, i * 0.1)); }
  uiClick() { this._tone(440, 0.05, 'square', 0.025); }
}

const Audio = new AudioEngine();
