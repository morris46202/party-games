// 點擊角色後的轉場特效：蓋滿整個畫面 → 換頁 → 散開
(() => {
  const { hex, mix, mix3, clamp, smooth, jitter } = P, TAU = Math.PI * 2, R = Math.random;
  const pick = a => a[R() * a.length | 0], out3 = k => 1 - Math.pow(1 - clamp(k), 3), Z = 12;
  const KIND = { // start：開始噴發的時間；cover：蓋滿的時間；back：墊在最底下的顏色
    wukong: { start: 1.95, cover: 2.85, back: '#fff3c4' },
    owl: { start: .15, cover: 2.2, back: '#1f4a3a' },
    dragon: { start: .35, cover: 3, back: '#f07a1c' },
    meteor: { start: .5, cover: 2.2, back: '#1c3f94' }
  };
  P.CLEAR = 1; // 散開所需秒數

  P.Effect = class {
    constructor(name, who, aspect, calm) {
      Object.assign(this, KIND[name]); this.name = name; this.who = who; this.aspect = aspect; this.calm = calm;
      this.home = { ...who.at }; this.rush = 0; this.glyphs = name === 'owl' || name === 'meteor';
      if (calm) { this.cover = .6; return; } // 減少動態效果時只做淡入淡出
      const far = Math.hypot(aspect, 1);
      if (this.glyphs) { // 平假名片假名／星星：每個飛向自己的格子，疊三層
        const star = name === 'meteor', cols = (star ? ['#ffd84a', '#fff3b0', '#ffb62e', '#6fb6ff', '#ffffff'] : ['#fff4d8', '#a9d86b', '#ffc94f', '#ff8a5c', '#7fd6c0', '#ffffff']).map(hex);
        this.bits = [];
        for (let lay = 0; lay < 3; lay++) {
          const d = star ? .15 : .14;
          for (let y = -1.08; y < 1.1; y += d) for (let x = -aspect - .08; x < aspect + .1; x += d) this.bits.push({
            x: x + (R() - .5) * d, y: y + (R() - .5) * d, late: lay * .3 + R() * .4, s: (star ? .1 : .115) * (.7 + R() * .65), a: (R() - .5) * .9, spin: (R() - .5) * 7,
            cell: star ? 60 + (R() * 4 | 0) : R() * 60 | 0, bend: (R() - .5) * .5, seed: R(), c: jitter(pick(cols), R, .06)
          });
        }
        this.bits.sort((a, b) => a.late - b.late);
      } else if (name === 'wukong') {
        const gold = ['#ffd23c', '#ffb21f', '#ffe989', '#fff6d0'].map(hex), white = hex('#fffdf2');
        this.far = far * 1.08;
        this.bits = Array.from({ length: 1500 + 700 * aspect | 0 }, () => { const u = Math.sqrt(R()); return { u, a: R() * TAU, L: .1 + R() * .12, tex: R() * 4 | 0, seed: R(), w: .28 + R() * .2, c: jitter(mix3(white, pick(gold), clamp(u * .7 + R() * .45)), R, .05) }; }).sort((a, b) => b.u - a.u);
        this.rays = Array.from({ length: 90 }, () => ({ a: R() * TAU, v: .7 + R() * .7, L: .15 + R() * .3, tex: R() * 4 | 0, c: pick(gold) }));
      } else {
        this.bits = Array.from({ length: 2600 + 1300 * aspect | 0 }, () => ({ u: R(), a: R() * TAU, v: .5 + R() * .5, s: .75 + R() * .6, tex: R() * 4 | 0, seed: R(), hue: R() }));
      }
    }
    // 角色本身的演出
    act(t) {
      const w = this.who; if (this.calm) return;
      if (this.name === 'wukong') { // 飛到正中間，轉一圈金箍棒
        const k = smooth(0, .85, t), h = this.home, big = Math.min(h.s * 1.3, .4);
        w.at = { ...h, x: mix(h.x, 0, k), y: mix(h.y, -.05, k) + Math.sin(k * Math.PI) * .18, s: mix(h.s, big, k) };
        w.spin = TAU * smooth(.9, 1.85, t); this.rush = .2 * smooth(1.9, 2.2, t) * (1 - smooth(2.6, 2.85, t));
      } else if (this.name === 'meteor') { w.hold = true; w.gold = smooth(0, .3, t); } else { w.pop = Math.max(w.pop, .8); }
    }
    reset() { const w = this.who; if (w.sp) w.at = this.home; w.spin = 0; w.hold = false; w.gold = 0; w.pop = 0; }
    back_(t, k) { return k > 0 ? 1 - smooth(0, .45, k) : this.calm ? smooth(0, this.cover, t) : smooth(this.cover - .4, this.cover - .05, t); }

    // t：特效開始後的秒數；k：散開的進度 0~1。回傳筆數
    write(buf, t, k) {
      if (this.calm) return 0;
      const A = this.aspect, S = P.STRIDE; let at = 0;
      const put = (x, y, L, W, a, tex, clear, seed, c) => { if (clear < 1 && Math.abs(x) < A + L && Math.abs(y) < 1.1 + L) at = P.put(buf, at, x, y, Z, L, W, a, tex, clear, seed, c); };
      if (this.glyphs) {
        if (t < this.start) return 0;
        if (!this.from) this.from = this.name === 'meteor' ? { x: this.who.x, y: this.who.y } : this.who.point(0, 1.5);
        const f = this.from, T = t - this.start, dur = .95;
        for (const b of this.bits) {
          const p = out3((T - b.late) / dur); if (p <= 0) continue;
          const dx = b.x - f.x, dy = b.y - f.y, q = Math.sin(p * Math.PI) * b.bend, gone = clamp(k * 1.7 - b.seed * .7), s = b.s * (.25 + .75 * p) * (1 - gone * .6);
          put(f.x + dx * p - dy * q, f.y + dy * p + dx * q - gone * gone * .5, s, s, b.a + b.spin * (1 - p) + gone * b.spin * .25, b.cell, smooth(.3, 1, gone), b.seed, b.c);
        }
      } else if (this.name === 'wukong') {
        if (t > .9 && t < this.start) { // 棒子掃過的金色弧光
          const w = this.who, o = w.point(-.95, 2.3), s = w.at.s;
          for (let i = 0; i < 80; i++) {
            const g = (i >> 1) / 40, a0 = Math.PI / 2 + .053 * w.at.dir * -1 + w.spin * w.at.dir - g * 1.5 * w.at.dir + (i % 2) * Math.PI, r = 1.62 * s;
            put(o.x + Math.cos(a0) * r, o.y + Math.sin(a0) * r, .09 * s * 3, .05 * s * 3 * (1 - g), a0 + Math.PI / 2, i & 3, 1 - .8 * (1 - g) * smooth(0, .6, Math.sin(w.spin / 2)), g, i % 3 ? [1, .8, .25] : [1, .97, .8]);
          }
        }
        const T = (t - this.start) / (this.cover - .15 - this.start); if (T <= 0) return at / S;
        const F = this.far * 1.35 * (1 - Math.pow(1 - clamp(T), 1.6));
        for (const b of this.rays) { const r = F * b.v + .1; put(Math.cos(b.a) * r, Math.sin(b.a) * r, b.L, .022, b.a, b.tex, k, .5, b.c); }
        for (const b of this.bits) {
          const h = b.u * this.far, g = smooth(0, .3, F - h); if (g <= 0) continue;
          const r = h + k * (.3 + b.u) * .5, L = b.L * (.4 + g * .6) * (1 + .3 * (1 - T > 0 ? 1 - T : 0));
          put(Math.cos(b.a) * r, Math.sin(b.a) * r, L, L * b.w, b.a + (b.seed - .5) * .5, b.tex, smooth(b.seed * .4, .5 + b.seed * .5, k), b.seed, b.c);
        }
      } else { // 火焰：先是一道火柱，再往四面八方燒開
        const T = clamp((t - this.start) / (this.cover - .2 - this.start)); if (T <= 0) return 0;
        const o = this.who.point(0, 2.99), g = Math.pow(T, 1.7), aim = Math.atan2(-.35 - o.y, .25 - o.x), far = 1.3 * Math.max(...[-A, A].flatMap(x => [-1, 1].map(y => Math.hypot(x - o.x, y - o.y)))), wide = smooth(.3, .85, T);
        const list = [];
        for (const b of this.bits) {
          // 前半段把大部分火舌集中到火柱裡
          let da = b.a - Math.PI; da *= mix(.09 + .04 * Math.sin(t * 9 + b.seed * 6), 1, wide); const a = aim + da;
          const len = far * mix(Math.min(1, .05 + T * 1.15), g, wide) * (.86 + .14 * Math.sin(b.a * 5 + t * 7)) * mix(1, mix(1, .8, (1 - Math.cos(da)) / 2), wide) * (.9 + .1 * b.hue);
          const u = (b.u + t * b.v * .55) % 1, r = Math.pow(u, .62) * len, q = r / len, size = Math.min(.018 + .045 * wide + r * .1, .15) * b.s;
          const x = o.x + Math.cos(a) * r + Math.sin(t * 8 + b.seed * 20) * .02 * r, y = o.y + Math.sin(a) * r + r * r * .03;
          const h = clamp(q * 1.05 + (b.hue - .5) * .55), c = h < .3 ? mix3([1, .97, .72], [1, .82, .25], h / .3) : h < .65 ? mix3([1, .82, .25], [.98, .46, .08], (h - .3) / .35) : mix3([.98, .46, .08], [.72, .12, .05], (h - .65) / .35);
          list.push([q, x, y, size, size * .42, mix(a, Math.PI / 2, .35 * wide) + (b.seed - .5) * .7, b.tex, Math.max(smooth(.94, 1, q) * .7, smooth(b.seed * .45, .5 + b.seed * .5, k)), b.seed, c]);
        }
        list.sort((a, b) => b[0] - a[0]); for (const [, ...v] of list) put(...v);
      }
      return at / S;
    }
    get max() { return this.calm ? 0 : this.bits.length + 200; }
  };
})();
