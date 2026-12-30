// 草原動物：先用曲線畫出各部位，再取樣成筆觸，走路時由關節帶動
(() => {
  const { hex, mix, mix3, clamp, jitter, smooth } = P, TAU = Math.PI * 2;

  // 以公尺為單位、y 朝上、面向右的繪圖工具
  const blob = (g, pts, col) => {
    const n = pts.length, at = i => pts[(i + n) % n];
    g.beginPath(); g.moveTo(...at(0));
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
    g.closePath(); if (col) { g.fillStyle = col; g.fill(); }
  };
  const tube = (g, pts, col) => { // pts: [x, y, 寬]
    g.fillStyle = col;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], n = 24;
      for (let k = 0; k <= n; k++) { g.beginPath(); g.arc(mix(a[0], b[0], k / n), mix(a[1], b[1], k / n), mix(a[2], b[2], k / n) / 2, 0, TAU); g.fill(); }
    }
  };
  const oval = (g, x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
  // 只畫在已經有顏色的地方：上亮下暗
  const shade = (g, y0, y1, k = 1) => {
    g.globalCompositeOperation = 'source-atop';
    const l = g.createLinearGradient(0, y1, 0, y0);
    l.addColorStop(0, `rgba(255,226,160,${.42 * k})`); l.addColorStop(.4, 'rgba(255,226,160,0)');
    l.addColorStop(.55, 'rgba(40,34,70,0)'); l.addColorStop(1, `rgba(40,34,70,${.5 * k})`);
    g.fillStyle = l; g.fillRect(-9, y0 - 1, 18, y1 - y0 + 2);
    g.globalCompositeOperation = 'source-over';
  };
  const atop = (g, fn) => { g.globalCompositeOperation = 'source-atop'; fn(); g.globalCompositeOperation = 'source-over'; };

  const legs = (o) => (o.pair ? [{ x: o.x + o.gap, ph: .5, far: 1, hind: 1 }, { x: o.x, ph: 0, hind: 1 }] : [
    { x: o.back + o.gap, ph: .5, far: 1, hind: 1 }, { x: o.front + o.gap, ph: .75, far: 1 },
    { x: o.back, ph: 0, hind: 1 }, { x: o.front, ph: .25 }
  ]).map(l => ({
    run: o.pair ? l.ph : (l.hind ? 0 : .45) + (l.far ? .12 : 0), pivot: [l.x, o.hip], knee: o.hip * o.kneeAt, phase: l.ph, leg: true, hind: l.hind, dir: Math.PI / 2, order: l.far ? 0 : 3, dark: l.far ? .62 : 1,
    draw(g) {
      const b = l.hind ? -o.bend : o.bend * .3, k = o.hip * o.kneeAt;
      tube(g, [[l.x, o.hip, o.w[0]], [l.x + b * .3, k, o.w[1]], [l.x + b * -.4, .1 * o.w[3], o.w[2]]], o.col);
      if (o.mark) atop(g, () => o.mark(g, l.x));
      tube(g, [[l.x - b * .4, o.w[3] * .35, o.w[3]], [l.x - b * .4 + o.w[3] * .3, o.w[3] * .3, o.w[3] * .8]], o.hoof);
    }
  }));

  // 一對翅膀：畫成向上展開的樣子，拍動時由 write() 上下翻
  const wings = (pivot, draw, dx = .06) => [
    { wing: true, pivot, order: 0, dir: 1.75, dark: .7, draw(g) { g.translate(dx, 0); draw(g); } },
    { wing: true, pivot, order: 5, dir: 1.75, draw }
  ];

  const SPECIES = {
    elephant: {
      h: 3.3, x: [-2.4, 3], z: [15, 24], speed: .95, run: 5.5, stride: 2.6, swing: .3, flex: .35, groups: [[1], [1, .55]], step: 4.4,
      parts: () => [
        ...legs({ back: -1.25, front: .78, gap: .36, hip: 1.45, kneeAt: .48, bend: .08, w: [.68, .5, .46, .46], col: '#857d7c', hoof: '#6a6260' }),
        { pivot: [-1.72, 2.2], tail: true, order: 1, dir: 1.5, draw(g) { tube(g, [[-1.7, 2.3, .1], [-1.92, 1.7, .07], [-1.9, 1.15, .05]], '#6b6361'); tube(g, [[-1.9, 1.15, .1], [-1.92, .95, .06]], '#352e2c'); } },
        { order: 2, dir: 0, draw(g) {
          blob(g, [[-1.78, 1.9], [-1.72, 2.45], [-1.2, 2.86], [-.4, 3.05], [.5, 2.92], [1.15, 2.8], [1.45, 2.2], [1.1, 1.4], [.3, 1.12], [-.6, 1.08], [-1.3, 1.25]], '#948b88'); shade(g, 1.1, 3);
        } },
        { order: 4, dir: 1.3, head: true, pivot: [1.2, 2.5], draw(g) {
          tube(g, [[1.75, 2.35, .56], [2.12, 1.8, .4], [2.26, 1.2, .29], [2.25, .62, .21], [2.4, .42, .17]], '#8d8482');
          blob(g, [[1.0, 2.2], [1.05, 2.8], [1.45, 3.12], [1.9, 3.0], [2.15, 2.55], [2.05, 2.05], [1.6, 1.85]], '#9b918e');
          shade(g, .5, 3.1);
          tube(g, [[1.9, 2.0, .13], [2.25, 1.66, .1], [2.62, 1.66, .05]], '#fbf0d6');
          blob(g, [[1.35, 2.9], [.98, 2.98], [.55, 2.65], [.52, 2.1], [.85, 1.62], [1.15, 1.8], [1.38, 2.25]], '#7a7172');
          blob(g, [[1.28, 2.8], [1.0, 2.86], [.68, 2.6], [.66, 2.15], [.88, 1.8], [1.1, 1.95], [1.26, 2.3]], '#a5938c');
          oval(g, 1.86, 2.56, .055, .05, '#1c1614');
        } }]
    },
    giraffe: {
      h: 5.5, x: [-1.8, 2.8], z: [21, 32], speed: 1.15, run: 8.5, stride: 3, swing: .27, flex: .5, groups: [[1], [1, .8]], step: 2.6,
      parts: () => {
        const spots = (g, x0, x1, y0, y1, s) => atop(g, () => {
          const r = P.rng(3);
          for (let y = y0, j = 0; y < y1; y += s, j++) for (let x = x0 + (j % 2) * s / 2; x < x1; x += s) {
            const cx = x + (r() - .5) * s * .3, cy = y + (r() - .5) * s * .3;
            blob(g, [0, 1, 2, 3, 4, 5].map(k => [cx + Math.cos(k * 1.05) * s * (.32 + r() * .14), cy + Math.sin(k * 1.05) * s * (.32 + r() * .14)]), '#8a4a1e');
          }
        });
        return [
          ...legs({ back: -.85, front: .62, gap: .22, hip: 2.4, kneeAt: .5, bend: .12, w: [.44, .22, .15, .17], col: '#e0b877', hoof: '#4b3220', mark: (g, x) => spots(g, x - .4, x + .4, 1.4, 2.6, .24) }),
          { pivot: [-1.05, 2.9], tail: true, order: 1, dir: 1.5, draw(g) { tube(g, [[-1.05, 2.95, .1], [-1.25, 2.3, .05]], '#c99a58'); tube(g, [[-1.25, 2.3, .09], [-1.27, 1.8, .07]], '#2f2118'); } },
          { order: 2, dir: .2, draw(g) { blob(g, [[-1.12, 2.5], [-1.05, 2.95], [-.5, 3.18], [.2, 3.4], [.75, 3.55], [1.02, 3.1], [.85, 2.45], [.2, 2.12], [-.6, 2.12]], '#e8c385'); spots(g, -1.2, 1.2, 2, 3.7, .33); shade(g, 2.1, 3.5); } },
          { order: 4, dir: 1.15, head: true, pivot: [.75, 3.1], draw(g) {
            tube(g, [[.5, 3.42, .1], [.95, 4.2, .1], [1.3, 5.05, .09]], '#7a4520');
            tube(g, [[.68, 3.05, .8], [1.05, 3.95, .46], [1.42, 4.95, .32]], '#e8c385');
            spots(g, .2, 1.7, 2.8, 5, .25); shade(g, 2.7, 5.2, .7);
            blob(g, [[1.25, 5.0], [1.4, 5.22], [1.65, 5.2], [2.0, 4.96], [2.12, 4.8], [1.98, 4.68], [1.6, 4.78], [1.35, 4.8]], '#dcae6c');
            oval(g, 2.02, 4.8, .11, .09, '#a97d50');
            tube(g, [[1.42, 5.18, .07], [1.38, 5.42, .06]], '#8a5a2c'); oval(g, 1.38, 5.44, .06, .05, '#2f2118');
            oval(g, 1.2, 5.14, .17, .06, '#d6a565', -.3); oval(g, 1.62, 5.06, .035, .035, '#1c1410');
          } }];
      }
    },
    zebra: {
      h: 1.75, x: [-1.2, 1.5], z: [10.5, 15], speed: .95, run: 8, stride: 1.5, swing: .34, flex: .6, graze: -1.15, groups: [[1, .94], [1, .95, .9], [1, .65]], step: 3.3,
      parts: () => {
        const ink = '#241f26', lines = (g, a, w) => atop(g, () => { g.strokeStyle = ink; g.lineWidth = w; a.forEach(p => { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); }); });
        const rings = (g, x) => lines(g, [.18, .28, .38, .48, .58, .68, .78].map(y => [x - .2, y, x, y - .02, x + .2, y]), .042);
        return [
          ...legs({ back: -.58, front: .46, gap: .13, hip: .82, kneeAt: .52, bend: .1, w: [.25, .12, .08, .1], col: '#eee6d6', hoof: ink, mark: rings }),
          { pivot: [-.78, 1.2], tail: true, order: 1, dir: 1.5, draw(g) { tube(g, [[-.76, 1.25, .06], [-.9, .9, .05]], '#d9cfbe'); tube(g, [[-.9, .9, .07], [-.92, .6, .06]], ink); } },
          { order: 2, dir: 1.57, draw(g) {
            blob(g, [[-.8, 1.0], [-.76, 1.25], [-.5, 1.38], [0, 1.31], [.4, 1.36], [.68, 1.3], [.74, 1.0], [.5, .72], [0, .64], [-.45, .7]], '#f4ecdc'); shade(g, .66, 1.38, .7);
            const a = []; for (let i = 0; i < 9; i++) { const x = -.3 + i * .115; a.push([x, 1.45, x - .05, 1, x + .02, .7]); }
            a.push([-.38, 1.45, -.5, 1.05, -.85, .92], [-.52, 1.45, -.62, 1.18, -.9, 1.08], [-.3, 1.2, -.42, .9, -.85, .78], [-.66, 1.45, -.72, 1.3, -.9, 1.24]);
            lines(g, a, .046);
          } },
          { order: 4, dir: .55, head: true, pivot: [.55, 1.18], draw(g) {
            tube(g, [[.42, 1.36, .12], [.66, 1.58, .13], [.86, 1.75, .1]], ink);
            tube(g, [[.52, 1.12, .46], [.76, 1.42, .3], [.92, 1.6, .25]], '#f4ecdc');
            lines(g, [[.3, 1.35, .55, 1.15, .75, .95], [.42, 1.45, .62, 1.25, .84, 1.08], [.52, 1.55, .72, 1.36, .92, 1.2], [.62, 1.65, .8, 1.46, 1, 1.32], [.72, 1.74, .88, 1.56, 1.06, 1.44]], .045);
            blob(g, [[.82, 1.7], [.98, 1.74], [1.16, 1.6], [1.36, 1.38], [1.36, 1.26], [1.24, 1.24], [1.0, 1.36], [.84, 1.5]], '#f0e6d4');
            lines(g, [[.92, 1.8, 1.0, 1.6, .98, 1.35], [1.02, 1.8, 1.1, 1.58, 1.08, 1.3]], .03);
            oval(g, 1.32, 1.31, .09, .07, ink); oval(g, .88, 1.82, .04, .1, '#d9cfbe', .2); oval(g, 1.07, 1.58, .024, .024, '#0c0a0c');
          } }];
      }
    },
    gazelle: {
      h: 1.5, x: [-.8, 1.1], z: [9.5, 14], speed: 1.05, run: 9.5, stride: 1.15, swing: .42, flex: .75, graze: -1.35, groups: [[1, .95, .9], [1, .9, .95, .7], [1]], step: 3.6,
      parts: () => [
        ...legs({ back: -.42, front: .3, gap: .09, hip: .62, kneeAt: .53, bend: .1, w: [.17, .07, .045, .06], col: '#c98a4b', hoof: '#33241c' }),
        { pivot: [-.55, .9], tail: true, order: 1, dir: 1.4, draw(g) { tube(g, [[-.54, .92, .05], [-.63, .72, .05]], '#33241c'); } },
        { order: 2, dir: 0, draw(g) {
          blob(g, [[-.58, .78], [-.54, .95], [-.3, 1.0], [.1, .96], [.4, 1.0], [.5, .82], [.36, .6], [0, .53], [-.36, .58]], '#d0904f'); shade(g, .55, 1, .6);
          atop(g, () => { tube(g, [[-.5, .52, .14], [.4, .52, .16]], '#fbf0dc'); tube(g, [[-.34, .68, .07], [.42, .69, .09]], '#38261e'); tube(g, [[-.6, .8, .1], [-.54, .66, .1]], '#fbf0dc'); });
        } },
        { order: 4, dir: 1.0, head: true, pivot: [.36, .88], draw(g) {
          tube(g, [[.36, .85, .26], [.5, 1.08, .14], [.56, 1.2, .13]], '#cb8b4b'); shade(g, .8, 1.3, .6);
          blob(g, [[.48, 1.24], [.58, 1.3], [.7, 1.24], [.84, 1.12], [.82, 1.06], [.68, 1.07], [.52, 1.14]], '#d79a58');
          tube(g, [[.66, 1.17, .035], [.8, 1.09, .03]], '#fbf0dc'); oval(g, .83, 1.1, .03, .03, '#2b1d17');
          tube(g, [[.57, 1.28, .05], [.52, 1.42, .04], [.55, 1.54, .025]], '#3c2c24'); oval(g, .47, 1.29, .1, .035, '#b87a40', 2.7); oval(g, .65, 1.22, .02, .02, '#120c0a');
        } }]
    },
    lion: {
      h: 1.5, x: [-1.3, 1.5], z: [9.5, 13], speed: .8, run: 7.5, stride: 1.35, swing: .36, flex: .5, groups: [[1]], step: 3.7,
      parts: () => [
        ...legs({ back: -.72, front: .5, gap: .14, hip: .68, kneeAt: .48, bend: .12, w: [.29, .17, .13, .17], col: '#c98f48', hoof: '#b67e3f' }),
        { pivot: [-.88, .98], tail: true, order: 1, dir: 1.2, draw(g) { tube(g, [[-.86, 1.0, .09], [-1.1, .75, .06], [-1.14, .45, .05]], '#c08542'); tube(g, [[-1.14, .45, .11], [-1.18, .3, .07]], '#3b2417'); } },
        { order: 2, dir: 0, draw(g) { blob(g, [[-.94, .82], [-.88, 1.04], [-.5, 1.1], [0, 1.04], [.5, 1.16], [.75, 1.0], [.66, .66], [.2, .53], [-.35, .55], [-.75, .62]], '#d39a50'); shade(g, .55, 1.15, .9); } },
        { order: 4, dir: 1.9, head: true, pivot: [.6, 1.0], draw(g) {
          blob(g, [[.32, 1.0], [.4, 1.32], [.7, 1.48], [.98, 1.4], [1.1, 1.12], [1.0, .78], [.78, .52], [.5, .62]], '#5e3318');
          blob(g, [[.46, 1.02], [.54, 1.28], [.76, 1.4], [.98, 1.3], [1.04, 1.05], [.88, .76], [.64, .74]], '#8d5222');
          shade(g, .5, 1.5, .7);
          blob(g, [[.8, 1.24], [.96, 1.32], [1.1, 1.22], [1.28, 1.08], [1.27, .97], [1.08, .92], [.86, .98]], '#dba55a');
          oval(g, 1.2, .97, .08, .05, '#f0d8ab'); oval(g, 1.28, 1.07, .035, .03, '#2b1a14'); oval(g, .78, 1.34, .065, .06, '#c78c46'); oval(g, 1.08, 1.17, .025, .02, '#1a100c');
        } }]
    },

    // ---- 鳥類。fly：受驚會飛走；sky：一直在天上飛 ----
    ostrich: {
      h: 2.45, x: [-1.1, 1], z: [12, 18], speed: 1.25, run: 11, stride: 1.7, swing: .4, flex: .8, graze: -2.5, groups: [[1], [1, .95], [1, .9, .95]], step: 4,
      parts: () => [
        ...legs({ pair: 1, x: -.08, gap: .1, hip: 1.12, kneeAt: .52, bend: .2, w: [.27, .1, .07, .09], col: '#d3a08c', hoof: '#8d6a5c' }),
        { pivot: [-.6, 1.35], tail: true, order: 1, dir: 2.6, draw(g) { blob(g, [[-.55, 1.2], [-.6, 1.5], [-.85, 1.62], [-1.02, 1.42], [-.95, 1.18], [-.75, 1.1]], '#f3ead9'); } },
        { order: 2, dir: 2.9, draw(g) {
          blob(g, [[-.74, 1.28], [-.6, 1.52], [-.2, 1.66], [.22, 1.56], [.42, 1.3], [.25, 1.04], [-.2, .94], [-.6, 1.04]], '#2d282d'); shade(g, .95, 1.7, .9);
          blob(g, [[-.62, 1.06], [-.4, 1.2], [-.1, 1.14], [-.2, 1.0], [-.45, .95]], '#f3ead9');
        } },
        { order: 4, dir: 1.45, head: true, pivot: [.32, 1.36], draw(g) {
          tube(g, [[.28, 1.36, .2], [.46, 1.7, .1], [.48, 2.05, .085], [.52, 2.26, .09]], '#dba593');
          oval(g, .3, 1.42, .12, .07, '#f3ead9', .8); oval(g, .56, 2.3, .115, .08, '#cf9a88');
          tube(g, [[.64, 2.29, .06], [.78, 2.26, .035]], '#b98a55'); oval(g, .58, 2.33, .028, .028, '#16100f');
        } }]
    },
    crane: {
      h: 1.8, tall: 1.3, x: [-.7, .75], z: [8.5, 12], speed: .7, run: 5.5, stride: .8, swing: .38, flex: .9, graze: -2.2, fly: 1, flap: 2.6, groups: [[1, .95], [1, .95, .9, 1]], step: 4,
      parts: () => [
        ...wings([0, .72], g => {
          blob(g, [[.2, .7], [.2, 1.05], [.06, 1.4], [-.16, 1.72], [-.3, 1.62], [-.36, 1.3], [-.36, .95], [-.3, .7]], '#f5efe0');
          atop(g, () => { blob(g, [[.12, 1.3], [-.16, 1.8], [-.4, 1.7], [-.4, 1.2], [-.22, 1.24]], '#2b2831'); blob(g, [[-.24, .66], [-.24, 1.16], [-.42, 1.2], [-.42, .66]], '#9a4f26'); });
        }),
        ...legs({ pair: 1, x: -.02, gap: .05, hip: .56, kneeAt: .52, bend: .1, w: [.09, .04, .032, .04], col: '#3a363c', hoof: '#2a262b' }),
        { order: 2, dir: 2.8, draw(g) {
          blob(g, [[-.5, .46], [-.34, .7], [-.05, .82], [.2, .78], [.29, .66], [.12, .5], [-.2, .46]], '#8d97a8'); shade(g, .45, .83, .8);
          blob(g, [[-.3, .54], [-.22, .7], [.04, .72], [.02, .58]], '#f5efe0'); blob(g, [[-.6, .4], [-.42, .62], [-.24, .62], [-.3, .48]], '#7d3f20');
        } },
        { order: 4, dir: 1.4, head: true, pivot: [.2, .72], draw(g) {
          g.strokeStyle = '#e8b53a'; g.lineWidth = .022; for (let i = 0; i < 9; i++) { const a = 1.1 + i * .19; g.beginPath(); g.moveTo(.36, 1.14); g.lineTo(.36 + Math.cos(a) * .17, 1.14 + Math.sin(a) * .17); g.stroke(); }
          tube(g, [[.18, .72, .15], [.33, .9, .08], [.36, 1.08, .065]], '#b3bcc9'); oval(g, .39, 1.13, .075, .055, '#231f26');
          oval(g, .37, 1.12, .035, .03, '#fbf6ea'); oval(g, .38, 1.065, .025, .035, '#c93a2a'); tube(g, [[.45, 1.13, .035], [.56, 1.1, .02]], '#4a464c');
        } }]
    },
    egret: {
      h: 1.35, x: [-.75, .65], z: [22, 32], el: [.2, .34], speed: 3.6, run: 5, sky: 1, flap: 1.7, vee: 1, groups: [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1]], step: 7,
      parts: () => [
        ...wings([.05, .6], g => blob(g, [[.2, .58], [.2, .85], [.05, 1.12], [-.14, 1.3], [-.26, 1.14], [-.26, .85], [-.22, .58]], '#fbf7ea')),
        { order: 2, dir: 0, draw(g) {
          tube(g, [[-.25, .54, .05], [-.68, .5, .035]], '#4a4038'); blob(g, [[-.36, .54], [-.15, .64], [.15, .66], [.3, .58], [.1, .48], [-.15, .48]], '#f4efe4'); shade(g, .46, .68, .5);
          tube(g, [[.22, .58, .12], [.34, .54, .09], [.4, .64, .08]], '#fbf7ea'); tube(g, [[.46, .64, .045], [.62, .61, .025]], '#e6a72f');
        } }]
    },
    eagle: {
      h: 2.1, x: [-.85, .8], z: [21, 30], el: [.3, .44], speed: 2.6, run: 5, sky: 1, flap: 1.1, glide: 1, groups: [[1], [1, .9]], step: 6.5,
      parts: () => [
        ...wings([.05, .8], g => {
          blob(g, [[.34, .78], [.38, 1.2], [.24, 1.6], [.06, 1.72], [-.3, 1.55], [-.4, 1.15], [-.34, .78]], '#5b3c26');
          tube(g, [[.18, 1.55, .13], [.12, 2.02, .05]], '#33231a'); tube(g, [[.05, 1.55, .13], [-.06, 2.02, .05]], '#33231a'); tube(g, [[-.08, 1.5, .13], [-.24, 1.92, .05]], '#33231a'); tube(g, [[-.2, 1.45, .13], [-.4, 1.76, .05]], '#33231a');
          atop(g, () => tube(g, [[-.3, .8, .16], [-.28, 1.45, .14]], '#a97d4c'));
        }, .1),
        { order: 2, dir: 0, draw(g) {
          blob(g, [[-.4, .8], [-.78, .88], [-.82, .72], [-.42, .68]], '#3a281d'); blob(g, [[-.48, .74], [-.2, .9], [.2, .92], [.42, .82], [.2, .66], [-.2, .64]], '#6d4a2e'); shade(g, .62, .94, .8);
          oval(g, .5, .87, .16, .11, '#efe3c8'); tube(g, [[.64, .87, .08], [.73, .81, .04]], '#e0a030'); oval(g, .55, .9, .025, .025, '#1a1210');
        } }]
    },
    roller: { // 紫胸佛法僧
      h: .95, x: [-.7, .5], z: [10, 15], el: [.09, .19], speed: 3, run: 6, sky: 1, flap: 3.4, groups: [[1], [1, .95]], step: 6.5,
      parts: () => [
        ...wings([.02, .42], g => {
          blob(g, [[.17, .4], [.17, .6], [.03, .84], [-.1, .92], [-.18, .78], [-.18, .4]], '#2fa9c9');
          atop(g, () => { blob(g, [[.1, .7], [-.1, 1], [-.24, .9], [-.24, .62]], '#23479f'); blob(g, [[.2, .36], [.16, .54], [-.2, .54], [-.2, .36]], '#a8673a'); });
        }, .04),
        { order: 2, dir: 0, draw(g) {
          tube(g, [[-.2, .4, .1], [-.42, .38, .07], [-.66, .36, .025]], '#2a6fb0'); blob(g, [[-.26, .4], [-.08, .49], [.14, .5], [.26, .42], [.12, .31], [-.1, .31]], '#45b9c4');
          atop(g, () => oval(g, .15, .37, .12, .1, '#b07cc0')); oval(g, .27, .47, .1, .085, '#7fae7a'); oval(g, .28, .43, .06, .04, '#d9a5c8'); tube(g, [[.35, .47, .045], [.45, .45, .02]], '#2a2428'); oval(g, .3, .49, .018, .018, '#120e10');
        } }]
    }
  };

  function sample(sp, part, r) {
    const RES = sp.res || 230, STEP = part.step || sp.step, S = RES / sp.h, W = Math.ceil((sp.x[1] - sp.x[0]) * S), H = RES + 12;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.setTransform(S, 0, 0, -S, -sp.x[0] * S, H - 6);
    g.lineCap = 'round'; part.draw(g);
    const d = g.getImageData(0, 0, W, H).data;
    const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : d[((y | 0) * W + (x | 0)) * 4 + 3];
    const out = [], far = hex('#4c4a5c');
    const pass = (step, len, wid, jit) => {
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
        const px = x + r() * step, py = y + r() * step;
        if (A(px, py) < 140) continue;
        // 靠近輪廓時順著邊緣走筆，讓剪影乾淨
        let gx = 0, gy = 0; const q = step * 1.5;
        for (let k = 0; k < 8; k++) { const a = k * TAU / 8, v = A(px + Math.cos(a) * q, py + Math.sin(a) * q); gx += Math.cos(a) * v; gy += Math.sin(a) * v; }
        let ang = Math.hypot(gx, gy) > 260 ? Math.atan2(-gy, gx) + Math.PI / 2 : part.dir + (r() - .5) * .45;
        let L = len * step * (.8 + r() * .4);
        while (L > step * .55 && (A(px + Math.cos(ang) * L, py - Math.sin(ang) * L) < 100 || A(px - Math.cos(ang) * L, py + Math.sin(ang) * L) < 100)) L *= .78;
        const i = ((py | 0) * W + (px | 0)) * 4;
        let c = jitter([d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], r, jit);
        if (part.dark < 1) c = mix3(far, c, part.dark);
        out.push({ x: px / S + sp.x[0], y: (H - 6 - py) / S, L: (L + step * .25) / S, W: wid * step / S, ang, tex: r() * 4 | 0, seed: r(), c });
      }
    };
    pass(STEP * 1.5, 1.2, .72, .05);
    pass(STEP, 1.5, .5, .1);
    return out;
  }

  P.draw = { blob, tube, oval, shade, atop, sample }; // 選單角色也用同一套畫法

  P.loadAnimals = () => {
    const r = P.rng(99);
    for (const [name, sp] of Object.entries(SPECIES)) {
      sp.name = name;
      sp.built = sp.parts().sort((a, b) => a.order - b.order).map(p => ({ ...p, strokes: sample(sp, p, r) }));
      sp.count = sp.built.reduce((n, p) => n + p.strokes.length, 0);
    }
  };

  // 一群動物：從畫面外走進來，偶爾停下來，再走出去
  P.Herd = class {
    constructor(name, aspect) {
      const sp = this.sp = SPECIES[name]; this.name = name;
      this.dir = Math.random() < .5 ? 1 : -1;
      this.z = mix(sp.z[0], sp.z[1], Math.random());
      const sizes = sp.groups[Math.random() * sp.groups.length | 0], half = this.z * aspect / P.FOCAL;
      let back = 0;
      this.members = sizes.map((s, i) => {
        const m = { s, back, dz: i * .35 + Math.random() * .3, ph: Math.random(), graze: 0, off: Math.random() * 3, fear: 0, lead: 0, hop: 1, delay: 0, alt: 0, fly: sp.sky ? 1 : 0, flap: Math.random() };
        back += (sp.x[1] - sp.x[0]) * (.8 + Math.random() * .4) * s; return m;
      });
      if (sp.sky) {
        const alt = mix(sp.el[0], sp.el[1], Math.random()) * this.z; back = 0;
        this.members.forEach((m, i) => { // 白鷺排成人字，其他的鬆散跟著
          const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
          m.back = sp.vee ? row * 1.25 : i * 2.6; m.dz = sp.vee ? row * side * .5 : i; m.alt = alt + (sp.vee ? row * side * .42 : i * 1.1); back = Math.max(back, m.back);
          m.climb = 1.5 + Math.random() * 3;
        });
      }
      this.members.sort((a, b) => b.dz - a.dz);
      this.edge = half + 3; this.len = back; this.x = -this.edge; this.walk = 1; this.phase = 0;
      this.pauseAt = !sp.sky && Math.random() < .75 ? mix(-.45, .5, Math.random()) * half + back * .4 : Infinity;
      this.rest = 0; this.scared = false; this.dust = [];
    }
    get count() { return this.members.length * this.sp.count + this.dust.length; }
    get done() { return this.members.every(m => this.place(m) > this.edge); }
    place(m) { return this.x - m.back + m.lead; } // 沿行進方向的位置

    // 點擊位置（長寬比座標：x 為 ±長寬比、y 為 ±1）有沒有碰到其中一隻；pad 是手指的容錯範圍
    hit(px, py, shift, pad) {
      const sp = this.sp;
      return this.members.find(m => {
        const k = P.FOCAL / (this.z + m.dz), x = (px / k - this.dir * this.place(m)) * this.dir, y = (py - shift) / k + P.EYE - m.alt, q = pad / k;
        return x > sp.x[0] * m.s * .85 - q && x < sp.x[1] * m.s * .85 + q && y > -q && y < (sp.tall || sp.h) * m.s + q;
      });
    }
    // 被點到的先跳起來，同伴慢半拍跟著逃
    scare(who) {
      if (this.scared) return;
      this.scared = true; this.rest = 0; this.pauseAt = Infinity;
      this.members.forEach(m => { m.delay = m === who ? 0 : .15 + Math.random() * .35; m.pace = .9 + Math.random() * .2; });
    }
    update(dt, t) {
      if (this.x > this.pauseAt) { this.pauseAt = Infinity; this.rest = 5 + Math.random() * 5; }
      this.rest -= dt;
      this.walk += ((this.rest > 0 ? 0 : 1) - this.walk) * Math.min(1, dt * 2.2);
      const v = this.sp.speed * this.walk * dt;
      this.x += v; this.phase += v / (this.sp.stride || 1);
      for (const m of this.members) {
        const want = this.sp.graze && this.rest > .6 + m.off * .4 ? 1 : 0;
        m.graze += (want - m.graze) * Math.min(1, dt * (this.scared ? 9 : 1.8));
        m.flap += dt * (this.sp.flap || 0) * (1 + m.fear * .7);
        if (!this.scared || (m.delay -= dt) > 0) continue;
        if (m.fear === 0) m.hop = 0;
        m.hop = Math.min(1, m.hop + dt / .38);
        m.fear += (1 - m.fear) * Math.min(1, dt * 3.2);
        m.lead += this.sp.run * m.pace * m.fear * dt;
        m.ph += (this.sp.name === 'elephant' ? 1.5 : 2.1) * m.fear * dt;
        if (this.sp.sky) m.alt += m.climb * m.fear * dt;
        else if (this.sp.fly && m.hop >= .5) { m.fly += (1 - m.fly) * Math.min(1, dt * 5); m.alt += 3 * m.fly * m.fear * dt; }
        if (!this.sp.sky && m.alt < .4 && Math.random() < dt * 13 && this.dust.length < 160) for (let i = 0; i < 4; i++) this.dust.push({
          x: this.dir * (this.place(m) + mix(this.sp.x[0], 0, Math.random()) * .6 * m.s), y: .05 + Math.random() * .3 * m.s, z: this.z + m.dz, age: 0, life: .6 + Math.random() * .6,
          s: (.1 + Math.random() * .12) * Math.sqrt(this.sp.h * m.s), a: Math.random() * TAU, tex: Math.random() * 4 | 0,
          c: jitter(hex(Math.random() < .5 ? '#dcc48c' : '#bfa062'), Math.random, .1)
        });
      }
      for (const d of this.dust) { d.age += dt; d.y += dt * .7; d.x -= this.dir * dt * .4; }
      this.dust = this.dust.filter(d => d.age < d.life);
    }
    write(buf, at, t) {
      const sp = this.sp, dir = this.dir;
      for (const m of this.members) {
        const ph = this.phase / m.s + m.ph, wx = dir * this.place(m), F = m.fear, go = Math.max(this.walk, F), z = this.z + m.dz;
        const bob = Math.sin(ph * TAU * 2) * .012 * sp.h * go;
        // 受驚的一跳，加上奔跑時的騰空
        const lift = sp.sky ? 0 : Math.sin(m.hop * Math.PI) * .13 * sp.h + Math.max(0, Math.sin(ph * TAU)) * .05 * sp.h * F * (1 - m.fly), tilt = Math.sin(ph * TAU + .8) * .05 * F * (1 - m.fly) + (sp.sky ? F * .2 : m.fly * .15);
        // 翅膀開合：1 向上、負值向下；老鷹多半張著翅膀滑翔
        const beat = Math.sin(m.flap * TAU), glide = sp.glide ? (1 - F) * P.smooth(-.55, -.2, Math.sin(t * .8 + m.off * 2)) : 0;
        const wing = mix(.1 + .85 * beat, .5 + .05 * Math.sin(t * 1.7 + m.off), glide), rise = m.alt - beat * .045 * sp.h * m.fly * (1 - glide);
        for (const p of sp.built) {
          let a = 0, ka = 0;
          if (p.leg) {
            const f = (ph + mix(p.phase, p.run, F)) * TAU; a = Math.sin(f) * sp.swing * (1 + F * .8) * go;
            ka = -Math.max(0, Math.cos(f)) * sp.flex * (1 + F * .7) * go * (p.hind ? .8 : 1);
            a = mix(a, -1.45, m.fly); ka *= 1 - m.fly; // 飛行時雙腳往後伸直
          } else if (p.head) a = (Math.sin(ph * TAU * 2 + 1) * .03 * go) - F * .1 + m.graze * (sp.graze || 0) + Math.sin(t * .7 + m.off) * .025;
          else if (p.tail) a = Math.sin(t * (2.1 + F * 9) + m.off * 2) * .16 - F * .6;
          const ca = Math.cos(a), sa = Math.sin(a), ck = Math.cos(ka), sk = Math.sin(ka), pv = p.pivot || [0, 0];
          for (const s of p.strokes) {
            let x = s.x - pv[0], y = s.y - pv[1], an = s.ang + a, SL = s.L;
            if (p.wing) {
              const w = wing * P.smooth(0, .5, m.fly), cx = Math.cos(s.ang), sy = Math.sin(s.ang) * w;
              x -= y * (1 - Math.abs(w)) * .18; y *= w; an = Math.atan2(sy, cx); SL *= Math.max(.35, Math.hypot(cx, sy));
            }
            if (p.leg && s.y < p.knee) {
              const ky = p.knee - pv[1], yy = y - ky, xx = x; x = xx * ck - yy * sk; y = xx * sk + yy * ck + ky; an += ka;
            }
            const X0 = x * ca - y * sa + pv[0], X = X0 * m.s, Y = (x * sa + y * ca + pv[1] + lift + X0 * tilt + (p.leg || sp.sky ? 0 : bob)) * m.s + rise;
            buf[at] = wx; buf[at + 1] = 0; buf[at + 2] = p.wing && m.fly < .04 ? -1e4 : z; buf[at + 3] = X * dir; buf[at + 4] = Y;
            buf[at + 5] = SL * m.s; buf[at + 6] = s.W * m.s; buf[at + 7] = dir > 0 ? an : Math.PI - an;
            buf[at + 8] = s.tex; buf[at + 9] = 0; buf[at + 10] = s.seed; buf[at + 11] = s.c[0]; buf[at + 12] = s.c[1]; buf[at + 13] = s.c[2];
            at += P.STRIDE;
          }
        }
      }
      for (const d of this.dust) {
        const k = d.age / d.life, s = d.s * (.35 + k * .75);
        buf.set([d.x, 0, d.z, 0, d.y, s * 1.15, s * .8, d.a, d.tex, 1 - .5 * Math.min(1, k * 6) * (1 - k), 0, ...d.c], at); at += P.STRIDE;
      }
      return at;
    }
  };
  P.SPECIES = Object.keys(SPECIES).filter(n => !SPECIES[n].sky);
  P.SKYBIRDS = Object.keys(SPECIES).filter(n => SPECIES[n].sky);
})();
