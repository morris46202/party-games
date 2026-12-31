// 遊戲三的場景：雷雨夜的荒原、閃電與雨，以及放大後會攻擊的黑色飛龍。座標用畫面座標（x ±長寬比、y ±1）
(() => {
  const { hex, mix, mix3, clamp, smooth, noise, jitter } = P, { blob, oval } = P.draw, TAU = Math.PI * 2, Z = P.LEGEND_Z;
  const SKY = ['#8590a6', '#65718a', '#465069', '#2b334b', '#191e33'].map(hex);

  // 靜止的天空、山與地面，另外回傳兩層會飄的烏雲
  P.buildStorm = aspect => {
    const r = P.rng(909), buf = new Float32Array(P.STRIDE), A = aspect + .1, K = Z / P.FOCAL; let out;
    const add = (x, y, L, W, a, c, m = 0) => { P.put(buf, 0, x, y, Z, L, W, a, r() * 4 | 0, m, r(), c); out.push(Array.from(buf)); };
    const tone = v => P.grad(SKY.map((c, i) => [i / 4, c]), clamp(v));
    const base = out = [];
    for (let i = 0; i < 1500 + 1500 * aspect; i++) { // 翻騰的雲：順著雜訊的等高線走筆
      const x = (r() * 2 - 1) * A, y = mix(-.2, 1.06, r()), n = noise(x * 1.7 + 20, y * 3 + 9), m = noise(x * 1.7 + 20.1, y * 3 + 9), q = noise(x * 1.7 + 20, y * 3 + 9.1);
      const c = mix3(tone((y + .15) * .85 + (n - .5) * .9), hex('#a3abc0'), smooth(.58, .8, n) * .6);
      add(x, y, .1 * (.6 + r() * .8), .03 + r() * .015, Math.atan2(-(m - n), q - n) * .35 + (r() - .5) * .4, jitter(c, r, .07));
    }
    const ridge = (x, k) => k ? -.1 + noise(x * 2.6 + 70, 2) * .3 + noise(x * 9 + 7, 4) * .07 : .02 + noise(x * 1.6 + 5, 8) * .36 + noise(x * 7 + 3, 1) * .08;
    for (const k of [0, 1]) for (let i = 0; i < 900 + 900 * aspect; i++) { // 兩排尖銳的山
      const x = (r() * 2 - 1) * A, top = ridge(x, k), y = mix(top, -.34, Math.pow(r(), 1.3)), side = ridge(x + .03, k) > top ? 1 : -1;
      add(x, y - .02, .05, .018, side * (.9 + r() * .4), jitter(mix3(hex(k ? '#191c2b' : '#2a3045'), hex(k ? '#33384c' : '#4b5469'), side > 0 ? .7 * r() : .2 * r()), r, .08));
    }
    for (let i = 0; i < 1300 + 1300 * aspect; i++) { // 焦黑的荒原，水窪映著天光
      const v = r(), x = (r() * 2 - 1) * A, y = -.2 - v * .9, wet = smooth(.58, .68, noise(x * 3 + 44, y * 9 + 3));
      add(x, y, mix(.045, .1, v), mix(.008, .022, v), (r() - .5) * .16, jitter(mix3(mix3(hex('#262330'), hex('#4a4148'), r() * .8), hex('#76839a'), wet * .75), r, .1));
    }
    for (const [cx, s] of [[-.95, .2], [.93, .24], [-.62, .11], [.66, .1]]) for (let i = 0; i < 120; i++) { // 兩側的黑色岩石
      const a = r() * TAU, q = Math.sqrt(r()), dx = Math.cos(a) * q, dy = Math.sin(a) * q, l = clamp(.35 + dy * .5 - dx * .3 + (r() - .5) * .3);
      add(cx * aspect + dx * s * (1 - dy * .35), -.24 + dy * s, s * .3, s * .1, 1 + (r() - .5) * 1.2, jitter(mix3(hex('#12131d'), hex('#5a6076'), l), r, .08));
    }
    const range = (aspect + .7) * K, clouds = [[.05, .72, .3], [.1, .98, .24]].map(([speed, y0, h]) => {
      out = []; const puffs = Array.from({ length: 5 + aspect * 3 | 0 }, () => [(r() * 2 - 1) * range / K, y0 + (r() - .5) * h, .2 + r() * .22]); // 一團一團低垂的烏雲
      for (const [cx, cy, s] of puffs) for (let i = 0; i < 90; i++) { const a = r() * TAU, q = Math.sqrt(r()), dy = Math.sin(a) * q; add(cx + Math.cos(a) * q * s * 1.6, cy + dy * s * .42, s * .3, s * .09, (r() - .5) * .5, jitter(mix3(hex('#1a1e30'), hex('#6d7489'), clamp(.3 + dy * .55 + (r() - .5) * .3)), r, .07), range); }
      return { speed: speed * K, list: out };
    });
    return { base, clouds };
  };

  // 雨與閃電
  P.Storm = class {
    constructor() { this.next = 2.5; this.bolt = null; this.flash = 0; this.drops = Array.from({ length: 420 }, (_, i) => { const r = P.rng(i + 700); return { x: r() * 2 - 1, u: r(), v: 1.5 + r() * 1.1, d: r(), tex: i & 3, seed: r() }; }); }
    strike(aspect) { // 折線往下長，偶爾分岔
      P.sfx('thunder');
      const R = Math.random, segs = [], grow = (x, y, a, w, end) => { while (y > end && w > .0015) { const L = .05 + R() * .07, b = a + (R() - .5) * 1.1, x1 = x + Math.sin(b) * L, y1 = y - Math.cos(b) * L; segs.push([x, y, x1, y1, w]); if (R() < .24) grow(x1, y1, a + (R() < .5 ? -1 : 1) * (.5 + R() * .5), w * .5, y1 - .1 - R() * .25); x = x1; y = y1; w *= .97; } };
      grow((R() < .5 ? -1 : 1) * aspect * (.45 + R() * .5), 1.05, 0, .009, -.02); this.bolt = { segs, t: 0 };
    }
    update(dt, aspect) {
      if ((this.next -= dt) < 0) { this.strike(aspect); this.next = 5 + Math.random() * 6; } // 間隔夠長、亮度柔和，避免刺眼的連續閃光
      const b = this.bolt; if (b && (b.t += dt) > .7) this.bolt = null;
      this.flash = b ? Math.exp(-b.t * 6) : 0;
    }
    writeBolt(buf) {
      let at = 0; const b = this.bolt; if (!b) return 0; const k = clamp(b.t / .7), show = smooth(0, .06, b.t);
      for (const [w, clear, c] of [[5, .75, [.5, .58, 1]], [1, 0, [.96, .97, 1]]]) for (const [x, y, x1, y1, s] of b.segs) at = P.put(buf, at, (x + x1) / 2, (y + y1) / 2, Z, Math.hypot(x1 - x, y1 - y) * .7, s * w, Math.atan2(y1 - y, x1 - x), 0, 1 - (1 - clear) * (1 - k) * show, .5, c);
      return at;
    }
    writeRain(buf, t, aspect, n) {
      let at = 0; for (const p of this.drops.slice(0, n)) { const u = (p.u + t * p.v * .62) % 1, y = 1.12 - u * 2.3, x = ((p.x + 1 - u * .22 + 2) % 2 - 1) * (aspect + .1), L = mix(.022, .06, p.d); at = P.put(buf, at, x, y, Z, L, mix(.0016, .003, p.d), 1.37, p.tex, mix(.72, .45, p.d), p.seed, [.7, .78, .92]); }
      return at;
    }
  };

  // ---- 惡龍：和選單上是同一條，重新取樣得更細，加上張嘴與各種攻擊動作 ----
  P.Boss = class extends P.Legend {
    constructor() {
      super('dragon', 0); const pose = this.pose = { claw: 0, tail: 0, mouth: 0, rear: 0 }, src = P.LEGENDS.dragon;
      const add = (p, fn) => ({ ...p, ang: (d, f, t) => (p.ang ? p.ang(d, f, t) : 0) + fn(d) });
      const parts = src.parts().map(p => p.order === 4 && p.pivot[0] > 0 ? add(p, () => pose.claw) : p.order === 1 ? add(p, d => pose.tail * (.35 + d * .5)) : p);
      parts.push({ pivot: [0, 3.1], order: 8, dir: 0, step: 2.4, mouth: true, ang: (d, f, t) => .07 * Math.sin(t * .6), draw(g) { // 張開的血盆大口
        blob(g, [[-.2, 3.02], [-.23, 2.8], [-.13, 2.55], [.13, 2.55], [.23, 2.8], [.2, 3.02], [0, 3.06]], '#24222c'); blob(g, [[-.15, 2.98], [-.17, 2.8], [-.09, 2.63], [.09, 2.63], [.17, 2.8], [.15, 2.98]], '#7c1410'); oval(g, 0, 2.75, .085, .1, '#ff8a2a'); oval(g, 0, 2.77, .045, .055, '#ffe9a0');
        g.fillStyle = '#fffdf4'; for (const [x, y, d] of [[-.13, 2.99, -1], [-.05, 3, -1], [.05, 3, -1], [.13, 2.99, -1], [-.1, 2.64, 1], [.1, 2.64, 1]]) { g.beginPath(); g.moveTo(x - .028, y); g.lineTo(x + .028, y); g.lineTo(x, y + d * .11); g.fill(); }
      } });
      this.parts = parts.sort((a, b) => a.order - b.order); this.sp = { ...src, res: 640, built: [], count: 0 }; this.full = [];
    }
    build() { // 一次取樣一個部位；全部做完回傳 true
      const p = this.parts[this.full.length]; if (!p) return true;
      this.full.push({ ...p, dark: 1, strokes: P.draw.sample(this.sp, { ...p, dark: 1 }, P.rng(800 + this.full.length)) }); this.sp.count = this.full.reduce((n, q) => n + q.strokes.length, 0); this.shut = this.full.filter(q => !q.mouth); return false;
    }
    // look：{ hit 被打中的亮度, tint 顏色, glow 顏色濃度, gone 消散進度 }；回傳用掉的長度
    paint(buf, t, look) {
      this.sp.built = this.pose.mouth > .3 ? this.full : this.shut; const n = this.write(buf, 0, t, 0), S = P.STRIDE;
      const { hit = 0, tint, glow = 0, gone = 0 } = look;
      for (let i = 0; i < n; i += S) {
        const c = i + 11, red = buf[c] > .5 && buf[c + 2] < .35; // 眼睛保持原色
        if (!red && buf[c] < .6) { const l = (buf[c] + buf[c + 1] + buf[c + 2]) / 3; for (let j = 0; j < 3; j++) buf[c + j] = mix(l, buf[c + j], .55) * .8; } // 壓掉紫色，在亮一點的烏雲前面就是黑龍
        if (glow && !red) for (let j = 0; j < 3; j++) buf[c + j] = mix(buf[c + j], tint[j], glow * .3);
        if (hit) { buf[c] = mix(buf[c], 1, hit * .6); buf[c + 1] = mix(buf[c + 1], .82, hit * .5); buf[c + 2] = mix(buf[c + 2], .7, hit * .5); }
        if (gone) { const s = buf[i + 10], k = smooth(s * .6, s * .6 + .4, gone); buf[i + 9] = k; buf[i + 1] += k * k * 2.4 * (.4 + s); buf[i] += k * Math.sin(s * 90) * 1.4; for (let j = 0; j < 3; j++) buf[c + j] = mix(buf[c + j], [1, .6, .2][j], k * .8 * s); }
      }
      return n;
    }
  };
})();
