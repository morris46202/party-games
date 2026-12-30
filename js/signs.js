// 兩塊木牌：畫在 2D canvas 上，再當成貼圖放進場景
(() => {
  const FONT = '"LXGW WenKai TC","DFKai-SB","BiauKai","Kaiti TC","STKaiti",serif';
  const make = (w, h, read) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: !!read }); g.lineCap = 'round'; return [c, g]; };
  const WOOD = ['#5d3617', '#74451f', '#8f5a2a', '#a66d36', '#b98245', '#c9965a'];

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
    const [c, q] = make(g.canvas.width, g.canvas.height), chars = [...text], step = size * space;
    const put = (ctx, dx, dy) => chars.forEach((ch, i) => { const x = cx + (i - (chars.length - 1) / 2) * step + dx; ctx.fillText(ch, x, cy + dy); ctx.strokeText(ch, x, cy + dy); });
    for (const k of [g, q]) { k.font = `700 ${size}px ${FONT}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.lineWidth = size * .004; }
    g.fillStyle = g.strokeStyle = '#2b1508'; g.globalAlpha = .9; put(g, size * .03, size * .038); g.globalAlpha = 1;
    q.fillStyle = q.strokeStyle = '#fbe9bf'; put(q, 0, 0);
    q.globalCompositeOperation = 'source-atop';
    const w = step * chars.length;
    for (let i = 0; i < 90 * chars.length; i++) {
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
    letter(g, r, '團康', 512, 332, 350, 1.12);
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
  P.paintRope = () => {
    const [c, g] = make(64, 1024);
    for (let y = -20; y < 1044; y += 13) {
      g.lineWidth = 13; g.strokeStyle = '#5b3f22'; g.beginPath(); g.moveTo(16, y + 13); g.lineTo(48, y - 4); g.stroke();
      g.lineWidth = 7; g.strokeStyle = y % 2 ? '#d3ab6c' : '#bd9355'; g.beginPath(); g.moveTo(18, y + 10); g.lineTo(45, y - 5); g.stroke();
    }
    return c;
  };
  P.fontReady = () => Promise.race([
    document.fonts ? document.fonts.load(`700 80px ${FONT}`, '團康施工中點一下飛回草原遊戲二三四首頁' + KANA).catch(() => 0) : 0,
    new Promise(r => setTimeout(r, 1800))
  ]);
})();
