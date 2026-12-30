// 三打白骨精的角色：十二生肖與白骨精。每隻生肖都分成八個可以單獨換色的部位
(() => {
  const { hex, mix, mix3, clamp } = P, { blob, tube, oval, shade, atop, sample } = P.draw, TAU = Math.PI * 2;
  const line = (g, pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.stroke(); };
  const both = fn => { fn(1); fn(-1); };
  const INK = '#2a1d1c';

  // 部位名稱（key）：body 軀幹、armL 左手、armR 右手、legL 左腳、legR 右腳、ear 耳朵、mouth 嘴巴、eye 眼睛
  const body = (order, draw, o = {}) => ({ key: 'body', order, dir: 1.4, draw, ...o });
  const limbs = o => [-1, 1].flatMap(s => {
    const side = s < 0 ? 'L' : 'R', flip = fn => g => { g.scale(s, 1); fn(g); };
    return [
      { key: 'arm' + side, order: 3, pivot: [s * .4, 1.2], dir: s > 0 ? -.8 : Math.PI + .8, ang: (d, t) => s * (.09 * Math.sin(t * 2.4)), draw: flip(o.arm || (g => {
        const w = o.w || 1; tube(g, [[.36, 1.2, .3 * w], [.68, .98, .27 * w], [.86, .78, .25 * w]], o.col); shade(g, .6, 1.35, .7);
        oval(g, .9, .73, .165, .16, o.hand || o.col); o.paw?.(g, .9, .73);
      })) },
      { key: 'leg' + side, order: 1, pivot: [s * .25, .6], dir: 1.5, draw: flip(o.leg || (g => {
        const w = o.w || 1; tube(g, [[.25, .62, .4 * w], [.29, .22, .33 * w]], o.col); shade(g, .1, .8, .7);
        oval(g, .34, .13, .26, .13, o.foot || o.hand || o.col); o.toe?.(g, .34, .1);
      })) }
    ];
  });
  const claws = col => (g, x, y) => { for (const d of [-.09, 0, .09]) oval(g, x + d, y - .06, .03, .055, col); };
  const torso = (col, belly, extra) => body(2, g => {
    blob(g, [[-.28, 1.45], [-.5, 1.02], [-.48, .58], [0, .36], [.48, .58], [.5, 1.02], [.28, 1.45]], col); shade(g, .4, 1.5, .8);
    if (belly) oval(g, 0, .84, .3, .36, belly); if (extra) atop(g, () => extra(g));
  });
  const head = (col, extra, rx = .64, ry = .57, y = 1.88) => body(5, g => { oval(g, 0, y, rx, ry, col); shade(g, y - ry, y + ry, .6); if (extra) atop(g, () => extra(g)); });
  const eyes = (x = .25, y = 1.96, iris = '#4a2a18', q = 1) => ({ key: 'eye', order: 8, dir: .5, step: 2.1, draw(g) {
    both(s => { oval(g, s * x, y, .155 * q, .175 * q, INK); oval(g, s * x, y, .13 * q, .15 * q, '#fffdf2'); oval(g, s * x * .94, y - .01, .064 * q, .08 * q, iris); oval(g, s * x * .94 - .025, y + .035, .024, .024, '#ffffff'); });
  } });
  const ear = (draw, o = {}) => ({ key: 'ear', order: 4, dir: 1.4, step: 3, draw(g) { both(s => { g.save(); g.scale(s, 1); draw(g); g.restore(); }); }, ...o });
  const mouth = (draw, o = {}) => ({ key: 'mouth', order: 7, dir: .1, step: 2.6, draw, ...o });
  const smile = (g, y, w = .12) => { g.strokeStyle = INK; g.lineWidth = .04; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(s * w * .6, y - .11, s * w * 1.3, y - .01); g.stroke(); } };
  const tail = (pts, col, extra) => body(0, g => { tube(g, pts, col); if (extra) atop(g, () => extra(g)); }, { pivot: [.3, .6], ang: (d, t) => .1 * d * Math.sin(t * 2.6 - d) });

  const ZODIAC = {
    鼠: () => [
      tail([[.3, .55, .13], [.85, .3, .1], [1.15, .55, .08], [1.05, .95, .05]], '#e2a3a0'), torso('#87838f', '#d8d2d2'), head('#8f8b98', g => oval(g, 0, 2.3, .16, .2, '#a9a5b2')),
      ...limbs({ col: '#7c7885', hand: '#eab0ab' }), ear(g => { oval(g, .56, 2.42, .37, .37, '#7b7784'); oval(g, .56, 2.41, .25, .25, '#efb0ac'); }),
      mouth(g => { blob(g, [[-.27, 1.66], [0, 1.83], [.27, 1.66], [.15, 1.48], [-.15, 1.48]], '#e4dfe0'); oval(g, 0, 1.78, .09, .07, '#e0596a'); g.fillStyle = '#fffef6'; g.fillRect(-.075, 1.44, .15, .13); line(g, [[0, 1.44], [0, 1.57]], .018, INK); smile(g, 1.63, .11); both(s => { for (const d of [-.05, .05]) line(g, [[s * .2, 1.65 + d * .5], [s * .55, 1.66 + d * 1.6]], .018, INK); }); }), eyes()
    ],
    牛: () => [
      tail([[.35, .75, .1], [.8, .6, .08], [.98, .3, .07]], '#7a4c2a'), torso('#8b5730', '#dcb68a'),
      head('#93602f', g => { blob(g, [[0, 2.5], [-.16, 2.36], [-.08, 2.1], [0, 2.2], [.08, 2.1], [.16, 2.36]], '#5b351b'); }, .58, .57),
      body(4, g => both(s => { tube(g, [[s * .34, 2.28, .22], [s * .66, 2.48, .17], [s * .62, 2.86, .06]], '#efe0bb'); tube(g, [[s * .655, 2.68, .09], [s * .62, 2.86, .05]], '#75604a'); })),
      ...limbs({ col: '#84522d', hand: '#3a2a26', w: 1.12 }), ear(g => { oval(g, .74, 2.08, .29, .15, '#6f4322', .12); oval(g, .74, 2.07, .19, .08, '#e2a288', .12); }),
      mouth(g => { oval(g, 0, 1.6, .42, .26, '#eebd9f'); both(s => oval(g, s * .17, 1.67, .06, .075, '#7a4438')); g.strokeStyle = '#e8b426'; g.lineWidth = .055; g.beginPath(); g.arc(0, 1.55, .11, Math.PI * .95, TAU * 1.02); g.stroke(); line(g, [[-.16, 1.43], [0, 1.4], [.16, 1.43]], .035, INK); }), eyes(.24, 2.05)
    ],
    虎: () => [
      tail([[.35, .55, .17], [.88, .42, .16], [1.12, .8, .15], [1.02, 1.12, .13]], '#ef8f24', g => { for (const [x, y] of [[.62, .5], [.9, .43], [1.1, .66], [1.1, .9]]) oval(g, x, y, .05, .13, INK, x > 1 ? 1.4 : 0); }),
      torso('#f0922a', '#fff0d6', g => both(s => { for (const y of [.7, .93, 1.16]) line(g, [[s * .52, y + .04], [s * .32, y]], .07, INK); })),
      head('#f3982e', g => { for (const [y, w] of [[2.36, .13], [2.27, .1], [2.18, .15]]) line(g, [[-w, y], [w, y]], .045, INK); line(g, [[0, 2.36], [0, 2.18]], .045, INK); both(s => { for (const y of [1.96, 1.78, 1.6]) line(g, [[s * .68, y + .03], [s * .47, y]], .06, INK); oval(g, s * .26, 2.13, .13, .06, '#fff0d6'); }); }),
      ...limbs({ col: '#ee8c26', hand: '#ffe9c8', paw: claws('#7a4a2a'), toe: claws('#7a4a2a') }), ear(g => { oval(g, .48, 2.38, .23, .23, '#2f2220'); oval(g, .48, 2.36, .14, .14, '#ffd9b4'); }),
      mouth(g => { both(s => oval(g, s * .14, 1.62, .2, .16, '#fff6e6')); blob(g, [[-.1, 1.78], [.1, 1.78], [0, 1.66]], '#d85a58'); smile(g, 1.63, .13); both(s => blob(g, [[s * .1, 1.55], [s * .17, 1.55], [s * .135, 1.42]], '#ffffff')); }), eyes(.27, 1.96, '#5a7a1e')
    ],
    兔: () => [
      body(0, g => oval(g, .5, .55, .2, .2, '#fffdf6')), torso('#efe4d8', '#fffaf0'), head('#f3e9de', g => both(s => oval(g, s * .43, 1.72, .12, .08, '#f3b4b0'))),
      ...limbs({ col: '#e9dccf', hand: '#fbf3ea' }), ear(g => { oval(g, .28, 2.68, .18, .47, '#e6d8ca', -.14); oval(g, .28, 2.66, .095, .36, '#f09ea2', -.14); }, { pivot: [0, 2.3], ang: (d, t) => .05 * Math.sin(t * 1.8) }),
      mouth(g => { both(s => oval(g, s * .1, 1.63, .15, .12, '#fffaf2')); blob(g, [[-.085, 1.76], [.085, 1.76], [0, 1.66]], '#e8647a'); g.fillStyle = '#ffffff'; g.fillRect(-.08, 1.42, .16, .15); line(g, [[0, 1.42], [0, 1.57]], .02, INK); smile(g, 1.62, .12); }), eyes(.27, 1.96, '#b3263a')
    ],
    龍: () => [
      body(0, g => { tube(g, [[.3, .5, .32], [.86, .36, .24], [1.16, .72, .16], [1.05, 1.1, .08]], '#1f9a86'); blob(g, [[1.0, 1.05], [.9, 1.36], [1.12, 1.22], [1.28, 1.36], [1.18, 1.04]], '#e4552b'); }, { pivot: [.3, .5], ang: (d, t) => .08 * d * Math.sin(t * 2.4 - d) }),
      body(4, g => { both(s => { for (const [x, y, a] of [[.6, 1.75, -.3], [.66, 1.98, .1], [.58, 2.2, .5]]) oval(g, s * x, y, .22, .1, '#e4552b', s * a); tube(g, [[s * .24, 2.35, .13], [s * .38, 2.66, .1], [s * .34, 2.98, .05]], '#e9bd62'); tube(g, [[s * .37, 2.64, .09], [s * .6, 2.82, .05]], '#e9bd62'); }); }),
      torso('#23a58f', null, g => { for (let i = 0; i < 6; i++) { oval(g, 0, .5 + i * .16, .28, .1, '#b9832a'); oval(g, 0, .52 + i * .16, .27, .08, '#f6d273'); } }), head('#27ac95', g => { both(s => oval(g, s * .25, 2.2, .18, .07, '#e4552b', s * .3)); oval(g, 0, 2.28, .09, .1, '#f6d273'); }, .6, .54),
      ...limbs({ col: '#1f9a86', hand: '#35b8a0', paw: claws('#fff2c4'), toe: claws('#fff2c4') }), ear(g => { blob(g, [[.46, 2.16], [.62, 2.36], [1.0, 2.44], [.8, 2.12], [.56, 2.02]], '#14776a'); blob(g, [[.56, 2.16], [.66, 2.28], [.88, 2.34], [.74, 2.14]], '#f2b48c'); }, { order: 6 }),
      mouth(g => { oval(g, 0, 1.6, .4, .22, '#7fd6b4'); both(s => { oval(g, s * .15, 1.71, .1, .085, '#58bd9c'); oval(g, s * .15, 1.7, .04, .035, INK); g.strokeStyle = '#f0c04a'; g.lineWidth = .045; g.beginPath(); g.moveTo(s * .32, 1.62); g.bezierCurveTo(s * .7, 1.75, s * .72, 1.4, s * 1.0, 1.52); g.stroke(); }); line(g, [[-.27, 1.53], [-.1, 1.48], [.1, 1.48], [.27, 1.53]], .035, INK); both(s => blob(g, [[s * .15, 1.51], [s * .23, 1.52], [s * .19, 1.4]], '#ffffff')); }), eyes(.24, 1.99, '#a8301c')
    ],
    蛇: () => [ // 畫蛇添足：為了湊齊八個部位，給牠小手和小腳
      body(0, g => { tube(g, [[.2, .3, .3], [.8, .2, .26], [1.12, .42, .18], [1.02, .7, .08]], '#7d9a26'); atop(g, () => { for (const x of [.5, .75, 1.0]) oval(g, x, .24, .05, .16, '#4b6416'); }); }, { pivot: [.3, .3], ang: (d, t) => .1 * d * Math.sin(t * 2 - d) }),
      body(2, g => { tube(g, [[0, 1.6, .52], [-.06, 1.1, .56], [.03, .7, .72], [0, .42, .84]], '#8caa2c'); shade(g, .1, 1.7, .7); atop(g, () => { for (let i = 0; i < 9; i++) oval(g, 0, .2 + i * .16, .2, .07, '#f3e6a4'); both(s => { for (const [x, y] of [[.36, .4], [.31, .72], [.26, 1.04], [.25, 1.34]]) blob(g, [[s * x, y + .11], [s * (x + .1), y], [s * x, y - .11], [s * (x - .1), y]], '#4b6416'); }); }); }),
      head('#93b22f', g => { for (const [x, y] of [[0, 2.28], [-.2, 2.24], [.2, 2.24]]) blob(g, [[x, y + .1], [x + .08, y], [x, y - .1], [x - .08, y]], '#4b6416'); }, .62, .47),
      ...limbs({ arm(g) { tube(g, [[.22, 1.2, .16], [.52, 1.04, .14], [.72, .88, .13]], '#a4c23c'); oval(g, .76, .84, .11, .11, '#c0d860'); claws('#4b6416')(g, .76, .84); }, leg(g) { tube(g, [[.3, .4, .24], [.42, .16, .22]], '#a4c23c'); oval(g, .5, .11, .24, .11, '#c0d860'); claws('#4b6416')(g, .52, .1); } }),
      ear(g => { blob(g, [[.4, 2.1], [.72, 2.3], [.96, 1.98], [.86, 1.55], [.5, 1.36], [.3, 1.5]], '#6b8720'); blob(g, [[.5, 1.98], [.7, 2.12], [.84, 1.92], [.76, 1.62], [.52, 1.5]], '#e9b04c'); }),
      mouth(g => { tube(g, [[0, 1.6, .06], [.02, 1.36, .055]], '#e2263a'); tube(g, [[.02, 1.36, .05], [-.09, 1.24, .03]], '#e2263a'); tube(g, [[.02, 1.36, .05], [.13, 1.24, .03]], '#e2263a'); oval(g, 0, 1.66, .34, .13, '#d9e68a'); line(g, [[-.27, 1.67], [-.1, 1.61], [.1, 1.61], [.27, 1.67]], .04, INK); both(s => oval(g, s * .08, 1.73, .025, .02, INK)); }, { order: 9 }), eyes(.29, 1.99, '#8a2a10')
    ],
    馬: () => [
      body(0, g => { tube(g, [[.35, .7, .2], [.86, .72, .26], [1.05, .3, .14]], '#3a221a'); }, { pivot: [.35, .7], ang: (d, t) => .1 * d * Math.sin(t * 2.2 - d) }),
      body(4, g => blob(g, [[-.12, 2.66], [-.55, 2.4], [-.66, 1.9], [-.6, 1.45], [-.3, 1.5], [.3, 1.5], [.6, 1.45], [.66, 1.9], [.55, 2.4], [.12, 2.66]], '#3a221a')), torso('#a5572a', '#c98450'),
      body(5, g => { blob(g, [[0, 2.5], [-.4, 2.34], [-.47, 1.98], [-.36, 1.6], [-.28, 1.34], [.28, 1.34], [.36, 1.6], [.47, 1.98], [.4, 2.34]], '#b2622f'); shade(g, 1.3, 2.5, .6); blob(g, [[0, 2.2], [-.09, 1.9], [0, 1.5], [.09, 1.9]], '#fff2dc'); blob(g, [[-.22, 2.56], [.2, 2.6], [.14, 2.28], [.02, 2.12], [-.12, 2.3]], '#3a221a'); }),
      ...limbs({ col: '#9f5327', hand: '#33211c', w: .95 }), ear(g => { blob(g, [[.2, 2.38], [.26, 2.7], [.38, 2.92], [.48, 2.66], [.44, 2.3]], '#8c471f'); blob(g, [[.27, 2.44], [.32, 2.66], [.37, 2.78], [.41, 2.62], [.39, 2.4]], '#efb890'); }),
      mouth(g => { oval(g, 0, 1.42, .36, .24, '#dba884'); both(s => oval(g, s * .15, 1.5, .055, .07, '#5a3026')); line(g, [[-.18, 1.31], [0, 1.27], [.18, 1.31]], .035, INK); }), eyes(.27, 2.02, '#3a2016', .95)
    ],
    羊: () => {
      const wool = (g, x, y, rx, ry, n) => { oval(g, x, y, rx, ry, '#e8dfcf'); for (let i = 0; i < n; i++) { const a = i / n * TAU; oval(g, x + Math.cos(a) * rx, y + Math.sin(a) * ry, .15, .15, i % 2 ? '#e2d7c5' : '#f7f0e2'); } for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt(i / n) * .75; g.strokeStyle = '#cbbca4'; g.lineWidth = .035; g.beginPath(); g.arc(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, .085, .3, 3.6); g.stroke(); } };
      return [
        body(2, g => { wool(g, 0, .88, .46, .46, 15); shade(g, .3, 1.4, .6); }), body(5, g => { oval(g, 0, 1.86, .5, .54, '#d9b48c'); shade(g, 1.3, 2.4, .5); wool(g, 0, 2.32, .34, .12, 11); }),
        body(6, g => both(s => { g.save(); g.translate(s * .64, 2.12); g.scale(s, 1); g.lineCap = 'round'; for (const [w, c] of [[.23, '#75532c'], [.16, '#c09450']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 30; i++) { const a = 2.2 - i * .2, k = .3 - i * .0075; g.lineTo(Math.cos(a) * k, Math.sin(a) * k); } g.stroke(); } g.restore(); }), { step: 3 }),
        ...limbs({ col: '#d4ad84', hand: '#4a362c', w: .85 }), ear(g => { oval(g, .62, 1.7, .26, .12, '#bd9068', -.45); oval(g, .63, 1.69, .16, .06, '#f0b5a0', -.45); }, { order: 7 }),
        mouth(g => { oval(g, 0, 1.58, .27, .2, '#f4dcc0'); blob(g, [[-.09, 1.71], [.09, 1.71], [0, 1.6]], '#8a4a44'); smile(g, 1.57, .11); blob(g, [[-.09, 1.4], [.09, 1.4], [0, 1.18]], '#f7f0e2'); }), eyes(.22, 1.95, '#7a5a10', .92)
      ];
    },
    猴: () => [
      tail([[.3, .5, .13], [.9, .32, .13], [1.2, .72, .12], [.98, 1.05, .11], [.82, .82, .1]], '#7a4a2a'), torso('#7f4e2c', '#e6b98a'),
      head('#855330', g => { oval(g, 0, 1.68, .42, .33, '#efc79a'); both(s => oval(g, s * .22, 1.97, .24, .23, '#efc79a')); }), body(6, g => blob(g, [[-.14, 2.4], [-.1, 2.68], [.02, 2.52], [.12, 2.72], [.16, 2.4]], '#6b3d20')),
      ...limbs({ col: '#7a4a2a', hand: '#e6b98a' }), ear(g => { oval(g, .7, 1.94, .24, .27, '#6f4224'); oval(g, .71, 1.93, .15, .18, '#f0ab8c'); }),
      mouth(g => { oval(g, 0, 1.6, .3, .2, '#f8dcb6'); both(s => oval(g, s * .05, 1.71, .025, .03, INK)); blob(g, [[-.2, 1.6], [0, 1.57], [.2, 1.6], [.1, 1.47], [-.1, 1.47]], '#c23a3e'); line(g, [[-.2, 1.6], [0, 1.575], [.2, 1.6]], .03, INK); }), eyes(.22, 1.99, '#3a2016', .95)
    ],
    雞: () => [ // 雞的「耳朵」是雞冠和耳垂，「手」是翅膀
      body(0, g => { for (const [x, y, a, c] of [[.66, .95, .5, '#17705f'], [.76, .75, .1, '#1f4f8a'], [.62, 1.18, .95, '#c2541d'], [.7, .55, -.25, '#17705f']]) oval(g, x, y, .5, .13, c, a); }, { pivot: [.3, .8], ang: (d, t) => .07 * Math.sin(t * 2.2) }),
      body(2, g => { blob(g, [[-.26, 1.5], [-.52, 1.0], [-.46, .52], [0, .34], [.46, .52], [.52, 1.0], [.26, 1.5]], '#f4e7cc'); shade(g, .35, 1.5, .8); atop(g, () => { for (let j = 0; j < 4; j++) for (let i = -3; i < 4; i++) { g.strokeStyle = '#d2b98a'; g.lineWidth = .035; g.beginPath(); g.arc((i + j % 2 / 2) * .17, 1.05 - j * .17, .08, Math.PI, TAU); g.stroke(); } }); }),
      head('#f7ecd4', g => both(s => { for (const x of [.1, .28, .46]) blob(g, [[s * x, 1.6], [s * (x + .1), 1.42], [s * x, 1.25], [s * (x - .1), 1.42]], '#e0a43c'); }), .54, .55, 1.84),
      ...limbs({ arm(g) { blob(g, [[.34, 1.32], [.68, 1.2], [.98, .82], [.95, .6], [.74, .62], [.6, .56], [.52, .7], [.4, .76]], '#c9782e'); shade(g, .5, 1.35, .7); atop(g, () => { for (const [x, y] of [[.86, .72], [.7, .7], [.56, .74]]) oval(g, x, y, .045, .17, '#7c3f17', .5); }); }, leg(g) { tube(g, [[.22, .5, .13], [.24, .16, .11]], '#eba528'); for (const a of [-.5, .1, .75]) tube(g, [[.24, .14, .1], [.24 + Math.sin(a) * .3, .07, .07]], '#eba528'); } }),
      { key: 'ear', order: 6, dir: 1.4, step: 2.8, draw(g) { blob(g, [[-.3, 2.28], [-.36, 2.6], [-.2, 2.56], [-.06, 2.84], [.08, 2.6], [.26, 2.72], [.32, 2.3], [0, 2.22]], '#d9281f'); both(s => oval(g, s * .5, 1.66, .1, .15, '#d9281f')); } },
      mouth(g => { both(s => oval(g, s * .08, 1.42, .09, .16, '#c81f1c')); blob(g, [[-.21, 1.78], [0, 1.88], [.21, 1.78], [0, 1.52]], '#f2a51e'); line(g, [[-.16, 1.73], [0, 1.68], [.16, 1.73]], .03, '#8c5310'); }), eyes(.25, 1.98, '#8a3a10', .95)
    ],
    狗: () => [
      tail([[.35, .6, .2], [.78, .72, .22], [.92, 1.02, .2], [.72, 1.14, .15]], '#dda04c'), torso('#dc9f4d', '#fff3dc', g => { tube(g, [[-.3, 1.36, .13], [0, 1.27, .13], [.3, 1.36, .13]], '#c0332b'); oval(g, 0, 1.2, .08, .08, '#ffd34d'); }),
      head('#e2a755', g => { both(s => { oval(g, s * .3, 1.62, .24, .24, '#fff3dc'); oval(g, s * .24, 2.19, .09, .05, '#fff3dc'); }); oval(g, 0, 1.6, .3, .26, '#fff3dc'); }),
      ...limbs({ col: '#d99a47', hand: '#fff0d6', paw: claws('#a97a44'), toe: claws('#a97a44') }), ear(g => { blob(g, [[.36, 2.38], [.62, 2.44], [.86, 2.1], [.88, 1.62], [.7, 1.5], [.56, 1.8]], '#8b5424'); blob(g, [[.6, 2.24], [.76, 2.06], [.8, 1.72], [.7, 1.66], [.64, 1.9]], '#a56a34'); }, { order: 6 }),
      mouth(g => { oval(g, 0, 1.6, .24, .17, '#fffaf0'); blob(g, [[-.08, 1.52], [.08, 1.52], [.09, 1.32], [0, 1.24], [-.09, 1.32]], '#ee6b7c'); oval(g, 0, 1.75, .11, .08, INK); oval(g, -.03, 1.775, .03, .02, '#8a7a7a'); smile(g, 1.61, .14); }), eyes(.27, 1.98)
    ],
    豬: () => [
      body(0, g => { g.strokeStyle = '#dd8089'; g.lineWidth = .08; g.beginPath(); for (let i = 0; i < 24; i++) g.lineTo(.5 + i * .02, .8 + Math.sin(i * .55) * .11); g.stroke(); }), torso('#f0a0a4', '#fbc9c6'), head('#f3a8aa', g => both(s => oval(g, s * .46, 1.68, .12, .09, '#ec7f8c'))),
      ...limbs({ col: '#ec979c', hand: '#8f4c50', w: 1.1 }), ear(g => { blob(g, [[.24, 2.36], [.42, 2.68], [.8, 2.62], [.78, 2.3], [.56, 2.12]], '#df838c'); blob(g, [[.4, 2.36], [.5, 2.54], [.7, 2.52], [.68, 2.34], [.56, 2.24]], '#c4606e'); }, { order: 6 }),
      mouth(g => { oval(g, 0, 1.68, .27, .2, '#d8707e'); oval(g, 0, 1.7, .235, .165, '#ee8c96'); both(s => oval(g, s * .095, 1.7, .045, .075, '#7a2c3a')); smile(g, 1.47, .13); }), eyes(.27, 2.0)
    ]
  };

  const demon = () => [
    body(0, g => { blob(g, [[0, 2.62], [-.52, 2.4], [-.7, 1.8], [-.82, 1.1], [-.6, .7], [-.3, 1.1], [.3, 1.1], [.6, .7], [.82, 1.1], [.7, 1.8], [.52, 2.4]], '#1d1722'); atop(g, () => both(s => line(g, [[s * .4, 2.3], [s * .58, 1.6], [s * .62, 1]], .05, '#4e4560'))); }, { pivot: [0, 2.2], ang: (d, t) => .1 * d * Math.sin(t * 9 - d * 2) }),
    body(1, g => { blob(g, [[-.24, 1.5], [-.44, 1], [-.72, .2], [-.4, .06], [-.14, .16], [.12, .04], [.4, .16], [.7, .08], [.46, 1], [.24, 1.5]], '#ece7f4'); shade(g, 0, 1.6, .7); atop(g, () => { for (const x of [-.42, -.12, .2, .46]) line(g, [[x * .5, 1.1], [x, .1]], .05, '#a99cc6'); tube(g, [[-.4, 1.05, .14], [.4, 1.05, .14]], '#8a2747'); }); for (let i = 0; i < 3; i++) both(s => line(g, [[0, 1.42 - i * .1], [s * (.2 - i * .02), 1.38 - i * .1]], .035, '#6f6488')); }, { pivot: [0, 1.4], ang: (d, t) => .12 * d * Math.sin(t * 11 - d * 2) }),
    ...[-1, 1].map(s => body(3, g => { g.scale(s, 1); blob(g, [[.22, 1.42], [.7, 1.62], [1.06, 1.9], [1.16, 1.42], [.86, 1.18], [.4, 1.12]], '#f6f2fb'); atop(g, () => line(g, [[1.06, 1.88], [1.14, 1.44]], .09, '#8a2747')); for (const a of [.5, .95, 1.4]) tube(g, [[1.04, 1.78, .06], [1.04 + Math.cos(a) * .3, 1.78 + Math.sin(a) * .3, .045]], '#f4eed8'); }, { pivot: [s * .25, 1.35], ang: (d, t) => .22 * Math.sin(t * 12 + s) })),
    body(5, g => { oval(g, 0, 2.02, .42, .43, '#f7f1dd'); blob(g, [[-.27, 1.78], [.27, 1.78], [.21, 1.48], [-.21, 1.48]], '#efe7cc'); shade(g, 1.45, 2.45, .5); }, { step: 3 }),
    body(6, g => { both(s => { oval(g, s * .175, 1.98, .135, .15, '#1b1420'); oval(g, s * .165, 1.97, .045, .05, '#ff3b2e'); }); blob(g, [[0, 1.84], [-.055, 1.72], [.055, 1.72]], '#1b1420'); line(g, [[-.18, 1.6], [.18, 1.6]], .03, '#1b1420'); for (let i = -2; i < 3; i++) line(g, [[i * .075, 1.67], [i * .075, 1.52]], .024, '#1b1420'); }, { step: 2 }),
    body(7, g => { blob(g, [[-.44, 1.95], [-.46, 2.36], [0, 2.56], [.46, 2.36], [.44, 1.95], [.32, 2.24], [0, 2.36], [-.32, 2.24]], '#1d1722'); oval(g, 0, 2.62, .2, .17, '#1d1722'); tube(g, [[-.34, 2.74, .05], [.34, 2.52, .05]], '#e7dcae'); oval(g, .3, 2.36, .09, .09, '#c22648'); oval(g, .3, 2.36, .04, .04, '#ffd34d'); })
  ];

  const BOX = { h: 3.15, x: [-1.4, 1.4], res: 300, step: 4.8 }, CAST = {};
  // 一次只做一個部位，讓選單在背景慢慢準備而不卡住
  P.loadZodiac = function* () {
    const r = P.rng(321);
    for (const [name, make] of [...Object.entries(ZODIAC), ['白骨精', demon]]) {
      const built = [];
      for (const p of make().sort((a, b) => a.order - b.order)) { built.push({ ...p, strokes: sample(BOX, { ...p, dark: 1 }, r) }); yield; }
      const mean = {};
      for (const p of built) { const m = mean[p.key] ||= [0, 0, 0, 0]; for (const s of p.strokes) { m[3]++; for (let i = 0; i < 3; i++) m[i] += s.c[i]; } }
      for (const k in mean) mean[k] = mean[k].slice(0, 3).map(v => v / mean[k][3]);
      CAST[name] = { name, built, mean, count: built.reduce((n, p) => n + p.strokes.length, 0) };
    }
  };
  P.ZODIAC = Object.keys(ZODIAC); P.doll = name => CAST[name]; P.PARTS = ['body', 'armL', 'armR', 'legL', 'legR', 'ear', 'mouth', 'eye'];

  // 變色：紅、綠、藍三個數值各自隨機加或減 by（滿格的比例）；快到頂或到底的只往另一邊走，免得變化被截掉
  P.oddColour = (doll, key, by) => {
    const m = doll.mean[key], d = m.map(v => v > .97 - by ? -by : v < by ? by : Math.random() < .5 ? by : -by);
    if (d.every(v => v === d[0])) { const mid = m.map(v => Math.abs(v - .5)), i = mid.indexOf(Math.min(...mid)); d[i] = -d[i]; } // 三個同方向只會變亮變暗，和筆觸的深淺分不出來
    return d;
  };

  // o：{ x, y 腳底中心, s 每單位大小, dir, squash 壓扁, lean 傾斜, odd 變色的部位, colour 紅綠藍各加減多少, red 生氣的紅, clear 透明, dim 變暗 }
  P.writeDoll = (doll, o, buf, at, t) => {
    const { x, y, s } = o, dir = o.dir || 1, sq = 1 - (o.squash || 0), wide = 1 + (o.squash || 0) * .6, cl = Math.cos(o.lean || 0), sl = Math.sin(o.lean || 0), dim = 1 - (o.dim || 0);
    for (const p of doll.built) {
      const pv = p.pivot || [0, 0], odd = o.odd === p.key, breath = p.order > 1 ? Math.sin(t * 2.6) * .018 : 0;
      for (const q of p.strokes) {
        let X = q.x - pv[0], Y = q.y - pv[1], an = q.ang;
        if (p.ang) { const a = p.ang(Math.hypot(X, Y), t), c = Math.cos(a), n = Math.sin(a), x0 = X; X = x0 * c - Y * n; Y = x0 * n + Y * c; an += a; }
        X = (X + pv[0]) * wide; Y = (Y + pv[1] + breath) * sq;
        const X1 = X * cl - Y * sl, Y1 = X * sl + Y * cl; an += o.lean || 0;
        let c = q.c;
        if (odd) c = c.map((v, i) => clamp(v + o.colour[i]));
        if (o.red) c = mix3(c, [.93, .13, .07], o.red);
        if (dim < 1) c = [c[0] * dim, c[1] * dim, c[2] * dim];
        at = P.put(buf, at, x + X1 * s * dir, y + Y1 * s, P.LEGEND_Z, q.L * s, q.W * s, dir > 0 ? an : Math.PI - an, q.tex, o.clear || 0, q.seed, c);
      }
    }
    return at;
  };
})();
