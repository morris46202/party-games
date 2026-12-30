// 共用工具：亂數、顏色、筆觸資料、筆刷材質
window.P = {};
(() => {
  P.rng = seed => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  P.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  P.mix = (a, b, t) => a + (b - a) * t;
  P.smooth = (a, b, x) => { const t = P.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  P.hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  P.mix3 = (a, b, t) => [P.mix(a[0], b[0], t), P.mix(a[1], b[1], t), P.mix(a[2], b[2], t)];
  P.grad = (stops, x) => {
    for (let i = 1; i < stops.length; i++) {
      if (x <= stops[i][0]) return P.mix3(stops[i - 1][1], stops[i][1], P.clamp((x - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])));
    }
    return stops[stops.length - 1][1];
  };
  // 顏料調色：整體明暗與冷暖各抖動一點
  P.jitter = (c, r, amt) => {
    const l = 1 + (r() - .5) * amt * 2, w = (r() - .5) * amt * .6;
    return [c[0] * l + w, c[1] * l, c[2] * l - w];
  };
  P.noise = (() => {
    const r = P.rng(7), g = Array.from({ length: 4096 }, r);
    const at = (x, y) => g[((x & 63) + (y & 63) * 64)];
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), u = P.smooth(0, 1, x - xi), v = P.smooth(0, 1, y - yi);
      return P.mix(P.mix(at(xi, yi), at(xi + 1, yi), u), P.mix(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
    };
  })();

  // 每一筆 13 個數字：世界座標 xyz｜平面偏移 xy｜半長、半寬｜角度、筆刷編號、雜項、種子｜rgb
  P.STRIDE = 14;
  P.stroke = (x, y, z, ox, oy, len, wid, ang, tex, misc, seed, c) =>
    [x, y, z, ox, oy, len, wid, ang, tex, misc, seed, c[0], c[1], c[2]];
  P.pack = list => {
    const a = new Float32Array(list.length * P.STRIDE);
    list.forEach((s, i) => a.set(s, i * P.STRIDE));
    return a;
  };

  // 筆刷材質：4 種筆毛，R＝筆毛凹凸，A＝顏料覆蓋
  P.brushTexture = () => {
    const W = 256, H = 64, N = 4, d = new Uint8Array(W * H * N * 4);
    for (let k = 0; k < N; k++) {
      for (let y = 0; y < H; y++) {
        const v = y / (H - 1), n = (f, o) => P.noise(y * f + k * 17 + o, k * 5 + o);
        const start = .04 + n(.45, 3) * .09, end = .97 - n(.5, 9) * (.12 + k * .05);
        const edge = P.smooth(.06, .16, v + (n(.3, 1) - .5) * .02) * P.smooth(.06, .16, 1 - v);
        const bristle = n(.62, 20) * .65 + n(.23, 31) * .35;
        for (let x = 0; x < W; x++) {
          const u = x / (W - 1), i = ((k * H + y) * W + x) * 4;
          let a = edge * P.smooth(start, start + .035, u) * (1 - P.smooth(end - .05, end, u));
          const dry = P.smooth(.45, 1, u) * (.35 + k * .15);
          a *= 1 - dry * P.smooth(.45, .65, P.noise(y * .7 + k * 9, u * 7 + k * 3));
          const wob = P.noise(u * 9 + k * 3, y * .4) - .5;
          d[i] = d[i + 1] = d[i + 2] = P.clamp(bristle + wob * .35 + (1 - u) * .12) * 255;
          d[i + 3] = P.clamp(a) * 255;
        }
      }
    }
    return { data: d, w: W, h: H * N };
  };
})();
