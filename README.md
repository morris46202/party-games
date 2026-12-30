# 團康草原

油畫風的團康小遊戲網站，純靜態網頁，不需要建置，可直接放上 GitHub Pages。

- 更新線上版時，把 `index.html` 裡的 `?v=` 數字加一，手機才不會用到舊的暫存檔
- 本機預覽：`python -m http.server 5180`，再開 http://localhost:5180
- `js/scenery.js`：天空、太陽、遠山、雲、草地、樹、轉場筆觸
- `js/animals.js`：動物與鳥類的外形、大小、走路、飛行與受驚逃跑
- `js/legends.js`：選單的飛龍、孫悟空、貓頭鷹與流星
- `js/effects.js`：點擊角色後的四種轉場特效
- `js/bones.js`：遊戲一「三打白骨精」的流程與規則（秒數、加減分、出手速度都在檔案最上面）
- `js/zodiac.js`：十二生肖的八個部位、10% 換色、白骨精
- `js/cave.js`：山洞背景與散落的骨頭
- `js/signs.js`：木牌與上面的文字（新增用字時，`index.html` 的字型網址也要加上該字）
- `js/renderer.js`：WebGL2 繪圖與油畫效果
- `js/main.js`：首頁 → 起飛 → 選單 → 降落 的流程

字型：LXGW WenKai TC（SIL OFL），由 Google Fonts 載入。

線上版：https://morris46202.github.io/party-games/
