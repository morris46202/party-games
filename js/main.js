// 場景流程：草原 →（起飛）→ 雲上選單 →（降落）→ 草原
(async () => {
  const { clamp, mix, smooth } = P, $ = id => document.getElementById(id);
  const canvas = $('painting'), enter = $('enter'), back = $('back');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const SHIFT = -.1, SIGN_Z = 3.9, MENU_Z = 5;

  let R;
  try { R = new P.Renderer(canvas); } catch (e) {
    console.warn(e); document.body.classList.add('no-gl'); enter.hidden = false;
    enter.onclick = () => { enter.hidden = true; back.hidden = false; };
    back.onclick = () => { back.hidden = true; enter.hidden = false; };
    return;
  }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  await P.fontReady();
  P.loadAnimals(); P.loadLegends();
  const tex = { sign: R.image(P.paintHomeSign()), rope: R.image(P.paintRope()), glyphs: R.image(P.paintGlyphs()) };
  const dot = c => { const e = document.createElement('canvas'); e.width = e.height = 1; const g = e.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return R.image(e); };

  let sun, aspect = 0, quality = 1, L = {}, landZ = [], cuts = [];
  function resize() {
    const w = innerWidth, h = innerHeight; if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), cap = Math.sqrt(2.3e6 / (w * h * dpr * dpr)), k = dpr * Math.min(1, cap) * quality;
    R.resize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    const a = w / h;
    if (Math.abs(a - aspect) > .02) {
      aspect = a; sun = new P.Sun(a);
      const land = P.buildLand(a); landZ = land.map(s => s[2]);
      const set = (k, v) => { L[k] = R.layer(P.pack(v), L[k]); };
      set('land', land); set('sky', P.buildSky(a, P.SKY, 3)); set('mountain', P.buildMountain(a)); set('clouds', P.buildClouds(a));
      set('high', P.buildSky(a, P.HIGH, 8)); set('deck', P.buildDeck(a)); set('wipe', P.buildWipe(a));
      const d = P.buildDrift(a); cuts = d.cuts; set('drift', d.out); arrange(); if (play) play.layout(a);
    }
    placeButton(); if (play) play.place();
  }

  // 告示牌大小：手機上佔寬度的七成，電腦上不超過畫面高度的一半
  const signSize = () => { const hw = Math.min(.72 * aspect * SIGN_Z / P.FOCAL, .98); return [hw, hw * 860 / 1024]; };
  function placeButton() {
    const [hw, hh] = signSize(), s = P.FOCAL / SIGN_Z, y = v => (1 - (SHIFT + (v - P.EYE) * s)) / 2 * innerHeight;
    const w = hw * s / aspect * innerWidth, top = y(hh * 2 - .06), bottom = Math.min(innerHeight, y(0));
    Object.assign(enter.style, { left: (innerWidth - w) / 2 + 'px', width: w + 'px', top: top + 'px', height: bottom - top + 'px' });
  }
  // 選單：角色分散在畫面四周。座標 x 為 ±長寬比、y 為 ±1，s 是角色每單位的大小
  const legends = { dragon: new P.Legend('dragon', 0), wukong: new P.Legend('wukong', .4), owl: new P.Legend('owl', .8) }, cast = Object.values(legends);
  let meteor;
  const GAMES = { wukong: '三打白骨精', owl: '詞語河流', dragon: '勇者鬥惡龍', meteor: '遊戲四' }, nav = $('games'), picks = [...nav.querySelectorAll('button')];
  const frameOn = (b, x, y, w, h) => Object.assign(b.style, { left: ((x - w) / aspect + 1) / 2 * innerWidth + 'px', top: (1 - y - h) / 2 * innerHeight + 'px', width: w / aspect * innerWidth + 'px', height: h * innerHeight + 'px' });
  function arrange() {
    const tall = aspect < .9, k = tall ? Math.min(1.25, aspect / .46) : Math.min(1.08, aspect / 1.6);
    legends.dragon.at = tall ? { x: -.001, y: .2, s: .135 * k, dir: 1 } : { x: -.99 * k, y: .3, s: .175 * k, dir: 1 };
    legends.wukong.at = tall ? { x: .2 * k, y: -.45, s: .138 * k, dir: -1 } : { x: .98 * k, y: -.02, s: .31 * k, dir: -1 };
    legends.owl.at = tall ? { x: -.235 * k, y: -.42, s: .098 * k, dir: 1 } : { x: .02, y: -.36, s: .19 * k, dir: 1 };
    meteor = new P.Meteor(aspect);
    for (const b of picks) if (legends[b.dataset.who]) { const { at, sp } = legends[b.dataset.who]; frameOn(b, at.x, at.y, sp.box[0] * at.s, sp.box[1] * at.s); }
  }
  const workSize = w => { const hw = w * MENU_Z / P.FOCAL; return [hw, hw * 940 / 1500]; };

  // ---- 動物出場 ----
  let flocks = [], nextFlock = 3.5, birdBag = [], herds = [], nextHerd = 1.5, bag = [], buf = new Float32Array(P.STRIDE * 16000);
  function animals(dt, t) {
    nextHerd -= dt;
    if (nextHerd < 0 && herds.length < 2) {
      if (!bag.length) bag = [...P.SPECIES].sort(() => Math.random() - .5);
      herds.push(new P.Herd(bag.pop(), aspect)); herds.sort((a, b) => b.z - a.z);
      nextHerd = 11 + Math.random() * 10;
    }
    herds.forEach(h => h.update(dt, t)); const left = herds.filter(h => !h.done);
    if (left.length < herds.length && !left.length) nextHerd = Math.min(nextHerd, 3 + Math.random() * 3); // 跑光了就早點來下一群
    herds = left;
    // 天上的鳥另外排班
    nextFlock -= dt;
    if (nextFlock < 0 && flocks.length < 2) {
      if (!birdBag.length) birdBag = [...P.SKYBIRDS].sort(() => Math.random() - .5);
      flocks.push(new P.Herd(birdBag.pop(), aspect)); flocks.sort((a, b) => b.z - a.z);
      nextFlock = 9 + Math.random() * 9;
    }
    flocks.forEach(f => f.update(dt, t)); flocks = flocks.filter(f => !f.done);
  }
  // 點動物：近的優先
  function animalAt(e) {
    if (state !== 'home') return null;
    const x = (e.clientX / innerWidth * 2 - 1) * aspect, y = 1 - e.clientY / innerHeight * 2, pad = (e.pointerType === 'mouse' ? 4 : 16) / innerHeight * 2;
    for (const h of byDepth().reverse()) { const m = h.hit(x, y, SHIFT, pad); if (m) return { h, m }; }
    return null;
  }
  canvas.addEventListener('pointerdown', e => { const a = animalAt(e); if (a) { if (!a.h.scared) P.sfx(a.h.sp.sky ? 'flap' : { elephant: 'elephant', lion: 'lion', crane: 'flap' }[a.h.name] || 'gallop'); a.h.scare(a.m); } });
  canvas.addEventListener('pointermove', e => { const a = animalAt(e); canvas.style.cursor = a && !a.h.scared ? 'pointer' : ''; });
  const byDepth = () => [...flocks, ...herds].sort((a, b) => b.z - a.z);
  const landIndex = z => { let a = 0, b = landZ.length; while (a < b) { const m = (a + b) >> 1; landZ[m] > z ? a = m + 1 : b = m; } return a; };

  // ---- 狀態 ----
  let state = 'opening', t0 = 0, time = 0, hover = 0, hot = false;
  const go = s => { state = s; t0 = time; enter.hidden = s !== 'home'; back.hidden = s !== 'menu' && (s !== 'game' || !!play); nav.hidden = s !== 'menu'; if (play) play.show(s === 'game', byKey); score(s); };
  // 每個頁面的配樂與環境聲
  const score = s => {
    if (s === 'opening' || s === 'home' || s === 'landing') P.music('home'); else if (s === 'arrive' || s === 'menu') P.music('menu', 'sky');
    else if (s === 'reveal' && play) P.music(...{ [bones.title]: ['cave', 'cave'], [river.title]: ['river', 'river'], [drake.title]: ['battle', 'rain'] }[play.title]);
    if (s === 'takeoff' || s === 'landing') P.sfx(s);
  };
  let fx = null, game = null, byKey = false;
  // 遊戲一、二、三有自己的場景；素材趁玩家還在首頁和選單時一點一點先準備好
  const bones = new P.BoneGame(R, { glyphs: tex.glyphs, rope: tex.rope, calm, root: $('stage'), say: s => { $('said').textContent = s; }, quit: () => { if (state === 'game') go('leave'); } });
  const river = new P.RiverGame(R, { calm, root: $('stage'), say: bones.say, quit: bones.quit }); // 遊戲二「詞語河流」
  const drake = new P.DrakeGame(R, { calm, root: $('stage'), say: bones.say, quit: bones.quit }), plays = { wukong: bones, owl: river, dragon: drake }; // 遊戲三「勇者鬥惡龍」
  let play = null;
  const takeoff = () => { if (state === 'home') go('takeoff'); };
  enter.onclick = takeoff;
  // 選一個角色：先演特效，蓋滿畫面後換到該遊戲的頁面
  function launch(name, keyboard) {
    if (state !== 'menu') return;
    const who = legends[name] || meteor, text = GAMES[name]; byKey = keyboard;
    fx = new P.Effect(name, who, aspect, calm.matches); fx.tex = tex[fx.back] ||= dot(fx.back);
    if (plays[name]) { play = plays[name]; play.open(aspect); }
    else { game = tex[text] ||= R.image(P.paintGameSign(text)); back.setAttribute('aria-label', text + '，回首頁'); }
    if (who.poke) who.poke(); P.sfx(name);
    go('cast');
  }
  back.onclick = e => {
    if (state === 'menu' && e.detail) { // 滑鼠或手指：看點到誰；沒點到角色就回首頁
      const x = (e.clientX / innerWidth * 2 - 1) * aspect, y = 1 - e.clientY / innerHeight * 2, star = meteor.hit(x, y, 24 / innerHeight), who = cast.find(l => l.hit(x, y));
      if (star && (meteor.front || !who || !who.solid(meteor.x, meteor.y, time))) return launch('meteor');
      if (who) return launch(who.name);
    }
    if (state === 'menu' || state === 'game') go('leave');
  };
  for (const b of picks) { b.onclick = () => launch(b.dataset.who, true); b.onfocus = () => { if (b.dataset.who === 'meteor') frameOn(b, meteor.x, meteor.y, .13, .13); }; }
  for (const [e, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) enter.addEventListener(e, () => { hot = !!v; });

  const room = n => { if (buf.length < n * P.STRIDE) buf = new Float32Array(n * P.STRIDE); };
  function drawHerd(h) {
    room(h.count); h.write(buf, 0, time); R.strokes(R.dynamic(buf, h.count), 2);
  }
  function drawHome(cam, wipe, rush, fill) {
    R.begin(cam, time, P.SKY, P.LAND);
    R.strokes(L.sky); room(sun.count); sun.write(buf, -time * (calm.matches ? .08 : .5)); R.strokes(R.dynamic(buf, sun.count), 2); // 太陽約 12 秒轉一圈
    R.strokes(L.mountain); R.strokes(L.clouds, 1, { drift: sun.clouds + time * (calm.matches ? 4 : 13) });
    let from = 0;
    for (const h of byDepth()) { // 鳥獸依遠近穿插在草地與樹木之間，一定在山和雲的前面
      const to = landIndex(h.z); R.strokes(L.land, 0, { from, to }); from = to;
      drawHerd(h);
    }
    const to = landIndex(SIGN_Z); R.strokes(L.land, 0, { from, to });
    const [hw, hh] = signSize(), k = 1 + hover * .035;
    R.sprite(tex.sign, [0, hh * k - .06, SIGN_Z], [hw * k, hh * k], Math.sin(time * 9) * .012 * hover, [0, -hh], 1 + hover * .14);
    R.strokes(L.land, 0, { from: to });
    R.strokes(L.wipe, 3, { wipe }); R.finish(rush, fill);
  }
  const menuCam = () => ({ x: 0, y: Math.sin(time * .5) * .08, z: 0, pitch: 0, roll: Math.sin(time * .37) * .008, shift: -.32 });
  function hang(t, w, at, drop) { // 用兩條繩子吊著的招牌
    const [hw, hh] = workSize(w), y = MENU_Z / P.FOCAL * (at + .32) + drop * 5, sw = Math.sin(time * .9) * .018 + drop * .12 * Math.sin(time * 5), pv = [0, 5];
    for (const s of [-1, 1]) R.sprite(tex.rope, [s * hw * .8, y + hh * .9 + 3, MENU_Z], [.035, 3], sw, [-s * hw * .8, 5 - hh * .9 - 3]);
    R.sprite(t, [0, y, MENU_Z], [hw, hh], sw, pv);
  }
  const drift = i => R.strokes(L.drift, 1, { drift: time * .35, from: cuts[i].from, to: cuts[i + 1]?.from });
  function drawFx(t, k) {
    const z = P.LEGEND_Z, u = z / P.FOCAL;
    R.sprite(fx.tex, [0, .32 * u, z], [aspect * 1.3 * u, 1.4 * u], 0, [0, 0], 1, fx.back_(t, k));
    room(fx.max); const n = fx.write(buf, t, k); if (n) R.strokes(R.dynamic(buf, n), fx.glyphs ? 4 : 2, fx.glyphs ? { tex: tex.glyphs } : {});
  }
  function drawMenu(wipe, drop, fill, t = -1) { // t：特效進行的秒數
    R.begin(menuCam(), time, P.HIGH, P.DECK);
    R.strokes(L.high); R.strokes(L.deck, 1, { drift: time * .5 });
    // 浮雲與角色由遠到近，流星和尾巴一段一段夾在中間
    room(meteor.count);
    const parts = meteor.write(buf, time, [...cuts.map(c => c.z), P.LEGEND_Z], Math.min(1, drop)), trail = R.dynamic(buf, meteor.count, 'trail');
    const draw = l => { room(l.count); l.write(buf, 0, time, drop); R.strokes(R.dynamic(buf, l.count), 2); };
    const star = t < 0 ? null : fx.who, lead = star && star.sp ? star : null, solo = star === meteor; // 正在表演的角色畫在招牌前面
    let from = 0;
    parts.forEach((n, i) => {
      if (!solo) R.strokes(trail, 2, { from, to: from + n }); from += n;
      if (i < cuts.length) drift(i); else if (i === cuts.length) cast.forEach(l => l !== lead && draw(l));
    });
    if (lead) draw(lead);
    if (solo) R.strokes(trail, 2);
    if (t >= 0) drawFx(t, 0);
    R.strokes(L.wipe, 3, { wipe }); R.finish(t < 0 ? 0 : fx.rush, fill);
  }
  function drawGame(wipe, fill, k = 1) { // k：特效散開的進度
    if (play) return play.draw(time, () => { if (k < 1) drawFx(fx.cover + k * P.CLEAR, Math.max(k, .001)); R.strokes(L.wipe, 3, { wipe }); }, fill);
    R.begin(menuCam(), time, P.HIGH, P.DECK);
    R.strokes(L.high); R.strokes(L.deck, 1, { drift: time * .5 }); cuts.forEach((c, i) => drift(i));
    hang(game, Math.min(.93 * aspect, 1.12), .04, Math.pow(1 - k, 3) * .12);
    if (k < 1) drawFx(fx.cover + k * P.CLEAR, Math.max(k, .001));
    R.strokes(L.wipe, 3, { wipe }); R.finish(0, fill);
  }

  const ground = () => ({ x: 0, y: P.EYE + Math.sin(time * .8) * .012, z: 0, pitch: 0, roll: 0, shift: SHIFT });
  const fillOf = w => smooth(.86, 1, w);
  function frame(dt) {
    time += dt;
    const t = time - t0, slow = calm.matches;
    hover += ((hot && state === 'home' ? 1 : 0) - hover) * Math.min(1, dt * 9);
    if (['opening', 'home', 'takeoff', 'landing'].includes(state)) animals(dt, time);
    else { cast.forEach(l => l.update(dt)); meteor.update(dt); }
    if (play) { if (state === 'game') play.update(dt); } else if (state !== 'opening' && state !== 'takeoff' && state !== 'cast') ([bones, river, drake].find(g => !g.ready) || bones).prepare(aspect);

    if (state === 'opening') { const w = 1 - clamp(t / 1.6); drawHome(ground(), w, 0, fillOf(w)); if (w <= 0) go('home'); }
    else if (state === 'home') drawHome(ground(), 0, 0, 0);
    else if (state === 'takeoff') {
      const k = clamp(t / (slow ? .9 : 3.1)), w = slow ? k : smooth(.66, 1, k), cam = ground();
      if (!slow) { // 先微微蹲低，再貼著草尖加速，最後仰頭衝進雲裡
        cam.y += -.14 * Math.sin(clamp(k / .22) * Math.PI) + 46 * Math.pow(k, 2.7);
        cam.z = 105 * Math.pow(k, 2.3);
        cam.pitch = -.07 * Math.sin(clamp(k / .6) * Math.PI) + .5 * smooth(.45, 1, k);
        cam.roll = Math.sin(k * 5.2) * .07 * smooth(0, .3, k);
      }
      drawHome(cam, w, slow ? 0 : .3 * smooth(.12, .7, k), fillOf(w)); if (k >= 1) go('arrive');
    }
    else if (state === 'arrive') {
      const w = 1 - clamp(t / 1.2), d = slow ? 0 : Math.pow(1 - clamp((t - .25) / 1.1), 3);
      drawMenu(w, d, fillOf(w)); if (t > 1.4) go('menu');
    }
    else if (state === 'menu') drawMenu(0, 0, 0);
    else if (state === 'cast') { fx.act(t); drawMenu(0, 0, 0, t); if (t >= fx.cover + .15) { fx.reset(); arrange(); go('reveal'); } }
    else if (state === 'reveal') { const k = clamp(t / P.CLEAR); drawGame(0, 0, k); if (k >= 1) { go('game'); if (byKey && !play) back.focus(); } }
    else if (state === 'game') drawGame(0, 0);
    else if (state === 'leave') {
      const w = clamp(t / .8); game || play ? drawGame(w, fillOf(w)) : drawMenu(w, 0, fillOf(w));
      if (w >= 1) { game = fx = play = null; back.setAttribute('aria-label', '點一下飛回草原'); go('landing'); }
    }
    else if (state === 'landing') {
      const k = clamp(t / (slow ? .9 : 2.4)), e = Math.pow(1 - k, 3), w = 1 - clamp(k / .5), cam = ground();
      if (!slow) { cam.y += 20 * e; cam.z = -42 * e; cam.pitch = -.16 * e; cam.roll = -.08 * Math.sin(k * Math.PI) * (1 - k); }
      drawHome(cam, w, slow ? 0 : .14 * e, fillOf(w)); if (k >= 1) go('home');
    }
  }

  resize(); let timer; addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 80); });

  // 低於約 25fps 才降低解析度；降了沒變快（例如省電模式鎖幀率）就還原並停止調整
  let last = 0, sum = 0, n = 0, before = 0, settled = false;
  const tune = avg => {
    if (before && avg > before * .9) { quality = Math.min(1, quality / .8); settled = true; resize(); }
    else if (avg > .04 && quality > .55) { before = avg; quality *= .8; resize(); }
    else before = 0;
  };
  const loop = now => {
    const raw = (now - last) / 1000; last = now;
    if (!settled && raw < .25) { sum += raw; if (++n === 60) { tune(sum / n); sum = n = 0; } }
    frame(Math.min(raw, .05)); requestAnimationFrame(loop);
  };
  requestAnimationFrame(now => { last = now; loop(now); });
})();
