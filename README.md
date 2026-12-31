# 團康草原

油畫風的團康小遊戲網站，純靜態網頁，不需要建置，可直接放上 GitHub Pages。

- 更新線上版時，把 `index.html` 裡的 `?v=` 數字加一，手機才不會用到舊的暫存檔
- 本機預覽：`python -m http.server 5180`，再開 http://localhost:5180
- `js/scenery.js`：天空、太陽、遠山、雲、草地、樹、轉場筆觸
- `js/animals.js`：動物與鳥類的外形、大小、走路、飛行與受驚逃跑
- `js/legends.js`：選單的飛龍、孫悟空、貓頭鷹與流星
- `js/effects.js`：點擊角色後的四種轉場特效
- `js/bones.js`：遊戲一「三打白骨精」的流程與規則（秒數、加減分、出手速度都在檔案最上面）
- `js/river.js`：遊戲二「詞語河流」的河景、漂流木、魚、葉子與石頭計時（秒數在檔案最上面）
- `js/words.js`：詞語河流的題庫，要增減題目改這裡
- `js/duel.js`：遊戲三「勇者鬥惡龍」的規則：職業數值、技能、惡龍機率、傷害公式（要調整強弱改這裡）
- `js/drake.js`：遊戲三的介面、出招演出與流程
- `js/storm.js`：遊戲三的雷雨場景、雨、閃電與黑色飛龍
- `js/sound.js`：全部音效（程式合成）、配樂切換、聲音開關
- `audio/`：配樂
- `js/screen.js`：手機右上角的全螢幕按鈕
- `js/stage.js`：各遊戲共用的貼圖、文字與按鈕
- `js/zodiac.js`：十二生肖的八個部位、10% 換色、白骨精
- `js/cave.js`：山洞背景與散落的骨頭
- `js/signs.js`：木牌與上面的文字（新增用字時，`index.html` 的字型網址也要加上該字）
- `js/renderer.js`：WebGL2 繪圖與油畫效果
- `js/main.js`：首頁 → 起飛 → 選單 → 降落 的流程

字型：LXGW WenKai TC（SIL OFL），由 Google Fonts 載入。

詞語河流的題庫：1202 個詞語選自國家教育研究院《TBCL華語文詞表2026修訂版》（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hant)，[下載頁](https://coct.naer.edu.tw/page.jsp?ID=41)），另有 182 個自行補充。

配樂都是 [CC0](https://creativecommons.org/publicdomain/zero/1.0/deed.zh-hant)（公眾領域），取自 OpenGameArt，調整過音量並轉成 96 kbps：

| 檔案 | 用在 | 曲名 | 作者 |
|---|---|---|---|
| `home.mp3` | 首頁 | [Town Theme RPG](https://opengameart.org/content/town-theme-rpg) | cynicmusic（cynicmusic.com、pixelsphere.org） |
| `menu.mp3` | 選單 | [The Field Of Dreams](https://opengameart.org/content/the-field-of-dreams) | pauliuw |
| `cave.mp3` | 三打白骨精 | [Crystal Cave (song18)](https://opengameart.org/content/crystal-cave-song18) | cynicmusic（The Cynic Project、pixelsphere.org） |
| `river.mp3` | 詞語河流 | [Peaceful Forest](https://opengameart.org/content/peaceful-forest) | Samza |
| `battle.mp3` | 勇者鬥惡龍 | [Battle Theme A](https://opengameart.org/content/battle-theme-a) | cynicmusic（cynicmusic.com、pixelsphere.org） |

線上版：https://morris46202.github.io/party-games/
