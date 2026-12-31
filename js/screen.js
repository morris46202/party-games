// 手機右上角淡淡的全螢幕按鈕；iPhone 不開放網頁全螢幕，改成提示「加入主畫面」
(() => {
  const b = document.getElementById('full'), tip = document.getElementById('tip'), el = document.documentElement, touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && innerWidth < 1100;
  const ask = el.requestFullscreen || el.webkitRequestFullscreen, leave = document.exitFullscreen || document.webkitExitFullscreen, now = () => document.fullscreenElement || document.webkitFullscreenElement;
  const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, off = b.hidden = !touch || !!app;
  P.corner = off ? 0 : 36; // 遊戲裡放在右上角的東西要往下讓開多少像素
  let timer; const hint = s => { tip.textContent = s; tip.hidden = false; clearTimeout(timer); timer = setTimeout(() => { tip.hidden = true; }, 6000); };
  const HOW = '這台手機的瀏覽器不能直接全螢幕。請按瀏覽器的「分享」，選「加入主畫面」，再從主畫面打開就是全螢幕。';
  b.onclick = async () => { P.sfx('tap'); if (!ask) return hint(HOW); try { await (now() ? leave.call(document) : ask.call(el, { navigationUI: 'hide' })); } catch (e) { hint(HOW); } };
  const show = () => { b.classList.toggle('in', !!now()); b.setAttribute('aria-label', now() ? '離開全螢幕' : '全螢幕'); }; for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, show); show();
})();
