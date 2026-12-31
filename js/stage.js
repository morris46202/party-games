// 每個遊戲共用的底座：畫貼圖、文字、筆觸，以及疊在畫面上的透明按鈕
(() => {
  const Z = 12, SHIFT = -.32;
  P.Stage = class {
    constructor(R, o) { Object.assign(this, o); this.R = R; this.tex = {}; this.labels = {}; this.buf = new Float32Array(P.STRIDE * 12000); }
    label(text, col) { const k = text + (col || ''); if (!this.labels[k]) { const cv = P.paintLabel(text, col); this.labels[k] = this.R.image(cv); this.labels[k].ar = cv.width / cv.height; } return this.labels[k]; }
    sprite(tex, x, y, hw, hh, rot = 0, gain = 1, fade = 1, pivot = [0, 0]) { const u = Z / P.FOCAL; this.R.sprite(tex, [x * u, (y - SHIFT) * u, Z], [hw * u, hh * u], rot, [pivot[0] * u, pivot[1] * u], gain, fade); }
    text(label, x, y, h, rot = 0, fade = 1) { this.sprite(label, x, y, h * label.ar, h, rot, 1, fade); }
    number(n, x, y, h, col) { const list = [...String(n)].map(c => this.label(c, col)), w = l => (l.ar * 270 - 60) / 270 * h; let at = x - list.reduce((s, l) => s + w(l), 0); for (const l of list) { this.text(l, at + w(l), y, h); at += w(l) * 2; } }
    strokes(max, fill, kind = 2, o) { const need = max * P.STRIDE; if (this.buf.length < need) this.buf = new Float32Array(need); const n = fill(this.buf) / P.STRIDE; if (n) this.R.strokes(this.R.dynamic(this.buf, n), kind, o); }
    // 透明的按鈕疊在畫面上，滑鼠、觸控、鍵盤都用同一套。down：按下就觸發；act：放開才觸發
    buttons(list, focus) {
      this.root.replaceChildren(...list.map(o => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = o.label; b.box = o.box;
        if (o.down) { b.onpointerdown = o.down; b.onclick = e => { if (e.detail === 0) o.down(); }; } else b.onclick = e => { P.sfx('tap'); o.act(e); }; return b;
      }));
      this.place(); if (focus) this.root.firstChild.focus();
    }
    place() {
      for (const b of this.root.children) { const { x, y, hw, hh } = b.box; Object.assign(b.style, { left: ((x - hw) / this.aspect + 1) / 2 * innerWidth + 'px', top: (1 - y - hh) / 2 * innerHeight + 'px', width: hw / this.aspect * innerWidth + 'px', height: hh * innerHeight + 'px' }); }
    }
    show(on, keyboard) { this.on = on; this.root.hidden = !on; this.root.setAttribute('aria-label', this.title); if (on && keyboard) this.root.firstChild.focus(); }
  };
})();
