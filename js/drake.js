// 遊戲三：勇者鬥惡龍。選單 →（介紹＋人數與職業設定）→ 回合制戰鬥 → 勝負。規則在 duel.js、場景在 storm.js
(() => {
  const { clamp, mix, mix3, smooth, hex } = P, { blob, tube, oval, shade, atop } = P.draw, Z = P.LEGEND_Z, TAU = Math.PI * 2, SHIFT = -.32, R = Math.random;
  const BG = [0, .1, .3, .6, 1].map(p => [p, hex('#20263a')]);
  const STORY = ['這條惡龍欺負我們的人民很久了!', '威武的勇者們阿請幫我們打倒這條惡龍!!!', '遊戲採回合制，勇者先攻，再來才是輪到惡龍', '遊戲進行到其中一方生命值歸零'];
  const ORDER = ['sword', 'mage', 'bard'], NAMES = { atk: '物攻', mag: '魔攻', def: '物防', res: '魔防', hit: '命中' };
  const UI = '開始戰鬥勇者人數玩家職業點卡片可以換血量物攻魔攻物防魔防命中率選擇技能的回合返使用造成點傷害沒有未命中次共對要幫助哪一位降低提升哪種數值蓄力詠唱中倒下了勝利全滅惡龍被打人民終於得救依然盤踞在這片土地再來場至少需有劍士法師吟遊詩冷卻還剩回復恢增加受到攻擊正在準備勇氣兩倍打出發第施放失敗動作「」（）！？……，。+-×%/0123456789＋－・：';
  const FIRE = ['#fff3b8', '#ffc53a', '#ff8a1c', '#d63a12'].map(hex);

  // ---- 介面的底板與頭像 ----
  const SLAB = { wood: ['#74451f', '#5d3617', '#8f5a2a', '#a66d36'], gold: ['#c9822a', '#b06a1c', '#e0a544', '#f0c065'], paper: ['#efdfb6', '#fff1cd', '#e6d09c', '#f6e8c4'], dim: ['#857d72', '#777065', '#938a7e', '#8a8276'], dead: ['#34333d', '#2b2a33', '#3f3e49', '#393843'], night: ['#1b1e30', '#23273c', '#161928', '#2b3048'] }, slabs = new Map();
  const slab = (kind, w, h, rim) => {
    w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h)); const key = kind + w + 'x' + h + (rim || ''); if (slabs.has(key)) return slabs.get(key); if (slabs.size > 90) slabs.clear();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = P.rng(w * 7 + h), q = Math.min(w, h), m = q * .03 + 1, cols = SLAB[kind], pts = [];
    for (const [x0, y0, x1, y1] of [[m, m, w - m, m], [w - m, m, w - m, h - m], [w - m, h - m, m, h - m], [m, h - m, m, m]]) for (let k = 0; k < 6; k++) pts.push([mix(x0, x1, (k + .06) / 6) + (r() - .5) * m, mix(y0, y1, (k + .06) / 6) + (r() - .5) * m]);
    g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.closePath(); g.globalAlpha = kind === 'night' ? .86 : 1; g.fillStyle = cols[0]; g.fill(); g.save(); g.clip(); g.lineCap = 'round';
    const n = 60 + w * h / (q * 3); for (let i = 0; i < n; i++) { const x = r() * w - w * .1, y = r() * h, L = w * (.1 + r() * .25); g.globalAlpha = kind === 'paper' ? .35 : .45; g.strokeStyle = cols[1 + (r() * 3 | 0)]; g.lineWidth = q * (.03 + r() * .07); g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y + (r() - .5) * q * .06); g.stroke(); }
    g.restore(); g.globalAlpha = 1; g.lineJoin = 'round'; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.closePath(); g.strokeStyle = rim || 'rgba(25,12,6,.75)'; g.lineWidth = rim ? q * .05 + 1 : q * .02 + 1; g.stroke(); slabs.set(key, c); return c;
  };
  const FACE = {
    sword(g) { // 劍士：帶翼的銀盔
      tube(g, [[.62, -.75, .1], [.62, .75, .12]], '#dfe9f2'); tube(g, [[.66, -.6, .03], [.66, .7, .03]], '#8fa3b8'); tube(g, [[.42, -.42, .1], [.84, -.42, .1]], '#e5ae3a');
      blob(g, [[-.75, -1], [-.62, -.5], [0, -.34], [.5, -.5], [.62, -1]], '#6d86a8'); blob(g, [[-.2, -1], [-.16, -.5], [.16, -.5], [.2, -1]], '#b8321f'); oval(g, 0, .08, .4, .45, '#f0c49a');
      for (const s of [-1, 1]) blob(g, [[s * .42, .3], [s * .8, .82], [s * .74, .4], [s * .82, .3], [s * .5, .08]], '#f3efe2');
      blob(g, [[-.48, .02], [-.5, .5], [0, .78], [.5, .5], [.48, .02], [.34, .2], [0, .28], [-.34, .2]], '#a9b9ca'); tube(g, [[0, .3, .1], [0, .76, .08]], '#e5ae3a'); oval(g, 0, .36, .09, .09, '#3aa0e0');
    },
    mage(g) { // 法師：紫色尖帽、白鬍子、法杖
      tube(g, [[-.7, -1, .1], [-.66, .5, .09]], '#7a4c24'); oval(g, -.66, .62, .19, .19, '#ff8b2e'); oval(g, -.7, .67, .09, .09, '#ffe9a0');
      blob(g, [[-.6, -1], [-.45, -.5], [0, -.34], [.5, -.5], [.68, -1]], '#5a3a8e'); oval(g, .04, 0, .38, .42, '#f3cda6'); blob(g, [[-.32, -.08], [.04, -.2], [.4, -.08], [.3, -.5], [.04, -.86], [-.24, -.5]], '#f1eee6');
      blob(g, [[-.34, .3], [-.12, .8], [.3, 1], [.62, .84], [.36, .74], [.44, .3]], '#6b46a8'); tube(g, [[-.5, .24, .13], [.04, .33, .17], [.58, .24, .13]], '#7d57bd'); tube(g, [[-.3, .38, .08], [.4, .38, .08]], '#f0b93a'); oval(g, .16, .66, .07, .07, '#ffe07a');
    },
    bard(g) { // 吟遊詩人：綠帽、羽毛、魯特琴
      blob(g, [[-.66, -1], [-.5, -.5], [0, -.34], [.5, -.5], [.66, -1]], '#2f7d58'); oval(g, 0, .02, .46, .46, '#8a4a22'); oval(g, 0, 0, .37, .42, '#f3caa0');
      blob(g, [[-.52, .26], [-.42, .58], [.1, .74], [.52, .5], [.5, .26], [0, .36]], '#3b9a6b'); blob(g, [[.36, .44], [.5, .86], [.84, 1], [.8, .7], [.52, .42]], '#f2563c'); tube(g, [[.4, .46, .03], [.74, .9, .02]], '#ffd2b8');
      g.save(); g.translate(.14, -.72); g.rotate(.5); tube(g, [[.2, 0, .12], [.86, .02, .09]], '#6b3b18'); oval(g, 0, 0, .34, .25, '#d08b3a'); oval(g, .06, 0, .09, .09, '#3a1d0c'); g.restore();
    }
  }, faces = {};
  const face = job => faces[job] ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 168; const g = c.getContext('2d'); g.translate(84, 84); g.scale(80, -80); g.lineCap = 'round'; FACE[job](g); shade(g, -1, 1, .5);
    for (const s of [-1, 1]) { oval(g, s * .15 + (job === 'mage' ? .04 : 0), .06, .045, .06, '#2a1810'); } if (job !== 'mage') { g.strokeStyle = '#9c4a30'; g.lineWidth = .04; g.beginPath(); g.arc(0, -.12, .12, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    return c;
  })();
  const statLine = u => ['atk', 'mag', 'def', 'res', 'hit'].map(k => NAMES[k] + u[k] + (k === 'res' || k === 'hit' ? '%' : ''));

  P.DrakeGame = class extends P.Stage {
    constructor(R3, o) {
      super(R3, o); this.title = '勇者鬥惡龍'; this.team = ['sword', 'mage', 'bard']; this.beds = {}; this.fx = []; this.pops = []; this.mode = 'setup'; this.todo = this.work(); this.shake = 0; this.kb = false;
    }
    *work() {
      const all = Object.values(P.JOBS); P.loadFont('Duel', UI + STORY.join('') + all.map(j => j.name + j.skills.map(s => s.name + s.note + (s.pick || []).join('')).join('')).join('') + P.DRAGON_MOVES.map(m => m[2]).join('')).then(() => { this.titled = false; this.labels = {}; if (this.aspect && this.boss) this.paint(); }); yield;
      const boss = new P.Boss(); while (!boss.build()) yield;
      this.storm = new P.Storm(); this.tex.home = this.R.image(P.paintReturn()); this.tex.home.ar = 380 / 300; yield;
      for (const j of ORDER) face(j); this.dots = {}; this.boss = boss; this.ready = true;
    }
    prepare() { if (!this.ready) this.todo.next(); }
    dot(c) { return this.dots[c] ||= (() => { const e = document.createElement('canvas'); e.width = e.height = 1; const g = e.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return this.R.image(e); })(); }
    bed(aspect) { const k = aspect.toFixed(2), B = this.beds; if (B.k === k) return; B.k = k; const s = P.buildStorm(aspect), set = (n, v) => { B[n] = this.R.layer(P.pack(v), B[n]); }; set('base', s.base); s.clouds.forEach((c, i) => { set('c' + i, c.list); B['c' + i].speed = c.speed; }); }
    open(aspect) { while (!this.ready) this.todo.next(); if (!this.titled) { const T = this.tex; if (T.title) this.R.gl.deleteTexture(T.title); T.title = this.R.image(P.paintPlate(1500, 400, 2, [['勇者鬥惡龍', 750, 196, 220, 1.08]], 93)); T.title.ar = 400 / 1500; this.titled = true; } this.aspect = aspect; this.t = 0; this.setup(); this.at_ = null; this.stand(1); }
    layout(aspect) { this.aspect = aspect; this.paint(); }
    place() { if (this.boss && this.size !== innerWidth + 'x' + innerHeight) this.paint(); else super.place(); } // 視窗大小一變就重畫介面
    setup() { Object.assign(this, { mode: 'setup', duel: null, play: null, ask: null, fx: [], pops: [], shake: 0, since: this.t }); this.hits = 0; this.paint(); this.say(STORY.join('')); }

    // ---- 介面：整塊畫在一張圖上，有變化才重畫。長度以手機寬 375、電腦寬 1280 為準 ----
    zone() {
      const W = innerWidth, H = innerHeight, tall = this.aspect < .9, set = this.mode === 'setup', u = tall ? Math.min(W / 375, H / 700) : Math.min(W / 1280, H / 720), h = (tall ? set ? 388 : 440 : set ? 320 : 292) * u;
      const x = (W - (tall ? 375 : 1280) * u) / 2, foot = x + (tall && set ? 70 : 0) * u < 56 ? 54 : 0; // 左下角的聲音按鈕會碰到介面時，底下留一條空位
      return { W, H, tall, u, h, x, top: -1 + 2 * (h + foot) / H };
    }
    box(e) { const z = this.z; return { x: ((z.x + (e.x + e.w / 2) * z.u) / z.W * 2 - 1) * this.aspect, y: z.top - (e.y + e.h / 2) * z.u / z.H * 2, hw: e.w * z.u / z.W * this.aspect, hh: e.h * z.u / z.H }; }
    cards(area, n, make) { // 1～4 位排一列，5～8 位排兩列
      const rows = area.rows || (n > 4 ? 2 : 1), cols = Math.ceil(n / rows), g = this.z.tall ? 6 : 8, w = Math.min((area.w - g * (cols - 1)) / cols, area.max || area.w * .34), h = Math.min((area.h - g * (rows - 1)) / rows, w * 1.5), left = area.x + (area.w - w * cols - g * (cols - 1)) / 2, top = area.y + (area.h - h * rows - g * (rows - 1)) / 2;
      return Array.from({ length: n }, (_, i) => ({ kind: 'card', i, x: left + i % cols * (w + g), y: top + (i / cols | 0) * (h + g), w, h, ...make(i) }));
    }
    build() {
      const { tall } = this.z, D = this.duel, els = [], txt = (x, y, w, h, s, size, o = {}) => els.push({ kind: 'text', x, y, w, h, s, size, ...o });
      if (this.mode === 'setup') {
        const n = this.team.length, [pa, co, ca, go] = tall ? [[10, 0, 355, 112], [10, 118, 355, 48], [10, 172, 355, 154], [70, 334, 235, 48]] : [[20, 0, 620, 156], [660, 0, 600, 66], [20, 166, 1240, 146], [760, 76, 400, 80]], b = tall ? 48 : 66;
        els.push({ kind: 'slab', skin: 'paper', x: pa[0], y: pa[1], w: pa[2], h: pa[3] }); STORY.forEach((s, i) => txt(pa[0] + (tall ? 12 : 26), pa[1] + pa[3] * (i + .62) / 4.24, pa[2] - (tall ? 24 : 52), 0, s, tall ? 15.5 : 25, { left: true, col: i < 2 ? '#8c1f14' : '#3a1f10' }));
        txt(co[0], co[1] + co[3] / 2, co[2] * .42, 0, '勇者人數', tall ? 21 : 32, { mid: true, col: '#ffe9a8' });
        const mid = co[0] + co[2] * .7; els.push({ kind: 'btn', skin: n > 1 ? 'gold' : 'dim', x: mid - b * 1.9, y: co[1], w: b * 1.15, h: b, s: '－', size: tall ? 26 : 34, label: '減少一位勇者', act: () => this.crew(-1) }, { kind: 'btn', skin: n < P.DUEL_MAX ? 'gold' : 'dim', x: mid + b * .75, y: co[1], w: b * 1.15, h: b, s: '＋', size: tall ? 26 : 34, label: '增加一位勇者', act: () => this.crew(1) }); txt(mid - b * .6, co[1] + b / 2, b * 1.2, 0, String(n), tall ? 30 : 44, { mid: true, col: '#fff6dc' });
        els.push(...this.cards({ x: ca[0], y: ca[1], w: ca[2], h: ca[3], ...(tall ? {} : { rows: 1, max: 190 }) }, n, i => ({ job: this.team[i], name: '玩家' + (i + 1), label: `玩家${i + 1}：${P.JOBS[this.team[i]].name}，點一下換職業`, act: () => { this.team[i] = ORDER[(ORDER.indexOf(this.team[i]) + 1) % 3]; this.say('玩家' + (i + 1) + '：' + P.JOBS[this.team[i]].name); this.paint(); } })));
        const ok = this.team.some(k => k !== 'bard'); els.push({ kind: 'btn', skin: ok ? 'gold' : 'dim', x: go[0], y: go[1], w: go[2], h: go[3], s: ok ? '開始戰鬥' : '至少需要一位劍士或法師', size: ok ? tall ? 25 : 44 : tall ? 17 : 28, label: ok ? '開始戰鬥' : '至少需要一位劍士或法師', act: () => ok && this.begin() });
        return els;
      }
      const [ms, ca, st, sk] = tall ? [[10, 0, 355, 40], [10, 46, 355, 166], [10, 216, 355, 24], [10, 244, 355, 190]] : [[20, 0, 1240, 44], [20, 52, 620, 232], [660, 52, 600, 34], [660, 92, 600, 192]], who = D.hero, ask = this.ask, pick = this.mode === 'choose';
      els.push({ kind: 'slab', skin: 'night', x: ms[0], y: ms[1], w: ms[2], h: ms[3] }); txt(ms[0] + 10, ms[1] + ms[3] / 2, ms[2] - 20, 0, this.msg || '', tall ? 17 : 26, { mid: true, col: '#fff6dc' });
      const aim = pick && ask && ask.step === 'to';
      els.push(...this.cards({ x: ca[0], y: ca[1], w: ca[2], h: ca[3] }, D.heroes.length, i => { const h = D.heroes[i], live = h.seen > 0; return { job: h.job, name: h.name, h_: h, on: aim ? live : pick && h === who, aim: aim && live, ...(aim && live ? { label: `${h.name}，血量${h.hp}/${h.max}`, act: () => this.aimAt(h) } : {}) }; }));
      if (this.mode === 'end') { const w = this.duel.over === 'win'; txt(sk[0], sk[1] + sk[3] * .2, sk[2], 0, `${w ? '勝利' : '全滅'}！共打了${D.round}回合`, tall ? 22 : 34, { mid: true, col: '#ffe9a8' }); els.push({ kind: 'btn', skin: 'gold', x: sk[0] + sk[2] * .2, y: sk[1] + sk[3] * .42, w: sk[2] * .6, h: sk[3] * .42, s: '再來一場', size: tall ? 27 : 38, label: '再來一場', act: () => this.setup() }); return els; }
      if (!pick) return els;
      const cur = { atk: D.atk(who), mag: who.mag, def: D.def(who), res: D.res(who), hit: who.hit }; txt(st[0], st[1] + st[3] / 2, st[2], 0, statLine(cur).join('　'), tall ? 13.5 : 22, { mid: true, col: '#ffe0a0' });
      const g = tall ? 6 : 8, bw = (sk[2] - g) / 2, bh = (sk[3] - g) / 2, spot = i => ({ x: sk[0] + i % 2 * (bw + g), y: sk[1] + (i >> 1) * (bh + g), w: bw, h: bh }), back = { kind: 'btn', skin: 'wood', s: '返回', size: tall ? 20 : 28, label: '返回技能', act: () => { this.ask = null; this.choose(); } };
      if (!ask) P.JOBS[who.job].skills.forEach((s, i) => { const cold = s.id === 'grove' && who.cool > 0; els.push({ kind: 'skill', ...spot(i), skin: cold ? 'dim' : 'paper', s: s.name, note: cold ? `冷卻中，還剩${who.cool}回合` : s.note, label: `${s.name}：${s.note}`, act: () => cold || this.pickSkill(s) }); });
      else if (ask.step === 'stat') { ask.skill.pick.forEach(([k, name], i) => els.push({ kind: 'btn', skin: 'paper', ...spot(i), s: name, size: tall ? 22 : 30, label: name, act: () => { ask.stat = k; ask.skill.ally ? this.toWhom() : this.run(D.act(ask.skill.id, { stat: k })); } })); els.push({ ...back, x: sk[0] + sk[2] * .25, y: sk[1] + bh + g, w: sk[2] * .5, h: bh * .75 }); }
      else { txt(sk[0], sk[1] + sk[3] * .24, sk[2], 0, '點一位勇者的卡片', tall ? 19 : 28, { mid: true, col: '#ffe9a8' }); els.push({ ...back, x: sk[0] + sk[2] * .25, y: sk[1] + sk[3] * .5, w: sk[2] * .5, h: sk[3] * .36 }); }
      return els;
    }
    paint() {
      this.size = innerWidth + 'x' + innerHeight; const z = this.z = this.zone(), k = Math.min(2, devicePixelRatio || 1), c = this.cv ||= document.createElement('canvas'), els = this.els = this.build(); c.width = Math.ceil(z.W * k); c.height = Math.ceil(z.h * k); const g = c.getContext('2d'), q = z.u * k;
      const fog = g.createLinearGradient(0, 0, 0, c.height); fog.addColorStop(0, 'rgba(10,11,20,0)'); fog.addColorStop(.2, 'rgba(10,11,20,.55)'); fog.addColorStop(1, 'rgba(10,11,20,.8)'); g.fillStyle = fog; g.fillRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, z.x * k, 0); g.scale(z.u, z.u); g.textBaseline = 'middle'; g.lineJoin = 'round';
      const write = (s, x, y, size, max, o = {}) => { g.font = `700 ${size}px ${P.FONT}`; const w = g.measureText(s).width; if (w > max) g.font = `700 ${size * max / w}px ${P.FONT}`; g.textAlign = o.mid ? 'center' : 'left'; if (o.rim) { g.strokeStyle = o.rim; g.lineWidth = size * .2; g.strokeText(s, x, y); } g.fillStyle = o.col || '#3a1f10'; g.fillText(s, x, y); };
      const wrap = (s, x, y, size, max, lh, col) => { g.font = `700 ${size}px ${P.FONT}`; const rows = []; let r = ''; for (const ch of s.match(/[\d~%]+|./g)) { if (g.measureText(r + ch).width > max && !'，。）'.includes(ch)) { rows.push(r); r = ''; } r += ch; } rows.push(r); rows.forEach((r, i) => write(r, x, y + (i - (rows.length - 1) / 2) * lh, size, max, { mid: true, col })); };
      const board = (kind, e, rim) => g.drawImage(slab(kind, e.w * q, e.h * q, rim), e.x, e.y, e.w, e.h);
      for (const e of els) {
        if (e.kind === 'slab') board(e.skin, e);
        else if (e.kind === 'text') write(e.s, e.mid ? e.x + e.w / 2 : e.x, e.y, e.size, e.w, { ...e, rim: e.col === '#ffe9a8' || e.col === '#ffe0a0' ? '#241409' : 0 });
        else if (e.kind === 'btn') { board(e.skin, e); write(e.s, e.x + e.w / 2, e.y + e.h * .52, e.size, e.w * .9, { mid: true, ...(e.skin === 'gold' || e.skin === 'wood' ? { col: '#fff3d0', rim: '#4a230b' } : {}) }); }
        else if (e.kind === 'skill') { board(e.skin, e); const s = z.tall ? 1 : 1.42; write(e.s, e.x + e.w / 2, e.y + e.h * .27, 20 * s, e.w * .92, { mid: true, col: '#7c1d12' }); wrap(e.note, e.x + e.w / 2, e.y + e.h * .67, 12.5 * s, e.w * .9, 16.5 * s); }
        else { // 勇者卡片
          const h = e.h_, dead = h && h.seen <= 0, s = Math.min(e.w / 84, e.h / (h ? 80 : 70)), wide = e.w / s, tall = e.h / s; board(dead ? 'dead' : 'wood', e, e.on ? '#ffd257' : 0); g.save(); g.translate(e.x, e.y); g.scale(s, s); if (dead) { g.globalAlpha = .45; g.filter = 'grayscale(1)'; }
          const cx = wide / 2, y0 = (tall - (h ? 80 : 70)) / 2; g.drawImage(face(e.job), cx - 40, y0 + 2, 40, 40); g.filter = 'none'; const col = '#fff3d0', rim = '#331808';
          write(e.name, cx + 1, y0 + 14, 13, 39, { col, rim }); write(P.JOBS[e.job].short, cx + 1, y0 + 30, 12, 39, { col: '#ffd77a', rim }); g.globalAlpha = 1;
          if (!h) write(P.JOBS[e.job].name, cx, y0 + 55, 11.5, wide - 8, { mid: true, col, rim });
          else { e.bar = { x: e.x + (cx - 36) * s, y: e.y + (y0 + 43) * s, w: 72 * s, h: 7 * s }; const st = this.marks(h); write(dead ? '倒下了' : `${h.seen}/${h.max}`, cx, y0 + 56.5, 12, wide - 8, { mid: true, col: dead ? '#b9b4bd' : h.seen < h.max * .3 ? '#ff9a80' : col, rim }); if (st && !dead) write(st, cx, y0 + 68, 10.5, wide - 6, { mid: true, col: '#a8f0ff', rim }); }
          g.restore();
        }
      }
      g.setTransform(1, 0, 0, 1, 0, 0); if (this.tex.panel) this.R.gl.deleteTexture(this.tex.panel); this.tex.panel = this.R.image(c);
      const hw = (z.tall ? 23 : 34) * z.u / z.H * 2; this.home = { hw, hh: hw * this.tex.home.ar }; this.home.x = this.aspect - hw * 1.2; this.home.y = .985 - this.home.hh - P.corner * 2 / z.H; this.hud();
      this.buttons([...els.filter(e => e.act).map(e => ({ label: e.label, box: this.box(e), act: ev => { if (this.t < this.since + .2) return; this.kb = ev.detail === 0; e.act(); } })), { label: '回首頁', box: this.home, act: () => this.quit() }], this.on && this.kb && this.mode !== 'play');
    }
    marks(h) { return [h.charge ? h.charge === 'wave' ? '蓄力中' : '詠唱中' : '', h.courage ? '勇氣' + Math.min(2, h.courage) : '', h.grove ? (h.grove.kind === 'def' ? '物防×2' : '魔防×2') : ''].filter(Boolean).join(' '); }
    hud() { // 上方惡龍的名字、血量與數值
      const z = this.z, D = this.duel; if (!D) return; const [w, h] = z.tall ? [300, 64] : [620, 84], k = Math.min(2, devicePixelRatio || 1) * z.u, c = this.hv ||= document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d'), s = z.tall ? 1 : 1.35, d = D.dragon; g.scale(k, k); g.drawImage(slab('night', w * k, h * k), 0, 0, w, h); g.textBaseline = 'middle';
      const put = (t, x, y, size, al, col) => { g.font = `700 ${size}px ${P.FONT}`; g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); }; put('惡龍', 14, 15 * s, 18 * s, 'left', '#ff8f6e'); put(`${d.seen}/${d.max}`, w - 14, 15 * s, 16 * s, 'right', '#fff3d0'); put(statLine(d).join('　'), w / 2, 51 * s, 13 * s, 'center', '#cfd3e2');
      if (this.tex.hud) this.R.gl.deleteTexture(this.tex.hud); this.tex.hud = this.R.image(c); const px = z.tall ? z.x + 10 * z.u : (z.W - w * z.u) / 2, box = (x, y, bw, bh) => ({ x: ((x + bw / 2) / z.W * 2 - 1) * this.aspect, y: 1 - (y + bh / 2) / z.H * 2, hw: bw / z.W * this.aspect, hh: bh / z.H }); this.hudBox = box(px, 8 * z.u, w * z.u, h * z.u); this.hpBox = box(px + 14 * z.u, (8 + 28 * s) * z.u, (w - 28) * z.u, 11 * s * z.u);
    }

    // ---- 流程 ----
    crew(d) { const n = this.team.length; if (d > 0 && n < P.DUEL_MAX) this.team.push(ORDER[n % 3]); else if (d < 0 && n > 1) this.team.pop(); else return; this.say(`勇者人數${this.team.length}`); this.paint(); }
    begin() { const D = this.duel = new P.Duel(this.team); for (const u of [...D.heroes, D.dragon]) u.seen = u.show = u.hp; this.turn(); }
    turn() { // 換下一個行動者
      const D = this.duel, h = D.hero; this.ask = null; this.play = null;
      if (D.over) { P.sfx(D.over); this.mode = 'end'; this.since = this.t; this.msg = D.over === 'win' ? '惡龍被打倒了，人民終於得救了！' : '勇者全滅了……惡龍依然盤踞在這片土地'; this.say(this.msg); return this.paint(); }
      if (!h) this.run(D.dragonAct()); else if (h.charge) this.run(D.act()); else this.choose();
    }
    choose() { const h = this.duel.hero; this.mode = 'choose'; this.since = this.t; this.msg = `第${this.duel.round}回合　輪到${h.name}（${P.JOBS[h.job].short}），選擇技能`; this.say(this.msg); this.paint(); }
    pickSkill(s) { if (s.pick) { this.ask = { skill: s, step: 'stat' }; this.msg = s.ally ? '要提升哪種數值？' : '要降低惡龍的哪種數值？'; } else if (s.ally) { this.ask = { skill: s }; return this.toWhom(); } else return this.run(this.duel.act(s.id)); this.since = this.t; this.say(this.msg); this.paint(); }
    toWhom() { this.ask.step = 'to'; this.since = this.t; this.msg = `「${this.ask.skill.name}」要幫助哪一位？`; this.say(this.msg); this.paint(); }
    aimAt(h) { const { skill, stat } = this.ask; this.run(this.duel.act(skill.id, { to: h, stat })); }
    run(out) {
      const LEAD = { smash: .5, wave: .75, blaze: .75, combo: .35, mountain: .7, inferno: 1, fire: .95, claw: .55, tail: .6, burn: .7, smoke: .6 }, lead = out.charging ? .5 : LEAD[out.id] || .45, gap = out.id === 'combo' ? .17 : .07, beast = out.who === this.duel.dragon;
      this.mode = 'play'; this.ask = null; this.since = this.t; this.play = { out, at: this.t, i: 0, lead, gap, end: lead + Math.max(0, out.events.length - 1) * gap + (beast ? 1.05 : 1.15), beast };
      this.msg = out.charging ? `${out.who.name}使用「${out.name}」，正在${out.id === 'wave' ? '蓄力' : '詠唱'}……` : `${out.who.name}使用「${out.name}」！` + (beast ? `（${out.nth}/${this.duel.times}）` : ''); this.say(this.msg); this.cast(out); this.paint();
    }
    spot(u) { if (u === this.duel.dragon) return { x: this.boss.at.x, y: this.boss.at.y + this.boss.at.s * .1, s: this.boss.at.s * 1.5 }; const e = this.els.find(e => e.h_ === u), b = this.box(e); return { ...b, s: b.hh }; }
    add(kind, o, life = .8, wait = 0) { this.fx.push({ kind, at: this.t + wait, life, seed: R() * 1e4 | 0, ...o }); }
    cast(out) { // 出招當下的特效與音效
      if (out.charging) P.sfx('charge'); else if (out.id === 'combo') out.events.forEach((e, i) => P.sfx('slash', .25 + i * .17)); else if (out.id === 'smash') P.sfx('slash', .3); else P.sfx({ blaze: 'fireball', mountain: 'rock', wave: 'wave' }[out.id] || (out.who === this.duel.dragon ? out.id : 'chime'));
      const D = this.duel.dragon, a = this.spot(out.who), b = this.spot(D), id = out.id, up = (cols, big = 1) => this.add('rise', { ...a, s: a.s * big, cols }, 1.2);
      if (out.who === D) {
        const m = this.boss.point(0, 2.85), hit = out.events.map(e => this.spot(e.to));
        if (id === 'inferno') this.add('cone', { x: m.x, y: m.y, to: { x: 0, y: this.z.top - .35 }, wide: this.aspect * .95 }, 1.5, .2); else if (id === 'fire') this.add('cone', { x: m.x, y: m.y, to: hit[0], wide: hit[0].hw * .8 }, 1.4, .2);
        else if (id === 'claw') [-1, 0, 1].forEach(i => this.add('slash', { x: hit[0].x + i * hit[0].hw * .5, y: hit[0].y, s: hit[0].hh * 1.5, a: -1.9, cols: ['#ffd9c0', '#ff4a2e', '#b3130c'] }, .5, .42)); else if (id === 'tail') this.add('slash', { x: 0, y: this.z.top - .32, s: this.aspect * .95, a: .06, cols: ['#8d8aa6', '#4a475c', '#d9d6ea'], fat: 1.6 }, .7, .4);
        else if (id === 'scale') this.add('rise', { ...b, cols: ['#b58cff', '#6b4bd0', '#e6d8ff'] }, 1.4); else if (id === 'breath') this.add('rise', { ...b, cols: ['#7df0a0', '#2fae6a', '#e2ffe0'] }, 1.4);
        else if (id === 'burn') this.add('ball', { x0: m.x, y0: m.y, x: hit[0].x, y: hit[0].y, s: .06, cols: FIRE }, .7); else if (id === 'smoke') this.add('smoke', { x: 0, y: this.z.top - .3 }, 2);
        return;
      }
      if (out.failed && ['courage', 'gale', 'grove', 'spring', 'summer', 'autumn', 'winter'].includes(id)) return; // 沒施放成功就沒有光芒
      if (out.charging) up(id === 'wave' ? ['#bfe6ff', '#5fb0ff', '#ffffff'] : ['#ffc53a', '#ff7a1c', '#fff3b8']);
      else if (id === 'smash') this.add('slash', { ...b, s: b.s * 1.2, a: -.75, cols: ['#ffffff', '#ffe08a', '#ffb52e'], fat: 1.3 }, .7, .3);
      else if (id === 'combo') out.events.forEach((e, i) => this.add('slash', { x: b.x + (R() - .5) * b.s, y: b.y + (R() - .5) * b.s, s: b.s * .7, a: R() * TAU, cols: e.type === 'hit' ? ['#ffffff', '#ffd35a', '#ff9c2e'] : ['#9fb0c8', '#6b7a94', '#c8d4e6'] }, .35, .25 + i * .17));
      else if (id === 'wave') this.add('moon', { x0: a.x, y0: a.y, x: b.x, y: b.y, s: b.s * .8, cols: ['#ffffff', '#8fd4ff', '#3f8cff'] }, .85);
      else if (id === 'blaze') this.add('ball', { x0: a.x, y0: a.y, x: b.x, y: b.y, s: b.s * .42, cols: FIRE }, .75);
      else if (id === 'mountain') this.add('rock', { x: b.x, y: b.y, s: b.s * 1.1 }, 1.5);
      else if (id === 'courage') up(['#ff6a4a', '#ffd257', '#ffffff']); else if (id === 'gale') up(['#d9fff0', '#7fe0c0', '#ffffff'], 1.2); else if (id === 'grove') up(['#6fbf4a', '#2f7d3a', '#c8ec7a']);
      else { const cols = { spring: ['#ffc0d8', '#ff8fb8', '#fff0f5'], summer: ['#ffd23c', '#ff9a2e', '#fff3a8'], autumn: ['#e0702a', '#f0b040', '#a8d860'], winter: ['#dff4ff', '#8fd0ff', '#ffffff'] }[id], to = out.events[0].to, s = this.spot(to); this.add('rise', { ...s, cols, petal: 1, fall: id === 'winter' }, 1.4); }
    }
    impact(e) { // 傷害、補血、數值變化落在對象身上
      P.sfx(e.type === 'hit' ? e.to === this.duel.dragon ? 'hit' : 'hurt' : e.type === 'miss' ? e.to === this.duel.dragon || this.play.beast ? 'miss' : 'fail' : { up: 'buff', down: 'debuff', heal: 'heal' }[e.type]); if (e.type === 'hit' && !e.left && e.to !== this.duel.dragon) P.sfx('down', .15);
      const D = this.duel.dragon, p = this.spot(e.to), big = e.to === D, y = big ? p.y + p.s * .3 : p.y + p.hh * .2, x = big ? p.x + (R() - .5) * p.s * 1.3 : p.x, size = this.z.tall ? .042 : .06, pop = (s, col, k = 1) => this.pops.push({ s, col, x, y, h: size * k * (big ? 1.35 : 1), max: big ? this.aspect * .5 : p.hw * 1.25, at: this.t });
      if (e.type === 'hit') { e.to.seen = e.left; pop(String(e.n), big ? '#ffe9a8' : '#ff8a70', 1.15); this.shake = Math.max(this.shake, big ? .5 : .8); if (big) this.hits = 1; this.add('burst', { x, y: big ? p.y : p.y, s: big ? p.s * .7 : p.hh, cols: big ? ['#fff3d0', '#ffc53a', '#c9d2e8'].map(hex) : FIRE }, .5); }
      else if (e.type === 'miss') pop(big || this.play.beast ? '未命中' : '失敗', '#c8d0de', .8); else if (e.type === 'heal') { e.to.seen = e.left; pop('+' + e.n, '#9df5a8'); } else pop(e.text, e.type === 'up' ? '#a8f0ff' : '#d8a0ff', .72);
      if (big) this.hud();
    }
    sum(out) { // 出招結果的一句話
      const ev = out.events, hit = ev.filter(e => e.type === 'hit'), all = hit.reduce((s, e) => s + e.n, 0), D = this.duel.dragon, down = ev.filter(e => e.to !== D && e.left === 0).map(e => e.to.name);
      if (out.charging) return this.msg; if (out.id === 'combo') return `「十連擊」命中${hit.length}次，共造成${all}點傷害`; if (down.length) return `「${out.name}」！${down.join('、')}倒下了`;
      if (hit.length) return ev.length > 1 ? `「${out.name}」擊中${hit.length}位勇者！` : `「${out.name}」對${hit[0].to.name}造成${all}點傷害`; const e = ev[0]; return e.type === 'miss' ? `「${out.name}」${out.who !== D && e.to !== D ? '施放失敗' : '沒有命中'}` : e.type === 'heal' ? `${e.to.name}恢復${e.n}點血量` : ev.length > 1 ? `「${out.name}」！勇者全體${e.text}` : `${e.to.name}${e.text}`;
    }
    stand(k) { // 惡龍站的位置：上方資訊列和下方介面之間
      const z = this.z, top = this.mode === 'setup' ? z.tall ? .86 : .98 : z.tall ? .82 : .8, room = top - z.top, s = Math.min(room / (z.tall ? 3.9 : 3.7), this.aspect * .3), to = { x: 0, y: z.top + room * .5 + (z.tall ? -.02 : -.1 * s), s, dir: 1 }, a = this.at_ ||= { ...to }; for (const n of ['x', 'y', 's']) a[n] = mix(a[n], to[n], k); this.boss.at = { ...a };
    }
    update(dt) {
      this.t += dt; const t = this.t, B = this.boss, D = this.duel, pose = B.pose, p = this.play; B.update(dt); this.storm.update(dt, this.aspect); this.shake = Math.max(0, this.shake - dt * 2.6); this.hits = Math.max(0, this.hits - dt * 4); this.stand(Math.min(1, dt * 5));
      if (D) for (const u of [...D.heroes, D.dragon]) u.show += (u.seen - u.show) * Math.min(1, dt * 7);
      Object.assign(pose, { claw: 0, tail: 0, mouth: 0 }); B.lean = 0; this.glow = 0;
      if (p) {
        const e = t - p.at, id = p.out.id, bump = (a, b) => Math.sin(clamp((e - a) / (b - a)) * Math.PI);
        if (p.beast) {
          const q = this.calm.matches ? .3 : 1; B.at.y += .02 * bump(0, .4); B.at.s *= 1 + .1 * q * bump(.1, 1.3);
          if (id === 'claw') { pose.claw = 1.1 * bump(0, .45) - 1.5 * bump(.4, .95); B.at.y -= .12 * q * bump(.3, .9); B.lean = .16 * bump(.3, .9); } else if (id === 'tail') { pose.tail = 1.5 * Math.sin(clamp(e / 1.1) * TAU); B.lean = -.12 * bump(.2, 1); }
          else if (['inferno', 'fire', 'burn', 'smoke'].includes(id)) pose.mouth = e > .12 && e < 1.5 ? 1 : 0; else { this.glow = bump(0, 1.6); this.tint = id === 'scale' ? [.62, .45, 1] : [.4, 1, .6]; pose.mouth = id === 'breath' && e < 1.2 ? 1 : 0; }
        }
        const ev = p.out.events; while (p.i < ev.length && e >= p.lead + p.i * p.gap) { this.impact(ev[p.i++]); if (p.i === ev.length) { this.msg = this.sum(p.out); this.say(this.msg); } if (p.i === ev.length || ev[p.i - 1].to !== D.dragon) this.paint(); }
        if (e > p.end) this.turn();
      }
      this.fx = this.fx.filter(f => t < f.at + f.life); this.pops = this.pops.filter(o => t < o.at + 1.15);
    }

    // ---- 特效筆觸 ----
    drawFx() {
      const t = this.t, list = this.fx.filter(f => t >= f.at); if (list.length) this.strokes(list.length * 260, buf => {
        let at = 0; const put = (x, y, L, W, a, i, clear, c) => { if (clear < 1) at = P.put(buf, at, x, y, Z, L, W, a, i & 3, Math.max(0, clear), .5, c); };
        for (const f of list) {
          const k = (t - f.at) / f.life, r = P.rng(f.seed), cols = (f.cols || FIRE).map(c => typeof c === 'string' ? hex(c) : c), any = () => cols[r() * cols.length | 0], out = 1 - Math.pow(1 - k, 2.4);
          if (f.kind === 'slash') for (let i = 0; i < 70; i++) { const u = r(), v = (r() - .5), head = k * 2.4; if (u > head) { continue; } const w = Math.sin(u * Math.PI), X = (u * 2 - 1) * f.s, Y = (w * .32 + v * .13 * w * (f.fat || 1)) * f.s, c = Math.cos(f.a), n = Math.sin(f.a); put(f.x + X * c - Y * n, f.y + X * n + Y * c, f.s * .13, f.s * .022 * w * (f.fat || 1) + .002, f.a + (.5 - u) * .95, i, smooth(.45, 1, k + (1 - u) * .15), any()); }
          else if (f.kind === 'moon') { const e = smooth(0, .88, k), cx = mix(f.x0, f.x, e), cy = mix(f.y0, f.y, e), s = f.s * (.35 + .75 * e); for (let i = 0; i < 130; i++) { const b = (r() * 2 - 1) * 1.25, d = r(), w = Math.cos(b * 1.2); put(cx + Math.sin(b) * s, cy + Math.cos(b) * s * .62 - s * .4 - d * w * s * .3, s * .15, s * .03, -b * .7, i, smooth(.86, 1, k) + d * .5, cols[Math.min(2, d * 3 | 0)]); } }
          else if (f.kind === 'ball') { const e = Math.pow(k, 1.3); for (let i = 0; i < 150; i++) { const lag = i < 60 ? r() * .28 * (1 - i / 60) + .02 : 0, q = Math.max(0, e - lag), h = Math.sin(q * Math.PI) * .12, a = r() * TAU + t * 5, d = Math.sqrt(r()) * f.s * (lag ? .6 : 1), l = f.s * (lag ? .22 : .32); put(mix(f.x0, f.x, q) + Math.cos(a) * d, mix(f.y0, f.y, q) + h + Math.sin(a) * d, l, l * .45, a + 1.5, i, lag * 2.6, cols[clamp(Math.floor(d / f.s * 3.2 + lag * 5 + r() * .8), 0, 3)]); } }
          else if (f.kind === 'burst') for (let i = 0; i < 46; i++) { const a = r() * TAU, d = f.s * (.2 + r()) * out, L = f.s * .16 * (1 - k * .6); put(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * .85, L, L * .26, a, i, smooth(.35, 1, k), any()); }
          else if (f.kind === 'rise') { const w = f.hw || f.s, h = f.hh || f.s; for (let i = 0; i < 110; i++) { const wait = r() * .4, q = clamp((k - wait) / .6), a = r() * TAU + k * 5, y = (f.fall ? 1.3 - q * 2.3 : -1 + q * 2.3) * h, L = (f.petal ? .1 : .16) * Math.min(w, h) * (.6 + r() * .8); if (q <= 0) continue; put(f.x + Math.cos(a) * w * (.75 + r() * .4), f.y + y, L, L * (f.petal ? .5 : .2), f.petal ? a * 2 : 1.57, i, 1 - .9 * Math.sin(q * Math.PI), any()); } }
          else if (f.kind === 'cone') { const dx = f.to.x - f.x, dy = f.to.y - f.y, grow = smooth(0, .4, k), end = smooth(.72, 1, k), rows = []; for (let i = 0; i < 250; i++) { const v = .6 + r() * .6, q = (r() + t * v * 1.5) % 1, u = q * grow, s = (r() + r() - 1); if (q < end) { continue; } const L = mix(.02, .11, u) * (.6 + r() * .6), hue = clamp(u * 2.6 + Math.abs(s) * 1.1 + r() * .7, 0, 3); rows.push([u, f.x + dx * u + s * f.wide * Math.pow(u, 1.1), f.y + dy * u + Math.sin(t * 9 + i) * .015, L, L * .42, Math.atan2(dy, dx + s * f.wide), i, smooth(.85, 1, q) * .6, mix3(cols[hue | 0], cols[Math.min(3, (hue | 0) + 1)], hue % 1)]); } rows.sort((a, b) => b[0] - a[0]).forEach(([, ...v]) => put(...v)); }
          else if (f.kind === 'rock') { const land = .45, e = clamp(k / land), y = f.y + (1 - e * e) * 1.7, gone = smooth(.62, .95, k); if (gone < 1) for (let i = 0; i < 190; i++) { const v = Math.sqrt(r()), x = (r() * 2 - 1) * v, l = clamp(.5 - x * .45 + (r() - .5) * .4), snow = v < .3; put(f.x + x * f.s * 1.05, y + (.75 - v * 1.35) * f.s, f.s * .15, f.s * .055, (x > 0 ? -.9 : .9) + (r() - .5) * .5, i, gone, snow ? mix3(hex('#aeb9cc'), [1, 1, 1], l) : mix3(hex('#2e2a30'), hex('#9c8c78'), l)); }
            if (k > land) { const q = (k - land) / (1 - land), o = 1 - Math.pow(1 - q, 2); for (let i = 0; i < 60; i++) { const a = r() * Math.PI, d = f.s * (.5 + r()) * o * 1.3, L = f.s * .15 * (.5 + r()); put(f.x + Math.cos(a) * d, f.y - f.s * .5 + Math.sin(a) * d * .5, L, L * .5, a, i, .25 + .75 * smooth(.3, 1, q), mix3(hex('#6f6458'), hex('#c4b59c'), r())); } } }
          else if (f.kind === 'smoke') for (let i = 0; i < 230; i++) { const x = (r() * 2 - 1) * this.aspect * 1.1, y = f.y + (r() * 2 - 1) * .6, L = .09 + r() * .1, late = r() * .25; put(x + Math.sin(k * 2 + i) * .06, y + k * .16, L, L * .7, r() * 3, i, 1 - .55 * smooth(late, late + .25, k) * (1 - smooth(.6, 1, k)), mix3(hex('#24232e'), hex('#77758a'), r())); }
        }
        return at;
      });
    }
    bar(b, v, c) { this.sprite(this.dot('#120b0c'), b.x, b.y, b.hw + .004, b.hh + .004); this.sprite(this.dot('#4a2320'), b.x, b.y, b.hw, b.hh); v = clamp(v); if (v > .002) { this.sprite(this.dot(c), b.x - b.hw * (1 - v), b.y, b.hw * v, b.hh); this.sprite(this.dot('#ffffff'), b.x - b.hw * (1 - v), b.y + b.hh * .5, b.hw * v, b.hh * .22, 0, 1, .28); } }
    draw(time, after, fill) {
      const { t, storm: S, aspect: A, z, tex: T } = this, B = this.beds, calm = this.calm.matches, q = calm ? 0 : this.shake * .028, D = this.duel, won = this.mode === 'end' && D.over === 'win' ? smooth(.2, 2.4, t - this.since) : 0, soft = calm ? .35 : 1; this.bed(A);
      this.R.begin({ x: Math.sin(t * 71) * q * 3, y: Math.cos(t * 57) * q * 3, z: 0, pitch: 0, roll: 0, shift: SHIFT }, time, BG, BG);
      this.R.strokes(B.base, 2); this.R.strokes(B.c0, 1, { drift: time * B.c0.speed }); if (S.flash > .01) this.sprite(this.dot('#b9c8ff'), 0, 0, A * 1.1, 1.1, 0, 1, S.flash * .3 * soft);
      if (S.bolt && !won) this.strokes(S.bolt.segs.length * 2, b => S.writeBolt(b)); this.R.strokes(B.c1, 1, { drift: time * B.c1.speed });
      if (won) this.sprite(this.dot('#ffd9a0'), 0, 0, A * 1.1, 1.1, 0, 1, won * .3);
      const rain = Math.round((160 + 130 * Math.min(A, 2)) * (1 - won)); if (rain) this.strokes(210, b => S.writeRain(b, calm ? time * .3 : time, A, rain >> 1));
      const boss = this.boss; if (won < 1) this.strokes(boss.count, b => boss.paint(b, time, { hit: this.hits, tint: this.tint, glow: this.glow, gone: won }));
      if (rain) this.strokes(420, b => S.writeRain(b, (calm ? time * .3 : time) * 1.15 + 4, A, rain));
      if (S.flash > .01) this.sprite(this.dot('#dfe6ff'), 0, 0, A * 1.1, 1.1, 0, 1, S.flash * .1 * soft);
      if (this.mode === 'setup') { const hw = z.tall ? Math.min(A * .62, .4) : Math.min(.5, A * .3), hh = hw * T.title.ar; this.sprite(T.title, z.tall ? -A * .1 : -A + hw + .05, .97 - hh, hw, hh); }
      this.sprite(T.panel, 0, z.top - z.h / z.H, A, z.h / z.H);
      if (D) { for (const e of this.els) if (e.bar && e.h_.show > .3) this.bar(this.box(e.bar), e.h_.show / e.h_.max, e.h_.seen < e.h_.max * .3 ? '#e8432e' : '#5fc24a'); const h = this.hudBox; this.sprite(T.hud, h.x, h.y, h.hw, h.hh); this.bar(this.hpBox, D.dragon.show / D.dragon.max, '#d8372a'); }
      const H = this.home; this.sprite(T.home, H.x, H.y, H.hw, H.hh); this.drawFx();
      for (const o of this.pops) { const k = (t - o.at) / 1.15, l = this.label(o.s, o.col), h = Math.min(o.h, o.max / l.ar), s = k < .16 ? .5 + 3.6 * k : 1.08 - .08 * smooth(.16, .3, k); this.text(l, o.x, o.y + .11 * smooth(0, 1, k), h * s, 0, 1 - smooth(.75, 1, k)); }
      if (this.mode === 'end') { const k = smooth(won ? .9 : .1, won ? 1.6 : .8, t - this.since), l = this.label(D.over === 'win' ? '勝利！' : '全滅……', D.over === 'win' ? '#ffe07a' : '#c9b6d8'), h = Math.min(.17, A * .7 / l.ar); if (k > 0) this.text(l, 0, (z.top + .8) / 2, h * (.8 + .2 * k), 0, k); }
      after(); this.R.finish(0, fill);
    }
  };
})();
