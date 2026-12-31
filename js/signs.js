// 兩塊木牌：畫在 2D canvas 上，再當成貼圖放進場景
(() => {
  const FONT = '"LXGW WenKai TC","Duel","River0","River1","River2","River3","DFKai-SB","BiauKai","Kaiti TC","STKaiti",serif';
  const make = (w, h, read) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: !!read }); g.lineCap = 'round'; return [c, g]; };
  const WOOD = ['#5d3617', '#74451f', '#8f5a2a', '#a66d36', '#b98245', '#c9965a'];

  P.FONT = FONT;
  // 向 Google Fonts 只要用得到的字；要不到就用系統的楷體
  P.loadFont = async (name, text) => { try {
    const css = await (await fetch('https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@700&text=' + encodeURIComponent([...new Set(text)].sort().join('')))).text();
    document.fonts.add(await new FontFace(name, css.match(/url\([^)]+\)/)[0], { weight: '700' }).load());
  } catch (e) { console.warn(e); } };

  // 一塊木板：沿木紋一筆一筆疊
  const plank = (g, r, x, y, w, h, vertical) => {
    g.save();
    if (vertical) { g.translate(x + w, y); g.rotate(Math.PI / 2); [w, h] = [h, w]; } else g.translate(x, y);
    g.beginPath(); g.moveTo(r() * 8, 3);
    for (let i = 1; i <= 8; i++) g.lineTo(w * i / 8 - (i === 8 ? r() * 8 : 0), r() * 5);
    for (let i = 0; i <= 5; i++) g.lineTo(w - r() * 12, h * i / 5);
    for (let i = 8; i >= 0; i--) g.lineTo(w * i / 8, h - r() * 5);
    for (let i = 5; i >= 0; i--) g.lineTo(r() * 12, h * i / 5);
    g.closePath(); g.fillStyle = WOOD[1]; g.fill(); g.clip();
    const base = r() * 1.2, knots = w > h * 3 ? [[w * (.12 + r() * .2), h * (.3 + r() * .4)], [w * (.7 + r() * .2), h * (.3 + r() * .4)]] : [];
    const bend = (px, py) => knots.reduce((s, k) => s + (py < k[1] ? -1 : 1) * h * .16 * Math.exp(-((px - k[0]) ** 2) / (h * h * .12) - ((py - k[1]) ** 2) / (h * h * .12)), py);
    for (let i = 0; i < h * 3; i++) {
      const py = r() * h, x0 = r() * w * 1.2 - w * .2, len = w * (.12 + r() * .4), t = 1 - py / h;
      g.strokeStyle = WOOD[Math.max(0, Math.min(5, Math.round(base + t * 2.2 + r() * 2.2)))];
      g.globalAlpha = .3 + r() * .5; g.lineWidth = h * (.012 + r() * .04);
      g.beginPath(); for (let k = 0; k <= 12; k++) { const px = x0 + len * k / 12; g.lineTo(px, bend(px, py)); } g.stroke();
    }
    g.globalAlpha = .85;
    knots.forEach(k => { g.strokeStyle = WOOD[0]; for (let i = 0; i < 3; i++) { g.lineWidth = h * .025; g.beginPath(); g.ellipse(k[0], k[1], h * (.05 + i * .055), h * (.025 + i * .035), 0, 0, 7); g.stroke(); } });
    g.globalAlpha = .75; g.lineWidth = h * .05; g.strokeStyle = '#e8bd7d'; g.beginPath(); g.moveTo(0, 4); g.lineTo(w, 4); g.stroke();
    g.lineWidth = h * .08; g.strokeStyle = '#2e190b'; g.beginPath(); g.moveTo(0, h - 2); g.lineTo(w, h - 2); g.stroke();
    g.restore();
  };
  const nail = (g, x, y, s) => {
    g.fillStyle = '#23160e'; g.beginPath(); g.arc(x + s * .2, y + s * .25, s, 0, 7); g.fill();
    g.fillStyle = '#8b8377'; g.beginPath(); g.arc(x, y, s * .8, 0, 7); g.fill();
    g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(x - s * .25, y - s * .25, s * .28, 0, 7); g.fill();
  };
  // 顏料寫的字：刻痕陰影＋厚塗亮面
  const letter = (g, r, text, cx, cy, size, space) => {
    const [c, q] = make(g.canvas.width, g.canvas.height), chars = space ? [...text] : [text], step = size * (space || text.length * .8); // space 為 0：照字型本身的字寬排
    const put = (ctx, dx, dy) => chars.forEach((ch, i) => { const x = cx + (i - (chars.length - 1) / 2) * step + dx; ctx.fillText(ch, x, cy + dy); ctx.strokeText(ch, x, cy + dy); });
    for (const k of [g, q]) { k.font = `700 ${size}px ${FONT}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.lineWidth = size * .004; }
    g.fillStyle = g.strokeStyle = '#2b1508'; g.globalAlpha = .9; put(g, size * .03, size * .038); g.globalAlpha = 1;
    q.fillStyle = q.strokeStyle = '#fbe9bf'; put(q, 0, 0);
    q.globalCompositeOperation = 'source-atop';
    const w = step * chars.length;
    for (let i = 0; i < 90 * text.length; i++) {
      const x = cx + (r() - .5) * w, y = cy + (r() - .5) * size * 1.1, a = -.5 + (r() - .5) * .7, L = size * (.04 + r() * .09);
      q.strokeStyle = ['#fffbe8', '#f5d79a', '#eec27c', '#fff3d2'][r() * 4 | 0]; q.globalAlpha = .55; q.lineWidth = size * (.012 + r() * .02);
      q.beginPath(); q.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); q.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); q.stroke();
    }
    g.drawImage(c, 0, 0);
  };

  P.paintHomeSign = () => {
    const [c, g] = make(1024, 860), r = P.rng(21);
    plank(g, r, 190, 40, 84, 830, true); plank(g, r, 750, 40, 84, 830, true);
    [[24, 96, 976], [44, 252, 950], [18, 408, 984]].forEach(([x, y, w]) => plank(g, r, x, y, w, 152));
    [172, 328, 484].forEach(y => { nail(g, 232, y, 11); nail(g, 792, y, 11); });
    // 向前的箭頭：和招牌字一樣是刻痕陰影＋厚塗亮面
    const [a, q] = make(1024, 860), arrow = k => { k.lineJoin = 'round'; k.lineWidth = 22; k.beginPath(); for (const p of [[510, 134], [696, 340], [574, 332], [570, 522], [456, 526], [450, 334], [328, 344]]) k.lineTo(...p); k.closePath(); k.fill(); k.stroke(); };
    g.save(); g.translate(11, 14); g.fillStyle = g.strokeStyle = '#2b1508'; g.globalAlpha = .9; arrow(g); g.restore();
    q.fillStyle = q.strokeStyle = '#fbe9bf'; arrow(q); q.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 260; i++) { const x = 310 + r() * 400, y = 115 + r() * 430, L = 14 + r() * 34; q.strokeStyle = ['#fffbe8', '#f5d79a', '#eec27c', '#fff3d2'][r() * 4 | 0]; q.globalAlpha = .55; q.lineWidth = 4 + r() * 8; q.beginPath(); q.moveTo(x + (r() - .5) * 14, y + L); q.lineTo(x + (r() - .5) * 14, y - L); q.stroke(); }
    g.drawImage(a, 0, 0);
    return c;
  };
  P.paintWorkSign = () => {
    const [c, g] = make(1500, 940, true), r = P.rng(44);
    for (let i = 0; i < 4; i++) plank(g, r, 20 + (i % 2) * 16, 120 + i * 176, 1440 + (i % 3) * 8, 172);
    // 上下兩條黃黑警示帶
    for (const y of [22, 818]) {
      g.save(); g.beginPath(); g.moveTo(14, y + 4); g.lineTo(1486, y); g.lineTo(1480, y + 100); g.lineTo(20, y + 96); g.closePath(); g.fillStyle = '#eeb02c'; g.fill(); g.clip();
      for (let x = -60; x < 1560; x += 150) { g.fillStyle = '#2a2220'; g.beginPath(); g.moveTo(x, y + 110); g.lineTo(x + 76, y + 110); g.lineTo(x + 150, y - 10); g.lineTo(x + 74, y - 10); g.fill(); }
      for (let i = 0; i < 260; i++) {
        const x = r() * 1500, yy = y + r() * 100, p = g.getImageData(Math.min(1499, x | 0), yy | 0, 1, 1).data, l = r() * 50 - 18;
        g.strokeStyle = `rgba(${p[0] + l},${p[1] + l},${p[2] + l * .6},.7)`; g.lineWidth = 4 + r() * 8; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 18 + r() * 20, yy - 26 - r() * 20); g.stroke();
      }
      g.restore();
    }
    [[90, 72], [1410, 72], [90, 868], [1410, 868]].forEach(p => nail(g, ...p, 17));
    letter(g, r, '施工中', 750, 448, 430, 1.05);
    letter(g, r, '點一下飛回草原', 1205, 762, 60, 1.08);
    return c;
  };
  P.paintGameSign = text => {
    const [c, g] = make(1500, 940), r = P.rng(80 + text.charCodeAt(2) % 40);
    for (let i = 0; i < 5; i++) plank(g, r, 24 + (i % 2) * 16, 40 + i * 172, 1436 + (i % 3) * 8, 168);
    for (const x of [70, 1330]) plank(g, r, x, 16, 100, 908, true); // 兩側的直木條
    for (const x of [120, 1380]) for (let i = 0; i < 5; i++) nail(g, x, 124 + i * 172, 14);
    letter(g, r, text, 750, 440, 360, 1.05);
    letter(g, r, '回首頁', 1185, 812, 76, 1.08);
    return c;
  };
  // 特效用的圖集，8×8 格：前 60 格是假名，最後 4 格是星星
  const KANA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ';
  P.paintGlyphs = () => {
    const [c, g] = make(1024, 1024), r = P.rng(12);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `700 98px "LXGW WenKai TC","Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif`;
    for (let i = 0; i < 64; i++) {
      const x = i % 8 * 128 + 64, y = (i >> 3) * 128 + 64;
      const draw = () => {
        if (i < 60) { g.strokeText(KANA[i], x, y + 3); g.fillText(KANA[i], x, y + 3); return; }
        g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5 + (i - 61) * .1, q = k % 2 ? 27 : 52; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.stroke(); g.fill();
      };
      g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineWidth = i < 60 ? 15 : 9; draw();
      g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = i < 60 ? 4 : .1; draw();
      g.globalCompositeOperation = 'source-atop'; // 筆毛的深淺
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(0,0,0,${.05 + r() * .12})`; g.lineWidth = 2 + r() * 4; const px = x - 60 + r() * 120, py = y - 60 + r() * 120; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 26, py - 14); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
    }
    return c;
  };
  // ---- 三打白骨精 ----
  // 通用木牌：幾排橫木板加上幾行字。lines：[文字, 中心 x, 中心 y, 字級, 字距]
  P.paintPlate = (w, h, rows, lines, seed = 5) => {
    const [c, g] = make(w, h), r = P.rng(seed), rh = (h - 16) / rows, n = Math.min(w, h) * .028 + 3;
    for (let i = 0; i < rows; i++) plank(g, r, 6 + (i % 2) * w * .01, 8 + i * rh, w - 14 - (i % 3) * w * .008, rh - 3);
    for (const x of [w * .05, w * .95]) for (let i = 0; i < rows; i++) nail(g, x, 8 + (i + .5) * rh, n);
    for (const l of lines) letter(g, r, ...l);
    return c;
  };
  const RULES = ['遊戲時間一共30秒，倒數到0遊戲結束。', '每輪會出現三個物品或是動物，其中一個會有與另外兩個不一樣的地方，找出來並點擊它。', '成功的話加時一秒並且加一分，失誤的話扣時間三秒。', '遊戲結束後會看到正確率以及得分。'];
  P.RULES = RULES.join('');
  P.paintRules = (tall, list = RULES) => { // 釘在木板上的紙，直式給手機、橫式給電腦
    const [w, h, size, gap] = tall ? [1000, 1040, 58, 22] : [1800, 700, 62, 20], [c, g] = make(w, h), r = P.rng(71), n = tall ? 6 : 4, rh = (h - 12) / n;
    for (let i = 0; i < n; i++) plank(g, r, 6 + (i % 2) * 10, 6 + i * rh, w - 20, rh - 3);
    const m = 44, edge = []; for (const [x0, y0, x1, y1] of [[m, m, w - m, m], [w - m, m, w - m, h - m], [w - m, h - m, m, h - m], [m, h - m, m, m]]) for (let k = 0; k < 14; k++) edge.push([x0 + (x1 - x0) * k / 14 + (r() - .5) * 9, y0 + (y1 - y0) * k / 14 + (r() - .5) * 9]);
    const paper = (dx, dy, col) => { g.fillStyle = col; g.beginPath(); edge.forEach(([x, y]) => g.lineTo(x + dx, y + dy)); g.closePath(); g.fill(); };
    paper(9, 12, 'rgba(30,16,8,.6)'); paper(0, 0, '#f4e6c1'); g.save(); g.clip();
    for (let i = 0; i < 700; i++) { const x = r() * w, y = r() * h, L = 30 + r() * 80; g.strokeStyle = ['#fff4d6', '#ecd9ab', '#f8ecca', '#e6d09c'][i & 3]; g.globalAlpha = .3; g.lineWidth = 6 + r() * 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y + (r() - .5) * 14); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
    for (const [x, y] of [[m + 26, m + 24], [w - m - 26, m + 24], [m + 26, h - m - 24], [w - m - 26, h - m - 24]]) nail(g, x, y, 12);
    g.font = `700 ${size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const x0 = m + 92, max = w - m - 52, rows = [];
    for (const t of list) { let s = '', first = true; for (const ch of t) { if (g.measureText(s + ch).width > max - x0 && !'，。、…'.includes(ch)) { rows.push([s, first]); first = false; s = ''; } s += ch; } rows.push([s, first]); }
    const lh = size * 1.3, full = rows.length * lh + (list.length - 1) * gap; let y = (h - full) / 2 + lh / 2;
    rows.forEach(([s, first], i) => { if (first && i) y += gap; if (first) { g.fillStyle = '#b3301f'; g.beginPath(); g.arc(x0 - 34, y, size * .16, 0, 7); g.fill(); } g.fillStyle = '#3a1f10'; g.fillText(s, x0, y); y += lh; });
    return c;
  };
  // 畫面上的短字：數字、加減秒數、開打
  P.paintLabel = (text, col = '#ffe9a8', rim = '#3a1a0c') => {
    const [, q] = make(8, 8), font = `700 200px ${FONT}`; q.font = font; const w = Math.ceil(q.measureText(text).width) + 60, [c, g] = make(w, 270);
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = rim; g.lineWidth = 34; g.strokeText(text, w / 2, 140); g.fillStyle = g.strokeStyle = col; g.lineWidth = 6; g.strokeText(text, w / 2, 140); g.fillText(text, w / 2, 140);
    const r = P.rng(9); g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < w * .4; i++) { const x = r() * w, y = r() * 270; g.strokeStyle = i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(90,30,0,.1)'; g.lineWidth = 4 + r() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y - 22); g.stroke(); }
    return c;
  };
  P.paintAnger = () => { // 生氣的青筋
    const [c, g] = make(256, 256); g.translate(128, 128); g.lineJoin = 'round';
    for (const [w, col] of [[44, '#4d0a08'], [24, '#f0301f'], [7, '#ff9a80']]) { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + .12); g.beginPath(); g.moveTo(24, 92); g.quadraticCurveTo(24, 24, 92, 24); g.stroke(); g.restore(); } }
    return c;
  };
  // 把木牌切成碎片：回傳每片的圖，以及它在牌子上的位置（-1～1）與大小
  P.shatter = (cv, nx = 5, ny = 4) => {
    const { width: w, height: h } = cv, r = P.rng(33), out = [], at = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) at.push([w * clampEdge(i, nx, r), h * clampEdge(j, ny, r)]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = [at[j * (nx + 1) + i], at[j * (nx + 1) + i + 1], at[(j + 1) * (nx + 1) + i + 1], at[(j + 1) * (nx + 1) + i]];
      const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), pw = Math.max(...xs) - x0, ph = Math.max(...ys) - y0, [c, g] = make(Math.ceil(pw / 2), Math.ceil(ph / 2));
      g.scale(.5, .5); g.translate(-x0, -y0); g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.clip(); g.drawImage(cv, 0, 0);
      out.push({ cv: c, x: (x0 + pw / 2) / w * 2 - 1, y: 1 - (y0 + ph / 2) / h * 2, w: pw / w, h: ph / h });
    }
    return out;
  };
  const clampEdge = (i, n, r) => i === 0 ? 0 : i === n ? 1 : (i + (r() - .5) * .6) / n;
  // ---- 詞語河流 ----
  const INTRO = ['接下來會不斷有詞語漂流木漂流到中間，點擊漂流木後他會漂走，然後下一個漂流木會接著飄進來。', '大家可以把它當成海龜湯、大喜利、猜謎……等等，沒有其他特別限制。', '右上方有一顆石頭可以拿來計時一分鐘，時間到了他會用打水飄的方式跑到左下角，並且把當下的漂流木打碎。'];
  P.INTRO = INTRO;
  // 題庫用到一千多個字，分成幾包向 Google Fonts 要；要不到就用系統的楷體
  P.loadWordFont = () => {
    const chars = [...new Set(P.WORDS.join(''))].sort(), size = Math.ceil(chars.length / 4);
    return Promise.all([0, 1, 2, 3].map(i => P.loadFont('River' + i, chars.slice(i * size, (i + 1) * size).join(''))));
  };
  // 漂流木：圓木的正面削平，寫上詞語
  const BARK = ['#2f2118', '#4a3424', '#654a33', '#80623f', '#9d8059', '#bba27a'];
  const logs = {};
  const bareLog = n => {
    const w = 400 + n * 225, h = 420, [c, g] = make(w, h), r = P.rng(300 + n), y0 = 46, y1 = 376, mid = 211;
    g.save(); for (const [x, y, a, L] of [[w * .2, 74, -2.2, 60], [w * .74, 70, -1.1, 54]]) { g.strokeStyle = BARK[1]; g.lineWidth = 34; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); g.strokeStyle = BARK[4]; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x - 6 + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } g.restore();
    g.save(); g.beginPath(); g.moveTo(70, y0 + 10); // 左端是折斷的，右端是鋸平的
    for (let i = 1; i <= 12; i++) g.lineTo(70 + (w - 150) * i / 12, y0 + r() * 12);
    g.lineTo(w - 80, y1); for (let i = 12; i >= 0; i--) g.lineTo(70 + (w - 150) * i / 12, y1 - r() * 12);
    for (const [x, y] of [[22, 330], [58, 292], [10, 236], [52, 196], [24, 136], [64, 100]]) g.lineTo(x + r() * 8, y);
    g.closePath(); g.fillStyle = BARK[1]; g.fill(); g.clip();
    for (let i = 0; i < w * 1.5; i++) { // 樹皮：順著圓木的長向走筆，上亮下暗
      const y = y0 + r() * (y1 - y0), x = r() * w, v = (y - y0) / (y1 - y0), L = 30 + r() * 110, k = 4.6 - v * 4.4 + (r() - .5) * 2.4;
      g.strokeStyle = BARK[Math.max(0, Math.min(5, Math.round(k)))]; g.globalAlpha = .55 + r() * .4; g.lineWidth = 5 + r() * 12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y + (r() - .5) * 16, x + L, y + (r() - .5) * 10); g.stroke();
    }
    g.globalAlpha = .8; for (let i = 0; i < 90; i++) { const x = r() < .5 ? 60 + r() * w * .24 : w * .7 + r() * w * .2, y = y0 + 4 + r() * r() * 70; g.strokeStyle = ['#55702f', '#7d9440', '#a3b255'][i % 3]; g.lineWidth = 6 + r() * 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 + r() * 14, y + r() * 8); g.stroke(); } // 青苔
    g.restore(); g.globalAlpha = 1;
    plank(g, r, 122, 84, w - 268, 252); // 削平的正面
    for (const [rx, ry, col] of [[62, 166, BARK[1]], [54, 153, '#d2ae78'], [43, 124, '#b88a52'], [38, 110, '#dcbd8a'], [27, 78, '#b88a52'], [22, 64, '#dfc392'], [11, 31, '#a87843']]) { g.fillStyle = col; g.beginPath(); g.ellipse(w - 76, mid, rx, ry, 0, 0, 7); g.fill(); }
    g.save(); g.beginPath(); g.ellipse(w - 76, mid, 54, 153, 0, 0, 7); g.clip(); g.lineWidth = 5; for (let i = 0; i < 70; i++) { const a = r() * 7, q = .3 + r() * .65; g.strokeStyle = i % 2 ? 'rgba(255,240,205,.4)' : 'rgba(110,66,28,.3)'; g.beginPath(); g.moveTo(w - 76 + Math.cos(a) * 54 * q, mid + Math.sin(a) * 153 * q); g.lineTo(w - 76 + Math.cos(a + .2) * 54 * q, mid + Math.sin(a + .2) * 153 * q); g.stroke(); } g.restore();
    return c;
  };
  P.paintLog = text => {
    const n = [...text].length, base = logs[n] ||= bareLog(n), [c, g] = make(base.width, base.height); g.drawImage(base, 0, 0);
    letter(g, P.rng(text.charCodeAt(0)), text, (base.width - 24) / 2, 208, 208, 1.06); return c;
  };
  P.paintStone = () => { // 扁平的鵝卵石
    const [c, g] = make(520, 380), r = P.rng(77), edge = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, q = 1 + .035 * Math.sin(a * 3 + 1) + .025 * Math.sin(a * 5); return [260 + Math.cos(a) * 238 * q, 190 + Math.sin(a) * 168 * q]; });
    g.beginPath(); edge.forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = '#6d7078'; g.fill(); g.clip();
    for (let i = 0; i < 900; i++) { const a = r() * 7, q = Math.sqrt(r()), x = 260 + Math.cos(a) * 240 * q, y = 190 + Math.sin(a) * 170 * q, l = (260 - x) * .0011 + (190 - y) * .0034 + (r() - .5) * .5, L = 16 + r() * 34; g.strokeStyle = l > .42 ? '#d3d2ca' : l > .16 ? '#aeb0b0' : l > -.12 ? '#8b8f97' : l > -.38 ? '#686c79' : '#474b5b'; g.globalAlpha = .65; g.lineWidth = 7 + r() * 14; g.beginPath(); g.moveTo(x - L, y + (x - 260) * .03); g.quadraticCurveTo(x, y - 6, x + L, y + (x - 260) * .03 + 4); g.stroke(); }
    g.globalAlpha = .5; for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? '#3d4150' : '#eceadf'; g.beginPath(); g.arc(60 + r() * 400, 50 + r() * 280, 1.5 + r() * 4, 0, 7); g.fill(); }
    return c;
  };
  P.paintReturn = () => { // 插在岸邊、畫著迴轉箭頭的小牌子
    const [c, g] = make(300, 380), r = P.rng(88); plank(g, r, 126, 150, 48, 226, true); plank(g, r, 14, 18, 272, 112); plank(g, r, 20, 130, 264, 112); for (const x of [34, 266]) for (const y of [74, 186]) nail(g, x, y, 7);
    const arrow = () => { g.beginPath(); g.arc(152, 132, 62, -2.5, 2.2); g.stroke(); g.beginPath(); g.moveTo(74, 60); g.lineTo(84, 124); g.lineTo(142, 100); g.closePath(); g.fill(); g.stroke(); };
    g.lineJoin = 'round'; g.save(); g.translate(5, 7); g.fillStyle = g.strokeStyle = '#2b1508'; g.lineWidth = 24; arrow(); g.restore(); g.fillStyle = g.strokeStyle = '#fbe9bf'; g.lineWidth = 20; arrow(); return c;
  };
  P.paintRope = () => {
    const [c, g] = make(64, 1024);
    for (let y = -20; y < 1044; y += 13) {
      g.lineWidth = 13; g.strokeStyle = '#5b3f22'; g.beginPath(); g.moveTo(16, y + 13); g.lineTo(48, y - 4); g.stroke();
      g.lineWidth = 7; g.strokeStyle = y % 2 ? '#d3ab6c' : '#bd9355'; g.beginPath(); g.moveTo(18, y + 10); g.lineTo(45, y - 5); g.stroke();
    }
    return c;
  };
  P.fontReady = () => Promise.race([
    document.fonts ? document.fonts.load(`700 80px ${FONT}`, '團康施工中點一下飛回草原遊戲二三四首頁打白骨精教學開再玩得分時間正確率答對次秒0123456789+-%！：' + P.RULES + INTRO.join('') + '詞語河流始' + KANA).catch(() => 0) : 0,
    new Promise(r => setTimeout(r, 1800))
  ]);
})();
