// 白骨洞：岩壁、洞口、地面，以及散落在山壁上的骨頭。座標用畫面座標（x ±長寬比、y ±1）
(() => {
  const { hex, mix, mix3, clamp, smooth, noise, jitter } = P, { blob, tube, oval, shade, atop, sample } = P.draw, TAU = Math.PI * 2;
  const DARK = '#2b2622', BONE = '#eadfbe', LIT = '#fff7dc', SHADE = '#a8966f';

  const knob = (g, x, y, r) => { oval(g, x, y, r, r, BONE); };
  const PROPS = {
    femur(g) { tube(g, [[-.62, 0, .16], [0, .03, .13], [.62, 0, .16]], BONE); for (const s of [-1, 1]) { knob(g, s * .7, .1, .13); knob(g, s * .7, -.1, .12); } shade(g, -.25, .25, 1.2); },
    skull(g) {
      oval(g, 0, .12, .5, .46, BONE); blob(g, [[-.3, -.15], [.3, -.15], [.25, -.5], [-.25, -.5]], '#ded2ae'); shade(g, -.5, .6, 1.1);
      for (const s of [-1, 1]) oval(g, s * .19, .04, .145, .16, DARK, s * .15); blob(g, [[0, -.08], [-.06, -.22], [.06, -.22]], DARK);
      g.strokeStyle = DARK; g.lineWidth = .025; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * .08, -.34); g.lineTo(i * .08, -.47); g.stroke(); }
      oval(g, -.16, .38, .16, .07, LIT, .3);
    },
    ribs(g) {
      tube(g, [[0, .55, .1], [.02, 0, .1], [0, -.6, .08]], BONE); g.strokeStyle = BONE;
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = .4 - i * .19, w = [.36, .46, .5, .44, .32][i]; g.lineWidth = .075; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * w * 1.1, y + .12, s * w * 1.15, y - .2, s * w * .45, y - .22); g.stroke(); }
      shade(g, -.6, .6, 1);
    },
    beast(g) { // 長角的獸骨
      for (const s of [-1, 1]) tube(g, [[s * .2, .25, .17], [s * .55, .4, .12], [s * .68, .66, .04]], SHADE);
      blob(g, [[0, .4], [-.3, .28], [-.26, 0], [-.15, -.5], [0, -.58], [.15, -.5], [.26, 0], [.3, .28]], BONE); shade(g, -.6, .6, 1);
      for (const s of [-1, 1]) { oval(g, s * .16, .1, .085, .1, DARK, s * .4); oval(g, s * .06, -.42, .03, .06, DARK); }
    },
    spine(g) { for (let i = 0; i < 7; i++) { const x = -.6 + i * .2, y = Math.sin(i * .7) * .09; oval(g, x, y, .085, .1, BONE); tube(g, [[x, y, .05], [x - .03, y + .2, .03]], SHADE); } shade(g, -.2, .3, 1); }
  };

  // 洞口的範圍：回傳小於 1 表示在洞裡
  P.caveMouth = aspect => ({ w: Math.min(.7, .8 * aspect), h: 1.02, y: -.44 });
  const depth = (m, x, y) => {
    const dy = y - m.y, a = Math.atan2(Math.max(dy, 0), x), q = 1 + (noise(a * 3.4 + 11, 4) - .5) * .28 + (noise(a * 11 + 3, 8) - .5) * .1;
    return Math.pow(Math.pow(Math.abs(x) / (m.w * q), 2.3) + Math.pow(Math.max(dy, 0) / (m.h * q), 2.1), .45) + (dy < 0 ? -dy * 6 : 0);
  };

  P.buildCave = aspect => {
    const r = P.rng(207), out = [], m = P.caveMouth(aspect), buf = new Float32Array(P.STRIDE);
    const add = (x, y, L, W, a, c, clear = 0, tex = r() * 4 | 0) => { P.put(buf, 0, x, y, P.LEGEND_Z, L, W, a, tex, clear, r(), c); out.push(Array.from(buf)); };
    // 岩塊：以不規則的多邊形分面，每一面有自己的受光與走筆方向
    const G = .3, cells = new Map(), cell = (i, j) => { const k = i + ',' + j; if (!cells.has(k)) cells.set(k, { x: (i + .15 + r() * .7) * G, y: (j + .15 + r() * .7) * G * .8, l: r(), a: r() * 1.5 - .3, hue: r() }); return cells.get(k); };
    const rock = (x, y) => {
      const wx = x + (noise(x * 6 + 30, y * 6) - .5) * .09, wy = y + (noise(x * 6, y * 6 + 40) - .5) * .09, i = Math.floor(wx / G), j = Math.floor(wy / G / .8); let a = 9, b = 9, c;
      for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const q = cell(i + u, j + v), d = Math.hypot(q.x - wx, (q.y - wy) * 1.2); if (d < a) { b = a; a = d; c = q; } else if (d < b) b = d; }
      const light = clamp(.16 + c.l * .5 - (wx - c.x) * 1.5 + (wy - c.y) * 2.1 + (y + 1) * .1), crack = smooth(.05, .008, b - a);
      let col = light < .45 ? mix3(hex('#39384c'), hex('#6f6257'), light / .45) : mix3(hex('#6f6257'), hex(c.hue > .5 ? '#c9ab80' : '#b5a68d'), (light - .45) / .55);
      col = mix3(col, hex('#2a2632'), crack * .75);
      const moss = smooth(.56, .74, noise(x * 2.6 + 70, y * 3.2 + 12)) * smooth(-.6, .6, y) * smooth(.3, .6, light); col = mix3(col, hex('#6d7d3a'), moss * .75);
      return { col, a: crack > .4 ? c.a + 1.2 : c.a };
    };
    const wall = (n, size, jit) => {
      for (let i = 0; i < n; i++) {
        const x = (r() * 2 - 1) * (aspect + .05), y = mix(-.6, 1.05, r()), d = depth(m, x, y); if (d < .93) continue;
        const q = rock(x, y), rim = smooth(1.28, 1, d), c = mix3(q.col, hex('#1d1a26'), rim * .55), L = size * (.7 + r() * .6);
        add(x, y, L, L * .34, q.a + (r() - .5) * .35, jitter(c, r, jit));
      }
    };
    wall(1300 + 1300 * aspect, .075, .06); wall(2600 + 2900 * aspect, .036, .1);
    // 洞裡：越深越黑，透出一點陰森的紫光
    for (let i = 0; i < 2600; i++) {
      const x = (r() * 2 - 1) * m.w * 1.25, y = m.y - .06 + r() * m.h * 1.25, d = depth(m, x, y); if (d > .99) continue;
      const glow = smooth(.62, 0, Math.hypot(x / m.w, (y - m.y - .2) / m.h)), c = mix3(mix3(hex('#0f0c16'), hex('#2f2a3c'), smooth(.6, 1, d)), hex('#4b3a6c'), glow * .5);
      add(x, y, .075, .03, Math.atan2(y - m.y, x) + 1.57 + (r() - .5) * .5, jitter(c, r, .08));
    }
    for (let i = 0; i < 620; i++) { // 洞緣的大石
      const a = -.06 + r() * 3.26, c0 = Math.cos(a), s0 = Math.sin(a); let k = .5; while (k < 1.6 && depth(m, c0 * m.w * k, m.y + s0 * m.h * k) < 1 + (i % 5) * .02) k += .02;
      const x = c0 * m.w * k, y = m.y + s0 * m.h * k, l = clamp(.35 + c0 * .4 * (r() < .5 ? 1 : .4) + (r() - .5) * .5);
      add(x, y, .05 + r() * .03, .018 + r() * .012, a + 1.57 + (r() - .5) * .5, jitter(mix3(hex('#3b3646'), hex('#b89f7c'), l), r, .1));
    }
    // 地面
    const ground = (n, size) => {
      for (let i = 0; i < n; i++) {
        const v = Math.pow(r(), .8), y = mix(-.43, -1.06, v), x = (r() * 2 - 1) * (aspect + .06), p = noise(x * 3 + 5, y * 9 + 60), inside = smooth(1.1, .3, Math.abs(x) / m.w) * smooth(-.62, -.43, y);
        let c = mix3(hex('#7b6851'), hex('#c2a679'), clamp(p * 1.2 - .1 + v * .15)); c = mix3(c, hex('#4b4350'), smooth(.45, .2, p) * .6); c = mix3(c, hex('#1a1622'), inside * .85);
        const L = size * (.6 + v * .7) * (.7 + r() * .6); add(x, y, L, L * .27, (r() - .5) * .28, jitter(c, r, .1));
      }
    };
    ground(700 + 700 * aspect, .1); ground(900 + 1100 * aspect, .045);

    // 骨頭：每種先取樣一次，再擺到各處
    const kit = {}; for (const [k, draw] of Object.entries(PROPS)) kit[k] = sample({ h: 1.6, x: [-.95, .95], res: 120, step: 3.1 }, { dark: 1, dir: k === 'femur' ? 0 : .6, draw(g) { g.translate(0, .8); draw(g); } }, r);
    const drop = (k, x, y, s, a, dirt = 0) => {
      const c = Math.cos(a), n = Math.sin(a), at = (q, dx, dy) => { const X = q.x, Y = q.y - .8; return [x + (X * c - Y * n) * s + dx, y + (X * n + Y * c) * s + dy]; };
      for (const q of kit[k]) if (q.seed < .5) add(...at(q, .1 * s, -.13 * s), q.L * s * 1.3, q.W * s * 1.5, q.ang + a, hex('#211c26'), .35);
      for (const q of kit[k]) add(...at(q, 0, 0), q.L * s, q.W * s, q.ang + a, mix3(q.c, hex('#8a7a60'), dirt), 0, q.tex);
    };
    const u = Math.min(1, .62 + aspect * .22), A = aspect, wide = A > .9;
    const spots = wide ? [
      ['ribs', -.83, .34, .3, .35], ['skull', -.62, .02, .17, -.2], ['femur', -.9, -.12, .2, .9], ['spine', -.66, .62, .2, -.5], ['beast', .8, .42, .26, -.2], ['femur', .64, .08, .2, -.6], ['skull', .9, -.02, .15, .3], ['ribs', .62, .7, .2, -.8],
      ['femur', -.42, .84, .15, .3], ['skull', -.93, .78, .12, .4], ['femur', .93, .8, .15, 1.2], ['spine', .77, -.24, .16, .3], ['femur', -.5, -.3, .13, -.4]
    ] : [
      ['ribs', -.7, .52, .22, .4], ['skull', .72, .44, .16, .2], ['femur', .7, .66, .16, -.6], ['femur', -.74, .22, .15, .9], ['beast', .2, .74, .2, -.1], ['spine', -.35, .7, .15, .4], ['skull', -.8, .78, .12, -.3], ['femur', .84, .16, .13, 1.1], ['femur', .5, .92, .13, .3], ['skull', .9, -.1, .1, .2], ['spine', -.86, -.1, .12, 1.2]
    ];
    for (const [k, x, y, s, a] of spots) drop(k, x * A, y, s * u, a, .12);
    for (const [k, x, y, s, a] of [['skull', -.84, -.55, .15, .25], ['femur', -.66, -.63, .16, .12], ['femur', -.93, -.72, .16, -.35], ['skull', .8, -.5, .13, -.3], ['femur', .66, -.56, .14, .25], ['beast', .93, -.66, .17, -.5], ['spine', -.3, -.93, .16, .1], ['femur', .34, -.95, .15, -.15]]) drop(k, x * A, y, s * u, a, .06);
    return out;
  };
})();
