# 密室一小時（`pg-lockroom`）— 遊戲規劃文檔

> **用途：** 本 repo 的遊戲權威規格——coding agent 改動前必讀：這個遊戲是什麼、規則、設計限制、優化方向。
> **整理方式：** 從本 repo 實作反向整理（2026-08-23）。**改玩法先改此檔再改碼**；本檔與程式碼衝突時，以「規則（§3）」描述的設計意圖為準回報差異。
> **上游契約：** [PG-GAME-AGENT-GUIDE.md](https://github.com/sampot/playgrounds/blob/main/docs/PG-GAME-AGENT-GUIDE.md)（唯一必讀；本檔不重複其全文）· 型錄條目 `playgrounds/catalog/entries/pg-lockroom.yaml`

## 1. 一句話

真實倒數的點選逃脫：1987 冬夜被鎖在鐘錶行地下工作室，四房間線索鏈、道具組合與民國年換算密碼——現實 15 分鐘內打開逃生門，否則通風閘落封。

## 2. 定案速覽

| 項 | 值 |
| --- | --- |
| catalog id / kind / series | `pg-lockroom` / `game` / `懷舊` |
| status | `unlisted`（待上架驗收） |
| 模式 | 單人單局制點選逃脫；一局＝一次倒數（無關卡） |
| 場景 | 4 房間線性解鎖（工作間→暗房→鐘室→梯井）、共 **24** 熱點、10 種道具、2 組組合、1 組四位密碼盤 |
| 時限 | 現實 **15 分鐘**＝故事 60 分鐘；錯碼罰 **30 秒**；卡通風閘偷回 **90 秒**；最後 **60 秒**進警戒（tick 音＋紅 HUD） |
| 勝負 | 時限內用逃生門鑰匙開鐵門＝脫身；歸零＝失敗（罰時罰到見底也直接輸） |
| 評分 | `max(50, 剩餘秒×5 − 行動數×2)`；評價按剩餘比例 開鎖匠 ≥50%／從容 ≥25%／驚險 ≥8%／擦線脫身 |
| 素材 | Kenney CC0 音效音樂＋Not Jam BGM；四房間程式繪製向量插畫 |
| 交付形 | 純 HTML＋CSS＋ESM JS；無 build；`npx vitest run` 測試 |

## 3. 完整規則（現行實作）

### 3.1 倒數與時間規則

- 倒數是唯一自走系統：UI 每幀呼叫 `tick(state, deltaMs)` 扣 `msLeft`，見底即敗（settleTime）。HUD 同時顯示現實 `mm:ss` 與「室內還剩 N 分」（線性換算 15 分→60 分）。
- 三個時間事件：錯誤密碼 −30 秒（輸入清空重來）；用撬片卡住鐘室通風閘 +90 秒（上限仍為原時限 15 分）；最後 60 秒進 panic 狀態（HUD 變色＋每秒 tick 音＋alarm 提示）。
- 移動、搜查、組合、開鎖等操作本身**不耗時**——壓力全部來自真實倒數與罰時。

### 3.2 房間鏈與熱點

- 房間依旗標鏈解鎖：工作間（起始）→撬地毯得黃銅鑰匙開暗房（openDark）→齒輪＋木柄組成搖柄升鐘室鐵門（openBelfry）→密碼 1947 開梯井鐵閘（openStair）→梯井用逃生門鑰匙過終局門。每個上鎖房間剛好有一個熱點負責開它（測試保證）。
- 熱點類型同卷宗體例：`gives`/`requires`（lockedText+useText）/`sets`（旗標）/`needsFlag`（如機芯未上油時校時盤讀不到銘牌）/`keypad`/`bonusMs`/`win`/`bonus`（持有特定道具後重訪追加線索，如照片放放大機下讀到黑板小字）。
- 收穫型熱點首次互動即 cleared，之後回 repeat 文案；待辦圓點由 spotPending 計算（含 bonus 可觸發的情形），未解鎖房間不計。

### 3.3 密碼盤（核心謎題）

- 四位數字盤要的是**西元年**。前置旗標兩枚：knowsEra（底片＋紅濾片顯影出「創立 民國三六年」合影）、knowsBase（機芯上油後校時盤銘牌「民國元年即西元一九一二年」）。缺任一枚連盤面都不開，只給指引文案。
- 正解 **1947**（1912+35）。錯碼統一罰 30 秒，其中四個誘餌答案有專屬糾正文案：7491（底片廠碼，「鏡像只是誘餌」）、1936（民國年直讀）、1912（基準年非創立年）、1948（差一年算錯）。成功後得逃生門鑰匙並開通梯井。
- 線索本面板把已亮旗標轉成固定筆記（六條 NOTES），玩家不必自己抄。

### 3.4 結算與邊界

- score 只在勝利時計；rating 按剩餘時間比例分四級。record（KV）記 escapes/bestSeconds/bestRating，只收勝場且 bestSeconds 取更快者。
- 終局後所有操作凍結（冪等回傳原 state）；restore 嚴格驗 version=4/房間/背包陣列，未知道具濾除、msLeft 夾回 [0, TIME_LIMIT]、phase 白名單；存檔 log 只留最後 6 條。
- 切到背景（visibilitychange hidden）立即落盤一次，防倒數中關頁丟檔。

## 4. 操作與畫面

| 輸入 | 動作 |
| --- | --- |
| 點光點／綠色門點 | 搜查；手持道具時＝使用 |
| 點背包道具 | 選取→再點熱點使用；點另一件＝組合；點自己＝放下 |
| 房名分頁 | 移動（上鎖給 lockedHint） |
| 數字鍵盤 | 密碼輸入（四位上限、逐位刪除） |
| 卷宗／線索面板 | 進度＋筆記＋日誌；Escape 逐層關閉 |

- 版面比照卷宗：上排房間分頁（含待辦圓點）、中央插畫＋熱點層、旁白區、三步教學卡（可略過）、背包、工具列。右上角倒數為全 UI 最高權重元素（panic 變紅）。
- Mobile-first 單欄；一切確認輸入在頁內；禁原生對話框。

## 5. 持久化（KV 權威）

| key | 內容 | 讀寫時機 |
| --- | --- | --- |
| `/api/kv/pg-lockroom:progress` | `{ save, record }`：save＝serialize 全量（含 msLeft！）；record＝`{escapes, bestSeconds, bestRating}` | 動作後 debounce PUT＋隱藏分頁時強制 PUT；boot GET，playing 且有進度才提供續關 |

- 存檔 schema（`SAVE_VERSION=4`）：version/room/seen/spots/inventory/flags/**msLeft**/moves/phase/tutorial/log(≤6)——倒數值存在檔檔裡，續關從斷點時間繼續。
- functions.js 僅為樣板 stub（default fetch 回 `{ok,name,path}` JSON），無遊戲用途；本作無自訂 functions API。
- KV 失敗靜默降級可玩；無 localStorage 使用。

## 6. 美術／音效／署名

- 音樂 `assets/audio/music.ogg`：Not Jam Music Pack —「Drag and Dread」Loopable（CC0）。音效 13 支 Kenney CC0：Interface Sounds（click/error/found/tick/alarm）、Impact Sounds（step）、RPG Audio（door/slam/latch/metal/paper/cloth）、Music Jingles（solved 解謎／escape 脫身）；材質 plaster/hatch 兩張 Kenney Pattern Pack。全文見 `ATTRIBUTION.md` 與 `assets/licenses/`——CC0 也署名。
- 四房間插畫為 `art.js` 程式繪製原創向量 SVG（viewBox 0 0 320 200），謎題文本皆原創。
- 新增素材一律拷進 `assets/`、更新 `ATTRIBUTION.md`、同步 `sam-manifest.json` files。

## 7. 測試（`npx vitest run`，單檔 `game.test.js`）

現有覆蓋：開局（工作間起手、空背包、完整 15 分、僅工作間可進、storyClock 換算）；移動（鎖房拒絕附指引、開門後 seen 記錄、四房依序解鎖）；搜查撿物（撬片、不重發、無撬片撬不開、正確使用、錯道具打回票、待辦數遞減）；組合（顯影照片帶 knowsEra、原料消耗、搖柄合成、無效組合、兩段點選即組合、無搖柄升不了鐘門）；先決條件（未上油讀不到銘牌、上油後得 knowsBase）；密碼盤（缺線索不開盤、齊備開盤附提示、四位上限退格、錯碼罰時清空、7491 誘餌文案、1936 直讀糾正、1947 成功吐鑰匙）；逃出與失敗（無鑰匙拒絕、空點不自動逃、對鑰匙勝、tick 歸零歸零敗、罰時見底敗、結束後凍結、卡閘偷時不超上限、全鏈通關評價）；存檔（往返一致、版本/壞檔拒收、濾未知道具與時間夾限）；教學與資料（三步可略、熱點道具/座標完整性、每鎖房恰有一開啟熱點）。

UI 不在測試範圍。改謎題鏈或時間參數須同步補測；`walkthrough()` 式的全鏈測試是骨幹。

## 8. 硬約束（不可違反）

1. 僅 HTML＋CSS＋JS（ESM）；**無 build**、不入庫 `node_modules`、不安套件；工具一律 `npx <pkg>` 臨時執行。
2. 禁瀏覽器原生 `alert`／`confirm`／`prompt`；密碼輸入一律頁內數字盤。
3. Mobile-first；主操作不可 hover-only。
4. 進度以 `/api/kv/pg-lockroom:progress` 為唯一權威（含 msLeft）；禁止裸 localStorage 當權威；離線靜默降級。
5. 不自行載入 `sdk.js`；宿主注入 `window.PG`；靜態直開也要能玩。
6. 改動可執行邏輯前先寫失敗測試（TDD）。
7. 檔案清單變動須同步 `sam-manifest.json`（下載契約）。
8. 時間契約神聖：TIME_LIMIT_MS/WRONG_CODE_PENALTY_MS/bonusMs 的任何調整須同步 README 換算說明、開場卡文案與測試；倒數只能經 `tick`/`spendTime`/`refundTime` 三條路徑改動，禁止其他地方直改 msLeft。

## 9. 優化建議（可玩性與樂趣）

依優先級；實作前先在此登記並補測試。原則：強化倒數張力與二周目誘因，不改變「單局一小時真實倒數逃脫」的核心認同。

**高優先**

1. **難度分級**：現行單一時限對新手偏緊、老手偏鬆。加「標準 15 分／輕鬆 22 分」選擇（或錯碼罰時減半），做法：createGame 接受 limit 參數並寫入存檔 schema（version bump），讓更多人能走到第三段謎題。
2. **panic 體驗升級**：最後一分鐘只有變色與 tick。加心跳式 BGM 加速（playbackRate 微調）、畫面邊緣暗角脈動，讓結尾十秒成為記憶點；純 audio/CSS 改動。
3. **失敗回收**：敗北目前只看 LOSE_TEXT。結算面板指出「你已拿到哪些線索、還差哪一步」（flags 對照謎題鏈），把失敗變成下次攻略地圖——用既有 NOTES 資料即可運算。

**中優先**

4. **誘餌密度**：密碼盤只有一關、四誘餌。可在暗房/鐘室再加一個可選小鎖（如藥品櫃三位碼換 bonus 道具），增加中途決策「要不要花時間搜」；沿用 keypad 機制零新系統。
5. **評價軸多樣化**：現在只看剩餘時間。加「完美主義」徽章（24 熱點全 examined 仍勝）與「極簡」徽章（moves ≤N），鼓勵兩種玩法風格；score/rating 函式各加一項即可。
6. **每日挑戰 seed**：以日期字串雜湊成固定 seed 不適用（本作無隨機），但可比照做「本日最快 escape」獨立 record 欄位，給回訪比較目標；KV record 加一個 key。

**低優先**

7. **音效鈕持久化**：偏好重載即忘；存 KV 或 LS 快取。
8. **環境細節音**：擺錘滴答隨 storyClock 加快、通風閘鋼索在 bonus 後出現新環境聲，低成本提升臨場感；純 audio.js 擴充。
