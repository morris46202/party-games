// 遊戲三「勇者鬥惡龍」的規則：只有數字，沒有畫面。要調整強弱改這個檔案
(() => {
  const { clamp } = P;
  // 四種數值：atk 物理攻擊、mag 魔法攻擊、def 物理防禦、res 魔法防禦(%)、hit 命中率(%)
  const JOBS = {
    sword: { name: '勇者-劍士', short: '劍士', hp: 130, atk: 50, mag: 30, def: 30, res: 20, hit: 95, skills: [
      { id: 'smash', name: '全力一擊', note: '造成150%物理傷害' },
      { id: 'courage', name: '勇氣', note: '下兩回合，物攻增加魔攻的50%' },
      { id: 'wave', name: '劍氣', note: '蓄力一回合，下回合打出100%物理＋100%魔法傷害' },
      { id: 'combo', name: '十連擊', note: '命中率變成五分之一，連打十次100%物理傷害' }] },
    mage: { name: '勇者-法師', short: '法師', hp: 90, atk: 30, mag: 50, def: 10, res: 40, hit: 100, skills: [
      { id: 'gale', name: '強風', note: '隨機增加自己的物攻或魔攻10點' },
      { id: 'grove', name: '謐林', note: '兩回合內，隨機讓物防或魔防變兩倍（冷卻5回合）' },
      { id: 'blaze', name: '豪火', note: '詠唱一回合，下回合造成100%~200%魔法傷害' },
      { id: 'mountain', name: '絕山', note: '召喚大山，造成75%~125%物理傷害' }] },
    bard: { name: '勇者-吟遊詩人', short: '詩人', hp: 100, atk: 40, mag: 40, def: 30, res: 30, hit: 50, skills: [
      { id: 'spring', name: '春天的繁榮', note: '提升一位勇者的命中率10%', ally: true },
      { id: 'summer', name: '夏天的炎熱', note: '提升一位勇者的物攻或魔攻30%', ally: true, pick: [['atk', '物理攻擊'], ['mag', '魔法攻擊']] },
      { id: 'autumn', name: '秋天的療育', note: '回復一位勇者已損失血量的30%', ally: true },
      { id: 'winter', name: '冬天的鋒芒', note: '降低惡龍的物防或魔防10%', pick: [['def', '物理防禦'], ['res', '魔法防禦']] }] }
  };
  // 惡龍的動作：[機率%, 代號, 名稱]
  const MOVES = [[10, 'inferno', '很強的火焰攻擊'], [20, 'fire', '噴火'], [15, 'claw', '戊戌瓜爪'], [15, 'tail', '甩尾'], [10, 'scale', '龍麟'], [10, 'breath', '龍息'], [15, 'burn', '燒毀'], [5, 'smoke', '煙幕']];
  P.JOBS = JOBS; P.DRAGON_MOVES = MOVES;
  P.DUEL_MAX = 8; // 最多幾位勇者
  P.DRAGON_TIMES = 3; // 惡龍每回合動作幾次

  P.Duel = class {
    constructor(jobs, rand = Math.random) {
      const n = jobs.length; this.rand = rand; this.round = 1; this.turn = 0; this.over = null; this.times = P.DRAGON_TIMES; this.done = 0; // done：惡龍這回合已經動作幾次
      this.heroes = jobs.map((job, i) => { const { hp, atk, mag, def, res, hit } = JOBS[job]; return { i, job, name: '玩家' + (i + 1), max: hp, hp, atk, mag, def, res, hit, courage: 0, grove: null, cool: 0, charge: null }; });
      this.dragon = { name: '惡龍', max: 440 + 60 * n, hp: 440 + 60 * n, atk: 20 + 7 * n, mag: 30 + 6 * n, def: 10 + 3 * n, res: 20 + 2 * n, hit: 85 + 2 * n };
    }
    int(a, b) { return a + Math.floor(this.rand() * (b - a + 1)); }
    pick(list) { return list[Math.floor(this.rand() * list.length)]; }
    get alive() { return this.heroes.filter(h => h.hp > 0); }
    get hero() { return this.over ? null : this.heroes[this.turn] || null; } // 輪到誰；null 是輪到惡龍
    // 算上增益後的數值
    atk(u) { return u.atk + (u.courage && u.courage < 3 ? Math.round(u.mag * .5) : 0); }
    def(u) { return u.def * (u.grove && u.grove.kind === 'def' ? 2 : 1); }
    res(u) { return Math.min(100, u.res * (u.grove && u.grove.kind === 'res' ? 2 : 1)); }
    lands(u, k = 1) { return this.rand() * 100 < u.hit * k; }
    phys(power, to) { return Math.max(1, Math.round(power - this.def(to) + this.int(-3, 3))); }
    magic(power, to) { return Math.max(1, Math.round(power * (1 - this.res(to) / 100) + this.int(-3, 3))); }
    hurt(to, n) { to.hp = Math.max(0, to.hp - n); return { type: 'hit', to, n, left: to.hp }; }

    // 勇者出招，每次都依自己的命中率判定；蓄力、詠唱的招式在打出去時判定，十連擊每一下各判定一次。o：{ to 對象, stat 選的數值 }。回傳 { who, id, name, events }
    act(id, o = {}) {
      const h = this.hero, D = this.dragon, ev = [], skill = JOBS[h.job].skills.find(s => s.id === (h.charge || id)), out = { who: h, id: skill.id, name: skill.name, events: ev };
      const strike = n => ev.push(this.hurt(D, n)), miss = to => ev.push({ type: 'miss', to }), up = (to, text) => ev.push({ type: 'up', to, text }), down = (to, text) => ev.push({ type: 'down', to, text });
      if (h.charge) { // 蓄力、詠唱完成，這回合自動打出去
        h.charge = null; out.release = true;
        if (!this.lands(h)) miss(D); else if (skill.id === 'wave') strike(this.phys(this.atk(h), D) + this.magic(h.mag, D)); else strike(this.magic(h.mag * (1 + this.rand()), D));
      } else if (!['wave', 'blaze', 'combo'].includes(skill.id) && !this.lands(h)) { out.failed = true; miss(skill.ally ? o.to : ['courage', 'gale', 'grove'].includes(skill.id) ? h : D); }
      else switch (skill.id) {
        case 'smash': strike(this.phys(this.atk(h) * 1.5, D)); break;
        case 'courage': h.courage = 3; up(h, '物攻提升'); break;
        case 'wave': case 'blaze': h.charge = skill.id; out.charging = true; break;
        case 'combo': for (let i = 0; i < 10; i++) this.lands(h, .2) ? strike(this.phys(this.atk(h), D)) : miss(D); break;
        case 'gale': if (this.rand() < .5) { h.atk += 10; up(h, '物攻+10'); } else { h.mag += 10; up(h, '魔攻+10'); } break;
        case 'grove': h.grove = { kind: this.rand() < .5 ? 'def' : 'res', left: 2 }; h.cool = 6; up(h, h.grove.kind === 'def' ? '物防兩倍' : '魔防兩倍'); break;
        case 'mountain': strike(this.phys(this.atk(h) * (.75 + this.rand() * .5), D)); break;
        case 'spring': o.to.hit += 10; up(o.to, '命中+10%'); break;
        case 'summer': { const a = o.to[o.stat]; o.to[o.stat] = Math.round(a * 1.3); up(o.to, (o.stat === 'atk' ? '物攻+' : '魔攻+') + (o.to[o.stat] - a)); break; }
        case 'autumn': { const n = Math.round((o.to.max - o.to.hp) * .3); o.to.hp += n; ev.push({ type: 'heal', to: o.to, n, left: o.to.hp }); break; }
        case 'winter': { const a = D[o.stat]; D[o.stat] = Math.round(a * .9); down(D, (o.stat === 'def' ? '物防-' : '魔防-') + (a - D[o.stat]) + (o.stat === 'def' ? '' : '%')); }
      }
      if (h.courage) h.courage--;
      if (D.hp <= 0) this.over = 'win'; else this.next();
      return out;
    }
    next() { do this.turn++; while (this.turn < this.heroes.length && this.heroes[this.turn].hp <= 0); }

    // 惡龍的一次動作，一回合會連續做 times 次；id 只在測試時指定
    dragonAct(id) {
      const D = this.dragon, n = this.heroes.length, ev = [], all = this.alive; let roll = this.rand() * 100, move = MOVES.find(m => id ? m[1] === id : (roll -= m[0]) < 0) || MOVES[1];
      const out = { who: D, id: move[1], name: move[2], events: ev, nth: ++this.done };
      const blow = (list, fn) => { for (const h of list) ev.push(this.lands(D) ? this.hurt(h, fn(h)) : { type: 'miss', to: h }); };
      switch (move[1]) {
        case 'inferno': blow(all, h => this.magic(D.mag * .5, h)); break;
        case 'fire': blow([this.pick(all)], h => this.magic(D.mag, h)); break;
        case 'claw': blow([this.pick(all)], h => this.phys(D.atk, h)); break;
        case 'tail': blow(all, h => this.phys(D.atk * .6, h)); break;
        case 'scale': { const a = this.int(5, 15), b = Math.min(100 - D.res, this.int(3, 8)); D.def += a; D.res += b; ev.push({ type: 'up', to: D, text: `物防+${a} 魔防+${b}%` }); break; }
        case 'breath': { const k = Math.min(D.max - D.hp, 100 + 10 * n); D.hp += k; ev.push({ type: 'heal', to: D, n: k, left: D.hp }); break; }
        case 'burn': { const h = this.pick(all); h.def = Math.max(0, h.def - 10); h.res = Math.max(0, h.res - 5); ev.push({ type: 'down', to: h, text: '物防-10 魔防-5%' }); break; }
        case 'smoke': for (const h of all) { h.hit = Math.max(0, h.hit - 5); ev.push({ type: 'down', to: h, text: '命中-5%' }); }
      }
      for (const h of this.heroes) if (h.hp <= 0) { h.charge = null; h.courage = 0; h.grove = null; }
      if (!this.alive.length) this.over = 'lose';
      else if (this.done >= this.times) { // 動作做完，這回合結束
        for (const h of this.heroes) { if (h.grove && --h.grove.left <= 0) h.grove = null; if (h.cool) h.cool--; }
        this.done = 0; this.round++; this.turn = -1; this.next();
      }
      return out;
    }
  };
})();
