/* =====================================================================
   VENAFRUM · SOUND (v0.5)
   Everything is made in code with Web Audio: no files, no licenses.
   API: SND.play(id), SND.toggle(), SND.setVol('music'|'sfx'|'amb', 0..1), SND.on, SND.vol
   Nothing sounds before the first tap (browsers forbid it). The engine sleeps
   while muted or while the tab is hidden. Settings live in their own
   localStorage key, so the save schema does not change.
   Buses: music, sfx, amb -> master -> limiter. Reads window.venafrum for
   weather; the clock is the local hour, the same one that lights the 3D scene.
   ===================================================================== */
'use strict';
window.SND = (() => {
  const KEY = 'venafrum.sound', AC = window.AudioContext || window.webkitAudioContext;
  const st = { on: true, vol: { music: .5, sfx: .7, amb: .7 } };
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j) { st.on = j.on !== false; for (const k in st.vol) if (j.vol && j.vol[k] >= 0 && j.vol[k] <= 1) st.vol[k] = j.vol[k]; } } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  let ctx = null, master, bus = {}, wet, noise, beds = {}, timer = 0, nextPhrase = 0, nextCall = 0, voices = 0;
  const count = {}; // how often each sound was asked for; tests read it
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ---- graph ---- */
  function build() {
    ctx = new AC();
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {} // mix with the player's own music, obey the silent switch
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 8; lim.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0; master.connect(lim);
    for (const k of ['music', 'sfx', 'amb']) { bus[k] = ctx.createGain(); bus[k].gain.value = st.vol[k]; bus[k].connect(master); }
    // a small stone courtyard
    const n = ctx.sampleRate * 1.6 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const conv = ctx.createConvolver(); conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .22; wet.connect(conv); conv.connect(bus.music);
    const m = ctx.sampleRate * 3, nb = ctx.createBuffer(1, m, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < m; i++) nd[i] = Math.random() * 2 - 1; noise = nb;
    // nature beds: always looping, only their level changes
    beds.river = bed('lowpass', 520, .5, .05); beds.rain = bed('highpass', 2400, .3, 0); beds.cicada = bed('bandpass', 5200, 9, 0, 13); beds.cricket = bed('bandpass', 4300, 26, 0, 7);
  }
  function bed(type, f, q, level, trem) {
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.loopStart = rnd(0, 1); s.loopEnd = 3;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); g.gain.value = level; s.connect(fl);
    if (trem) { const a = ctx.createGain(); a.gain.value = .5; const o = ctx.createOscillator(), od = ctx.createGain(); o.frequency.value = trem; od.gain.value = .5; o.connect(od); od.connect(a.gain); o.start(); fl.connect(a); a.connect(g); }
    else fl.connect(g);
    g.connect(bus.amb); s.start(); return g;
  }

  /* ---- instruments ---- */
  const strings = {}; // Karplus-Strong plucks, rendered once per pitch
  function string(f) {
    const k = Math.round(f * 10); if (strings[k]) return strings[k];
    const sr = ctx.sampleRate, len = sr * 1.9 | 0, b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), p = Math.max(2, Math.round(sr / f)), ring = new Float32Array(p);
    let lp = 0; for (let i = 0; i < p; i++) { lp += (Math.random() * 2 - 1 - lp) * .55; ring[i] = lp; }
    for (let i = 0, j = 0; i < len; i++) { const nx = (j + 1) % p, v = ring[j]; ring[j] = (v + ring[nx]) * .4985; d[i] = v * Math.min(1, (len - i) / (sr * .2)); j = nx; }
    return strings[k] = b;
  }
  function node(src, g, out, echo) { src.connect(g); g.connect(out); if (echo) g.connect(wet); voices++; src.onended = () => { voices--; try { g.disconnect(); } catch (e) {} }; }
  function pluck(f, t, v, out = bus.music, echo = true) { if (voices > 24) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = string(f); g.gain.value = v; node(s, g, out, echo); s.start(t); }
  function tone(type, f, t, dur, v, o = {}) { // shaped oscillator
    if (voices > 24) return; const s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5; lg.gain.value = f * .008; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + dur + .1); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.att || .008)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let from = s; if (o.lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; s.connect(fl); fl.connect(g); voices++; s.onended = () => { voices--; g.disconnect(); }; g.connect(o.out || bus.sfx); if (o.echo) g.connect(wet); }
    else node(from, g, o.out || bus.sfx, o.echo);
    s.start(t); s.stop(t + dur + .05);
  }
  function hiss(type, f, q, t, dur, v, o = {}) { // shaped noise
    if (voices > 24) return; const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; fl.type = type; fl.frequency.setValueAtTime(f, t); if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + dur); fl.Q.value = q;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.att || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); node(fl, g, o.out || bus.sfx, o.echo); fl.onended = null; voices--; voices++;
    s.onended = () => { voices--; g.disconnect(); }; s.start(t, rnd(0, 2)); s.stop(t + dur + .05);
  }

  /* ---- sounds ---- */
  const N = { E3: 164.81, 'F#3': 185, G3: 196, A3: 220, B3: 246.94, 'C#4': 277.18, D4: 293.66, E4: 329.63, 'F#4': 369.99, G4: 392, A4: 440 };
  const clink = (t, v) => { const f = rnd(2300, 3100); tone('sine', f, t, .16, v); tone('sine', f * 1.51, t, .11, v * .6); };
  const FX = {
    tap: t => hiss('bandpass', 900, 3, t, .05, .25),
    fail: t => { tone('sine', 170, t, .12, .35, { to: 95 }); hiss('lowpass', 420, 1, t, .07, .3); },
    plant: t => { tone('sine', 120, t, .14, .5, { to: 55 }); hiss('lowpass', 900, .7, t + .02, .16, .35); },
    water: t => { hiss('bandpass', 1500, .8, t, .3, .45, { to: 500 }); for (let i = 0; i < 6; i++) tone('sine', rnd(600, 1300), t + .15 + i * .07, .07, .07, { to: rnd(1300, 2000) }); },
    harvest0: t => { hiss('bandpass', 1900, 1, t, .09, .4); pluck(N.A3, t + .04, .5, bus.sfx); },
    harvest1: t => { hiss('bandpass', 1900, 1, t, .09, .4); pluck(N.A3, t + .04, .45, bus.sfx); pluck(N['C#4'], t + .13, .45, bus.sfx); },
    harvest2: t => { hiss('bandpass', 1900, 1, t, .09, .4); [N.A3, N['C#4'], N.E4].forEach((f, i) => pluck(f, t + .04 + i * .09, .45, bus.sfx)); },
    seal: t => { tone('sine', 95, t, .16, .55, { to: 50 }); hiss('lowpass', 500, 1, t, .12, .3); for (let i = 0; i < 4; i++) clink(t + .22 + i * .065, .08); },
    coin: t => { for (let i = 0; i < 3; i++) clink(t + i * .06, .1); },
    build: t => { for (const d of [0, .17, .34]) { tone('triangle', 230, t + d, .08, .3, { to: 120 }); hiss('bandpass', 1200, 2, t + d, .05, .4); } },
    stone: t => { hiss('lowpass', 260, 2, t, .9, .8, { att: .2 }); hiss('bandpass', 700, 3, t + .1, .7, .15, { att: .2 }); },
    crate: t => { tone('triangle', 130, t, .13, .5, { to: 70 }); hiss('bandpass', 600, 1.5, t, .08, .4); tone('triangle', 110, t + .15, .1, .25, { to: 65 }); },
    shrine: t => { [N.E4, N.A4].forEach((f, i) => tone('sine', f * 2, t + i * .12, 1.1, .09, { echo: true })); hiss('highpass', 6500, .5, t, .5, .1, { att: .1 }); },
    omen: t => { for (let i = 0; i < 9; i++) hiss('highpass', 6000, .5, t + i * .07, .07, .16); tone('sine', N.A3, t, 1.8, .22, { echo: true }); tone('sine', N.E4 * 2, t + .25, 1.4, .07, { echo: true }); },
    horn: t => { for (const [f, d, l] of [[N.A3, 0, .28], [N.E4, .26, .75]]) { tone('sawtooth', f, t + d, l, .17, { lp: 950, att: .05, echo: true }); tone('sawtooth', f * 1.004, t + d, l, .12, { lp: 700, att: .06 }); } },
    paper: t => { hiss('highpass', 3000, .6, t, .18, .16, { att: .05 }); hiss('highpass', 2200, .6, t + .13, .16, .12, { att: .04 }); },
  };

  /* ---- music: lyre phrases with long gaps, sometimes the Seikilos tune ---- */
  // After the Seikilos epitaph, 1st or 2nd century AD. [note, beats], four lines of twelve beats.
  const SEIKILOS = [
    [['A3', 1], ['E4', 2], ['E4', 3], ['C#4', 1], ['D4', 1], ['E4', 1], ['D4', 3]],
    [['C#4', 1], ['D4', 2], ['E4', 1], ['D4', 1], ['C#4', 1], ['B3', 1], ['A3', 2], ['B3', 1], ['G3', 2]],
    [['A3', 1], ['C#4', 2], ['E4', 1], ['D4', 1], ['C#4', 1], ['D4', 1], ['C#4', 1], ['A3', 1], ['B3', 1], ['G3', 2]],
    [['A3', 1], ['C#4', 1], ['B3', 1], ['D4', 1], ['E4', 1], ['C#4', 2], ['A3', 1], ['A3', 1], ['A3', 1], ['F#3', 1], ['E3', 1]],
  ];
  const SCALE = ['E3', 'F#3', 'G3', 'A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G4', 'A4'];
  const hour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  function theme(lines = 4) { let t = ctx.currentTime + .15; const beat = .34; for (const L of SEIKILOS.slice(0, lines)) { pluck(N.A3 / 2, t, .32); for (const [n, b] of L) { pluck(N[n], t, .5); t += b * beat; } } return t - ctx.currentTime; }
  function phrase() {
    const h = hour(), eve = h >= 17 && h < 21, slow = eve || h >= 21 || h < 6; let t = ctx.currentTime + .1, i = 3 + (Math.random() * 5 | 0);
    const n = 5 + (Math.random() * 5 | 0), beat = slow ? .5 : .36;
    if (eve) tone('sawtooth', N.A3, t, n * beat * 1.1, .035, { lp: 800, att: .6, vib: 1, out: bus.music, echo: true }); // an aulos holds the drone
    for (let k = 0; k < n; k++) { const last = k === n - 1; if (last) i = Math.random() < .6 ? 3 : 7; pluck(N[SCALE[i]], t, rnd(.28, .42)); if (last || Math.random() < .15) pluck(N.A3 / 2, t, .25); t += beat * (Math.random() < .25 ? 2 : 1); i = Math.max(0, Math.min(SCALE.length - 1, i + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); }
    return t - ctx.currentTime;
  }
  function chirp() { const t = ctx.currentTime + .05, f = rnd(2300, 3600), n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) tone('sine', f, t + i * .13, .09, .035, { to: f * rnd(.8, 1.35), out: bus.amb }); }
  function owl() { const t = ctx.currentTime + .05; for (const [d, l] of [[0, .22], [.4, .5]]) tone('sine', 410, t + d, l, .05, { to: 350, att: .06, out: bus.amb, echo: true }); }

  /* ---- mood: once a second ---- */
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    const h = hour(), now = ctx.currentTime; let wx = 'clear', shower = false;
    try { const V = window.venafrum; wx = V.weather(); shower = V.state.rainUntil > V.state.now; } catch (e) {}
    const rain = wx === 'rain' || shower, night = h >= 20.5 || h < 5, noon = h >= 10.5 && h < 17;
    const to = (g, v) => g.gain.setTargetAtTime(v, now, 2.5);
    to(beds.river, rain ? .075 : .05); to(beds.rain, rain ? .05 : 0); to(beds.cicada, !rain && (wx === 'heat' || noon) ? (wx === 'heat' ? .055 : .022) : 0); to(beds.cricket, night && !rain ? .09 : 0);
    if (now > nextCall) { nextCall = now + rnd(6, 20); if (!rain) { if (night) { if (Math.random() < .3) owl(); } else if (!noon || Math.random() < .35) chirp(); } }
    if (now > nextPhrase && st.vol.music > 0) { const len = Math.random() < .2 ? theme(2) : phrase(); nextPhrase = now + len + rnd(18, noon ? 60 : 42); }
  }

  /* ---- lifecycle ---- */
  let started = false;
  function wake() { // called from a tap
    if (!st.on || !AC || document.hidden) return;
    try {
      if (!ctx) build();
      if (ctx.state !== 'running') ctx.resume();
      master.gain.setTargetAtTime(.9, ctx.currentTime, .15);
      if (!started) { started = true; nextCall = ctx.currentTime + 4; nextPhrase = ctx.currentTime + 1 + theme(4) + rnd(18, 35); }
      if (!timer) timer = setInterval(tick, 1000);
    } catch (e) { console.warn('Sound is off:', e); st.on = false; }
  }
  function sleep() { clearInterval(timer); timer = 0; if (ctx && ctx.state === 'running') { master.gain.setTargetAtTime(0, ctx.currentTime, .05); setTimeout(() => { if (ctx && (!st.on || document.hidden)) ctx.suspend(); }, 250); } }
  for (const ev of ['pointerup', 'keydown']) document.addEventListener(ev, () => { if (!ctx || ctx.state !== 'running') wake(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else if (ctx) wake(); });

  return {
    get on() { return st.on; }, get vol() { return st.vol; }, get state() { return ctx ? ctx.state : 'none'; }, count,
    play(id) { count[id] = (count[id] || 0) + 1; if (!st.on || !ctx || ctx.state !== 'running' || !FX[id] || !st.vol.sfx) return; try { FX[id](ctx.currentTime + .005); } catch (e) { console.warn('sound', id, e); } },
    toggle() { st.on = !st.on; store(); if (st.on) wake(); else sleep(); },
    setVol(k, v) { st.vol[k] = v; store(); if (ctx) bus[k].gain.setTargetAtTime(v, ctx.currentTime, .05); },
    FX, _render: async (id, secs = 2) => { // tests: render one sound offline and return its peak
      const keep = [ctx, master, bus, wet, noise, voices]; const o = new OfflineAudioContext(1, 44100 * secs, 44100);
      try { ctx = o; bus = {}; master = o.createGain(); master.connect(o.destination); for (const k of ['music', 'sfx', 'amb']) { bus[k] = o.createGain(); bus[k].connect(master); } wet = o.createGain(); noise = o.createBuffer(1, 44100 * 3, 44100); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; for (const k in strings) delete strings[k]; voices = 0;
        if (id === 'theme') theme(4); else if (id === 'phrase') phrase(); else FX[id](.005);
        const p = o.startRendering(); [ctx, master, bus, wet, noise, voices] = keep; for (const k in strings) delete strings[k];
        const b = (await p).getChannelData(0); let m = 0; for (const v of b) { if (!Number.isFinite(v)) return NaN; m = Math.max(m, Math.abs(v)); } return +m.toFixed(3);
      } catch (e) { [ctx, master, bus, wet, noise, voices] = keep; throw e; } },
  };
})();
