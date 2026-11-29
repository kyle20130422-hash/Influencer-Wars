# v1.0 測試紀錄

已完成：
- `src/main.js`、`src/admin.js`、`src/cloud-content.js`、`src/meta-systems.js`、`server.js` Node.js 語法檢查。
- 前台與後台 HTML ID 重複檢查；沒有重複 ID。
- 前台及後台 JavaScript 使用的固定 DOM ID 均存在。
- GameMeta 雲端卡池映射與單抽 smoke test 通過。
- 模擬 Supabase 回傳資料的 TCSCloud 整合測試通過：公開活動、卡池及角色名稱可映射至前台遊戲資料；即使活動已結束，仍會顯示「已結束」狀態。
- 雲端卡池映射 smoke test 通過：卡池角色可對應至本機遊戲角色資料，沿用既有等機率抽卡流程完成單抽；已結束卡池不會進入可抽卡池。
- 本機 Node HTTP 伺服器提供 `index.html`、`admin.html`、`src/cloud-content.js`、`src/main.js` 均回應 HTTP 200。
- Supabase 六張 `tcs_` 資料表已建立，全部啟用 RLS。
- Supabase Security Advisor 檢查沒有安全 lint 警告。
- RLS 權限測試：一般玩家看不到私人備註；指定管理員可以讀取。
- Realtime publication 已包含 `tcs_events`、`tcs_gacha_pools`、`tcs_gacha_pool_characters`。

尚未完成的真實環境驗證：
- 尚未使用使用者的 Google 帳號在真實瀏覽器完成 OAuth 流程；需在使用者電腦登入測試。
- 尚未確認使用者在 Google Cloud 與 Supabase 控制台輸入的 OAuth Client ID／Secret 是否有效。
- 小奇點、收藏與抽卡交易仍沿用 v0.9 localStorage；本版不是跨裝置存檔或防作弊的正式線上經濟系統。
- 活動獎勵是玩家可見的文字資訊；尚未指定任務條件，因此沒有自動派發或領取流程。
