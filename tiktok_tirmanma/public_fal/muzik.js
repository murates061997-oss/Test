// Arkada kısık sesli, otantik "fal müziği": Hicaz makamında ney benzeri ezgi, ud/kanun tınısında
// tıngırtılar, alçak bir dem (drone) ve yumuşak bir def ritmi. Tamamı tarayıcıda üretilir (dosya yok, telif yok).

export class FalMuzigi {
  constructor() {
    this.ctx = null;
    this.acik = true;
    this.hedefSes = 0.16;   // genel müzik seviyesi (kısık)
    this.konusurken = 0.07; // falcı konuşurken daha da kısılır
  }

  baslat() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.ana = ctx.createGain(); this.ana.gain.value = 0;
    // hafif yankı (oda hissi)
    const gecikme = ctx.createDelay(1); gecikme.delayTime.value = 0.32;
    const geriBesleme = ctx.createGain(); geriBesleme.gain.value = 0.33;
    const yankiFiltre = ctx.createBiquadFilter(); yankiFiltre.type = 'lowpass'; yankiFiltre.frequency.value = 2200;
    this.yanki = ctx.createGain(); this.yanki.gain.value = 0.35;
    this.yanki.connect(gecikme); gecikme.connect(yankiFiltre); yankiFiltre.connect(geriBesleme); geriBesleme.connect(gecikme);
    yankiFiltre.connect(this.ana);
    this.ana.connect(ctx.destination);
    this.ana.gain.linearRampToValueAtTime(this.acik ? this.hedefSes : 0, ctx.currentTime + 3);

    // Hicaz (Re karar): Re Mi♭ Fa# Sol La Si♭ Do Re
    const re = 146.83;
    const oran = [1, 16 / 15, 5 / 4, 4 / 3, 3 / 2, 8 / 5, 16 / 9, 2];
    this.dizi = [];
    for (let okt = 0; okt < 3; okt++) for (const r of oran.slice(0, 7)) this.dizi.push(re * r * 2 ** okt);
    this.dizi.push(re * 8);

    this.dem();
    this.sonraki = ctx.currentTime + 0.5;
    this.nota = 7; // ezgi Re'den (orta oktav) başlar
    this.ritimZaman = ctx.currentTime + 0.5;
    this.vurus = 0;
    this.zamanlayici = setInterval(() => this.planla(), 120);
  }

  sesAcKapa() {
    this.acik = !this.acik;
    if (this.ctx) this.ana.gain.setTargetAtTime(this.acik ? this.hedefSes : 0, this.ctx.currentTime, 0.4);
    return this.acik;
  }

  konusma(var_) {
    if (!this.ctx || !this.acik) return;
    this.ana.gain.setTargetAtTime(var_ ? this.konusurken : this.hedefSes, this.ctx.currentTime, 0.5);
  }

  // Alçak, yavaşça nefes alan dem: Re + La + üst Re
  dem() {
    const ctx = this.ctx;
    const g = ctx.createGain(); g.gain.value = 0.16;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 0.7;
    g.connect(f); f.connect(this.ana);
    for (const [fr, tip, ses] of [[73.42, 'sawtooth', 0.22], [73.6, 'sawtooth', 0.18], [110, 'triangle', 0.25], [146.83, 'triangle', 0.12]]) {
      const o = ctx.createOscillator(); o.type = tip; o.frequency.value = fr;
      const og = ctx.createGain(); og.gain.value = ses;
      o.connect(og); og.connect(g); o.start();
    }
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lg = ctx.createGain(); lg.gain.value = 0.06;
    lfo.connect(lg); lg.connect(g.gain); lfo.start();
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.05;
    const lg2 = ctx.createGain(); lg2.gain.value = 180;
    lfo2.connect(lg2); lg2.connect(f.frequency); lfo2.start();
  }

  // Ney: nefesli, vibratolu sinüs + üflenen hava sesi
  ney(fr, t, sure, ses = 0.22) {
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = 'sine';
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = fr * 2;
    o.frequency.setValueAtTime(fr * 0.985, t);
    o.frequency.linearRampToValueAtTime(fr, t + 0.12); // notaya hafif kayarak gelir
    o2.frequency.setValueAtTime(fr * 2 * 0.985, t);
    o2.frequency.linearRampToValueAtTime(fr * 2, t + 0.12);
    const vib = ctx.createOscillator(); vib.frequency.value = 5.2;
    const vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(fr * 0.012, t + sure * 0.6);
    vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(ses, t + 0.18);
    g.gain.setValueAtTime(ses * 0.9, t + sure * 0.7);
    g.gain.linearRampToValueAtTime(0, t + sure + 0.25);
    const g2 = ctx.createGain(); g2.gain.value = 0.12;
    o.connect(g); o2.connect(g2); g2.connect(g);
    // nefes
    const n = this.gurultuKaynagi(sure + 0.3);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr * 3; bp.Q.value = 2.5;
    const ng = ctx.createGain(); ng.gain.value = 0.05;
    n.connect(bp); bp.connect(ng); ng.connect(g);
    g.connect(this.ana); g.connect(this.yanki);
    for (const x of [o, o2, vib]) { x.start(t); x.stop(t + sure + 0.35); }
    n.start(t); n.stop(t + sure + 0.35);
  }

  // Kanun / ud tıngırtısı
  tel(fr, t, ses = 0.12) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(ses, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.6);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(fr * 7, t); f.frequency.exponentialRampToValueAtTime(fr * 1.5, t + 0.9);
    for (const [k, tip, s] of [[1, 'triangle', 1], [2, 'sawtooth', 0.25], [3, 'sine', 0.15]]) {
      const o = ctx.createOscillator(); o.type = tip; o.frequency.value = fr * k;
      const og = ctx.createGain(); og.gain.value = s;
      o.connect(og); og.connect(f); o.start(t); o.stop(t + 1.7);
    }
    f.connect(g); g.connect(this.ana); g.connect(this.yanki);
  }

  // Def: "düm" (pes) ve "tek" (tiz)
  def(t, tur) {
    const ctx = this.ctx;
    if (tur === 'dum') {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.25);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.38, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.connect(g); g.connect(this.ana); o.start(t); o.stop(t + 0.5);
    }
    const n = this.gurultuKaynagi(0.2);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = tur === 'dum' ? 400 : 2600; f.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.setValueAtTime(tur === 'dum' ? 0.08 : 0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (tur === 'dum' ? 0.15 : 0.09));
    n.connect(f); f.connect(g); g.connect(this.ana); n.start(t); n.stop(t + 0.2);
  }

  gurultuKaynagi(sure) {
    const ctx = this.ctx;
    if (!this._gurultu) {
      const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this._gurultu = b;
    }
    const s = ctx.createBufferSource(); s.buffer = this._gurultu; s.loop = sure > 2;
    return s;
  }

  planla() {
    const ctx = this.ctx;
    const ileri = ctx.currentTime + 0.6;
    // Ritim: 8 zamanlı yavaş "düm - tek - tek / düm - tek" (sofyan benzeri), 66 bpm
    const vurusSure = 60 / 66 / 2;
    const desen = ['dum', null, 'tek', null, 'dum', 'tek', 'tek', null];
    while (this.ritimZaman < ileri) {
      const tur = desen[this.vurus % desen.length];
      if (tur && !(this.vurus % 64 >= 56)) this.def(this.ritimZaman, tur); // arada bir nefes payı
      // kanun: her ölçünün başında dem notası, bazen arpej
      if (this.vurus % 8 === 0) this.tel(this.dizi[Math.random() < 0.5 ? 0 : 4], this.ritimZaman, 0.1);
      if (this.vurus % 16 === 6 && Math.random() < 0.6) {
        const k = 7 + Math.floor(Math.random() * 5);
        [0, 2, 4].forEach((a, i) => this.tel(this.dizi[k + a] || this.dizi[k], this.ritimZaman + i * vurusSure * 0.5, 0.06));
      }
      this.ritimZaman += vurusSure; this.vurus++;
    }
    // Ney ezgisi: dizide küçük adımlarla gezinen, aralarda susan cümleler
    while (this.sonraki < ileri) {
      if (Math.random() < 0.16) { this.sonraki += vurusSure * (2 + Math.floor(Math.random() * 3)); continue; } // sus
      const adim = [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)];
      this.nota = Math.max(5, Math.min(15, this.nota + adim));
      if (Math.random() < 0.12) this.nota = 7; // karara dön
      const sure = vurusSure * [1, 2, 2, 3, 4][Math.floor(Math.random() * 5)];
      this.ney(this.dizi[this.nota], this.sonraki, sure, 0.17);
      this.sonraki += sure;
    }
  }
}
