# MDGC 3.0.15｜智慧辨識隔離開發

本文件保留早期核心開發時的測試方法。現在開發分支的主介面已整合 3.0.15；正式 main 仍不變。詳見 docs/MDGC-3.0.15.md。`tests/recognition-preview.html` 僅使用虛構資料及模擬辨識/模擬儲存，無正式 Sheet、GAS、登入憑證、實際卡圖或付費 AI。測試狀態存在同一瀏覽器的 localStorage；不要把 fixture gateway 接到正式入口。

## 試用隔離介面

在儲存庫根目錄啟動靜態伺服器，例如 `python -m http.server 8765 --bind 127.0.0.1`，開啟 `http://127.0.0.1:8765/tests/recognition-preview.html`。`?id=001_alt` 示範完整 ID 直達單卡。單卡辨識直接儲存並回讀；缺漏複驗逐張確認後只暫存，可任意提前整批送出。兩流程不能同時有未儲存變更，以避免同一資料版本被其他流程改動。遇疑似送出成功但未收到回執，必須保留同一 nonce 重新核對，不得開新請求。

## 測試

```sh
node --test tests/*.test.mjs
```

另有 `node tests/recognition-browser-smoke.cjs`，須先啟動上述本機伺服器、安裝 Playwright 並有 Chromium（可設定 `CHROMIUM_PATH`）。DOM harness 驗證事件處理，不代表實際版面、手機、真 OCR 或正式 API 驗收。

## 下一階段

已依使用者指示取消另建隔離環境。必要的單元測試仍保留；正式發布前需核對實際 `list313/images313/save313` API 及欄位、權限和版本機制。現有 `save313` 不支援逐筆回報；新契約需後端重新設計，測試 fixture 的逐筆結果不是正式 API 規格。OCR 快取與白底等比例合成 helper 已完成；實際 Tesseract.js worker、代表卡準確率和圖片內容版本接合仍未完成。未確認的潛能狀態、合法零傷害和原始欄位不得直接寫入正式資料庫。
