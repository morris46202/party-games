# 團康草原

油畫風的團康小遊戲網站，純靜態網頁，不需要建置，可直接放上 GitHub Pages。

- 本機預覽：`python -m http.server 5180`，再開 http://localhost:5180
- `js/scenery.js`：天空、遠山、雲、草地、樹、轉場筆觸
- `js/animals.js`：動物與鳥類的外形、大小、走路、飛行與受驚逃跑
- `js/legends.js`：選單的飛龍、孫悟空、貓頭鷹與流星
- `js/effects.js`：點擊角色後的四種轉場特效
- `js/signs.js`：木牌與上面的文字（新增用字時，`index.html` 的字型網址也要加上該字）
- `js/renderer.js`：WebGL2 繪圖與油畫效果
- `js/main.js`：首頁 → 起飛 → 選單 → 降落 的流程

字型：LXGW WenKai TC（SIL OFL），由 Google Fonts 載入。

線上版：https://morris46202.github.io/party-games/
