// 雲上選單的角色：飛龍、孫悟空、貓頭鷹、流星。畫法和草原動物相同：先畫部位，再取樣成筆觸
(() => {
  const { hex, mix, mix3, clamp, smooth, jitter } = P, { blob, tube, oval, shade, atop } = P.draw, TAU = Math.PI * 2;
  const Z = 12, SHIFT = -.32; // 角色離鏡頭的距離、選單鏡頭的地平線位移

  // 左右對稱的部位：只畫右邊，左邊鏡射
  const pair = p => [-1, 1].map(s => ({
    ...p, pivot: [p.pivot[0] * s, p.pivot[1]], ang: p.ang && ((d, f, t) => p.ang(d, f, t) * s),
    dir: s > 0 ? p.dir : Math.PI - p.dir, draw(g) { g.scale(s, 1); p.draw(g); }
  }));
  const line = (g, pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.stroke(); };
  const spike = (g, x, y, a, len, w, col) => { // 爪、牙、角
    const c = Math.cos(a), s = Math.sin(a); g.fillStyle = col; g.beginPath();
    g.moveTo(x - s * w, y + c * w); g.quadraticCurveTo(x + c * len * .6 - s * w, y + s * len * .6 + c * w, x + c * len, y + s * len);
    g.quadraticCurveTo(x + c * len * .4 + s * w, y + s * len * .4 - c * w, x + s * w, y - c * w); g.fill();
  };
  const CLAW = '#fffdf4';

  // ang(d, f, t)：部位繞關節轉的角度；d 是離關節的距離，f 是拍翅相位，t 是時間
  const LEGENDS = {
    dragon: {
      h: 4.3, x: [-3.5, 3.5], res: 430, step: 4.6, mid: [0, 2.35], box: [2.5, 1.9], beat: .36,
      bob: f => -.13 * Math.sin(f - .9),
      parts: () => [
        ...pair({
          pivot: [.32, 2.7], order: 0, dir: .5, ang: (d, f) => .3 * Math.sin(f) + .1 * d * Math.sin(f - 1.1) + .04,
          draw(g) {
            g.fillStyle = '#37323f'; g.beginPath(); g.moveTo(.2, 2.75); g.quadraticCurveTo(.8, 3.05, 1.45, 3.75);
            g.quadraticCurveTo(2.6, 3.85, 3.4, 3.1); g.quadraticCurveTo(2.85, 2.95, 2.85, 2.2); g.quadraticCurveTo(2.35, 2.42, 2.02, 1.72);
            g.quadraticCurveTo(1.65, 2.15, 1.2, 1.6); g.quadraticCurveTo(.9, 2.1, .3, 2); g.fill();
            atop(g, () => {
              for (const [x, y, rx, ry, a, c] of [[2.5, 3.2, .75, .2, -.35, '#575066'], [2.05, 2.75, .7, .18, -.75, '#514757'], [1.55, 2.5, .7, .16, -1.15, '#4d414f'], [.9, 2.5, .5, .16, -1.5, '#453b49'], [1.1, 2.1, .7, .14, .1, '#28242f']]) oval(g, x, y, rx, ry, c, a);
            });
            for (const e of [[3.38, 3.12], [2.84, 2.24], [2.02, 1.76], [1.2, 1.64]]) tube(g, [[1.45, 3.72, .12], [mix(1.45, e[0], .5) + .08, mix(3.72, e[1], .5) + .08, .08], [...e, .03]], '#14121a');
            tube(g, [[.25, 2.7, .3], [.85, 3.05, .2], [1.45, 3.73, .14]], '#16141c'); tube(g, [[.3, 2.8, .06], [.85, 3.14, .06], [1.4, 3.76, .05]], '#67627c');
            spike(g, 1.42, 3.76, 1.75, .36, .06, CLAW);
          }
        }),
        { pivot: [0, 1.25], order: 1, dir: 0, ang: (d, f, t) => .16 * d * Math.sin(t * 1.1 - d * .8), draw(g) {
          tube(g, [[0, 1.3, .5], [-.06, .8, .38], [.14, .36, .3], [.62, .16, .23], [1.15, .24, .16], [1.5, .56, .1], [1.62, .9, .06]], '#201e28');
          blob(g, [[1.6, .82], [1.42, 1.02], [1.7, 1.42], [1.88, .98]], '#201e28');
          line(g, [[.02, .52], [.24, .38], [.64, .23], [1.12, .3], [1.44, .6]], .05, '#5c5870');
        } },
        ...pair({ pivot: [.38, 1.45], order: 2, dir: 1.4, ang: (d, f) => .07 * Math.sin(f - 1.6), draw(g) {
          blob(g, [[.2, 1.6], [.55, 1.68], [.92, 1.35], [.98, 1], [.72, .86], [.4, 1.05]], '#282631');
          tube(g, [[.82, 1.02, .3], [.76, .7, .2], [.86, .48, .22]], '#201e28'); oval(g, .9, .42, .24, .12, '#282631');
          atop(g, () => { oval(g, .78, 1.38, .22, .1, '#59556d', -.7); oval(g, .88, .76, .04, .18, '#4d495e'); });
          for (const [x, a] of [[.72, -1.85], [.9, -1.5], [1.08, -1.1]]) spike(g, x, .4, a, .32, .062, CLAW);
        } }),
        { order: 3, dir: 1.4, draw(g) {
          blob(g, [[-.4, 2.82], [-.66, 2.4], [-.52, 1.9], [-.56, 1.5], [-.28, 1.15], [.28, 1.15], [.56, 1.5], [.52, 1.9], [.66, 2.4], [.4, 2.82], [0, 2.95]], '#22202a');
          tube(g, [[0, 2.7, .62], [.03, 3, .46], [0, 3.35, .42]], '#22202a');
          atop(g, () => { oval(g, -.5, 2.3, .09, .4, '#5a566e', .1); oval(g, .52, 2.3, .06, .36, '#45425a', -.1); });
          for (let i = 0; i < 9; i++) { const y = 1.3 + i * .2, w = [.2, .27, .31, .33, .34, .33, .27, .21, .17][i]; oval(g, 0, y, w, .115, '#16141b'); oval(g, 0, y + .025, w * .93, .08, i % 2 ? '#6b6473' : '#777080'); }
        } },
        ...pair({ pivot: [.52, 2.55], order: 4, dir: 1.2, ang: (d, f, t) => .09 * Math.sin(f - .6) + .03 * Math.sin(t * 1.7), draw(g) {
          oval(g, .56, 2.54, .23, .27, '#2d2a37'); tube(g, [[.58, 2.5, .34], [1.02, 2.12, .24], [1.2, 2.32, .17], [1.3, 2.5, .15]], '#2a2833');
          atop(g, () => { oval(g, .6, 2.68, .16, .08, '#6a667f', -.4); oval(g, .86, 2.32, .2, .035, '#565268', -.72); });
          oval(g, 1.33, 2.55, .16, .14, '#2d2a37', .6);
          for (const [x, y, a] of [[1.22, 2.65, 1.95], [1.34, 2.68, 1.4], [1.45, 2.6, .85], [1.45, 2.47, .15]]) spike(g, x, y, a, .33, .058, CLAW);
        } }),
        { pivot: [0, 3.1], order: 6, dir: 1.5, step: 3.2, ang: (d, f, t) => .07 * Math.sin(t * .6), draw(g) {
          for (const s of [-1, 1]) {
            tube(g, [[s * .2, 3.72, .19], [s * .42, 3.92, .13], [s * .46, 4.2, .03]], '#8d8696'); tube(g, [[s * .17, 3.76, .05], [s * .38, 3.98, .04]], '#cfc6cf');
            spike(g, s * .28, 3.5, s > 0 ? .35 : Math.PI - .35, .32, .08, '#2d2a37'); spike(g, s * .26, 3.36, s > 0 ? -.1 : Math.PI + .1, .24, .06, '#2d2a37');
          }
          blob(g, [[0, 3.84], [-.24, 3.76], [-.35, 3.52], [-.27, 3.3], [-.19, 3.14], [-.22, 3], [-.12, 2.88], [.12, 2.88], [.22, 3], [.19, 3.14], [.27, 3.3], [.35, 3.52], [.24, 3.76]], '#2a2833');
          blob(g, [[0, 3.76], [-.07, 3.5], [-.1, 3.12], [0, 3.03], [.1, 3.12], [.07, 3.5]], '#5a566c');
          line(g, [[-.2, 2.99], [-.1, 2.95], [0, 2.98], [.1, 2.95], [.2, 2.99]], .03, '#0b0a0e');
          for (const s of [-1, 1]) {
            oval(g, s * .1, 3.07, .035, .025, '#0b0a0e'); spike(g, s * .14, 2.97, -Math.PI / 2, .13, .03, CLAW);
            blob(g, [[s * .07, 3.38], [s * .15, 3.52], [s * .31, 3.59], [s * .27, 3.41], [s * .16, 3.35]], '#0b0a0e');
          }
        } },
        { pivot: [0, 3.1], order: 7, dir: .4, step: 2.2, ang: (d, f, t) => .07 * Math.sin(t * .6), draw(g) {
          for (const s of [-1, 1]) { blob(g, [[s * .09, 3.4], [s * .16, 3.49], [s * .29, 3.555], [s * .25, 3.43], [s * .16, 3.375]], '#ff1d12'); oval(g, s * .185, 3.45, .03, .03, '#ffc08a'); }
        } }
      ]
    },

    wukong: {
      h: 4.4, x: [-1.9, 1.8], res: 470, step: 4.4, mid: [0, 2.15], box: [1.25, 2.1], beat: .3,
      bob: f => .07 * Math.sin(f),
      parts: () => [
        { pivot: [-.15, 2.75], order: 0, dir: 0, ang: (d, f, t) => .22 * d * Math.sin(t * 2.6 - d * 2.4), draw(g) { // 披風
          blob(g, [[-.05, 2.9], [-.6, 2.88], [-1.2, 3.02], [-1.75, 2.8], [-1.5, 2.6], [-1.68, 2.3], [-1.1, 2.3], [-.6, 2.1], [-.1, 2.3]], '#b8221c');
          atop(g, () => { tube(g, [[-.2, 2.7, .08], [-.9, 2.8, .14], [-1.7, 2.75, .06]], '#e8503a'); tube(g, [[-.2, 2.4, .1], [-.9, 2.42, .12], [-1.6, 2.36, .06]], '#7d1418'); });
        } },
        { pivot: [-.25, 1.9], order: 1, dir: 2, ang: (d, f, t) => .25 * d * Math.sin(t * 1.5 - d), draw(g) {
          tube(g, [[-.2, 1.9, .13], [-.65, 1.6, .12], [-1.1, 1.72, .11], [-1.3, 2.05, .1], [-1.15, 2.25, .08]], '#a4672d');
        } },
        { order: 2, dir: 1.4, draw(g) { // 腿與靴子
          tube(g, [[-.12, 1.85, .46], [-.38, 1.42, .38], [-.42, 1.1, .27]], '#d9992a'); tube(g, [[.14, 1.85, .48], [.46, 1.48, .4], [.4, 1.1, .28]], '#eeb53a');
          for (const [x, y] of [[-.42, 1.4], [.5, 1.47]]) { oval(g, x, y, .17, .13, '#b8241c'); oval(g, x, y, .08, .06, '#ffd866'); }
          for (const [x, d] of [[-.42, .1], [.4, .14]]) {
            tube(g, [[x, 1.16, .29], [x, .85, .25]], '#2b2230'); tube(g, [[x, .8, .22], [x + .28, .78, .16]], '#2b2230');
            line(g, [[x - .14, 1.16], [x + .14, 1.16]], .07, '#ffd257'); line(g, [[x - .1, .71], [x + .36, .71]], .05, '#f4ead2');
          }
        } },
        { pivot: [0, 2.05], order: 3, dir: 1.5, ang: (d, f, t) => .05 * Math.sin(t * 1.9 + 1), draw(g) { // 戰裙
          for (const [x, a, c] of [[-.34, .28, '#a81f1a'], [.4, -.3, '#a81f1a'], [.03, 0, '#cf3023']]) {
            g.save(); g.translate(x * .6, 2.08); g.rotate(-a); blob(g, [[-.2, .04], [.2, .04], [.26, -.42], [0, -.68], [-.26, -.42]], '#f0b83c'); blob(g, [[-.14, 0], [.14, 0], [.18, -.38], [0, -.57], [-.18, -.38]], c);
            oval(g, 0, -.27, .065, .065, '#ffd866'); g.restore();
          }
        } },
        { order: 4, dir: 1.4, draw(g) { // 鎧甲
          blob(g, [[-.4, 2.78], [-.46, 2.4], [-.34, 2.02], [.36, 2.02], [.48, 2.4], [.4, 2.78], [0, 2.9]], '#e9aa2e'); shade(g, 1.95, 2.95, .7);
          atop(g, () => {
            for (let j = 0; j < 5; j++) for (let i = -4; i < 5; i++) { g.strokeStyle = '#a8641a'; g.lineWidth = .025; g.beginPath(); g.arc((i + j % 2 / 2) * .13, 2.62 - j * .11, .065, Math.PI, TAU); g.stroke(); }
            blob(g, [[-.2, 2.95], [-.17, 2.6], [0, 2.44], [.17, 2.6], [.2, 2.95]], '#c42a20');
          });
          oval(g, .22, 2.5, .13, .13, '#b8241c'); oval(g, .22, 2.5, .075, .075, '#ffe07a'); oval(g, -.23, 2.5, .13, .13, '#b8241c'); oval(g, -.23, 2.5, .075, .075, '#ffe07a');
          tube(g, [[-.36, 2.08, .16], [.38, 2.08, .16]], '#b8241c'); oval(g, .02, 2.08, .13, .11, '#ffd257'); oval(g, .02, 2.08, .06, .05, '#2b9c86');
          blob(g, [[-.34, 2.8], [0, 2.68], [.36, 2.8], [.3, 2.98], [-.28, 2.98]], '#d8331f'); // 領巾
        } },
        { pivot: [-.38, 2.68], order: 5, dir: 1.55, step: 4, draw(g) { // 握棒的手臂
          tube(g, [[-.4, 2.65, .3], [-.68, 2.3, .25], [-.86, 2.24, .19]], '#cf3023'); tube(g, [[-.76, 2.26, .24], [-.86, 2.25, .22]], '#f2b838');
          oval(g, -.43, 2.7, .25, .2, '#f2b838', .5); oval(g, -.43, 2.72, .15, .1, '#c42a20', .5);
        } },
        { pivot: [-.95, 2.3], order: 10, dir: 1.55, step: 4, staff: true, ang: (d, f, t) => .03 * Math.sin(t * 1.2), draw(g) { // 金箍棒
          tube(g, [[-1.02, 1, .13], [-.86, 3.95, .13]], '#b3261d'); line(g, [[-1.05, 1.2], [-.9, 3.7]], .025, '#ee6a4a');
          tube(g, [[-1.025, .82, .19], [-1.0, 1.3, .19]], '#f7bf3a'); tube(g, [[-.88, 3.6, .19], [-.855, 4.1, .19]], '#f7bf3a');
          line(g, [[-1.07, .85], [-1.05, 1.28]], .045, '#fff0a6'); line(g, [[-.93, 3.62], [-.9, 4.08]], .045, '#fff0a6');
        } },
        { order: 11, dir: 0, step: 3.4, draw(g) { // 握住棒子的手指
          oval(g, -.96, 2.25, .13, .15, '#9a5b28'); for (let i = 0; i < 3; i++) tube(g, [[-1.04, 2.16 + i * .09, .075], [-.89, 2.17 + i * .09, .075]], '#c98a52');
        } },
        { pivot: [.02, 2.95], order: 6, dir: 1.5, step: 3, ang: (d, f, t) => .05 * Math.sin(t * .8), draw(g) { // 頭
          for (let i = 0; i < 15; i++) { const a = -.5 + i * .3; spike(g, .06 + Math.cos(a) * .36, 3.38 + Math.sin(a) * .37, a + .2, .2, .09, i % 2 ? '#8a4f20' : '#a4632a'); }
          oval(g, -.34, 3.36, .15, .17, '#8a4f20'); oval(g, -.35, 3.36, .085, .11, '#eaa67c');
          oval(g, .06, 3.38, .43, .43, '#a4632a');
          atop(g, () => { oval(g, -.12, 3.62, .2, .1, '#cf8c42', .6); oval(g, -.2, 3.12, .14, .16, '#7c451c'); });
          blob(g, [[.17, 3.46], [.02, 3.56], [-.11, 3.45], [-.09, 3.26], [.02, 3.12], [.14, 3], [.34, 3], [.46, 3.14], [.47, 3.32], [.44, 3.48], [.32, 3.55]], '#f6c79a');
          oval(g, .27, 3.13, .18, .125, '#fde0ba'); 
          oval(g, -.01, 3.23, .06, .045, '#ee9a78'); 
        } },
        { pivot: [.02, 2.95], order: 7, dir: .1, step: 2.1, ang: (d, f, t) => .05 * Math.sin(t * .8), draw(g) { // 火眼金睛、緊箍咒
          for (const x of [.06, .34]) { oval(g, x, 3.365, .078, .066, '#fffbe6'); oval(g, x + .02, 3.36, .045, .052, '#e08a10'); oval(g, x + .025, 3.36, .024, .032, '#1a0f0c'); }
          oval(g, .3, 3.225, .05, .024, '#8a4a30'); line(g, [[.12, 3.13], [.2, 3.07], [.31, 3.055], [.4, 3.1], [.43, 3.15]], .036, '#8c3424');
          line(g, [[-.05, 3.44], [.05, 3.485], [.15, 3.45]], .036, '#5e2f12'); line(g, [[.26, 3.45], [.36, 3.485], [.44, 3.45]], .036, '#5e2f12');
          g.strokeStyle = '#a8650f'; g.lineWidth = .125; g.beginPath(); g.moveTo(-.37, 3.5); g.quadraticCurveTo(.1, 3.7, .5, 3.5); g.stroke();
          g.strokeStyle = '#ffcf3d'; g.lineWidth = .09; g.stroke(); line(g, [[-.3, 3.555], [-.1, 3.615], [.1, 3.63]], .025, '#fff6c4');
          for (const s of [-1, 1]) { g.strokeStyle = '#ffcf3d'; g.lineWidth = .05; g.beginPath(); g.arc(.2 + s * .075, 3.68, .065, 0, TAU); g.stroke(); }
        } },
        { pivot: [.42, 2.68], order: 8, dir: .6, step: 3, ang: (d, f, t) => .025 * Math.sin(t * .8), draw(g) { // 遮在眼睛上方遠望的手
          tube(g, [[.42, 2.66, .3], [1.02, 2.86, .25]], '#cf3023'); tube(g, [[1.02, 2.86, .25], [.9, 3.2, .18]], '#cf3023'); tube(g, [[.97, 3.06, .24], [.92, 3.2, .23]], '#f2b838');
          tube(g, [[.91, 3.28, .17], [.86, 3.46, .16]], '#9a5b28'); tube(g, [[.88, 3.49, .15], [.62, 3.53, .12], [.36, 3.5, .075]], '#d39358'); line(g, [[.8, 3.45], [.38, 3.47]], .025, '#7c451c');
          oval(g, .47, 2.72, .26, .2, '#f7c044', -.4); oval(g, .47, 2.74, .16, .1, '#c42a20', -.4); atop(g, () => oval(g, .42, 2.86, .14, .035, '#fff0a6', -.3));
        } },
        { pivot: [0, .4], order: 9, dir: .1, step: 3.6, ang: (d, f, t) => .025 * Math.sin(t * 1.1 + 2), draw(g) { // 觔斗雲
          const puffs = [[-1.62, .3, .2, .13], [-1.3, .42, .28, .24], [-.86, .56, .36, .34], [.02, .58, .3, .26], [.92, .58, .36, .34], [1.34, .4, .28, .24], [-.42, .38, .42, .32], [.44, .38, .44, .32], [-.95, .26, .36, .2], [.98, .26, .36, .2], [0, .22, .5, .17]];
          for (const [x, y, a, b] of puffs) oval(g, x, y - .06, a, b, '#d48a1c');
          for (const [x, y, a, b] of puffs) oval(g, x - .02, y + .01, a * .9, b * .85, '#f8bd32');
          for (const [x, y, a, b] of puffs) oval(g, x - .05, y + b * .42, a * .62, b * .36, '#ffe680');
          for (const [x, y, q] of [[-.88, .5, 1.1], [0, .36, 1.1], [.92, .5, 1.1]]) {
            g.strokeStyle = '#b96c12'; g.lineWidth = .045; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * .36, k = (.19 - i * .0065) * q; g.lineTo(x + Math.cos(a) * k * 1.25, y + Math.sin(a) * k); } g.stroke();
          }
        } }
      ]
    },

    owl: { // 一般的貓頭鷹：圓臉盤、黃眼睛、鉤嘴、帶橫紋的寬翅膀，羽色是森林綠
      h: 3, x: [-2.5, 2.5], res: 380, step: 4.2, mid: [0, 1.55], box: [1.5, 1.35], beat: .7,
      bob: f => -.1 * Math.sin(f - .8),
      parts: () => [
        ...pair({ pivot: [.42, 1.95], order: 0, dir: -.5, ang: (d, f) => .42 * Math.sin(f) + .16 * d * Math.sin(f - 1.1) + .05, draw(g) {
          for (const [x, y, a] of [[2.0, 2.0, .28], [2.02, 1.85, .02], [1.96, 1.68, -.25], [1.82, 1.5, -.52], [1.62, 1.36, -.8], [1.36, 1.26, -1.05], [1.08, 1.2, -1.25], [.8, 1.2, -1.4]]) oval(g, x, y, .42, .12, '#3c5a35', a);
          blob(g, [[.3, 2.1], [.85, 2.36], [1.5, 2.36], [2.1, 2.1], [2.05, 1.75], [1.6, 1.42], [1, 1.25], [.4, 1.35]], '#54783f');
          atop(g, () => {
            for (const r of [1.05, 1.4, 1.75, 2.05]) { g.strokeStyle = '#2a4429'; g.lineWidth = .085; g.beginPath(); g.arc(.35, 2.35, r, -1.6, .2); g.stroke(); }
            for (const r of [1.22, 1.58, 1.9]) { g.strokeStyle = '#a5b578'; g.lineWidth = .05; g.beginPath(); g.arc(.35, 2.35, r, -1.6, .2); g.stroke(); }
            tube(g, [[.4, 2.12, .3], [.95, 2.25, .26], [1.6, 2.24, .2], [2.1, 2.08, .1]], '#466a38'); for (let i = 0; i < 7; i++) oval(g, .6 + i * .22, 2.13 + Math.sin(i * .5) * .05, .06, .035, '#c3cc96', -.3);
          });
        } }),
        { pivot: [0, .75], order: 1, dir: 1.55, ang: (d, f) => .05 * Math.sin(f - 1.8), draw(g) { // 尾羽
          for (const a of [-.42, -.21, .42, .21, 0]) { g.save(); g.translate(0, .85); g.rotate(a); oval(g, 0, -.42, .13, .42, a ? '#466a38' : '#54783f'); g.restore(); }
          atop(g, () => { for (const y of [.16, .34, .52]) line(g, [[-.5, y + .06], [0, y], [.5, y + .06]], .06, '#2a4429'); });
        } },
        { order: 3, dir: 1.5, draw(g) {
          blob(g, [[-.4, 2.2], [-.56, 1.8], [-.55, 1.3], [-.38, .85], [0, .66], [.38, .85], [.55, 1.3], [.56, 1.8], [.4, 2.2]], '#4d713b');
          blob(g, [[-.28, 1.95], [-.38, 1.5], [-.28, 1], [0, .8], [.28, 1], [.38, 1.5], [.28, 1.95]], '#b4c188'); shade(g, .6, 2.3, .7);
          for (let j = 0; j < 6; j++) for (let i = -2; i < 3; i++) { const x = (i + (j % 2 ? .5 : 0)) * .15, y = 1.78 - j * .16; if (Math.abs(x) < .34 - j * .02) oval(g, x, y, .026, .062, '#3a5531'); } // 胸前縱斑
        } },
        ...pair({ pivot: [.2, .85], order: 4, dir: 1.4, step: 3.2, ang: (d, f) => .1 * Math.sin(f - 1.4), draw(g) {
          oval(g, .21, .8, .13, .19, '#93a56a'); for (const a of [-2.05, -1.57, -1.1]) { const x = .21 + Math.cos(a) * .15, y = .64 + Math.sin(a) * .1; tube(g, [[.21, .66, .08], [x, y, .065]], '#b99a4e'); spike(g, x, y, a, .13, .03, '#231f1c'); }
        } }),
        { order: 5, dir: 1.5, step: 3.2, pivot: [0, 2.1], ang: (d, f, t) => .09 * Math.sin(t * .55), draw(g) { // 頭與臉盤
          blob(g, [[0, 2.8], [-.3, 2.8], [-.5, 2.98], [-.56, 2.6], [-.56, 2.25], [-.36, 1.96], [0, 1.88], [.36, 1.96], [.56, 2.25], [.56, 2.6], [.5, 2.98], [.3, 2.8]], '#466a38');
          atop(g, () => { for (let i = 0; i < 9; i++) oval(g, -.32 + i * .08, 2.7 + Math.abs(i - 4) * .025, .018, .05, '#263d25'); });
          for (const s of [-1, 1]) { oval(g, s * .235, 2.33, .27, .33, '#263d25', s * .18); oval(g, s * .23, 2.33, .235, .295, '#c2cb98', s * .18); oval(g, s * .2, 2.37, .15, .17, '#8fa368', s * .18); }
          blob(g, [[0, 2.62], [-.05, 2.4], [0, 2.1], [.05, 2.4]], '#dfe3bd');
        } },
        { order: 6, dir: .4, step: 2, pivot: [0, 2.1], ang: (d, f, t) => .09 * Math.sin(t * .55), draw(g) {
          for (const s of [-1, 1]) {
            oval(g, s * .2, 2.4, .108, .105, '#1d1a14'); oval(g, s * .2, 2.4, .088, .086, '#f2b51d'); oval(g, s * .195, 2.4, .046, .05, '#0f0d0c'); oval(g, s * .195 - .022, 2.428, .017, .017, '#ffffff');
            blob(g, [[s * .05, 2.44], [s * .2, 2.53], [s * .38, 2.6], [s * .36, 2.52], [s * .2, 2.47]], '#263d25'); // 眉稜
          }
          blob(g, [[-.055, 2.31], [0, 2.35], [.055, 2.31], [.045, 2.2], [0, 2.1], [-.045, 2.2]], '#3b3a35'); oval(g, -.015, 2.29, .02, .035, '#8f8d7d');
        } }
      ]
    },

    star: { h: 2.2, x: [-1.1, 1.1], res: 150, step: 4, parts: () => [{ order: 0, dir: .8, draw(g) {
      const star = (R, c) => { g.fillStyle = g.strokeStyle = c; g.lineWidth = R * .16; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R * .5 : R; g.lineTo(Math.cos(a) * q, 1.1 + Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); };
      star(.95, '#1f63e0'); star(.74, '#3f97ff'); star(.42, '#c9f0ff');
    } }] }
  };

  P.loadLegends = () => {
    const r = P.rng(123);
    for (const sp of Object.values(LEGENDS)) {
      sp.built = sp.parts().sort((a, b) => a.order - b.order).map(p => ({ ...p, dark: 1, strokes: P.draw.sample(sp, { ...p, dark: 1 }, r) }));
      sp.count = sp.built.reduce((n, p) => n + p.strokes.length, 0);
    }
  };

  const put = (buf, at, x, y, z, len, wid, ang, tex, clear, seed, c) => {
    const k = z / P.FOCAL; // 位置與大小都用畫面座標（y 為 ±1、x 為 ±長寬比）
    buf[at] = x * k; buf[at + 1] = (y - SHIFT) * k; buf[at + 2] = z; buf[at + 3] = buf[at + 4] = 0; buf[at + 5] = len * k; buf[at + 6] = wid * k;
    buf[at + 7] = ang; buf[at + 8] = tex; buf[at + 9] = clear; buf[at + 10] = seed; buf[at + 11] = c[0]; buf[at + 12] = c[1]; buf[at + 13] = c[2];
    return at + P.STRIDE;
  };

  P.put = put; P.LEGEND_Z = Z; P.LEGENDS = LEGENDS;

  // 懸停在定點的角色
  P.Legend = class {
    constructor(name, off) { this.sp = LEGENDS[name]; this.name = name; this.f = off; this.off = off; this.pop = 0; this.hop = 1; this.spin = 0; this.long = 1; this.lean = 0; }
    get count() { return this.sp.count; }
    update(dt) {
      this.pop = Math.max(0, this.pop - dt / 1.3); this.hop = Math.min(1, this.hop + dt / .7);
      this.f += dt * TAU * this.sp.beat * (1 + this.pop * 1.8);
    }
    poke() { this.pop = 1; this.hop = 0; } // 被點到：跳一下、動作加快
    point(px, py) { const { x, y, s, dir } = this.at, m = this.sp.mid; return { x: x + (px - m[0]) * s * dir, y: y + (py - m[1] + this.sp.bob(this.f)) * s }; } // 身上某一點的畫面位置
    hit(x, y) { const { box, mid } = this.sp, o = this.at; return Math.hypot((x - o.x) / (box[0] * o.s), (y - o.y) / (box[1] * o.s)) < 1; }
    // 這一點是不是真的畫著顏料（而不是翅膀或手腳之間的空隙）
    solid(x, y, t) {
      const b = new Float32Array(this.count * P.STRIDE), k = P.FOCAL / Z; this.write(b, 0, t, 0);
      for (let i = 0; i < b.length; i += P.STRIDE) if (Math.hypot(b[i] * k - x, b[i + 1] * k + SHIFT - y) < .02) return true;
      return false;
    }
    // at：{ x, y 畫面位置, s 每單位大小, dir 面向 }；slide：進場時還差多遠
    write(buf, at, t, slide) {
      const { sp, f } = this, { x, y, s, dir } = this.at, T = t + this.off * 7;
      const cx = x + slide * Math.sign(x || .001) * 1.6, cy = y + (sp.bob(f) + Math.sin(this.hop * Math.PI) * .35) * s + (x ? 0 : -slide * 1.4);
      for (const p of sp.built) {
        const pv = p.pivot || [0, 0];
        for (const q of p.strokes) {
          let X = q.x - pv[0], Y = q.y - pv[1], an = q.ang, L = q.L;
          if (p.staff && this.long !== 1) { Y *= this.long; L *= this.long; } // 如意金箍棒可以變長
          if (p.ang) { const a = p.ang(Math.hypot(X, Y), f, T) + (p.staff ? this.spin : 0), c = Math.cos(a), n = Math.sin(a), x0 = X; X = x0 * c - Y * n; Y = x0 * n + Y * c; an += a; }
          X += pv[0] - sp.mid[0]; Y += pv[1] - sp.mid[1];
          if (this.lean) { const c = Math.cos(this.lean), n = Math.sin(this.lean), x0 = X; X = x0 * c - Y * n; Y = x0 * n + Y * c; an += this.lean; }
          at = put(buf, at, cx + X * s * dir, cy + Y * s, Z, L * s, q.W * s, dir > 0 ? an : Math.PI - an, q.tex, 0, q.seed, q.c);
        }
      }
      return at;
    }
  };

  // 藍色流星：在雲層之間慢慢來回穿梭，尾巴沿著飛過的路徑留下
  const NEAR = 9, FAR = 62, TAIL = 5.5, TAILN = 620;
  P.Meteor = class {
    constructor(aspect) {
      const r = Math.random; this.aspect = aspect; this.x = -aspect * .7; this.y = .5; this.d = .5; this.vx = .2; this.vy = 0; this.side = 1; this.gold = 0; this.trail = []; this.spin = 0; this.aim();
      this.hairs = Array.from({ length: TAILN }, () => ({ k: Math.pow(r(), 1.35), u: (r() + r() - 1), tex: r() * 4 | 0, seed: r(), c: jitter(hex(['#2f7cf0', '#58a8ff', '#a8dcff', '#e9faff', '#2456c8'][r() * 5 | 0]), r, .08) })).sort((a, b) => b.k - a.k);
      for (let i = 0; i < 300; i++) this.update(1 / 50); // 一進選單就已經拖著尾巴
    }
    get count() { return TAILN + LEGENDS.star.count + 150; }
    aim() { this.side *= -1; this.tx = this.side * -this.aspect * (.2 + Math.random() * .78); this.ty = (Math.random() * 2 - 1) * .93; this.td = Math.pow(Math.random(), 1.7); this.left = 18; }
    z(d) { return NEAR * Math.pow(FAR / NEAR, d); }
    get front() { return this.z(this.d) < Z; } // 目前在角色前面
    hit(x, y, pad) { return Math.hypot(x - this.x, y - this.y) < .09 + pad; }
    update(dt) {
      const dx = this.tx - this.x, dy = this.ty - this.y, L = Math.hypot(dx, dy) || 1, sp = (.13 + .05 * Math.min(this.aspect, 2)) * (this.hold ? .1 : 1);
      if (L < .16 || (this.left -= dt) < 0) this.aim();
      const e = Math.min(1, dt * (this.hold ? 5 : .9)); this.vx += (dx / L * sp - this.vx) * e; this.vy += (dy / L * sp - this.vy) * e; // 轉彎有慣性，走弧線
      this.x += this.vx * dt; this.y += this.vy * dt; this.d += clamp(this.td - this.d, -.12, .12) * dt * 2; this.spin -= dt * .5;
      for (const p of this.trail) p.age += dt;
      this.trail.unshift({ x: this.x, y: this.y, d: this.d, age: 0 });
      while (this.trail.length > 2 && this.trail[this.trail.length - 1].age > TAIL) this.trail.pop();
    }
    // cuts：各朵雲的距離（由遠到近）。回傳每一段雲縫各有幾筆，讓尾巴能一段在雲前、一段在雲後
    write(buf, t, cuts, fade) {
      const lay = d => { const z = this.z(d); let i = 0; while (i < cuts.length && cuts[i] > z) i++; return i; };
      const bins = Array.from({ length: cuts.length + 1 }, () => []), T = this.trail, size = .072;
      let j = 0; const spots = [...this.hairs].reverse(); // 由頭到尾
      for (const h of spots) {
        const age = h.k * TAIL; while (j < T.length - 2 && T[j + 1].age < age) j++;
        const a = T[j], b = T[j + 1] || a, f = clamp((age - a.age) / (b.age - a.age || 1)), g = T[Math.min(T.length - 1, j + 9)];
        const ang = Math.atan2(a.y - g.y, a.x - g.x), wide = size * (.5 + h.k * 1.15) * h.u + Math.sin(t * 2.2 - h.k * 9 + h.seed * 6) * .012 * h.k;
        const clear = 1 - (1 - fade) * .85 * Math.pow(1 - h.k, .8) * smooth(0, .05, h.k + .03), len = .05 * (1.15 - h.k * .4) * (.7 + h.seed * .6);
        bins[lay(mix(a.d, b.d, f))].push([mix(a.x, b.x, f) - Math.sin(ang) * wide, mix(a.y, b.y, f) + Math.cos(ang) * wide, this.z(mix(a.d, b.d, f)), len, len * .2 * (1.1 - h.k * .5), ang + Math.PI, h.tex, clear, h.seed, h.c]);
      }
      bins.forEach(b => b.reverse());
      const c = Math.cos(this.spin), n = Math.sin(this.spin), z = this.z(this.d), S = size * (1 + .05 * Math.sin(t * 5)), top = bins[lay(this.d)];
      if (this.gold) for (let i = 0; i < 150; i++) { // 金色光芒
        const a = i * 2.39996 + t * .4, ray = i % 5 === 0, r = size * this.gold * (ray ? 2.1 + Math.sin(t * 14 + i) * .5 : Math.sqrt(i / 150) * 2.9), L = size * (ray ? 1.5 : .55) * this.gold;
        top.push([this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, z, L, L * (ray ? .12 : .45), a, i & 3, 1 - (ray ? .95 : .62) * this.gold * (1 - fade), .5, i % 3 ? [1, .83, .3] : [1, .96, .7]]);
      }
      const gold = c => this.gold ? mix3(c, [1, .72 + c[0] * .28, .15 + c[0] * .7], this.gold) : c;
      for (const q of LEGENDS.star.built[0].strokes) { const X = q.x * S, Y = (q.y - 1.1) * S; top.push([this.x + X * c - Y * n, this.y + X * n + Y * c, z, q.L * S, q.W * S, q.ang + this.spin, q.tex, fade, q.seed, gold(q.c)]); }
      let at = 0; for (const b of bins) for (const s of b) at = put(buf, at, ...s);
      return bins.map(b => b.length);
    }
  };
})();
