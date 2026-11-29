# 台灣創作者生存戰 v1.0｜前台＋後台雲端活動卡池版

本版本以 `Taiwan_Creator_Survival_v0.9` 為基底更新，保留原本遊戲戰鬥、角色、地圖、武器成長、武器七級進化、小奇點與本機玩家收藏；同時將活動與卡池管理改為 Supabase 雲端資料。

## 本次更新

### 前台 `index.html`
- 增加 Google 登入／登出按鈕。
- Google 登入後若偵測到 `kyle20130422@gmail.com`，會詢問是否進入獨立管理後台。
- 從 Supabase 讀取尚未結束的活動及卡池。
- 活動中心顯示活動主題、公開說明、獎勵、開始與結束時間，以及「即將開始／進行中／已結束」狀態。
- 抽卡頁讀取雲端卡池、卡池說明、獎勵、期限與可抽角色；已結束的卡池仍可查看公告，但不能再招募。
- 不把管理員私人備註查詢到前台。
- 重新聚焦／載入時刷新資料；支援 Supabase Realtime 更新通知。

### 後台 `admin.html`
- 移除角色編輯器與角色動畫／數值管理。
- 活動可新增、編輯、刪除：主題、公開說明、管理員備註、獎勵、開始及結束時間。
- 卡池可新增、編輯、刪除：主題、公開說明、管理員備註、獎勵、期限及角色名單。
- 初始贈送角色 `zun`、`fire`、`mai` 不會出現在卡池勾選清單。
- 從遊戲資料同步非初始角色至卡池角色清單。
- 只允許管理員信箱 `kyle20130422@gmail.com` 進入後台。

## Supabase 設定

專案 URL：`https://cslomviqbfjtjmjwaamj.supabase.co`

瀏覽器端使用 publishable key（此類金鑰設計上可公開）；沒有放入 `service_role` 或 secret key。管理權限由 PostgreSQL RLS policy 驗證，不依賴前端隱藏按鈕。

資料表：
- `tcs_events`：活動公開資料
- `tcs_event_private_notes`：活動私人備註
- `tcs_gacha_pools`：卡池公開資料
- `tcs_gacha_pool_private_notes`：卡池私人備註
- `tcs_gacha_characters`：可加入卡池的角色清單
- `tcs_gacha_pool_characters`：卡池與角色關聯

活動／卡池公開資料可供玩家讀取。私人備註表撤銷 `anon` 與 `PUBLIC` 表級存取，僅 `authenticated` 並且 JWT email 符合管理員信箱時，RLS 才允許讀寫。

## 執行

需求：Node.js 18 或更新版本；第一次使用需能連線 Supabase 與 Google OAuth。

1. 解壓縮整個專案資料夾。
2. 執行 `開啟遊戲.bat`。
3. 遊戲網址：`http://127.0.0.1:8765/index.html`。
4. 從前台使用 Google 登入，管理員選擇「進入管理後台」；也可在同一瀏覽器登入後直接開啟 `http://127.0.0.1:8765/admin.html`。
5. 直接執行 `開啟管理後台.bat` 也會開啟管理頁；未登入或非管理員無法使用管理功能。

若改用 `localhost` 而非 `127.0.0.1`，請確認 Supabase Auth 的 Redirect URLs 及 Google OAuth 的 JavaScript origins 同時允許該來源。

## 目前資料同步範圍與限制

- 活動、卡池、角色卡池關聯及管理員備註已使用 Supabase 雲端資料庫。
- 遊戲帳號透過 Google OAuth／Supabase Auth 驗證。
- 小奇點餘額、抽卡結果、角色收藏、最佳紀錄與部分遊戲進度仍沿用 v0.9 的瀏覽器 `localStorage`，尚未變成跨裝置雲端存檔，也尚未改成伺服器端原子抽卡交易。因此目前跨裝置不會自動共用玩家存檔，請勿把本版本視為防作弊的正式線上經濟系統。
- 活動獎勵欄位是公告文字；本次依新規格移除了舊版活動任務／自動領獎編輯欄位。
- 若資料庫尚未加上 Realtime publication，前台仍會在重新載入或重新聚焦時刷新活動與卡池。

## 原有內容

原 v0.9 的角色、地圖、敵人、Boss、武器、升級、畫面及本機存檔程式碼保留；本次不重繪角色／敵人素材，也不改動使用者提供素材的規格。
