// 遊戲一：三打白骨精。選單 →（打碎告示牌）→ 教學／開打 → 結算
(() => {
  const { clamp, mix, smooth, hex, jitter } = P, TAU = Math.PI * 2, Z = 12, SHIFT = -.32, rand = Math.random;
  const TIME = 30, GAIN = 1, LOSE = 3, PUFF = .3, SHIFT_BY = .1; // 總秒數、答對加秒、答錯扣秒、煙霧的秒數、變色部位的顏色數值差多少（.1＝10%）
  // 孫悟空出手的時間：衝到、打中、開始退、退場
  const FAST = { in: .12, hit: .2, out: .34, end: .6 }, SMASH = { in: .42, hit: .66, out: .95, end: 1.35 };
  const DEMON = { from: .42, to: .72 }; // 白骨精逃回山洞
  const ROCK = [0, .1, .3, .6, 1].map(p => [p, hex('#40382f')]); // 岩壁筆觸底下的底色
  const NAMES = ['左邊', '中間', '右邊'], pick = a => a[rand() * a.length | 0];
  const back = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); // 彈出來的感覺
  const SMOKE = Array.from({ length: 64 }, (_, i) => { const r = P.rng(900 + i), a = r() * TAU, q = Math.sqrt(r()); return { x: Math.cos(a) * q, y: Math.sin(a) * q, s: .5 + r() * .6, a: r() * TAU, tex: r() * 4 | 0, seed: r(), c: jitter(hex(['#f6f1ff', '#d8cfe8', '#b7a9cf', '#fffaf0'][i & 3]), r, .05) }; }).sort((a, b) => b.s - a.s);

  P.BoneGame = class {
    constructor(R, o) {
      Object.assign(this, o); this.R = R; this.tex = {}; this.labels = {}; this.buf = new Float32Array(P.STRIDE * 12000); this.jobs = this.work();
      this.hero = null; this.mode = 'pick'; this.fx = []; this.floats = []; this.boards = []; this.animals = []; this.old = []; this.demons = []; this.beds = {};
      addEventListener('keydown', e => { const i = '123'.indexOf(e.key); if (this.on && i >= 0 && e.key.length === 1 && this.mode === 'play') this.press(i); });
    }
    // 素材：一次做一小步
    *work() {
      const { R, tex: T } = this, sign = (k, cv, parts) => { T[k] = R.image(cv); T[k].ar = cv.height / cv.width; if (parts) T[k].bits = P.shatter(cv).map(b => ({ ...b, tex: R.image(b.cv), cv: 0 })); };
      sign('title', P.paintPlate(1500, 460, 2, [['三打白骨精', 750, 225, 250, 1.02]], 61)); yield;
      sign('learn', P.paintPlate(860, 560, 3, [['教學', 430, 275, 270, 1.15]], 62), 1); yield;
      sign('fight', P.paintPlate(860, 560, 3, [['開打', 430, 275, 270, 1.15]], 63), 1); yield;
      sign('again', P.paintPlate(1100, 420, 2, [['再玩一次', 550, 205, 200, 1.08]], 64), 1); yield;
      sign('home', P.paintPlate(560, 220, 1, [['回首頁', 280, 108, 118, 1.08]], 65)); yield;
      sign('time', P.paintPlate(620, 300, 2, [['時間', 165, 150, 104, 1.05]], 66)); sign('score', P.paintPlate(620, 300, 2, [['得分', 165, 150, 104, 1.05]], 67)); T.anger = R.image(P.paintAnger()); yield;
      for (let i = 0; i < 10; i++) this.label(String(i)); yield;
      for (const t of ['+1秒', '-3秒', '開打！']) this.label(t, t[0] === '-' ? '#ff8a70' : undefined);
      yield* P.loadZodiac(); this.ready = true;
    }
    prepare(aspect) { if (!this.ready) this.jobs.next(); else this.bed(aspect); }
    bed(aspect) { const k = aspect.toFixed(2); if (this.beds.k !== k) { this.beds.k = k; this.beds.layer = this.R.layer(P.pack(P.buildCave(aspect)), this.beds.layer); } }
    label(text, col) { const k = text + (col || ''); if (!this.labels[k]) { const cv = P.paintLabel(text, col); this.labels[k] = this.R.image(cv); this.labels[k].ar = cv.width / cv.height; } return this.labels[k]; }

    open(aspect) {
      while (!this.ready) this.jobs.next();
      this.hero ||= new P.Legend('wukong', 0); this.aspect = aspect; this.t = 0; this.set('pick');
    }
    layout(aspect) { this.aspect = aspect; this.arrange(); this.ui(); }

    // ---- 換頁 ----
    set(mode, keyboard) {
      this.mode = mode; this.since = this.t; this.fx = []; this.floats = []; this.animals = []; this.old = []; this.demons = []; this.strike = this.smash = null; this.bag = []; this.shake = 0;
      this.time = TIME; this.score = this.right = this.total = this.round = 0; this.lock = false; this.wait = mode === 'learn' ? 1 : 0; this.auto = null; this.flash = 0;
      if (mode === 'over') { this.right = this.last.right; this.total = this.last.total; }
      this.arrange(); this.ui(keyboard);
      if (mode === 'learn') this.say(P.RULES); if (mode === 'over') this.say(`遊戲結束，得分 ${this.last.score}，正確率 ${this.last.rate}%`);
    }
    arrange() {
      const A = this.aspect, tall = A < .9, T = this.tex, B = this.boards = [], add = (key, tex, x, y, hw, go, label) => B.push({ key, tex, x, y, hw, hh: hw * tex.ar, go, label, from: this.mode });
      this.home = tall ? { x: A - .125, y: -.93, hw: .115 } : { x: A - .24, y: -.88, hw: .2 }; this.home.hh = this.home.hw * T.home.ar;
      this.hud = tall ? { x: A * .5, y: .86, hw: A * .43 } : { x: A - .4, y: .82, hw: .34 }; this.hud.hh = this.hud.hw * T.time.ar;
      const gap = Math.min(.92, A * .64); let s = Math.min(.33, A * .235), y = tall ? -.5 : -.7, cx = 0;
      if (this.mode === 'pick') {
        add('title', T.title, 0, .66, Math.min(.9, A * .92)); const hw = Math.min(.44, A * .42), x = Math.min(.68, A * .47);
        add('learn', T.learn, -x, -.2, hw, 'learn', '教學'); add('fight', T.fight, x, -.2, hw, 'play', '開打');
      } else if (this.mode === 'learn') {
        const k = tall ? 'rulesT' : 'rulesW'; if (!T[k]) { const cv = P.paintRules(tall); T[k] = this.R.image(cv); T[k].ar = cv.height / cv.width; }
        const hw = tall ? Math.min(A * .95, .84 / T[k].ar * .62) : Math.min(1.18, A * .93); add('rules', T[k], 0, tall ? .44 : .95 - hw * T[k].ar, hw);
        const f = tall ? Math.min(.21, A * .42) : .25; add('fight', T.fight, tall ? 0 : Math.min(A - .32, 1.3), tall ? -.79 : -.34, f, 'play', '開打');
        s = tall ? A * .2 : .2; y = tall ? -.52 : -.74; cx = tall ? 0 : -.3;
      } else if (this.mode === 'over') {
        const l = this.last, cv = l.cv ||= P.paintPlate(1100, 900, 5, [['遊戲結束', 550, 175, 170, 1.08], [`得分 ${l.score}`, 550, 420, 180, 0], [`正確率 ${l.rate}%`, 550, 620, 128, 0], [`點了 ${l.total} 次，答對 ${l.right} 次`, 550, 775, 68, 0]], 68);
        if (!l.tex) { l.tex = this.R.image(cv); l.tex.ar = cv.height / cv.width; }
        add('result', l.tex, 0, tall ? .25 : .24, Math.min(.84, A * .93)); add('again', T.again, 0, -.66, Math.min(.4, A * .6), 'play', '再玩一次');
      }
      const step = this.mode === 'learn' && !tall ? .56 : gap; this.spots = [-1, 0, 1].map(i => ({ x: cx + i * step, y, s }));
      this.animals.forEach((a, i) => Object.assign(a, this.spots[i]));
    }
    // 透明的按鈕疊在畫面上，滑鼠、觸控、鍵盤都用同一套
    ui(focus) {
      const list = this.boards.filter(b => b.go).map(b => ({ label: b.label, box: b, act: e => this.hit(b, e.detail === 0) }));
      if (this.mode === 'play') this.spots.forEach((s, i) => list.push({ label: NAMES[i] + '的動物', box: { x: s.x, y: s.y + s.s * 1.45, hw: Math.min(s.s * 1.3, (this.spots[1].x - this.spots[0].x) / 2), hh: s.s * 1.6 }, down: () => this.press(i) }));
      list.push({ label: '回首頁', box: this.home, act: () => this.quit() });
      this.root.replaceChildren(...list.map(o => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = o.label; b.box = o.box;
        if (o.down) { b.onpointerdown = o.down; b.onclick = e => { if (e.detail === 0) o.down(); }; } else b.onclick = o.act; return b;
      }));
      this.place(); if (focus) this.root.firstChild.focus();
    }
    place() {
      for (const b of this.root.children) { const { x, y, hw, hh } = b.box; Object.assign(b.style, { left: ((x - hw) / this.aspect + 1) / 2 * innerWidth + 'px', top: (1 - y - hh) / 2 * innerHeight + 'px', width: hw / this.aspect * innerWidth + 'px', height: hh * innerHeight + 'px' }); }
    }
    show(on, keyboard) { this.on = on; this.root.hidden = !on; if (on && keyboard) this.root.firstChild.focus(); }

    // ---- 出手 ----
    hit(board, keyboard) { // 打碎告示牌
      if (this.smash) return; this.smash = { board, at: this.t, keyboard, done: false }; this.swing(board.x, board.y, Math.min(.27, this.aspect * .3), SMASH);
    }
    swing(x, y, s, T) { const side = x > .01 ? -1 : 1; this.strike = { x, y, s, side, T, at: this.t }; } // side：從哪一邊來
    press(i) {
      const a = this.animals[i]; if (!a || this.lock || a.angry || this.t < this.live || this.time <= 0) return;
      const good = i === this.odd, y = a.y + a.s * 1.9; this.lock = true; this.total++; a.hit = this.t; this.swing(a.x, y, a.s * .8, FAST);
      if (good) { this.right++; this.score++; this.time += GAIN; } else this.time = Math.max(0, this.time - LOSE);
      this.verdict = { a, good, at: this.t, done: false }; this.flash = this.mode === 'play' ? (good ? 1 : -1) : 0;
      if (this.mode === 'play') { this.say(good ? '答對，加一秒' : '答錯，扣三秒'); }
      this.floats.push({ text: good ? '+1秒' : '-3秒', bad: !good, x: a.x, y: a.y + a.s * 3.3, at: this.t + FAST.hit });
    }
    // ---- 出題 ----
    deal() {
      if (!this.bag.length) { this.bag = [...P.ZODIAC].sort(() => rand() - .5); if (this.bag[11] === this.prev) this.bag.reverse(); }
      const doll = P.doll(this.prev = this.bag.pop()), part = pick(P.PARTS), colour = P.oddColour(doll, part, SHIFT_BY);
      this.old = this.animals; this.odd = rand() * 3 | 0; this.round++; this.start = this.t; this.live = this.t + PUFF + .08; this.lock = false; this.verdict = null; this.auto = null;
      this.animals = this.spots.map((s, i) => ({ ...s, doll, odd: i === this.odd ? part : null, colour, off: i * 1.3 }));
    }

    update(dt) {
      this.t += dt; const t = this.t, S = this.smash, V = this.verdict, A = this.aspect;
      this.hero.update(dt); this.shake = Math.max(0, this.shake - dt * 4); this.flash *= Math.exp(-dt * 4);
      if (S) {
        if (!S.done && t > S.at + SMASH.hit) { S.done = true; this.shake = 1; this.burst(S.board); }
        if (t > S.at + SMASH.end) return this.set(S.board.go, S.keyboard);
      }
      if (this.mode === 'play' && !this.begun(t)) return;
      if ((this.mode === 'play' || this.mode === 'learn') && !S) {
        if (!this.round && t > this.since + this.wait) this.deal();
        if (this.mode === 'play') {
          this.time = Math.max(0, this.time - dt);
          if (this.time <= 0 && (!V || t > V.at + 1)) { const rate = this.total ? Math.round(this.right / this.total * 100) : 0; this.last = { score: this.score, right: this.right, total: this.total, rate }; return this.set('over', this.root.contains(document.activeElement) && document.activeElement.matches(':focus-visible')); }
        } else if (this.round && t > this.live && !this.lock) { // 教學的示範：自動點擊，每三題故意點錯一次
          if (!this.auto) { const wrong = this.round % 3 === 2 && !this.animals.some(a => a.angry); this.auto = { i: wrong ? (this.odd + 1) % 3 : this.odd, at: t + 1.5, from: t + .5 }; }
          if (t > this.auto.at) { this.press(this.auto.i); this.auto = null; }
        }
      }
      if (V && !S) {
        const k = t - V.at, a = V.a;
        if (!V.done && k > FAST.hit) {
          V.done = true; this.shake = .5; this.fx.push({ kind: 'stars', x: a.x, y: a.y + a.s * 2.2, s: a.s, at: t, life: .5, seed: rand() * 99 });
          if (V.good) { a.gone = true; this.fx.push({ kind: 'smoke', x: a.x, y: a.y + a.s * 1.4, s: a.s * 1.5, at: t, life: .24 }); this.demons.push({ x: a.x, y: a.y, s: a.s * .98, at: V.at, dir: a.x > .01 ? -1 : 1 }); } else a.angry = t;
        }
        if (!V.good && k > FAST.out + .1 && this.lock && this.time > 0) this.lock = false;
        if (V.good && k > DEMON.to && this.time > 0) this.deal();
      }
      for (const a of this.animals) if (a.angry && (a.steam = (a.steam || 0) - dt) < 0) { a.steam = .17; for (const s of [-1, 1]) this.fx.push({ kind: 'steam', x: a.x + s * a.s * .75, y: a.y + a.s * 2.3, s: a.s, dir: s, at: t, life: .55 }); }
      this.fx = this.fx.filter(f => t < f.at + f.life); this.floats = this.floats.filter(f => t < f.at + 1); this.demons = this.demons.filter(d => t < d.at + DEMON.to);
      if (this.mode === 'learn' && this.demons.length > 4) this.demons.shift();
    }
    begun(t) { return t > this.since + 3.5; } // 倒數三秒，加上半秒的「開打！」
    burst(b) { // 告示牌碎開
      const t = this.t; this.bits = b.tex.bits.map(p => { const x = b.x + p.x * b.hw, y = b.y + p.y * b.hh, d = Math.hypot(p.x, p.y) + .3; return { ...p, x, y, vx: p.x / d * (.9 + rand()) + (rand() - .5) * .5 - this.strike.side * .35, vy: p.y / d * .8 + .5 + rand() * .7, va: (rand() - .5) * 13, at: t, w: p.w * b.hw, h: p.h * b.hh }; });
      this.fx.push({ kind: 'dust', x: b.x, y: b.y, s: b.hw, at: t, life: .8, seed: rand() * 99 }, { kind: 'stars', x: b.x, y: b.y, s: b.hw * .8, at: t, life: .5, seed: rand() * 99 });
    }

    // ---- 畫面 ----
    sprite(tex, x, y, hw, hh, rot = 0, gain = 1, fade = 1, pivot = [0, 0]) { const u = Z / P.FOCAL; this.R.sprite(tex, [x * u, (y - SHIFT) * u, Z], [hw * u, hh * u], rot, [pivot[0] * u, pivot[1] * u], gain, fade); }
    text(label, x, y, h, rot = 0, fade = 1) { this.sprite(label, x, y, h * label.ar, h, rot, 1, fade); }
    number(n, x, y, h, col) { const list = [...String(n)].map(c => this.label(c, col)), w = l => (l.ar * 270 - 60) / 270 * h; let at = x - list.reduce((s, l) => s + w(l), 0); for (const l of list) { this.text(l, at + w(l), y, h); at += w(l) * 2; } }
    strokes(max, fill, kind = 2, o) { const need = max * P.STRIDE; if (this.buf.length < need) this.buf = new Float32Array(need); const n = fill(this.buf) / P.STRIDE; if (n) this.R.strokes(this.R.dynamic(this.buf, n), kind, o); }
    doll(d, o, t) { this.strokes(d.count, b => P.writeDoll(d, o, b, 0, t)); }
    hang(b, t) { // 用繩子吊著的牌子；換頁時掉下來，出手後其他牌子拉上去
      const S = this.smash; if (S && S.done && S.board === b) return;
      const k = clamp((t - this.since) / .7), drop = this.mode === 'pick' || this.calm.matches ? 0 : Math.pow(1 - k, 3) * 1.9, up = S ? smooth(SMASH.hit, SMASH.end, t - S.at) * 2.2 : 0;
      const y = b.y + drop + up, sw = Math.sin(t * .9 + b.x * 4) * .012, pv = [0, 1.2 - b.y];
      for (const s of [-1, 1]) { const x = b.x + s * b.hw * .78, len = .9; this.sprite(this.rope, x, y + b.hh * .9 + len, .011, len, sw, 1, 1, [-s * b.hw * .78, 1.2 - b.y - b.hh * .9 - len]); }
      this.sprite(b.tex, b.x, y, b.hw, b.hh, sw, 1, 1, pv);
    }
    drawHero(t) {
      const k = this.strike; if (!k) return; const T = k.T, e = t - k.at; if (e > T.end) return;
      const h = this.hero, go = 1 - Math.pow(1 - clamp(e / T.in), 2), leave = smooth(T.out, T.end, e), away = 1 - go + leave, dir = -k.side, reach = 2.05 * k.s;
      const x1 = k.x + k.side * reach, x0 = k.side * (this.aspect + 2.2 * k.s), swing = Math.pow(clamp((e - T.in * .8) / (T.hit - T.in * .8)), 2);
      h.at = { x: mix(x1, x0, away), y: k.y + Math.sin(clamp(away) * Math.PI) * .12 + .12 * away, s: k.s, dir };
      h.spin = mix(mix(0, .75, smooth(0, T.in, e)), -1.62, swing) * (1 - leave); h.long = 1 + .75 * swing * (1 - leave); h.lean = mix(.12, -.3, swing) * (1 - leave);
      this.strokes(h.count, b => h.write(b, 0, t, 0));
    }
    smoke(b, at, f, k) { const grow = .35 + .75 * (1 - Math.pow(1 - k, 2)), a = smooth(0, .12, k) * (1 - smooth(.55, 1, k)); for (const p of SMOKE) at = P.put(b, at, f.x + p.x * f.s * grow, f.y + p.y * f.s * grow * .95 + k * f.s * .12, Z, p.s * f.s * .42 * grow, p.s * f.s * .23 * grow, p.a + k, p.tex, 1 - a * .95, p.seed, p.c); return at; }
    drawFx(t) {
      const list = this.fx.filter(f => t >= f.at);
      if (this.round) for (let i = 0; i < 3; i++) { const k = (t - this.start) / PUFF, s = this.spots[i]; if (k > 0 && k < 1) list.push({ kind: 'smoke', x: s.x, y: s.y + s.s * 1.4, s: s.s * 1.35, k }); }
      this.strokes(list.length * 90 + 80, b => {
        let at = 0;
        for (const f of list) {
          const k = f.k ?? (t - f.at) / f.life;
          if (f.kind === 'smoke') at = this.smoke(b, at, f, k);
          else if (f.kind === 'steam') for (let i = 0; i < 6; i++) { const p = SMOKE[i * 7 % 64], d = k * f.s * (.7 + p.s * .5); at = P.put(b, at, f.x + f.dir * d + p.x * f.s * .08, f.y + d * .5 + p.y * f.s * .08, Z, f.s * (.1 + k * .16), f.s * (.06 + k * .1), p.a, p.tex, .25 + .75 * k, p.seed, [1, .93, .9]); }
          else for (let i = 0; i < 80; i++) { // 木屑與撞擊的光
            const r = P.rng(f.seed * 100 + i), a = r() * TAU, v = .4 + r() * 1.1, d = f.s * v * 1.5 * (1 - Math.pow(1 - k, 2)), wood = f.kind === 'dust', L = f.s * (wood ? .12 : .3) * (1 - k * .5) * (.5 + r());
            if (!wood && i > 26) break;
            at = P.put(b, at, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d - (wood ? k * k * .5 : 0), Z, L, L * (wood ? .3 : .12), a + (wood ? k * 6 * (r() - .5) : 0), i & 3, smooth(.4, 1, k), r(), wood ? hex(['#b98245', '#74451f', '#dcb27a', '#d9ccb4'][i & 3]) : i % 2 ? [1, .86, .3] : [1, 1, .92]);
          }
        }
        if (this.auto && t > this.auto.from) { // 教學時圈出要點的那一隻
          const a = this.animals[this.auto.i], p = smooth(0, .7, t - this.auto.from), bad = this.auto.i !== this.odd;
          for (let i = 0; i < 44 * p; i++) { const g = Math.PI / 2 - i / 44 * TAU; at = P.put(b, at, a.x + Math.cos(g) * a.s * 1.36, a.y + a.s * 1.45 + Math.sin(g) * a.s * 1.72, Z, a.s * .16, a.s * .055, Math.atan2(Math.cos(g) * 1.72, -Math.sin(g) * 1.36), i & 3, 0, .5, bad ? [.95, .3, .2] : [1, .85, .25]); }
        }
        return at;
      });
      const stars = this.fx.filter(f => f.kind === 'stars' && t >= f.at);
      if (stars.length) this.strokes(stars.length * 12, b => { let at = 0; for (const f of stars) { const k = (t - f.at) / f.life; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + f.seed, d = f.s * 1.5 * (1 - Math.pow(1 - k, 3)), s = f.s * .26 * (1 - k * .5); at = P.put(b, at, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d - k * k * .1, Z, s, s, a + k * 4, 60 + i % 4, smooth(.5, 1, k), .5, i % 2 ? [1, .85, .25] : [1, .97, .8]); } } return at; }, 4, { tex: this.glyphs });
    }
    drawAnimals(t) {
      const appear = this.start + PUFF, mouth = P.caveMouth(this.aspect);
      this.old.forEach(a => { if (!a.gone && t < this.start + PUFF * .35) this.doll(a.doll, { ...a, odd: null, red: a.angry ? .4 : 0 }, t + a.off); });
      for (const d of this.demons) { // 白骨精一路小跑回山洞，越跑越小、越暗
        const e = t - d.at; if (e < FAST.hit) continue; const k = smooth(DEMON.from, DEMON.to, e), run = clamp((e - DEMON.from) * 6), hop = Math.abs(Math.sin(e * 17)) * .16 * run;
        const s = d.s * mix(1, .3, k); this.doll(P.doll('白骨精'), { x: mix(d.x, 0, k), y: mix(d.y, mouth.y + .1, k) + hop * s, s, dir: d.dir, lean: Math.sin(e * 17) * .09 * run - .08 * run, dim: k * .55, clear: smooth(.86, 1, k), squash: .25 * (1 - smooth(FAST.hit, FAST.hit + .2, e)) }, t);
      }
      if (!this.round || t < appear) return;
      this.animals.forEach(a => {
        if (a.gone) return; const pop = back(clamp((t - appear) / .16)), e = a.hit ? t - a.hit - FAST.hit : -1, g = a.angry ? t - a.angry : -1;
        const squash = e > 0 && e < .3 ? .34 * Math.sin(e / .3 * Math.PI) : 1 - pop, shiver = g > 0 ? Math.sin(t * 46) * .035 * a.s * (g < 1 ? 1 : .35) : 0;
        this.doll(a.doll, { ...a, x: a.x + shiver, squash, red: g > 0 ? .3 + .14 * Math.sin(t * 9) : 0 }, t + a.off);
        if (g > 0) { const q = a.s * (.34 + .05 * Math.sin(t * 11)) * back(clamp(g / .2)); this.sprite(this.tex.anger, a.x + a.s * .72, a.y + a.s * 2.72, q, q, .1 * Math.sin(t * 7)); }
      });
    }
    drawHud(t) {
      const H = this.hud, T = this.tex, low = this.time <= 5 && this.begun(t), f = this.flash;
      this.sprite(T.time, -H.x, H.y, H.hw, H.hh, 0, f < 0 ? 1 - f * .3 : 1); this.sprite(T.score, H.x, H.y, H.hw, H.hh);
      const h = H.hh * .66 * (1 + (low ? .1 * Math.max(0, Math.sin(t * TAU * 1)) : 0) + Math.abs(f) * .14);
      this.number(Math.ceil(this.time), -H.x + H.hw * .36, H.y, h, low || f < -.15 ? '#ff7a5c' : f > .15 ? '#b8f07a' : undefined); this.number(this.score, H.x + H.hw * .36, H.y, H.hh * .66 * (1 + Math.max(0, f) * .2));
    }
    draw(time, after, fill) {
      const { R } = this, t = this.t, q = this.calm.matches ? 0 : this.shake * .05;
      R.begin({ x: Math.sin(t * 71) * q, y: Math.cos(t * 57) * q, z: 0, pitch: 0, roll: 0, shift: SHIFT }, time, ROCK, ROCK);
      this.bed(this.aspect); R.strokes(this.beds.layer, 2);
      if (this.mode !== 'play' || this.begun(t)) this.drawAnimals(t);
      [...this.boards].sort((a, b) => a.y - b.y).forEach(b => this.hang(b, t)); // 上面的牌子蓋住下面牌子的繩子
      this.sprite(this.tex.home, this.home.x, this.home.y, this.home.hw, this.home.hh);
      if (this.bits) { this.bits = this.bits.filter(b => t < b.at + 1.6); for (const b of this.bits) { const e = t - b.at; this.sprite(b.tex, b.x + b.vx * e, b.y + b.vy * e - 1.9 * e * e, b.w, b.h, b.va * e); } if (!this.bits.length) this.bits = null; }
      if (this.mode === 'play') this.drawHud(t);
      this.drawHero(t); this.drawFx(t);
      for (const f of this.floats) if (t > f.at) { const k = t - f.at; this.text(this.label(f.text, f.bad ? '#ff8a70' : undefined), clamp(f.x, .2 - this.aspect, this.aspect - .2), f.y + k * .12, Math.min(.12, this.aspect * .14) * back(clamp(k / .18)), 0, 1 - smooth(.6, 1, k)); }
      if (this.mode === 'play' && !this.begun(t)) { // 倒數
        const e = t - this.since, i = Math.min(3, e | 0), k = e - i, big = Math.min(.34, this.aspect * .4) * (i === 3 ? .8 : 1);
        this.text(this.label(i < 3 ? String(3 - i) : '開打！'), 0, .02, big * (i === 3 ? back(clamp(k / .16)) * Math.min(1, this.aspect / .62) : mix(1.5, 1, smooth(0, .22, k))), 0, i === 3 ? 1 : smooth(0, .12, k) * (1 - smooth(.85, 1, k)));
      }
      after(); R.finish(0, fill);
    }
  };
})();
