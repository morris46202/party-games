// 聲音：音效全部用 Web Audio 即時合成，配樂是 audio/ 裡的 CC0 曲子（來源見 README）
(() => {
  const VER = (document.currentScript.src.match(/v=\d+/) || ['v=0'])[0], MUSIC = .5, KEY = 'party-sound';
  let C = null, main, bus, song = null, want = null, air = null, wantAir = null, muted = false; const files = {}, last = {};
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) { /* 無痕模式存不了就算了 */ }

  // 兩種基本聲音：tone 有音高、noise 是風聲水聲爆炸聲。d 長度、g 音量、a 起音、at 延後幾秒、to 滑到哪個頻率
  let hiss = null;
  const kit = (C, out, t0) => {
    const env = (d, { g = .25, a = .005, at = 0 }) => { const v = C.createGain(), t = t0 + at; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, a + .02)); v.connect(out); return [v, t]; };
    return {
      tone(f, d, o = {}) {
        const [v, t] = env(d, o), s = C.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
        if (o.shake) { const l = C.createOscillator(), k = C.createGain(); l.frequency.value = o.shake; k.gain.value = f * (o.deep || .2); l.connect(k).connect(s.frequency); l.start(t); l.stop(t + d + .05); }
        if (o.low) { const q = C.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = o.low; s.connect(q).connect(v); } else s.connect(v); s.start(t); s.stop(t + d + .05);
      },
      noise(d, o = {}) {
        if (!hiss || hiss.sampleRate !== C.sampleRate) { hiss = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const x = hiss.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
        const [v, t] = env(d, o), s = C.createBufferSource(), q = C.createBiquadFilter(); s.buffer = hiss; s.loop = true; q.type = o.type || 'bandpass'; q.Q.value = o.q || .8; q.frequency.setValueAtTime(o.f || 1000, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d);
        s.connect(q).connect(v); s.start(t, Math.random() * 1.5); s.stop(t + d + .05);
      },
      notes(list, gap, d, o = {}) { list.forEach((f, i) => this.tone(f, d, { ...o, at: (o.at || 0) + i * gap })); }
    };
  };
  const roar = (k, d, at = 0) => { k.tone(105, d, { type: 'sawtooth', to: 48, g: .32, a: .12, low: 700, shake: 27, deep: .35, at }); k.tone(160, d * .9, { type: 'square', to: 70, g: .1, a: .1, low: 500, shake: 19, deep: .3, at }); k.noise(d, { f: 700, to: 220, g: .3, a: .1, at }); };
  const flame = (k, d, at = 0) => { k.noise(d, { f: 500, to: 1500, g: .5, a: .15, q: .5, at }); k.noise(d, { type: 'lowpass', f: 260, to: 120, g: .55, a: .1, at }); };
  const boom = (k, at = 0, g = 1) => { k.tone(120, .5, { to: 34, g: .6 * g, at }); k.noise(.6, { type: 'lowpass', f: 900, to: 90, g: .6 * g, at }); };
  const splash = (k, g, at = 0) => { k.noise(.35, { f: 1500, to: 600, g: .3 * g, a: .01, at }); k.tone(420, .14, { to: 170, g: .16 * g, at }); };
  const wood = (k, f, g = .3, at = 0) => { k.tone(f, .09, { type: 'triangle', to: f * .7, g, at }); k.noise(.04, { f: f * 4, g: g * .8, at }); };

  const FX = {
    tap: k => wood(k, 520, .28),
    // 首頁與選單
    takeoff(k) { k.noise(2.9, { f: 260, to: 2200, g: .4, a: 1.7, q: .6 }); k.tone(130, 2.6, { to: 620, g: .06, a: 1.4, type: 'triangle' }); },
    landing(k) { k.noise(2, { f: 1600, to: 220, g: .32, a: .3, q: .6 }); k.tone(90, .25, { to: 50, g: .3, at: 1.9 }); },
    gallop(k) { for (let i = 0; i < 9; i++) k.tone(i % 3 ? 95 : 120, .07, { to: 55, g: .32 * (1 - i * .09), at: i * .1 + (i % 3) * .015 }); },
    flap(k) { for (let i = 0; i < 6; i++) k.noise(.1, { f: 750 - i * 40, g: .4 * (1 - i * .13), a: .03, at: i * .13 }); k.notes([1900, 2300], .12, .1, { to: 1500, g: .06, at: .04 }); },
    elephant(k) { k.tone(310, .75, { type: 'sawtooth', to: 520, g: .13, a: .08, low: 1700, shake: 22, deep: .08 }); k.tone(470, .5, { type: 'sawtooth', to: 340, g: .1, a: .05, low: 1500, shake: 24, deep: .1, at: .5 }); FX.gallop(k); },
    lion(k) { roar(k, .9); },
    // 點選角色
    wukong(k) { k.noise(.7, { f: 500, to: 2400, g: .3, a: .3 }); for (let i = 0; i < 4; i++) k.noise(.2, { f: 1300, to: 500, g: .3, a: .06, at: .9 + i * .22 }); k.notes([523, 659, 784, 1047, 1319], .07, .7, { type: 'triangle', g: .14, at: 1.9 }); },
    owl(k) { k.tone(400, .22, { to: 350, g: .28, a: .04 }); k.tone(390, .5, { to: 320, g: .3, a: .06, at: .32 }); k.notes([784, 988, 1175, 1568, 1319, 1760], .16, .4, { type: 'triangle', g: .09, at: .8 }); },
    dragon(k) { roar(k, 1.3); flame(k, 2.1, .5); },
    meteor(k) { k.notes([2093, 1760, 1568, 1319, 1175, 1047, 880, 784], .13, .5, { g: .1 }); k.noise(1.8, { f: 5000, to: 900, g: .12, a: .5 }); },
    // 三打白骨精
    count: k => k.tone(660, .16, { type: 'triangle', g: .3 }), go(k) { k.notes([880, 1175], .07, .4, { type: 'triangle', g: .28 }); },
    poof: k => k.noise(.3, { f: 900, to: 300, g: .3, a: .04 }), swing: k => k.noise(.2, { f: 700, to: 2600, g: .32, a: .1 }), knock(k) { k.tone(210, .16, { to: 80, g: .5 }); k.noise(.08, { f: 1800, g: .4 }); },
    good(k) { k.notes([784, 1047, 1319], .06, .25, { type: 'triangle', g: .2 }); k.noise(.35, { f: 1100, to: 350, g: .18, a: .05, at: .05 }); }, bad(k) { k.tone(220, .32, { type: 'sawtooth', to: 130, g: .16, low: 900 }); k.tone(165, .35, { type: 'sawtooth', to: 98, g: .14, low: 800, at: .12 }); },
    shatter(k) { boom(k, 0, .6); for (let i = 0; i < 8; i++) wood(k, 260 + Math.random() * 620, .2, .02 + i * .045 + Math.random() * .03); }, tick: k => k.tone(1200, .05, { type: 'square', g: .07 }),
    over(k) { k.notes([523, 659, 784, 1047], .13, .5, { type: 'triangle', g: .22 }); k.notes([262, 392], .26, .8, { g: .16 }); },
    // 詞語河流
    drift: k => k.noise(1.3, { f: 420, to: 760, g: .13, a: .6, q: 1.2 }), push(k) { wood(k, 230, .35); k.noise(.7, { f: 600, to: 1500, g: .26, a: .12 }); }, plop: k => splash(k, .45), splash: k => splash(k, 1.4),
    flip(k) { k.tone(480, .3, { to: 1250, g: .16 }); splash(k, .6, .05); }, leaf(k) { k.tone(720, .16, { to: 300, g: .16 }); k.tone(560, .14, { to: 240, g: .1, at: .11 }); },
    stone(k) { k.tone(340, .1, { to: 220, g: .4, type: 'triangle' }); k.noise(.05, { f: 2600, g: .3 }); }, bell(k) { for (const at of [0, .28]) { k.tone(1046, .9, { g: .2, at }); k.tone(2512, .5, { g: .07, at }); } }, skip(k) { k.tone(820, .1, { to: 300, g: .28, type: 'triangle' }); splash(k, .8, .01); },
    // 勇者鬥惡龍：勇者
    charge(k) { k.tone(180, 1, { to: 720, g: .16, a: .5, type: 'triangle' }); k.tone(270, 1, { to: 1080, g: .08, a: .5 }); }, chime: k => k.notes([659, 988, 1319], .07, .45, { g: .12 }),
    slash(k) { k.noise(.22, { f: 1800, to: 6000, g: .38, a: .06, q: 1.5 }); k.tone(2400, .18, { to: 1300, g: .06, type: 'triangle' }); }, wave(k) { k.noise(.8, { f: 900, to: 3800, g: .36, a: .35 }); k.tone(320, .75, { to: 1300, g: .14, a: .3, type: 'triangle' }); },
    fireball(k) { k.noise(.75, { f: 380, to: 1300, g: .5, a: .3, q: .6 }); }, rock(k) { k.tone(520, .65, { to: 90, g: .14, a: .1 }); boom(k, .65, 1.1); k.noise(1, { type: 'lowpass', f: 420, to: 80, g: .35, a: .1, at: .7 }); },
    hit(k) { k.tone(170, .18, { to: 55, g: .5 }); k.noise(.14, { f: 1500, to: 500, g: .42 }); }, hurt(k) { k.tone(260, .16, { type: 'square', to: 90, g: .16, low: 1200 }); k.noise(.12, { f: 900, g: .34 }); }, miss: k => k.noise(.2, { f: 2600, to: 900, g: .16, a: .07 }),
    fail: k => k.notes([330, 247], .11, .2, { type: 'triangle', g: .18 }), buff: k => k.notes([523, 659, 784, 1047], .055, .3, { type: 'triangle', g: .15 }), debuff: k => k.notes([494, 415, 330, 262], .07, .28, { type: 'triangle', g: .15 }), heal: k => k.notes([784, 988, 1175, 1568], .08, .6, { g: .14 }), down: k => k.notes([392, 330, 262, 196], .12, .4, { type: 'sawtooth', g: .1, low: 1100 }),
    // 惡龍
    inferno(k) { roar(k, .8); flame(k, 1.5, .2); }, fire(k) { flame(k, 1.4, .2); }, claw(k) { for (const at of [.4, .47, .54]) k.noise(.2, { f: 3000, to: 900, g: .34, a: .03, q: 1.6, at }); }, tail(k) { k.noise(.6, { f: 200, to: 900, g: .5, a: .35 }); boom(k, .58, .5); },
    scale(k) { for (let i = 0; i < 7; i++) k.tone(1500 + i * 170, .3, { g: .06, at: i * .06, type: 'triangle' }); k.tone(110, 1, { to: 160, g: .2, a: .4, type: 'triangle' }); }, breath: k => roar(k, 1.2), burn(k) { k.noise(.7, { f: 380, to: 1300, g: .5, a: .3, q: .6 }); }, smoke: k => k.noise(1.8, { type: 'lowpass', f: 300, to: 900, g: .5, a: .6 }),
    thunder(k) { k.noise(.25, { f: 2200, to: 600, g: .22, at: .3 }); k.noise(2.6, { type: 'lowpass', f: 380, to: 60, g: .6, a: .06, at: .35 }); k.noise(1.6, { type: 'lowpass', f: 160, to: 50, g: .5, a: .3, at: 1 }); },
    win(k) { k.notes([523, 523, 523, 659, 784, 659, 784, 1047], .14, .4, { type: 'square', g: .08 }); k.notes([262, 330, 392, 523], .28, .7, { type: 'triangle', g: .2 }); k.tone(1047, 1.4, { type: 'triangle', g: .18, at: 1.05 }); roar(k, 1.2); }, lose(k) { k.notes([392, 370, 349, 262], .32, .8, { type: 'triangle', g: .22 }); k.notes([196, 185, 175, 131], .32, 1, { type: 'sawtooth', g: .09, low: 600 }); }
  };
  P.SFX = FX; P.soundKit = kit; // 測試時可以離線算出每個音效

  // 音樂：整首解碼後循環播放，換場時交叉淡入淡出，只留目前這首在記憶體裡
  const fetchSong = name => files[name] ||= fetch(`audio/${name}.mp3?${VER}`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { console.warn('配樂載入失敗', name, e); delete files[name]; return null; });
  const fade = (g, v, s) => { const t = C.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + s); };
  const stop = (s, d) => { fade(s.g, 0, d); s.src.stop(C.currentTime + d + .05); };
  async function tune() {
    if (!C || muted || (song && song.name === want)) return; const name = want; if (song) { stop(song, 1); song = null; } if (!name) return;
    const raw = await fetchSong(name); if (!raw || want !== name || muted || (song && song.name === name)) return;
    let data; try { data = await C.decodeAudioData(raw.slice(0)); } catch (e) { console.warn('配樂無法解碼', name, e); return; } if (want !== name || muted || song) return;
    const src = C.createBufferSource(), g = C.createGain(); src.buffer = data; src.loop = true; g.gain.value = 0; src.connect(g).connect(bus); src.start(); song = { name, src, g }; fade(g, 1, 1.4);
  }
  // 環境聲：河水、雨、岩洞的風
  const AIR = { river: [[700, .5, .07], [1900, .4, .035]], rain: [[2600, .4, .06], [500, .4, .05]], cave: [[240, 2, .07]], sky: [[420, .7, .05]] };
  function weather() {
    if (!C || (air && air.name === wantAir)) return; if (air) { fade(air.g, 0, .8); air.list.forEach(s => s.stop(C.currentTime + .9)); air = null; } if (!wantAir || muted) return;
    const g = C.createGain(); g.gain.value = 0; g.connect(main); const buf = C.createBuffer(1, C.sampleRate * 4, C.sampleRate), x = buf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const list = AIR[wantAir].flatMap(([f, q, v], i) => { const s = C.createBufferSource(), b = C.createBiquadFilter(), k = C.createGain(), l = C.createOscillator(), m = C.createGain(); s.buffer = buf; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.value = v; l.frequency.value = .17 + i * .11; m.gain.value = v * .35; l.connect(m).connect(k.gain); s.connect(b).connect(k).connect(g); s.start(0, i); l.start(); return [s, l]; });
    air = { name: wantAir, g, list }; fade(g, 1, 1.2);
  }
  // 瀏覽器規定要先碰過畫面才能出聲
  function wake() {
    if (!C) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; C = new A(); main = C.createGain(); main.gain.value = muted ? 0 : .8; const lim = C.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; main.connect(lim).connect(C.destination); bus = C.createGain(); bus.gain.value = MUSIC; bus.connect(main); }
    if (C.state !== 'running' && !document.hidden) C.resume().catch(() => 0); tune(); weather();
  }
  for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (C) document.hidden ? C.suspend() : C.resume().catch(() => 0); }); // 切到別的分頁或鎖螢幕就安靜

  P.sfx = (name, at = 0) => { if (!C || muted || C.state !== 'running' || !FX[name]) return; const t = C.currentTime; if (!at && t - (last[name] || -1) < .05) return; if (!at) last[name] = t; FX[name](kit(C, main, t + at + .005)); };
  P.music = (name, around = null) => { want = name; wantAir = around; if (name) fetchSong(name); tune(); weather(); };
  P.soundState = () => ({ ctx: C && C.state, song: song && song.name, want, air: air && air.name, muted, vol: main && main.gain.value });

  // 右側的喇叭按鈕
  const b = document.getElementById('sound'), show = () => { b.setAttribute('aria-pressed', String(!muted)); b.setAttribute('aria-label', muted ? '開啟聲音' : '關閉聲音'); b.classList.toggle('off', muted); };
  b.onclick = () => { muted = !muted; try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) { /* 存不了就只在這次有效 */ } show(); if (!C) return; fade(main, muted ? 0 : .8, .2); if (muted) { if (song) { stop(song, .3); song = null; } if (air) { air.list.forEach(s => s.stop(C.currentTime + .3)); air = null; } } else { tune(); weather(); P.sfx('tap'); } };
  show(); b.hidden = !(window.AudioContext || window.webkitAudioContext);
})();
