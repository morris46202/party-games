// 遊戲二：詞語河流。選單 →（介紹）→ 漂流木一根一根漂進來；石頭計時一分鐘，時間到就打水漂把木頭打碎
(() => {
  const { clamp, mix, mix3, smooth, hex, jitter, noise } = P, { blob, tube, oval, shade, atop, sample } = P.draw, TAU = Math.PI * 2, Z = P.LEGEND_Z, K = Z / P.FOCAL, SHIFT = -.32, rand = Math.random;
  const ENTER = [2.5, 4.5], LEAVE = .8, NEXT = .3, LIMIT = 60; // 漂進來（每根在這個範圍內隨機）、漂走、隔多久放下一根、石頭計時的秒數
  const HOPS = [.32, .28, .26, .3], HIT = HOPS[0] + HOPS[1], FLY = HOPS.reduce((a, b) => a + b); // 打水漂每一跳的秒數；第二跳落在漂流木上
  const WATER = ['#a9cfc6', '#6fb0b0', '#4793a0', '#357f8f', '#2f7280', '#3f7f7c', '#7f9a72'].map((c, i) => [i / 6, hex(c)]), DEEP = hex('#2b6572'), FOAM = hex('#f1f7ee');
  const BG = [0, .1, .3, .6, 1].map(p => [p, hex('#3a7f8c')]), back = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
  // 兩岸的水線：上面是對岸，下面是自己站的這一岸
  const far = x => .56 + (noise(x * 1.7 + 40, 3) - .5) * .13 + (noise(x * 7 + 9, 5) - .5) * .03, near = x => -.66 + (noise(x * 1.9 + 11, 9) - .5) * .15 + (noise(x * 8 + 2, 6) - .5) * .035;

  // ---- 河景：回傳靜止的水底、三層流動的水紋、兩岸 ----
  P.buildRiver = aspect => {
    const r = P.rng(515), buf = new Float32Array(P.STRIDE), A = aspect + .08; let out;
    const add = (x, y, L, W, a, c, m = 0) => { P.put(buf, 0, x, y, Z, L, W, a, r() * 4 | 0, m, r(), c); out.push(Array.from(buf)); };
    const water = y => P.grad(WATER, clamp((.6 - y) / 1.28));
    const base = out = [];
    for (let i = 0; i < 1500 + 1500 * aspect; i++) {
      const x = (r() * 2 - 1) * A, y = mix(.68, -.78, r()), d = far(x) - y, p = noise(x * 2.4 + 60, y * 7 + 20); let c = water(y);
      c = mix3(c, hex('#35593f'), smooth(.2, 0, d) * .75); c = mix3(c, DEEP, smooth(.5, .25, p) * .5); c = mix3(c, hex('#8fc6c0'), smooth(.6, .8, p) * .4);
      add(x, y, .1 * (.6 + r() * .8), .02 + r() * .008, (r() - .5) * .16, jitter(c, r, .08));
    }
    // 流動的水紋：越靠近自己流得越快、筆觸越長
    const range = (aspect + .45) * K, flow = [[.14, .52, .2], [.23, .2, -.16], [.33, -.16, -.68]].map(([speed, top, low]) => {
      out = [];
      for (let i = 0; i < 240 + 260 * aspect; i++) {
        const x = (r() * 2 - 1) * range / K, y = mix(top, low, r()), v = (.6 - y) / 1.2, t = r(), L = (.035 + .075 * v) * (.5 + r() * 1.1);
        const c = t < .4 ? mix3(water(y), DEEP, .45) : t < .8 ? mix3(water(y), hex('#a8d6cf'), .45) : mix3(water(y), FOAM, .8);
        add(x, y, L * (t < .8 ? 1.3 : .8), (t < .8 ? .009 : .0045) * (.7 + v * .7), (r() - .5) * .1, jitter(c, r, .07), range);
      }
      return { speed: speed * K, list: out };
    });
    const bank = out = [];
    const rock = (x, y, s) => { // 水邊的石頭
      for (let i = 0; i < 7; i++) add(x + (r() - .5) * s * 2.6, y - s * .55 + (r() - .5) * s * .3, s * .5, s * .1, 0, jitter(FOAM, r, .05), .25);
      for (let i = 0; i < 46; i++) { const a = r() * TAU, q = Math.sqrt(r()), dx = Math.cos(a) * q, dy = Math.sin(a) * q * .68, l = clamp(.5 + dy * .75 - dx * .3 + (r() - .5) * .3); add(x + dx * s, y + dy * s, s * .34, s * .15, (r() - .5) * .6, jitter(mix3(hex('#4b4d58'), hex('#c9c4b2'), l), r, .07)); }
    };
    // 對岸：泥土的岸邊、草地、矮樹叢與花
    for (let i = 0; i < 420 * aspect + 160; i++) { const x = (r() * 2 - 1) * A, v = r(), y = far(x) + v * .05 - .012; add(x, y, .035, .013, (r() - .5) * .5, jitter(mix3(hex('#3d2f22'), hex('#97784c'), v), r, .13)); }
    for (let i = 0; i < 700 + 700 * aspect; i++) { const x = (r() * 2 - 1) * A, y = far(x) + .06 + r() * .5; add(x, y, .05, .024, (r() - .5) * .8, jitter(mix3(hex('#4d6e31'), hex('#86a048'), noise(x * 3 + 5, y * 5 + 80)), r, .1)); } // 草地的底色
    const grass = [];
    for (let i = 0; i < 1500 + 1500 * aspect; i++) { const x = (r() * 2 - 1) * A, v = r(); grass.push([x, far(x) + .035 + v * .5, v]); }
    grass.sort((a, b) => b[1] - a[1]).forEach(([x, y, v]) => { if (y > 1.06) return; const p = noise(x * 3 + 5, y * 5 + 80), c = mix3(mix3(hex('#5f8038'), hex('#a9b95d'), clamp(p * 1.3 - .1 + v * .15)), hex('#365a2c'), smooth(.42, .2, p) * .7), L = mix(.034, .022, v) * (.7 + r() * .7); add(x, y, L, L * .3, 1.57 + (r() - .5) * .9, jitter(c, r, .12)); });
    for (let b = 0; b < 5 + aspect * 4; b++) { const x = (r() * 2 - 1) * A, y = .86 + r() * .16, s = .07 + r() * .06; for (let i = 0; i < 90; i++) { const a = r() * TAU, q = Math.sqrt(r()), dy = Math.sin(a) * q; add(x + Math.cos(a) * q * s * 1.5, y + dy * s, .02, .009, r() * 3, jitter(mix3(hex('#27482a'), hex('#8aa84a'), clamp(.4 + dy * .6 + (r() - .5) * .5)), r, .12)); } }
    const flowers = (n, y0, y1, s) => { for (let i = 0; i < n; i++) { const x = (r() * 2 - 1) * A, y = mix(y0(x), y1, r()), c = hex(['#f3ead2', '#e9b93a', '#d9583a', '#c98bc4'][i % 4]); for (let j = 0; j < 7; j++) add(x + (r() - .5) * s * 7, y + (r() - .5) * s * 4, s, s * .75, r() * 3, jitter(c, r, .1)); } };
    flowers(8 + 8 * aspect, x => far(x) + .08, .98, .0085);
    // 自己這一岸：淺灘的卵石，再來是腳邊的長草
    for (let i = 0; i < 500 + 560 * aspect; i++) { const x = (r() * 2 - 1) * A, v = r(), y = near(x) + .03 - v * .14; add(x, y, .034 * (.6 + v), .013 * (.6 + v), (r() - .5) * .4, jitter(mix3(hex('#66705a'), hex('#c7b083'), v), r, .12)); }
    for (let i = 0; i < 90 + 90 * aspect; i++) { const x = (r() * 2 - 1) * A, y = near(x) + .02 - r() * .13, s = .012 + r() * .018, c = mix3(hex('#70737a'), hex(i % 3 ? '#b9ab90' : '#a56f53'), r()); add(x, y - s * .35, s * 1.1, s * .6, 0, mix3(c, [.12, .12, .16], .65)); add(x, y, s, s * .62, (r() - .5) * .3, jitter(c, r, .1)); add(x - s * .2, y + s * .2, s * .5, s * .2, 0, mix3(c, [1, .97, .88], .55)); }
    for (const [x, y, s] of [[-.86, .5, .06], [-.72, .47, .035], [.38, .52, .045], [.1, .55, .03], [-.3, .53, .04], [.7, -.6, .06], [-.42, -.63, .055], [-.33, -.66, .035], [.2, -.65, .04]]) rock(x * aspect, y, s * Math.min(1, .6 + aspect * .3));
    for (let i = 0; i < 500 + 500 * aspect; i++) { const x = (r() * 2 - 1) * A, y = near(x) - .13 - r() * .34; add(x, y, .06, .026, (r() - .5) * .8, jitter(mix3(hex('#35552a'), hex('#6f8a3c'), noise(x * 3 + 30, y * 5 + 7)), r, .1)); }
    const blades = [];
    for (let i = 0; i < 1300 + 1500 * aspect; i++) { const x = (r() * 2 - 1) * A, y = near(x) - .1 - Math.pow(r(), .8) * .34; if (y > -1.12) blades.push([x, y]); }
    blades.sort((a, b) => b[1] - a[1]).forEach(([x, y]) => { const v = clamp((-.7 - y) / .4), p = noise(x * 3 + 30, y * 5 + 7), c = mix3(mix3(hex('#4f7430'), hex('#b4bd58'), clamp(p * 1.3 - .15)), hex('#243f22'), smooth(.45, .2, p) * .75), L = mix(.035, .075, v) * (.7 + r() * .6); add(x, y + L * .5, L, L * .2, 1.57 + (r() - .5) * .8, jitter(c, r, .13)); });
    flowers(5 + 6 * aspect, x => near(x) - .14, -1, .014);
    for (const [cx, n] of [[-.97, 15], [-.6, 7], [.98, 13], [.52, 7]]) for (let i = 0; i < n; i++) { // 蘆葦
      const x = cx * aspect + (r() - .5) * .24, y0 = near(x) - .1 - r() * .1, h = .16 + r() * .17, lean = (r() - .4) * .1;
      for (let k = 0; k < 6; k++) { const u = k / 5; add(x + lean * u * u, y0 + h * u, h * .12, .0055, 1.57 - lean * u * 2, jitter(mix3(hex('#3f5e2b'), hex('#a3a957'), u), r, .08)); }
      if (i % 2) for (let k = 0; k < 3; k++) add(x + lean * 1.05, y0 + h * 1.06 + k * .012, .017, .009, 1.57 - lean * 2, jitter(hex('#7b4a26'), r, .1)); else add(x + lean + .02, y0 + h * .7, .06, .008, 1, jitter(hex('#8b9c48'), r, .1));
    }
    return { base, flow, bank };
  };

  // ---- 魚與葉子 ----
  const fish = (body, belly, fin, spot) => g => {
    g.translate(0, .8);
    blob(g, [[-.62, .02], [-.86, .3], [-1.12, .42], [-.98, 0], [-1.1, -.4], [-.84, -.26]], fin); blob(g, [[-.15, .28], [-.3, .58], [.1, .5], [.35, .3]], fin); blob(g, [[-.05, -.24], [-.3, -.5], [.12, -.42]], fin);
    blob(g, [[-.7, 0], [-.3, .25], [.25, .34], [.7, .2], [.92, -.02], [.7, -.2], [.2, -.32], [-.35, -.2]], body);
    atop(g, () => { blob(g, [[-.6, -.08], [0, -.12], [.6, -.08], [.95, -.1], [.5, -.4], [-.4, -.36]], belly); for (const [x, y, s] of spot[1]) oval(g, x, y, s, s * .7, spot[0], .3); g.strokeStyle = 'rgba(40,30,30,.45)'; g.lineWidth = .045; g.beginPath(); g.arc(.32, 0, .3, -.9, .9); g.stroke(); });
    shade(g, -.4, .4, .7); oval(g, .68, .07, .085, .085, '#fff7e0'); oval(g, .7, .07, .05, .055, '#16120f');
  };
  const FISH = [
    fish('#f0743a', '#ffe6c8', '#f49a5c', ['#fff3df', [[.05, .18, .24], [-.45, .05, .16]]]), fish('#f4eee0', '#fffaf0', '#f3c9b0', ['#dd4326', [[.12, .16, .25], [-.42, .06, .17], [.66, .16, .13]]]),
    fish('#5f86a6', '#e8eef0', '#4b6d8c', ['#a9c4d6', [[-.2, .14, .12], [.1, .18, .12], [-.48, .06, .09]]]), fish('#e6b32f', '#fff0b8', '#efc75c', ['#c98a1c', [[-.1, .16, .12], [.2, .2, .1]]])
  ];
  const vein = (g, list, col) => { g.strokeStyle = col; g.lineWidth = .05; for (const p of list) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); } };
  const oak = (c, d) => g => { g.translate(0, .8); tube(g, [[-1, -.06, .06], [-.6, 0, .07]], d); blob(g, [[-.72, 0], [-.3, .38], [.25, .38], [.92, 0], [.25, -.38], [-.3, -.38]], c); vein(g, [[-.7, 0, .8, 0], [-.35, 0, -.1, .28], [-.35, 0, -.1, -.28], [.05, 0, .32, .26], [.05, 0, .32, -.26]], d); };
  const maple = (c, d) => g => { g.translate(0, .8); tube(g, [[-1, -.05, .06], [-.3, 0, .07]], d); const p = []; for (let i = 0; i < 5; i++) { const a = (i - 2) * 1.02, q = .92 - Math.abs(i - 2) * .12; p.push([-.2 + Math.cos(a - .32) * .42, Math.sin(a - .32) * .42], [-.2 + Math.cos(a) * q * 1.05, Math.sin(a) * q * .82]); } p.push([-.42, .2]); p.push([-.42, -.2]); g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); vein(g, [0, 1, 2, 3, 4].map(i => { const a = (i - 2) * 1.02; return [-.3, 0, -.2 + Math.cos(a) * .66, Math.sin(a) * .55]; }), d); };
  const LEAVES = [oak('#8fae3c', '#56752a'), maple('#d5502a', '#8c2a1a'), oak('#e0a52c', '#9a6618'), maple('#e88a2a', '#a04c16'), oak('#b9683a', '#6e3a20')];
  const shape = (draw, h, seed) => sample({ h: 1.6, x: [-1.2, 1.1], res: h, step: 3.3 }, { dark: 1, dir: 0, draw }, P.rng(seed));

  P.RiverGame = class extends P.Stage {
    constructor(R, o) {
      super(R, o); this.title = '詞語河流'; this.beds = {}; this.bag = []; this.jobs = this.work();
      this.logs = []; this.fishes = []; this.leaves = []; this.fx = []; this.bits = []; this.mode = 'intro';
      const at = e => [(e.clientX / innerWidth * 2 - 1) * this.aspect, 1 - e.clientY / innerHeight * 2, e.pointerType === 'mouse' ? .015 : .045];
      R.canvas.addEventListener('pointerdown', e => { if (this.on) this.tap(...at(e)); });
      R.canvas.addEventListener('pointermove', e => { if (this.on) { const p = at(e); R.canvas.style.cursor = this.fishAt(...p) || this.leafAt(...p) ? 'pointer' : ''; } });
      this.at = at;
    }
    *work() { // 素材：一次做一小步
      const { R, tex: T } = this, sign = (k, cv) => { T[k] = R.image(cv); T[k].ar = cv.height / cv.width; };
      P.loadWordFont();
      sign('title', P.paintPlate(1300, 400, 2, [['詞語河流', 650, 196, 230, 1.08]], 91)); yield;
      sign('start', P.paintPlate(760, 360, 2, [['開始', 380, 176, 210, 1.12]], 92)); yield;
      sign('stone', P.paintStone()); sign('home', P.paintReturn()); yield;
      this.kinds = []; for (const [i, f] of FISH.entries()) { this.kinds.push(shape(f, 96, 60 + i)); yield; }
      this.foliage = []; for (const [i, f] of LEAVES.entries()) { this.foliage.push(shape(f, 80, 80 + i)); yield; }
      for (const c of '0123456789') this.label(c); this.label('60秒'); for (const c of '0123456789') this.label(c, '#ff7a5c'); this.ready = true;
    }
    prepare(aspect) { if (!this.ready) this.jobs.next(); else this.bed(aspect); }
    bed(aspect) {
      const k = aspect.toFixed(2), B = this.beds; if (B.k === k) return; B.k = k;
      const s = P.buildRiver(aspect), set = (n, v) => { B[n] = this.R.layer(P.pack(v), B[n]); }; set('base', s.base); set('bank', s.bank); s.flow.forEach((f, i) => { set('f' + i, f.list); B['f' + i].speed = f.speed; });
    }
    open(aspect) {
      while (!this.ready) this.jobs.next();
      this.drop(this.logs.map(l => l.tex)); this.drop(this.bits.map(b => b.tex)); if (this.spare) this.drop([this.spare.tex]);
      Object.assign(this, { aspect, t: 0, logs: [], bits: [], fishes: [], leaves: [], fx: [], spare: null, cur: null, due: null, shake: 0, wave: 0, nextFish: 1.6, nextLeaf: .4, stone: { mode: 'rest', at: -9 } });
      this.set('intro');
    }
    layout(aspect) { this.aspect = aspect; this.arrange(); this.ui(); }
    drop(list) { for (const t of list) if (t) this.R.gl.deleteTexture(t); }
    set(mode, keyboard) { this.mode = mode; this.since = this.t; if (mode === 'play') this.due = this.t + .25; this.arrange(); this.ui(keyboard); if (mode === 'intro') this.say(P.INTRO.join('')); }
    arrange() {
      const A = this.aspect, T = this.tex, tall = A < .9, f = tall ? .115 : .15;
      this.home = { x: A - f * .95, y: -.99 + f * T.home.ar * .92, hw: f * .72, hh: f * .72 * T.home.ar };
      this.rest = tall ? { x: A - .16, y: .84, hw: .135 } : { x: A - .25, y: .8, hw: .2 }; this.rest.hh = this.rest.hw * T.stone.ar; this.rest.y -= P.corner * 2 / innerHeight;
      this.land = { x: -A + (tall ? .15 : .26), y: -.8 };
      for (const l of this.logs) this.fit(l);
      if (this.mode !== 'intro') return;
      const k = tall ? 'introT' : 'introW'; if (!T[k]) { const cv = P.paintRules(tall, P.INTRO); T[k] = this.R.image(cv); T[k].ar = cv.height / cv.width; }
      const hw = tall ? Math.min(A * .95, .55) : Math.min(1.2, A * .92), hh = hw * T[k].ar, y = tall ? .1 : .06, tw = Math.min(.55, A * .72), sw = Math.min(.24, A * .42);
      this.paper = { tex: T[k], x: 0, y, hw, hh }; this.name = { tex: T.title, x: 0, y: y + hh + tw * T.title.ar + .03, hw: tw, hh: tw * T.title.ar }; this.start = { tex: T.start, x: 0, y: y - hh - sw * T.start.ar - .04, hw: sw, hh: sw * T.start.ar };
    }
    fit(l) { l.hh = Math.min(.3, this.aspect * .95 * l.ar); l.hw = l.hh / l.ar; }
    ui(focus) {
      const list = [];
      if (this.mode === 'intro') list.push({ label: '開始', box: this.start, act: e => this.set('play', e.detail === 0) });
      else {
        const l = this.cur || { hw: this.aspect * .6, hh: .25 }, tap = e => e ? this.tap(...this.at(e)) : null;
        list.push({ label: '漂流木' + (this.cur ? '：' + this.cur.word : '') + '，換下一個', box: { x: 0, y: -.02, hw: Math.min(l.hw, this.aspect), hh: l.hh * .85 }, down: e => e ? tap(e) : this.push() });
        list.push({ label: '石頭，計時一分鐘', box: this.rest, down: () => this.pebble() });
      }
      list.push({ label: '回首頁', box: this.home, act: () => this.quit() }); this.buttons(list, focus);
    }

    // ---- 漂流木 ----
    word() { if (!this.bag.length) { this.bag = [...P.WORDS]; for (let i = this.bag.length; i > 1;) { const j = rand() * i-- | 0; [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } } return this.bag.pop(); }
    make() { const word = this.word(), cv = P.paintLog(word), tex = this.R.image(cv); return { word, cv, tex, ar: cv.height / cv.width, off: rand() * 9 }; }
    enter() {
      const l = this.cur = this.spare || this.make(); this.spare = null; this.fit(l); l.at = this.t; this.route(l); l.x = -9; l.y = l.y1; this.logs.push(l); P.sfx('drift'); this.due = null; this.fresh = this.t + l.dur + .1; this.say(l.word);
      const b = this.root.children[0]; if (this.mode === 'play' && b) { b.textContent = `漂流木：${l.word}，換下一個`; Object.assign(b.box, { hw: Math.min(l.hw, this.aspect), hh: l.hh * .85 }); this.place(); }
    }
    route(l) { // 每根木頭自己的路線：從哪個高度進來、怎麼蛇行、停在哪裡、往哪裡漂走
      const any = v => (rand() * 2 - 1) * v, wide = clamp(.44 - l.hh, .08, .26);
      Object.assign(l, { dur: mix(...ENTER, rand()), x1: any(Math.min(.09, Math.max(0, this.aspect - l.hw) * .5)), y1: -.02 + any(.045), a1: any(.03), dy: any(wide), sway: (rand() < .5 ? -1 : 1) * mix(.3, .6, rand()) * wide, turns: mix(1, 2, rand()), tilt: any(.13), dy2: any(wide), tilt2: any(.13) });
    }
    push() { // 讓現在這根漂走
      const l = this.cur; if (!l || l.out || this.stone.mode === 'fly' || this.stone.mode === 'aim' || this.t < l.at + l.dur * .6) return;
      l.out = this.t; l.from = l.x; l.y2 = l.y; l.a2 = l.a; this.cur = null; this.due = this.t + NEXT; P.sfx('push'); this.ring(l.x - l.hw * .7, l.y - l.hh * .5, .16);
    }
    // ---- 石頭 ----
    pebble() {
      const s = this.stone; if (this.mode !== 'play') return;
      if (s.mode === 'rest') { this.stone = { mode: 'run', at: this.t, end: performance.now() + LIMIT * 1000 }; this.sec = LIMIT; P.sfx('stone'); this.say('開始計時一分鐘'); }
      else if (s.mode === 'run') { this.stone = { mode: 'rest', at: this.t }; P.sfx('fail'); this.say('取消計時'); }
    }
    get left() { return this.stone.mode === 'run' ? Math.max(0, (this.stone.end - performance.now()) / 1000) : 0; }
    timer() {
      const s = this.stone, t = this.t;
      if (s.mode === 'run') { const n = Math.ceil(this.left); if (n < this.sec) { this.sec = n; if (n > 0 && n <= 10) P.sfx('tick'); } } // 最後十秒滴答
      if (s.mode === 'run' && this.left <= 0) { this.stone = { mode: 'aim', at: t }; P.sfx('bell'); this.say('時間到'); }
      else if (s.mode === 'aim') { if (this.cur && t > this.cur.at + this.cur.dur) { // 等木頭漂到中間再出手
        const l = this.cur, A = this.aspect, R = this.rest; this.chips = P.shatter(l.cv, 6, 3).map(b => ({ ...b, tex: this.R.image(b.cv), cv: 0 }));
        this.stone = { mode: 'fly', at: t, hop: 0, pts: [[R.x, R.y], [mix(R.x, 0, .52), .34], [l.x + .04, l.y + .06], [this.land.x * .5, -.42], [this.land.x, this.land.y]] }; } }
      else if (s.mode === 'fly') {
        const e = t - s.at; let sum = 0, n = 0; while (n < 4 && e >= sum + HOPS[n]) sum += HOPS[n++];
        while (s.hop < n) { const p = s.pts[++s.hop]; P.sfx(s.hop < 4 ? 'skip' : 'stone'); if (s.hop === 2) this.smash(); else if (s.hop < 4) { this.ring(p[0], p[1], .13); this.splash(p[0], p[1], .8); } }
        if (e >= FLY) this.stone = { mode: 'land', at: t };
      }
      else if (s.mode === 'land' && t > s.at + 1.6) this.stone = { mode: 'rest', at: t, pop: 1 };
    }
    smash() {
      const l = this.cur, t = this.t; if (!l) return; this.logs = this.logs.filter(o => o !== l); this.drop([l.tex]); this.cur = null; this.due = t + 1.3; this.shake = 1; P.sfx('shatter'); P.sfx('splash');
      for (const p of this.chips) { const d = Math.hypot(p.x, p.y) + .3, vy = p.y / d * .5 + .55 + rand() * .7, y = l.y + p.y * l.hh, fall = y - (l.y - .1 - rand() * .22), g = 1.7; this.bits.push({ ...p, x: l.x + p.x * l.hw, y, w: p.w * l.hw, h: p.h * l.hh, vx: p.x / d * (.45 + rand() * .6) - .2 + rand() * .2, vy, g, te: (vy + Math.sqrt(vy * vy + 4 * g * Math.max(0, fall))) / (2 * g), va: (rand() - .5) * 11, at: t }); }
      this.chips = null; this.fx.push({ kind: 'dust', x: l.x, y: l.y, s: l.hw * .8, at: t, life: .8, seed: rand() * 99 }); for (const k of [-.6, 0, .6]) { this.splash(l.x + k * l.hw, l.y - .05, 1.5); this.ring(l.x + k * l.hw, l.y - .08, .26); }
    }
    // ---- 魚、葉子 ----
    leap() { const A = this.aspect, high = rand() < .5, dir = rand() < .6 ? 1 : -1, x = (rand() * 1.5 - .75) * A - dir * .1, y = high ? .3 + rand() * .1 : -.42 - rand() * .1, s = mix(.165, .115, smooth(-.5, .4, y)) * Math.min(1.1, .75 + A * .25); this.fishes.push({ kind: rand() * FISH.length | 0, x, y: y - s, base: y, s, dir, vx: dir * (.16 + rand() * .12), vy: 1.12 + rand() * .12, flip: 0, spin: 0 }); P.sfx('plop'); this.splash(x, y, .7); this.ring(x, y, .12); }
    fishAt(x, y, pad) { return [...this.fishes].reverse().find(f => f.y > f.base - f.s * .5 && Math.hypot(x - f.x, y - f.y) < f.s * 1.15 + pad); }
    leafAt(x, y, pad) { return [...this.leaves].reverse().find(l => !l.sink && Math.hypot(x - l.x, (y - l.y) * 1.3) < l.s * 1.1 + pad); }
    tap(x, y, pad) {
      const f = this.fishAt(x, y, pad); if (f) { if (!f.flip) { f.flip = .62; f.vy = Math.max(f.vy, .8); P.sfx('flip'); this.splash(f.x, f.y - f.s * .5, .4); } return; }
      const n = this.leafAt(x, y, pad); if (this.mode !== 'play') { if (n) this.sink(n); return; }
      const l = this.cur, R = this.rest; if (l && Math.abs(x - l.x) < l.hw && Math.abs(y - l.y) < l.hh * .85) return this.push();
      if (n) return this.sink(n); if (Math.hypot((x - R.x) / R.hw, (y - R.y) / R.hh) < 1) this.pebble();
    }
    sink(l) { P.sfx('leaf'); l.sink = this.t; this.ring(l.x, l.y, l.s * 2); }
    ring(x, y, s) { this.fx.push({ kind: 'ring', x, y, s, at: this.t, life: 1.1, seed: rand() * 99 }); }
    splash(x, y, s) { this.fx.push({ kind: 'splash', x, y, s: s * .2, at: this.t, life: .6, seed: rand() * 99 }); }

    update(dt) {
      this.t += dt; const t = this.t, A = this.aspect; this.shake = Math.max(0, this.shake - dt * 3); this.wave += dt * (this.calm.matches ? .4 : 1);
      if (this.mode === 'play') { if (this.due && t > this.due) this.enter(); if (!this.spare && !this.due && t > this.fresh) this.spare = this.make(); this.timer(); }
      for (const l of this.logs) {
        const edge = A + l.hw + .1;
        if (l.out) { const k = clamp((t - l.out) / LEAVE), u = smooth(0, 1, k); l.x = mix(l.from, edge, Math.pow(k, 1.7)); l.y = l.y2 + l.dy2 * u; l.a = mix(l.a2, l.tilt2, u); }
        else {
          const e = t - l.at, k = clamp(e / l.dur), far = Math.pow(1 - k, 1.8), idle = smooth(l.dur, l.dur + 1, e), wave = Math.sin(k * Math.PI * l.turns) * (1 - k);
          l.x = mix(l.x1, -edge, far) + Math.sin((e - l.dur) * .8) * .012 * idle; l.y = l.y1 + l.dy * Math.pow(1 - k, 1.4) + l.sway * wave; l.a = l.a1 + l.tilt * (1 - k) + l.sway * .5 * wave;
        }
      }
      this.logs = this.logs.filter(l => { const end = l.out && t > l.out + LEAVE; if (end) this.drop([l.tex]); return !end; });
      if ((this.nextFish -= dt) < 0) { if (this.fishes.length < 3) this.leap(); this.nextFish = 2.2 + rand() * 3.6; }
      for (const f of this.fishes) {
        f.vy -= 1.9 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.flip) { f.flip = Math.max(0, f.flip - dt); f.spin = TAU * smooth(0, 1, 1 - f.flip / .62); if (!f.flip) f.spin = 0; }
        if (f.vy < 0 && f.y < f.base && !f.wet) { f.wet = true; P.sfx('plop'); this.splash(f.x, f.base, 1); this.ring(f.x, f.base, .16); }
      }
      this.fishes = this.fishes.filter(f => f.y > f.base - f.s * 1.6 || f.vy > 0);
      if ((this.nextLeaf -= dt) < 0) { this.nextLeaf = 1.8 + rand() * 2.6; const high = rand() < .5, y = high ? .34 + rand() * .1 : -.36 - rand() * .16; if (this.leaves.length < 7) this.leaves.push({ kind: rand() * LEAVES.length | 0, x: -A - .12, y0: y, y, s: high ? .062 : .085, v: (high ? .17 : .25) * (.85 + rand() * .3), a: rand() * TAU, va: (rand() - .5) * .9, off: rand() * 9 }); }
      for (const l of this.leaves) if (!l.sink) { l.x += l.v * dt; l.a += l.va * dt; l.y = l.y0 + Math.sin(t * .9 + l.off) * .02; } else { l.x += l.v * dt * .4; l.a += l.va * dt * 2; }
      this.leaves = this.leaves.filter(l => l.x < A + .15 && !(l.sink && t > l.sink + 1.1)); this.fx = this.fx.filter(f => t < f.at + f.life);
      this.bits = this.bits.filter(b => { const end = t > b.at + 2.6; if (end) this.drop([b.tex]); return !end; });
    }

    // ---- 畫面 ----
    drawFx(kinds, t) {
      const list = this.fx.filter(f => kinds.includes(f.kind)); if (list.length) this.strokes(list.length * 80, b => {
        let at = 0;
        for (const f of list) {
          const k = (t - f.at) / f.life, r = P.rng(f.seed * 100 | 0), o = 1 - Math.pow(1 - k, 2);
          if (f.kind === 'ring') for (let j = 0; j < 2; j++) { const q = f.s * (.25 + o * (j ? .75 : 1.25)); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + j, w = .8 + r() * .4; at = P.put(b, at, f.x + Math.cos(a) * q * w ** .2, f.y + Math.sin(a) * q * .42, Z, q * .15, .0055 * (1.2 - k * .5), Math.atan2(Math.cos(a) * .42, -Math.sin(a)), i & 3, .2 + .8 * k, r(), FOAM); } }
          else if (f.kind === 'splash') for (let i = 0; i < 30; i++) { const a = .35 + r() * 2.45, v = (.5 + r()) * f.s * 3.2, e = k * f.life, vx = Math.cos(a) * v, vy = Math.sin(a) * v * 1.5, y = vy * e - 2.4 * e * e, s = f.s * (.05 + r() * .09) * (1 - k * .4); if (y < -.02) continue; at = P.put(b, at, f.x + vx * e, f.y + y, Z, s * 1.7, s, Math.atan2(vy - 4.8 * e, vx), i & 3, smooth(.6, 1, k), r(), i % 3 ? FOAM : [.62, .84, .86]); }
          else for (let i = 0; i < 80; i++) { const a = r() * TAU, d = f.s * (.4 + r() * 1.1) * 1.3 * o, L = f.s * .1 * (1 - k * .5) * (.4 + r()); at = P.put(b, at, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * .7 - k * k * .35, Z, L, L * .3, a + k * 6 * (r() - .5), i & 3, smooth(.4, 1, k), r(), hex(['#b98245', '#74451f', '#dcb27a', '#d9ccb4'][i & 3])); }
        }
        return at;
      });
    }
    drawLog(l, t) {
      const bob = Math.sin(t * 1.7 + l.off) * .009, rot = l.a + Math.sin(t * 1.1 + l.off) * .012 + (l.out ? .03 * Math.sin((t - l.out) * 5) : 0), y = l.y + bob, speed = l.out ? smooth(0, .4, t - l.out) : 1 - smooth(l.dur * .5, l.dur * 1.1, t - l.at);
      this.strokes(90, b => { let at = 0; for (let i = 0; i < 80; i++) { const r = P.rng(i + 5), x = (r() * 2 - 1) * l.hw * .97; at = P.put(b, at, l.x + x + .02, y - l.hh * (.62 + r() * .5) , Z, .07, .022, 0, i & 3, .35, r(), [.13, .3, .34]); } return at; });
      this.sprite(l.tex, l.x, y, l.hw, l.hh, rot);
      this.strokes(150, b => { // 泡在水裡的下緣，以及兩端被推開的水花
        let at = 0; const w = this.wave;
        for (let i = 0; i < 64; i++) { const r = P.rng(i + 40), u = ((r() + w * .1) % 1) * 2 - 1, x = u * l.hw * .95; at = P.put(b, at, l.x + x, y + x * Math.tan(rot) - l.hh * (.8 + r() * .12) + Math.sin(w * 3 + i) * .004, Z, .05 + r() * .03, .013 + r() * .009, (r() - .5) * .1, i & 3, .12, r(), i % 3 ? [.27 + r() * .1, .53 + r() * .08, .58] : [.62, .82, .8]); }
        for (let i = 0; i < 46; i++) { const r = P.rng(i + 140), u = ((r() + w * .16) % 1) * 2 - 1, x = u * l.hw * .97; at = P.put(b, at, l.x + x, y + x * Math.tan(rot) - l.hh * (.76 + r() * .07) + Math.sin(w * 4 + i) * .004, Z, .03 + r() * .035, .0055, (r() - .5) * .12, i & 3, .15 + .5 * Math.abs(u) ** 4, r(), FOAM); }
        for (let i = 0; i < 34; i++) { const r = P.rng(i + 240), k = (r() + w * .8) % 1, s = i % 2 ? 1 : -1, len = .08 + .2 * speed; at = P.put(b, at, l.x - l.hw * .93 - k * len, y + s * l.hh * (.25 + .5 * r() + k * .25) - .03, Z, .03 + .03 * speed, .006, -s * .25, i & 3, mix(.65, .1, speed) + .4 * k, r(), FOAM); }
        return at;
      });
    }
    drawKit(kit, f, t) { this.strokes(kit.length, b => { let at = 0; const c = Math.cos(f.a), n = Math.sin(f.a), sy = f.flat || 1; for (const q of kit) { const X = q.x * f.dir, Y = (q.y - .8 + (f.wag ? Math.sin(t * 16 + q.x) * .16 * Math.max(0, -q.x) : 0)); const x = f.x + (X * c - Y * n) * f.s, y = f.y + (X * n + Y * c) * f.s * sy; if (f.base !== undefined && y < f.base - .012) continue; at = P.put(b, at, x, y, Z, q.L * f.s, q.W * f.s * mix(1, sy, .5), (f.dir < 0 ? Math.PI - q.ang : q.ang) + f.a, q.tex, f.clear || 0, q.seed, f.tint ? mix3(q.c, DEEP, f.tint) : q.c); } return at; }); }
    drawStone(t) {
      const s = this.stone, R = this.rest, T = this.tex.stone, e = t - s.at; let x = R.x, y = R.y, k = 1, rot = 0, fade = 1;
      if (s.mode === 'fly') {
        let n = 0, q = e; while (n < 3 && q > HOPS[n]) q -= HOPS[n++]; const u = clamp(q / HOPS[n]), a = s.pts[n], b = s.pts[n + 1], g = mix(a[1], b[1], u); x = mix(a[0], b[0], u); y = g + [.2, .22, .16, .15][n] * 4 * u * (1 - u); k = mix(.72, .95, smooth(0, FLY, e)); rot = Math.sin(e * 22) * .3;
        this.sprite(T, x, g - .03, R.hw * k * .8, R.hh * k * .35, 0, 0, .3);
      } else if (s.mode === 'land') { x = this.land.x; y = this.land.y; k = .95 * (1 - .12 * Math.sin(clamp(e / .25) * Math.PI)); fade = 1 - smooth(1.1, 1.6, e); }
      else if (s.mode === 'rest' && s.pop) k = Math.max(.01, back(clamp(e / .35)));
      const low = s.mode === 'run' && this.left <= 10; if (low) x += Math.sin(t * 38) * .004 * (this.calm.matches ? 0 : 1); if (s.mode === 'aim') { rot = Math.sin(t * 40) * .05; }
      if (s.mode !== 'fly') this.sprite(T, x + .012, y - R.hh * .16, R.hw * k * 1.03, R.hh * k, 0, 0, .35 * fade);
      this.sprite(T, x, y, R.hw * k, R.hh * k, rot, s.mode === 'run' ? 1.06 : 1, fade);
      if (s.mode === 'rest') { const l = this.label('60秒'), h = Math.min(R.hh * .5, R.hw * .72 / l.ar) * k; this.text(l, x, y, h); }
      else if (s.mode === 'run' || s.mode === 'aim') { const n = s.mode === 'aim' ? 0 : Math.ceil(this.left), pulse = low ? 1 + .12 * Math.max(0, Math.sin((1 - this.left % 1) * Math.PI)) : 1; this.number(n, x, y, R.hh * .66 * pulse, low || s.mode === 'aim' ? '#ff7a5c' : undefined); }
    }
    draw(time, after, fill) {
      const { R, t } = this, B = this.beds, q = this.calm.matches ? 0 : this.shake * .05; this.bed(this.aspect);
      R.begin({ x: Math.sin(t * 71) * q, y: Math.cos(t * 57) * q, z: 0, pitch: 0, roll: 0, shift: SHIFT }, time, BG, BG);
      R.strokes(B.base, 2); for (const k of ['f0', 'f1', 'f2']) R.strokes(B[k], 1, { drift: this.wave * B[k].speed }); R.strokes(B.bank, 2);
      this.drawFx(['ring'], t);
      for (const l of this.leaves) { const k = l.sink ? (t - l.sink) / 1.1 : 0; this.drawKit(this.foliage[l.kind], { x: l.x + .006, y: l.y - .012 - k * .05, a: l.a, s: l.s * (1 - k * .4), dir: 1, flat: .7, tint: 1, clear: .55 + .45 * k }, t); this.drawKit(this.foliage[l.kind], { x: l.x, y: l.y - k * .05, a: l.a, s: l.s * (1 - k * .45), dir: 1, flat: .7, tint: smooth(0, .7, k) * .85, clear: smooth(.35, 1, k) }, t); }
      for (const f of this.fishes) if (f.base > 0) this.drawFish(f, t);
      for (const l of this.logs) this.drawLog(l, t);
      for (const b of this.bits) { const e = t - b.at, a = Math.min(e, b.te), w = Math.max(0, e - b.te); this.sprite(b.tex, b.x + b.vx * a + w * w * .25 + w * .1, b.y + b.vy * a - b.g * a * a + (w ? Math.sin(t * 3 + b.va) * .006 : 0), b.w, b.h, b.va * a + w * .3, 1, 1 - smooth(1.7, 2.6, e)); }
      for (const f of this.fishes) if (f.base <= 0) this.drawFish(f, t);
      this.drawFx(['splash', 'dust'], t);
      if (this.mode === 'play') this.drawStone(t);
      const H = this.home; this.sprite(this.tex.home, H.x, H.y, H.hw, H.hh);
      if (this.mode === 'intro') for (const b of [this.name, this.paper, this.start]) this.sprite(b.tex, b.x, b.y, b.hw, b.hh);
      after(); R.finish(0, fill);
    }
    drawFish(f, t) { this.drawKit(this.kinds[f.kind], { x: f.x, y: f.y, s: f.s, dir: f.dir, wag: 1, base: f.base, a: f.dir * (Math.atan2(f.vy, Math.abs(f.vx) + .45) + f.spin) }, t); }
  };
})();
