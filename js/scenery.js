// 天空、雲、草地、金合歡樹、雲海：全部拆成一筆一筆的顏料
(() => {
  const { hex, grad, jitter, mix, mix3, smooth, noise, clamp, stroke: S } = P;
  const st = a => a.map(([p, h]) => [p, hex(h)]);
  P.EYE = 1.7; P.FOCAL = 1.8;
  // 天空依仰角、地面依俯角取色
  P.SKY = st([[0, '#f8e0ac'], [.07, '#f1cda2'], [.19, '#accfcd'], [.4, '#5b9fcb'], [.75, '#2a62a6']]);
  P.LAND = st([[0, '#d3c283'], [.03, '#c4ab52'], [.12, '#9c9a3e'], [.4, '#5d7430'], [1, '#2f4a22']]);
  P.HIGH = st([[0, '#ffeccb'], [.07, '#ffd3a6'], [.2, '#b6c9dd'], [.42, '#5b92cf'], [.75, '#28549d']]);
  P.DECK = st([[0, '#ffe9cd'], [.08, '#f6dcd0'], [.25, '#dccfe2'], [.5, '#b9bfe0'], [1, '#97a5d2']]);

  P.buildSky = (aspect, stops, seed) => {
    const r = P.rng(seed), out = [], hw = aspect / P.FOCAL * 1.2, top = 1.3, D = 900;
    const n = Math.round(hw * 2 * top * 950);
    for (let i = 0; i < n; i++) {
      const e = Math.pow(r(), 1.15) * top - .01, x = (r() * 2 - 1) * hw;
      const c = grad(stops, e + (noise(x * 5 + 9, e * 14) - .5) * .13);
      const ang = Math.sin(x * 3.1 + e * 5) * .42 + Math.sin(e * 9 - x * 1.7) * .25 + (r() - .5) * .3;
      const k = mix(.55, 1.15, clamp(e * 2)) * (i > n * .75 ? .6 : 1);
      out.push(S(x * D, e * D + P.EYE, D, 0, 0, 62 * k * (.7 + r() * .6), 13 * k * (.7 + r() * .6), ang * clamp(e * 5, .15, 1), r() * 4 | 0, 0, r(), jitter(c, r, .075)));
    }
    return out;
  };

  // 太陽：光暈、長短相間的光芒、漩渦狀的圓面，每一筆都記成極座標，轉動時整顆一起轉
  P.Sun = class {
    constructor(aspect) {
      const r = P.rng(88), tall = aspect < .9, D = 890, R = (tall ? .075 : .115) / P.FOCAL * D, list = this.list = [];
      this.clouds = tall ? 650 : 250; // 雲從這個位置開始飄，一打開網頁時左上角才不會被遮住
      this.x = (tall ? .17 - aspect : .28 - aspect) / P.FOCAL * D; this.y = (tall ? .92 : .82) / P.FOCAL * D + P.EYE; this.z = D;
      const add = (rad, a, L, W, turn, c, clear = 0) => list.push({ rad: rad * R, a, L: L * R, W: W * R, turn, tex: r() * 4 | 0, clear, seed: r(), c: jitter(c, r, .05) });
      for (let i = 0; i < 150; i++) { const q = Math.sqrt(r()); add(q * 2.3, r() * 6.283, .5, .17, 1.57, hex(q < .6 ? '#ffe9a0' : '#fbe0b0'), .6 + q * .3); }
      for (let i = 0; i < 16; i++) { // 光芒：根粗尾細，微微彎向同一邊
        const long = i % 2 === 0, end = long ? 2.15 : 1.65, n = long ? 9 : 6;
        for (let k = 0; k < n; k++) for (const s of [-1, 0, 1]) {
          const t = k / (n - 1), rad = 1.08 + (end - 1.08) * t, w = .15 * (1 - t * .85);
          add(rad, i / 16 * 6.283 + t * .16 + s * w * .75 / rad, .19, .06 * (1.25 - t * .7), .2, hex(s < 0 ? '#ffe37a' : s ? '#e8821e' : long ? '#ffb52e' : '#f79a26'));
        }
      }
      for (let i = 0; i < 260; i++) { const q = Math.sqrt(1 - i / 260) * .97, a = i * 2.39996, arm = Math.sin(a * 2 - q * 8); add(q, a, .16 + q * .07, .06, 1.25, hex(q > .86 ? '#f0951f' : arm > .3 ? '#fff2ad' : arm > -.35 ? '#ffd23f' : '#f7ac2a')); }
    }
    get count() { return this.list.length; }
    write(buf, turn) {
      let at = 0;
      for (const s of this.list) { const a = s.a + turn; buf.set([this.x, this.y, this.z, Math.cos(a) * s.rad, Math.sin(a) * s.rad, s.L, s.W, a + s.turn, s.tex, s.clear, s.seed, ...s.c], at); at += P.STRIDE; }
    }
  };

  // 遠山：平頂雪峰，旁邊帶一座小尖峰，山腳融進地平線的霧氣
  P.buildMountain = aspect => {
    const r = P.rng(63), out = [], D = 880, hw = aspect / P.FOCAL;
    const W = Math.min(.66, hw * 1.05), H = Math.min(.185, .1 + hw * .13), cx = -.3 * hw;
    const top = u => {
      const k = 1.25 * Math.pow(Math.max(0, 1 - Math.abs(u)), 1.55), dome = k < .78 ? k : .78 + (k - .78) * .42;
      return dome + .15 * Math.exp(-(((u - .4) / .06) ** 2)) + (noise(u * 16 + 50, 4) - .5) * .07 * smooth(0, .3, k);
    };
    const paint = (n, size) => {
      for (let i = 0; i < n; i++) {
        const u = r() * 2 - 1, h = top(u), y = Math.sqrt(r()) * h; // 越高越密，讓山頂細節多一點
        if (y > h - .02 * size) continue;
        const slope = Math.atan2((top(u + .03) - top(u - .03)) * H, .06 * W);
        const ridge = noise(u * 19 + y * 3 * Math.sign(u) + 8, y * 2.2 + 5) - .5; // 往山腳散開的稜線
        const light = clamp(.5 - u * .75 + ridge * 1.5 + (r() - .5) * .2);
        let c = mix3(hex('#5f6f9f'), hex('#b3a3b4'), light);
        c = mix3(hex('#e6c9ab'), c, smooth(-.05, .5, y));
        const snow = smooth(-.035, .035, y - (.66 + (noise(u * 26 + 3, 9) - .5) * .34));
        c = mix3(c, mix3(hex('#a9bbdc'), hex('#fff8ea'), smooth(.25, .6, light)), snow);
        const L = .021 * size * (.6 + r() * .7), edge = h - y < .1;
        out.push(S((cx + u * W) * D, y * H * D + P.EYE, D, 0, 0, L * D, L * .27 * D,
          slope * (edge ? 1 : .85) + (edge ? 0 : (u < 0 ? .12 : -.12) + (r() - .5) * .5), r() * 4 | 0, 0, r(), jitter(c, r, .045)));
      }
    };
    paint(900, 1.5); paint(2600, .75);
    return out;
  };

  // 一團雲：先鋪暗面再疊亮面
  const puff = (out, r, o) => {
    const list = [];
    for (const b of o.balls) {
      const n = Math.round(o.density * (.5 + b.r / o.w * 4));
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * .95, dx = Math.cos(a) * q, dy = Math.sin(a) * q;
        const ox = b.x + dx * b.r, oy = Math.max(b.y + dy * b.r * .82, (r() - .3) * o.h * .1);
        const light = clamp(.42 - dx * .3 + dy * .42 + (oy / o.h - .4) * .5 + (r() - .5) * .22);
        const c = light < .5 ? mix3(o.dark, o.mid, light * 2) : mix3(o.mid, o.light, light * 2 - 1);
        const flat = smooth(.25, 0, oy / o.h);
        const ang = mix(a + 1.57, 0, flat) + (r() - .5) * .5;
        const s = b.r * (.36 + r() * .22) * (light > .7 ? .72 : 1);
        list.push([light + r() * .25, S(o.x, o.y, o.z, ox, oy, s, s * .36, ang, r() * 4 | 0, o.range, r(), jitter(c, r, .035))]);
      }
    }
    list.sort((a, b) => a[0] - b[0]).forEach(l => out.push(l[1]));
  };
  const balls = (r, w, h) => {
    const n = 5 + (r() * 4 | 0), a = [];
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n * 2 - 1 + (r() - .5) * .15, env = 1 - u * u * .75;
      a.push({ x: u * w * .8, y: h * .34 * env * (.5 + r()), r: h * (.3 + .32 * env * (.6 + r() * .6)) });
    }
    return a;
  };

  P.buildClouds = aspect => {
    const r = P.rng(31), out = [], n = Math.round(3.5 + 3 * aspect), k = Math.min(1, .55 + aspect * .35);
    const clouds = [];
    for (let i = 0; i < n; i++) {
      const e = [.3, .13, .44, .2, .09, .36, .16][i % 7] + (r() - .5) * .03, z = mix(420, 760, 1 - e * 1.6);
      const w = (.09 + e * .36) * (.75 + r() * .5) * k * z;
      clouds.push({ e, z, w, h: w * (.42 + r() * .16), u: ((i * .618 + .2) % 1) * 2 - 1 });
    }
    clouds.sort((a, b) => b.z - a.z).forEach(c => {
      const range = aspect / P.FOCAL * c.z + c.w * 1.4, far = smooth(.25, .06, c.e);
      puff(out, r, {
        ...c, x: c.u * range, y: c.e * c.z + P.EYE, range, density: 62, balls: balls(r, c.w, c.h),
        dark: mix3(hex('#8396bd'), hex('#d9b9a4'), far), mid: mix3(hex('#dcdde2'), hex('#f2d8b8'), far), light: hex('#fffaec')
      });
    });
    return out;
  };

  P.buildDeck = aspect => {
    const r = P.rng(77), out = [], items = [];
    for (let i = 0; i < 120; i++) items.push({ z: 7 * Math.exp(i / 119 * Math.log(60)), });
    items.reverse().forEach(({ z }) => {
      const w = z * (.2 + r() * .16) + 1.2, h = w * .5, range = aspect / P.FOCAL * z * 1.1 + w * 1.4, far = smooth(20, 260, z);
      puff(out, r, {
        x: (r() * 2 - 1) * range, y: -3.4 - h * .3 - r(), z, w, h, range, density: 26, balls: balls(r, w, h),
        dark: mix3(hex('#8f9bcb'), hex('#e3c3bf'), far), mid: mix3(hex('#d5cfe4'), hex('#fbdcc0'), far), light: mix3(hex('#fff6e6'), hex('#fff0d2'), far)
      });
    });
    return out;
  };

  // 選單天空裡的浮雲：遠近不同，流星會從雲縫間穿過
  P.buildDrift = aspect => {
    const r = P.rng(58), out = [], cuts = [], n = Math.round(4 + 2.4 * aspect);
    for (let i = 0; i < n; i++) {
      const z = 56 * Math.pow(18 / 56, i / (n - 1)), w = z * (.12 + r() * .06) * Math.min(1, .62 + aspect * .25), h = w * .5, range = aspect / P.FOCAL * z + w * 1.4, e = [.5, .16, .72, .3, .6, .06, .4, .8][i % 8] - .02;
      cuts.push({ z, from: out.length });
      puff(out, r, { x: (((i * .618 + .15) % 1) * 2 - 1) * range, y: e * z, z, w, h, range, density: 40, balls: balls(r, w, h), dark: hex('#93a6d3'), mid: hex('#e2dbe6'), light: hex('#fff8ea') });
    }
    return { out, cuts };
  };

  // 傘狀的金合歡
  const acacia = (out, r, x, z, h) => {
    const bark = hex('#4a3524'), haze = smooth(30, 260, z), hz = hex('#b9ac7c');
    const add = (ox, oy, len, wid, ang, c) => out.push(S(x, 0, z, ox * h, oy * h, len * h, wid * h, ang, r() * 4 | 0, 0, r(), mix3(jitter(c, r, .1), hz, haze * .75)));
    const limb = (x0, y0, x1, y1, w) => {
      const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
      for (let i = 0; i < 4; i++) add(mix(x0, x1, (i + .5) / 4), mix(y0, y1, (i + .5) / 4), L * .2, w * (1 - i * .12), a, i % 2 ? bark : hex('#6d4c30'));
    };
    const lean = (r() - .5) * .16;
    limb(0, 0, lean, .45, .035);
    [-.38, -.18, .14, .36].forEach(b => limb(lean, .42, lean + b, .74 + r() * .06, .016));
    const leaves = [];
    for (let i = 0; i < 170; i++) {
      const u = (r() + r() - 1) * .72, lay = r() < .3 ? -.09 : 0, t = r();
      const y = .8 + lay + t * .17 * (1 - u * u * 1.5);
      const c = mix3(hex('#2f4420'), hex(r() < .25 ? '#c2ae4a' : '#86903a'), clamp(t * .9 - u * .25 + lay * 3));
      leaves.push([t, u, y, c]);
    }
    leaves.sort((a, b) => a[0] - b[0]).forEach(([, u, y, c]) => add(lean + u, y, .055 + r() * .03, .02 + r() * .01, (r() - .5) * .5, c));
  };

  P.buildLand = aspect => {
    const r = P.rng(5), out = [], hw = aspect / P.FOCAL * 1.12;
    const patch = (x, z) => noise(x * .11 + 40, z * .05 + 3) * .6 + noise(x * .31, z * .13) * .4;
    const colour = (x, z) => {
      const p = patch(x, z);
      let c = grad(P.LAND, P.EYE / z * (.75 + p * .5));
      c = mix3(c, hex('#d9b146'), smooth(.48, .7, p) * .75 * smooth(2.5, 8, z));
      return mix3(c, hex('#3f6032'), smooth(.46, .22, p) * .7 * smooth(200, 20, z));
    };
    // 底層：橫向大筆
    const screen = Math.round(1500 + 1700 * aspect);
    for (let i = 0; i < screen; i++) {
      const z = P.EYE / mix(.0035, .62, Math.pow(r(), 1.25)), x = (r() * 2 - 1) * (hw * z + .6);
      const L = .075 * z * (.6 + r() * .8);
      out.push(S(x, 0, z, 0, 0, L, Math.min(L * .24, .02 * z), (r() - .5) * .25, r() * 4 | 0, 0, r(), jitter(colour(x, z), r, .13)));
    }
    // 降落時從後方高處看得到的兩側草地
    for (let i = 0; i < 2600 + 2200 * aspect; i++) {
      const z = -30 + 110 * Math.pow(r(), 1.3), wide = hw * 1.15 * (z + 44) + 3, x = (r() * 2 - 1) * wide;
      const up = i % 3 === 0, L = up ? .35 + r() * .35 : 1.1 + r() * 1.3, zc = Math.max(5, z * .5 + 8);
      if (z > 0 && Math.abs(x) < hw * z + L * 1.1) continue; // 不可伸進首頁畫面
      out.push(S(x, up ? .2 : 0, z, 0, 0, L, L * .24, up ? 1.57 + (r() - .5) * .7 : (r() - .5) * .3, r() * 4 | 0, 0, r(), jitter(colour(x, zc), r, .14)));
    }
    // 草葉：直向短筆，近處長、遠處小
    const blades = Math.round(4200 + 4600 * aspect);
    for (let i = 0; i < blades; i++) {
      const z = i % 3 ? P.EYE / mix(.011, .66, Math.pow(r(), 1.1)) : 2.4 * Math.exp(r() * 4.1), x = (r() * 2 - 1) * (hw * z + .5);
      const L = (.06 + .05 * r()) * Math.pow(z, .46) * (.55 + patch(x, z) * .95), t = r();
      let c = mix3(colour(x, z), hex(t < .5 ? '#e6cb68' : '#a9b455'), r() * r() * .75);
      if (t > .86) c = mix3(c, hex('#24401f'), .5);
      out.push(S(x, L * .75, z, 0, 0, L, L * (.13 + r() * .08), 1.57 + (r() - .5) * .75, r() * 4 | 0, .05 + r() * .06, r(), jitter(c, r, .12)));
    }
    // 野花：成簇的小點
    for (let i = 0; i < 26; i++) {
      const z = P.EYE / mix(.07, .5, r()), x = (r() * 2 - 1) * hw * z, c = hex(['#d8472b', '#f6efdc', '#f0b429', '#c9563c'][i % 4]);
      for (let j = 0; j < 9; j++) {
        const zz = z * (1 + (r() - .5) * .16), s = .011 * Math.pow(zz, .75) * (.7 + r() * .6);
        out.push(S(x + (r() - .5) * z * .2, .16 + r() * .16, zz, 0, 0, s * 1.3, s, r() * 3, r() * 4 | 0, .05, r(), jitter(c, r, .12)));
      }
    }
    // 地平線上朦朧的灌木
    for (let i = 0; i < 90 * aspect; i++) {
      const z = 330 + r() * 120, u = r() * 2 - 1;
      if (noise(u * 7 + 20, 2) < .45) continue;
      out.push(S(u * hw * z, 1 + r() * 1.6, z, 0, 0, 3 + r() * 4, 1 + r(), 0, r() * 4 | 0, 0, r(), jitter(hex('#a3a07c'), r, .08)));
    }
    [[.62, 34, 6.2], [-.78, 62, 7], [-.36, 130, 7.5], [.3, 170, 8], [.9, 95, 7], [-.08, 260, 8], [-1.2, 40, 6]]
      .forEach(([u, z, h]) => acacia(out, r, u * hw * z, z, h));
    return out.sort((a, b) => b[2] - a[2]);
  };

  // 轉場：像有人用白色顏料把畫布蓋掉
  P.buildWipe = aspect => {
    const r = P.rng(12), out = [];
    for (let i = 0; i < 520; i++) {
      const x = (r() * 2 - 1) * aspect * 1.05, y = (r() * 2 - 1) * 1.05, d = Math.hypot(x / Math.max(aspect, 1), y) / 1.45;
      const c = mix3(hex('#fff6e2'), hex(r() < .5 ? '#cfdcec' : '#f8dfc0'), r() * .8);
      out.push(S(x / aspect, y, 0, 0, 0, .3 + r() * .22, .075 + r() * .06, Math.atan2(y, x) + (r() - .5) * .4, r() * 4 | 0, clamp(d * .6 + r() * .22, 0, .8), r(), jitter(c, r, .03)));
    }
    return out;
  };
})();
