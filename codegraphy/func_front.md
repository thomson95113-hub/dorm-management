# func_front.md — dorm-management フロントエンド機能棚卸し

> `frontend-code-check` スキルの方法論に基づき、`dorm-management`（Vue3 + Vite + Element Plus + Pinia + Axios）プロジェクトの
> Views / Components / Api / Store / Utils / Router / Layout を棚卸ししたドキュメント。
>
> **今後フロントエンドのページ・コンポーネント・接口を追加・修正する際は、必ず本ドキュメントを Read で確認し、
> 既存の画面・モーダル・API・Store・Utils と重複しないかを確認すること。**
> 新規追加・変更を行った場合は、本ドキュメントの該当セクションを同期更新すること。

---

## 1. 技術スタック概要

| 項目 | 内容 |
|---|---|
| フレームワーク | Vue 3（`<script setup>` Composition API） |
| ビルドツール | Vite |
| UIライブラリ | Element Plus（日本語ロケール: `element-plus/dist/locale/ja.mjs`） |
| 状態管理 | Pinia |
| ルーティング | Vue Router 4（`createWebHistory`） |
| HTTP | Axios（共通インスタンス `src/utils/request.js`） |
| アイコン | `@element-plus/icons-vue`（`main.js` でグローバル登録） |
| E2E確認 | Playwright（`screenshot.mjs`、全14画面のスクリーンショット） |

エントリポイント: `src/main.js`
```js
import ja from 'element-plus/dist/locale/ja.mjs'
app.use(createPinia())
app.use(router)
app.use(ElementPlus, { locale: ja })
```

---

## 2. ルーティング構成（`src/router/index.js`）

| path | name | component | meta.title | 備考 |
|---|---|---|---|---|
| `/` | - | redirect → `/dashboard` | - | |
| `/login` | Login | `views/login/LoginView.vue` | - | `requiresAuth: false` |
| `/` (Layout配下) | - | `layout/Layout.vue` | - | `requiresAuth: true` |
| `/dashboard` | Dashboard | `views/dashboard/DashboardView.vue` | ダッシュボード | |
| `/calendar` | Calendar | `views/calendar/CalendarView.vue` | 寮割カレンダー | |
| `/employees` | Employees | `views/employees/EmployeesView.vue` | 社員管理 | |
| `/residents` | Residents | `views/residents/ResidentsView.vue` | 入退寮管理 | |
| `/vacancy` | Vacancy | `views/vacancy/VacancyView.vue` | 空室管理 | |
| `/dormitories/:id/costs` | DormitoryCosts | `views/costs/DormitoryCostsView.vue` | 寮基本費用管理 | |
| `/import` | Import | `views/csv/ImportView.vue` | CSVインポート | |
| `/export` | Export | `views/csv/ExportView.vue` | CSVエクスポート | |
| `/settings/warning` | WarningSettings | `views/settings/WarningSettingsView.vue` | 退寮警告設定 | |
| `/print` | Print | `views/print/PrintView.vue` | 印刷プレビュー | |
| `/dormitories` | Dormitories | `views/dormitories/DormitoriesView.vue` | 寮管理 | |
| `/dormitories/:id/rooms` | DormitoryRooms | `views/dormitories/RoomsView.vue` | 部屋管理 | |
| `/equipment` | Equipment | `views/equipment/EquipmentView.vue` | 備品管理 | |
| `/costs/monthly` | MonthlyCost | `views/costs/MonthlyCostView.vue` | 寮費計算 | |
| `/settings/users` | UserSettings | `views/settings/UserSettingsView.vue` | 権限・設定 | |

ナビゲーションガード（`router.beforeEach`）:
- 未ログイン + `requiresAuth` → `/login?redirect=...`
- ログイン済みで `/login` にアクセス → `Dashboard` へリダイレクト

---

## 3. レイアウト（`src/layout/Layout.vue`）

サイドバー（`el-menu` + `el-sub-menu`、`router` プロパティでルーティング連動）。配色はダークネイビー系（`main.css` の `--color-sidebar-bg: #1c2440` 等）、ロゴは青背景角丸バッジ「寮」＋「寮管理システム」テキスト：

```
ダッシュボード（単独）  → /dashboard
寮管理（el-sub-menu "dormitory"）
  ├─ 寮割カレンダー      → /calendar
  ├─ 寮一覧              → /dormitories
  ├─ 社員管理            → /employees
  └─ 備品管理            → /equipment
入退寮管理（el-sub-menu "movein"）
  ├─ 入退寮管理          → /residents
  ├─ 空室管理            → /vacancy
  └─ 退寮警告設定        → /settings/warning
寮費管理（el-sub-menu "cost"）
  └─ 寮費計算            → /costs/monthly
取込処理（el-sub-menu "import"）
  ├─ CSVインポート       → /import
  ├─ CSVエクスポート     → /export
  └─ 印刷                → /print
システム設定（el-sub-menu "system"）
  └─ 権限・設定          → /settings/users
```

- `activeMenu` computed: `/dormitories*` → `/dormitories`、`/costs*` → `/costs/monthly`、`/settings/users*` → `/settings/users`、`/settings*`（その他）→ `/settings/warning`、それ以外は `route.path` そのまま
- トップバー: 背景もネイビー（`--color-header-bg`）、`route.meta.title` 表示、ログアウトボタン（`ElMessageBox.confirm` → `authStore.logout()` → `/login`）
- `/dormitories/:id/costs` と `/dormitories/:id/rooms` は `activeMenu` に個別マッチが無いため、サイドバーはハイライトされない（要改善候補）
- 配色変数（`src/assets/main.css` `:root`）: `--color-primary: #3b6cf4`, `--color-sidebar-bg: #1c2440`, `--color-sidebar-text: #aab4d4`, `--color-sidebar-active: #2f3d6e`, `--color-sidebar-active-text: #ffffff`, `--color-header-bg: #1c2440`, `--color-header-text: #ffffff`, `--color-table-header-bg: #e8f0fe`

---

## 4. Views 一覧

### 4.1 `views/login/LoginView.vue`（`/login`）
- フォーム: `username`, `password`
- `handleLogin()` → `authStore.login(form)` → 成功時 `route.query.redirect || '/dashboard'` へ遷移
- API: なし（直接呼び出しは `store/auth.js` 経由）

### 4.2 `views/dashboard/DashboardView.vue`（`/dashboard`）
- 統計カード6枚（`statCards` computed）: 総寮数（棟） / 総部屋数（室） / 入居者数（人） / 空室数（室） / 退寮警告（件） / 今月の寮費合計（円）
- `fetchAll()`:
  - `getWarningSettings()` → `warningDays`
  - `getDormitories()` → 各寮 `getRooms(dormId)` → `roomsByDorm`
  - `getResidents({})` → `residents`
  - `fetchMonthlyCostTotal()` → `getMonthlyCosts({target_month})` の `cost_amount` 合計 → `monthlyCostTotal`
- `alerts` computed（`move_out_date` が無期限でない & `0 <= diffDays <= warningDays` を抽出）→ 退寮警告カードの件数に使用（一覧テーブルは無し）
- 「残数カレンダー」パネル: `currentYear`/`currentMonth`（月送りボタンで変更、変更時 `fetchMonthlyCostTotal()` 再実行）、`calendarRows` computed（`dormitories × roomsByDorm` の部屋ごとに `daysInMonth` 分の在籍判定 `isOccupied()` を実施）をテーブル表示。在籍セルは `cell-resident`（黄色）クラス、寮名/部屋列は横スクロール時に sticky。凡例（在籍中/空室）付き
- 「お知らせ」パネル: `notices` 静的配列（日付+タイトル、3件のプレースホルダー）をリスト表示。バックエンドAPIなし
- API: `getDormitories`, `getRooms`（`api/dormitories.js`）, `getResidents`（`api/residents.js`）, `getWarningSettings`（`api/settings.js`）, `getMonthlyCosts`（`api/costs.js`）

### 4.3 `views/calendar/CalendarView.vue`（`/calendar`）— メイン画面
- 地域フィルタ（東京/大阪/名古屋/その他）、月送り（前月/次月/月選択ピッカー）、氏名検索、寮名順ソート
- `fetchCalendar()` → `getCalendar({ region, year, month })`
- `onMounted()` → `getWarningSettings()` で `warningDays` 取得後 `fetchCalendar()`
- カレンダーテーブル: 寮ごとにグループ化（`displayGroups`）、日別セルを在籍判定（`isResident`）・重複判定（`duplicateCells`/`isDuplicate`）・退寮警告判定（`isWarningSoon`）で着色
  - 在籍 = 黄色（`cell-resident`）、重複エラー = 赤背景（`cell-duplicate`）、責任者 = ★、退寮間近 = `Warning`アイコン
- 寮グループ行に「費用管理」リンク（`router-link` → `/dormitories/:id/costs`）
- 新規登録ボタン / 行クリック → `ResidentModal`（`v-model:visible`, `:resident`, `:year`, `:month`, `@saved="fetchCalendar"`）

### 4.4 `views/calendar/ResidentModal.vue`（カレンダー専用・入退寮登録/編集モーダル）
- props: `visible`, `resident`, `year`, `month`
- emits: `update:visible`, `saved`
- フォーム: `dorm_id`, `room_id`（寮選択時 `onDormChange()` → `getRooms({dorm_id})`）, `name`, `department_id`, `is_responsible`, `move_in_date`, `move_out_date` + `move_out_undecided`（チェック時 `9999-12-31` として保存）, `version`（楽観ロック）
- `onMounted()` → `Promise.all([getDormitories(), getDepartments()])`
- `handleSave()` → 新規: `createResident(payload)` / 編集: `updateResident(id, {...payload, version})`
- `handleDelete()` → `ElMessageBox.confirm` → `deleteResident(id)`
- ⚠️ **`views/residents/ResidentFormModal.vue` と機能・フォーム構成が大部分重複**（4.6参照）

### 4.5 `views/employees/EmployeesView.vue`（`/employees`）
- フィルタ: 氏名/社員番号キーワード、所属（`department_id`）、ステータス（active/retired）
- テーブル列: 社員番号 / 氏名 / 所属 / 入社日 / ステータス（タグ） / 操作（編集・削除）
- 登録・編集ダイアログ（同一ファイル内）: `employee_no`, `name`, `department_id`, `hire_date`, `status`
- API: `getEmployees(params)`, `createEmployee(data)`, `updateEmployee(id,data)`, `deleteEmployee(id)`, `getDepartments()`

### 4.6 `views/residents/ResidentsView.vue`（`/residents`）— 入退寮管理一覧
- フィルタ: 氏名キーワード、寮（`dorm_id`）、所属（`department_id`）、在籍状況（active/moved_out）
- データ取得: `getDormitories()`, `getDepartments()`, 各寮 `getRooms(dormId)` → `roomsByDorm`, `getResidents({dorm_id})`
- クライアント側フィルタ・ページング（`pageSize=10`）
- テーブル列: 寮名 / 部屋番号 / 氏名 / 所属 / 入寮日 / 退寮日（`moveOutDisplay`で無期限を「未定（無期限）」表示） / 責任者（★） / 在籍状況（タグ） / 操作（編集/削除）
- `isActiveResident(row)`: `!moveOut || moveOut==='9999-12-31' || moveOut >= todayStr()`
- 登録・編集 → `ResidentFormModal`（`v-model:visible`, `:resident`, `@saved="fetchResidents"`）

### 4.7 `views/residents/ResidentFormModal.vue`（入退寮登録/編集モーダル・残量管理画面共用）
- props: `visible`, `resident`, `prefill`（`{ dorm_id, room_id }` — 空室管理画面からの遷移時に事前選択）
- emits: `update:visible`, `saved`
- フォーム構成・API呼び出しは `ResidentModal.vue` と同一（`getDormitories`, `getRooms`, `getDepartments`, `createResident/updateResident/deleteResident`）
- `initForm()` の新規時分岐で `prefill.dorm_id` / `prefill.room_id` を事前選択
- `unit_price`（個別単価・任意、`el-input-number`、空欄=部屋の標準単価を使用）を `form` に保持し、`createResident`/`updateResident` の payload に含める
- ⚠️ **重複候補**: `ResidentModal.vue`（4.4）と本コンポーネントはほぼ同一実装。`year`/`month` props の有無と `prefill` props の有無のみが差分。
  → 今後の改修では、共通コンポーネント（例: `components/ResidentEditDialog.vue`）に統合し、`prefill` propsで一本化することを推奨。

### 4.8 `views/vacancy/VacancyView.vue`（`/vacancy`）— 空室管理
- `REGIONS` 定数（tokyo/osaka/nagoya/other）
- `fetchAll()`: `getDormitories()` → 各寮 `getRooms(dormId)` → `getResidents({})` を組み合わせ、部屋ごとの `roomRows`（`dormId, dormName, region, roomId, roomNumber, layout, capacity, occupants, vacancy, rate`）を構築
- サマリー: `totalRooms`, `totalVacantRooms`, `overallRate`
- フィルタ: 寮（`dorm_id`）、地域（`region`）、空室のみ表示（`vacancyOnly`）
- テーブル列: 寮名 / 部屋番号 / 間取り / 定員 / 現在入居数 / 空室数 / 入居率（`el-progress`） / 操作（「入居登録」、`vacancy<=0`で無効化）
- `openRegisterDialog(row)` → `prefill = {dorm_id, room_id}` をセットし `ResidentFormModal` を開く（`@saved="fetchAll"`）

### 4.9 `views/dormitories/DormitoriesView.vue`（`/dormitories`）— 寮管理
- フィルタ: 寮名キーワード、地域（`REGIONS`）、性別区分（`GENDER_TYPES`: 男性専用/女性専用/男女混合）
- テーブル列: 寮名 / 地域 / 性別区分（`el-tag`） / 部屋数（`rooms_count`） / 住所（`〒postal_code` + `fullAddress()`） / 責任者（`responsible_person`） / 操作（部屋管理・編集・削除）
- 登録・編集ダイアログ（`寮新規作成`/`寮情報を編集`）: `name`, `region`,
  郵便番号（`postal_code_1`(3桁)+`postal_code_2`(4桁)、「郵便番号から住所を検索」ボタン → zipcloud API),
  `prefecture`（`PREFECTURES`セレクト）, `city`, `town`, `address_line`, `building_name`（任意）,
  `responsible_person`（任意・★表示対象）, `gender_type`, `rooms_count`（`el-input-number`）, `notes`
- `searchAddressByPostalCode()`: `fetch('https://zipcloud.ibsnet.co.jp/api/search?zipcode=...')`（共通axiosインスタンスは使わず直接`fetch`）で `prefecture`/`city`/`town` を自動入力
- 保存時 `postal_code` は `${postal_code_1}-${postal_code_2}` に結合してAPIへ送信、編集時は逆に `split('-')` で分解
- 共通定数・ヘルパー（`GENDER_TYPES`, `PREFECTURES`, `genderLabel`, `genderTagType`, `fullAddress`）は `utils/dormitory.js` からimport（`RoomsView.vue`と共用、8章参照）
- API: `getDormitories(params)`, `createDormitory`, `updateDormitory`, `deleteDormitory`
- 「部屋管理」ボタン → `router.push({ name: 'DormitoryRooms', params: { id } })`
- ⚠️ 旧 `address` / `status`（契約中/解約済）/ `contract_start` / `contract_end` フィールドは廃止済み（参考画面準拠）

### 4.10 `views/dormitories/RoomsView.vue`（`/dormitories/:id/rooms`）— 部屋管理
- `dormId = route.params.id`
- `fetchDorm()` → `getDormitory(dormId)`（サマリー表示: 寮名 / 性別区分（`el-tag`） / `〒postal_code` + `fullAddress()` / 登録部屋数（予定） / 責任者）
- `fetchRooms()` → `getRooms(dormId)`
- 性別区分・住所表示の共通ヘルパー（`genderLabel`, `genderTagType`, `fullAddress`）は `utils/dormitory.js` からimport（4.9参照）
- 登録・編集ダイアログ: `room_number`, `layout`, `capacity`, `unit_price`（標準日割り単価、必須・`el-input-number`）, `notes`
- テーブル列に「単価」列（`¥`+数値、`toLocaleString()`）を追加
- API: `getRooms`, `createRoom`, `updateRoom`, `deleteRoom`
- 「寮一覧に戻る」→ `router.push({ name: 'Dormitories' })`

### 4.11 `views/costs/DormitoryCostsView.vue`（`/dormitories/:id/costs`）— 寮基本費用管理
- `route.params.id` から `selectedDormId` を初期設定（`watch` で変更追従）
- 寮選択セレクト（`getDormitories()`）
- 「費用項目一覧」テーブル: `cost_type` / `amount` / `start_month` / `end_month`（空欄は「継続中」） / `updated_at` / 編集ボタン（行クリックでも編集）
  - `fetchCosts()` → `getCosts(dormId)`
- 「差額サマリー」: 月範囲選択 → `fetchSummary()` → `getCostSummary(dormId, {start_month, end_month})` → `total_cost` / `total_collected` / `diff`（雑収入/雑損失）
- 「変更履歴」テーブル: `cost_type` で絞り込み → `fetchHistory()` → `getCostHistory(dormId, {cost_type?})`、`before_data`/`after_data` をJSON整形表示
- 登録・編集 → `CostModal`（`v-model:visible`, `:dorm-id`, `:cost`, `@saved="onCostSaved"` → `fetchCosts()` + `fetchHistory()`）
- 「カレンダーに戻る」→ `/calendar`

### 4.12 `views/costs/CostModal.vue`（費用項目登録/編集モーダル）
- props: `visible`, `dormId`, `cost`
- emits: `update:visible`, `saved`
- フォーム: `cost_type`（家賃/水道光熱費/通信費/雑費/その他）, `amount`, `start_month`, `end_month`（任意、空欄=継続中）, `notes`
- バリデーション: `start_month <= end_month`
- `handleSave()` → 新規: `createCost(dormId, payload)` / 編集: `updateCost(dormId, cost.id, payload)`

### 4.13 `views/csv/ImportView.vue`（`/import`）— CSVインポート（4ステップ）
- `el-steps`: ① アップロード ② 一時格納 ③ バリデーション ④ 本登録
- `startImport()` → `importCsv(formData)` → `validationResult`（`valid_count`, `error_count`, `errors[]`）、`importId` 保持
- エラーテーブル: `row_number` / `error_type`（required/date_format/duplicate/invalid） / `message` / `data`
- `commitImport()` → `commitImportApi({ import_id })` → `commitResult.imported_count`
- 完了後「別のファイルをインポート」/「カレンダーへ戻る」

### 4.14 `views/csv/ExportView.vue`（`/export`）— CSVエクスポート
- フォーム: `export_type`（fees/history/diff）, `date_range`（必須）, `region`（任意・選択時 `onRegionChange()` で `getDormitories({region})` 再取得）, `dorm_id`（任意）
- `handleDownload()`:
  - fees → `exportFeesCsv(params)` → `寮費データ_*.csv`
  - history → `exportHistoryCsv(params)` → `変更履歴_*.csv`
  - diff → `exportDiffCsv(params)` → `差額データ_*.csv`
  - Blobをダウンロードリンク経由で保存

### 4.15 `views/settings/WarningSettingsView.vue`（`/settings/warning`）— 退寮警告日数設定
- `fetchSettings()` → `getWarningSettings()` → `form.warning_days`（初期値14、範囲1〜365）
- `handleSave()` → `saveWarningSettings({ warning_days })`
- 現在の設定値を `el-tag` で表示

### 4.16 `views/print/PrintView.vue`（`/print`）— 印刷プレビュー
- フォーム: `target_month`（必須）, `dorm_ids`（複数選択、必須、「すべて選択」/「クリア」ボタン）, `paper_size`（A4/A3）
- `generatePreview()`:
  - `getCalendar({ year, month })` → 選択寮でフィルタ → 寮ごとにグループ化（`previewData`）
  - `isResidentDay(resident, day, year, month)` で在籍セルを判定（`move_out_date==='9999-12-31'`は無期限扱い）
- 各寮ごとに `print-sheet`（A4=297mm横 / A3=420mm横）として表示、`@media print` でプレビュー専用UIを非表示にし印刷専用エリアを表示
- `handlePrint()` → `window.print()`
- `onMounted()` → `getDormitories()`

### 4.18 `views/costs/MonthlyCostView.vue`（`/costs/monthly`）— 寮費計算
- 上部に説明バナー（`el-alert` type=info）「寮費 = 利用日数 × 単価（日割り）」
- 検索バー: `target_month`（`el-date-picker type="month"`、value-format `YYYY-MM`、初期値=当月）, `name`（氏名部分一致）、ボタン: 検索／再計算／確定／CSV出力
- テーブル列: No. / 寮名 / 部屋番号 / 氏名 / 対象月 / 入寮日 / 退寮日（`9999-12-31`→「未定」） / 利用日数 / 単価（`¥`表示） / 寮費（`¥`表示） / 確認状態（`el-tag`: unconfirmed=info「未確定」, confirmed=success「確定」）
- `fetchCosts()` → `getMonthlyCosts({target_month, name?})`
- `handleRecalculate()` → `ElMessageBox.confirm` → `recalculateMonthlyCosts(target_month)` → `fetchCosts()`（確定済み行は再計算対象外）
- `handleConfirm()` → `ElMessageBox.confirm` → `confirmMonthlyCosts(target_month)` → `fetchCosts()`
- `handleExport()` → `exportMonthlyCostCsv({target_month})`（blob） → `寮費計算_YYYY-MM.csv` をダウンロード
- API: `getMonthlyCosts`, `recalculateMonthlyCosts`, `confirmMonthlyCosts`, `exportMonthlyCostCsv`（`api/costs.js`）

### 4.19 `views/settings/UserSettingsView.vue`（`/settings/users`）— 権限・設定（ユーザー管理）
- 検索バー: `keyword`（ログインID・氏名部分一致） + 「新規登録」ボタン
- テーブル列: ログインID / 氏名（`employee_name`） / 所属（`department_name`） / ロール（`el-tag`: admin=danger「管理者」, staff=info「担当者」） / ステータス（`el-tag`: active=success「有効」, disabled=info「無効」） / 操作（編集・無効化）
- 「無効化」ボタンは `row.username === authStore.user?.username`（ログイン中の自分自身）の場合 `disabled`
- `fetchUsers()` → `getUsers({keyword?})`
- `handleDisable(row)` → `ElMessageBox.confirm` → `deleteUser(row.id)` → `fetchUsers()`
- 登録・編集 → `UserFormModal`（`v-model:visible`, `:user`, `@saved="fetchUsers"`）
- API: `getUsers`, `deleteUser`（`api/users.js`）

### 4.20 `views/settings/UserFormModal.vue`（ユーザー登録/編集モーダル）
- props: `visible`, `user`
- emits: `update:visible`, `saved`
- フォーム: `username`（編集時は変更不可）, `employee_id`（`el-select` + `getEmployees()`、任意）, `password`（新規時必須・編集時は空欄で変更なし）, `role`（`el-radio-group` admin/staff）, `status`（`el-switch` active/disabled）, `version`（編集時の楽観ロック）
- `handleSave()` → 新規: `createUser(payload)` / 編集: `updateUser(user.id, {employee_id, role, status, password?, version})`（409: 楽観ロック競合）
- API: `getEmployees`（`api/employees.js`）, `createUser`, `updateUser`（`api/users.js`）

### 4.21 `views/equipment/EquipmentView.vue`（`/equipment`）— 備品管理
- フィルタ: 備品名、カテゴリ（furniture/electronics/daily/other）、状態（active/repair/disposed）、紐付け寮（`dorm_id`）
- テーブル列: 備品名 / カテゴリ / 購入日 / 購入費用 / 紐付け寮 / 状態（タグ） / 備考 / 操作（編集・削除）、廃棄済行はグレー表示
- 登録・編集ダイアログ: `name`, `category`, `purchase_date`, `purchase_cost`, `dorm_id`（任意）, `status`, `note`
- API: `getEquipments(params)`, `createEquipment`, `updateEquipment`, `deleteEquipment`
- 「寮別備品費用集計」テーブル: `getEquipmentSummaryByDorm()` → `dorm_name` / `count` / `total_cost`
  - 「雑費として反映」ボタン → `ElMessageBox.confirm` → `createCost(dorm_id, { cost_type: '備品費', amount: total_cost, start_month: 今月, end_month: null, notes })`

---

## 5. Components（再利用可能コンポーネント）

`src/components/` は現在**空**。各画面で個別にモーダルコンポーネントを実装している。

| ファイル | 用途 | 重複・統合の検討事項 |
|---|---|---|
| `views/calendar/ResidentModal.vue` | カレンダー画面の入退寮登録/編集 | `ResidentFormModal.vue` と機能重複（4.4/4.7参照） |
| `views/residents/ResidentFormModal.vue` | 入退寮管理・空室管理の入退寮登録/編集 | 同上 |
| `views/costs/CostModal.vue` | 費用項目登録/編集 | 重複なし |

**新規にモーダル・ダイアログ・汎用フォームを追加する場合は、上記2つの入退寮モーダルを `components/` 配下の共通コンポーネントへ統合できないか先に検討すること。**

---

## 6. API一覧（`src/api/*.js`）

### `api/auth.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `loginApi(credentials)` | POST `/api/auth/login` | `{username, password}` | `{token, user}` |
| `logoutApi()` | POST `/api/auth/logout` | - | - |

### `api/departments.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getDepartments()` | GET `/api/departments` | - | `[{id, name}]` |

### `api/dormitories.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getDormitories(params?)` | GET `/api/dormitories` | `{keyword?, region?, gender_type?}` | `[{id, name, region, postal_code, prefecture, city, town, address_line, building_name, responsible_person, gender_type, rooms_count, notes}]` |
| `getDormitory(id)` | GET `/api/dormitories/:id` | - | 寮詳細（上記と同フィールド） |
| `createDormitory(data)` | POST `/api/dormitories` | 寮フォーム（`name, region, postal_code, prefecture, city, town, address_line, building_name?, responsible_person?, gender_type, rooms_count, notes?`） | - |
| `updateDormitory(id, data)` | PUT `/api/dormitories/:id` | 同上 | - |
| `deleteDormitory(id)` | DELETE `/api/dormitories/:id` | - | - |
| `getRooms(dormId)` | GET `/api/dormitories/:dormId/rooms` | - | `[{id, room_number, layout, capacity, unit_price, occupancy_status, notes}]` |
| `createRoom(dormId, data)` | POST `/api/dormitories/:dormId/rooms` | `{room_number, layout?, capacity, unit_price, notes?}` | - |
| `updateRoom(dormId, roomId, data)` | PUT `/api/dormitories/:dormId/rooms/:roomId` | 同上 | - |
| `deleteRoom(dormId, roomId)` | DELETE `/api/dormitories/:dormId/rooms/:roomId` | - | - |

### `api/employees.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getEmployees(params)` | GET `/api/employees` | `{keyword?, department_id?, status?}` | `[{id, employee_no, name, department_id, hire_date, status}]` |
| `createEmployee(data)` | POST `/api/employees` | 社員フォーム | - |
| `updateEmployee(id, data)` | PUT `/api/employees/:id` | 社員フォーム | - |
| `deleteEmployee(id)` | DELETE `/api/employees/:id` | - | - |

### `api/residents.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getResidents(params)` | GET `/api/residents` | `{dorm_id?, ...}` | `[{id, dorm_id, room_id, name, department_id, is_responsible, move_in_date, move_out_date, unit_price, version, ...}]` |
| `createResident(data)` | POST `/api/residents` | 入退寮フォーム（`unit_price`任意） | - |
| `updateResident(id, data)` | PUT `/api/residents/:id` | `{...フォーム, unit_price, version}` | （409: 楽観ロック競合） |
| `deleteResident(id)` | DELETE `/api/residents/:id` | - | - |

### `api/calendar.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getCalendar(params)` | GET `/api/calendar` | `{region?, year, month}` | `[{id, dorm_id, dorm_name, region, room_id, room_name, name, department, is_responsible, move_in_date, move_out_date}]` |

### `api/settings.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getWarningSettings()` | GET `/api/settings/warning` | - | `{warning_days}` |
| `saveWarningSettings(data)` | PUT/POST `/api/settings/warning` | `{warning_days}` | - |

### `api/costs.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getCosts(dormId)` | GET `/api/dormitories/:dormId/costs` | - | `[{id, cost_type, amount, start_month, end_month, notes, updated_at}]` |
| `createCost(dormId, data)` | POST `/api/dormitories/:dormId/costs` | `{cost_type, amount, start_month, end_month, notes}` | - |
| `updateCost(dormId, costId, data)` | PUT `/api/dormitories/:dormId/costs/:costId` | 同上 | - |
| `getCostHistory(dormId, params)` | GET `/api/dormitories/:dormId/costs/history` | `{cost_type?}` | `[{updated_at, updated_by, cost_type, before_data, after_data}]` |
| `getCostSummary(dormId, params)` | GET `/api/dormitories/:dormId/costs/summary` | `{start_month, end_month}` | `{total_cost, total_collected, diff}` |
| `getMonthlyCosts(params)` | GET `/api/costs/monthly` | `{target_month, name?}` | `[{id, dorm_name, room_number, resident_name, target_month, move_in_date, move_out_date, usage_days, unit_price, cost_amount, confirm_status}]` |
| `recalculateMonthlyCosts(targetMonth)` | POST `/api/costs/monthly/recalculate` | `{target_month}` | - |
| `confirmMonthlyCosts(targetMonth)` | POST `/api/costs/monthly/confirm` | `{target_month}` | - |
| `exportMonthlyCostCsv(params)` | GET `/api/export/csv/monthly-cost`（blob） | `{target_month}` | CSV Blob |

### `api/csv.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `importCsv(formData)` | POST `/api/import/csv`（multipart） | `file` | `{import_id, valid_count, error_count, errors[]}` |
| `commitImport(data)` | POST `/api/import/csv/commit` | `{import_id}` | `{imported_count}` |
| `exportFeesCsv(params)` | GET `/api/export/csv/fees`（blob） | `{start_date, end_date, dorm_id?, region?}` | CSV Blob |
| `exportHistoryCsv(params)` | GET `/api/export/csv/history`（blob） | 同上 | CSV Blob |
| `exportDiffCsv(params)` | GET `/api/export/csv/diff`（blob） | 同上 | CSV Blob |

### `api/equipment.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getEquipments(params)` | GET `/api/equipment` | `{name?, category?, status?, dorm_id?}` | `[{id, name, category, purchase_date, purchase_cost, dorm_id, dorm_name, status, note}]` |
| `createEquipment(data)` | POST `/api/equipment` | 備品フォーム | - |
| `updateEquipment(id, data)` | PUT `/api/equipment/:id` | 備品フォーム | - |
| `deleteEquipment(id)` | DELETE `/api/equipment/:id` | - | - |
| `getEquipmentSummaryByDorm()` | GET `/api/equipment/summary-by-dorm` | - | `[{dorm_id, dorm_name, count, total_cost}]` |

### `api/users.js`
| 関数 | メソッド/エンドポイント | パラメータ | 戻り値 |
|---|---|---|---|
| `getUsers(params)` | GET `/api/users` | `{keyword?}` | `[{id, username, employee_name, department_name, role, status, version, created_at, updated_at}]` |
| `createUser(data)` | POST `/api/users` | `{username, password, employee_id?, role?, status?}` | - |
| `updateUser(id, data)` | PUT `/api/users/:id` | `{employee_id?, role?, status?, password?, version}` | （409: 楽観ロック競合） |
| `deleteUser(id)` | DELETE `/api/users/:id` | - | （400: 自分自身は無効化不可） |

---

## 7. Store（`src/store/*.js`）

### `store/auth.js`（Pinia `useAuthStore`）
- state: `token`（`localStorage.auth_token`）, `user`（`localStorage.auth_user`）
- getters: `isLoggedIn`
- actions:
  - `login(credentials)` — `admin`/`admin123` の場合はバックエンド未接続用デモログイン（`demo-token-local`）、それ以外は `loginApi()` 呼び出し
  - `logout()` — token/user クリア、localStorage削除

---

## 8. Utils（`src/utils/*.js`）

### `utils/dormitory.js`
- 寮（dormitory）関連の共通定数・ヘルパー（`DormitoriesView.vue` / `RoomsView.vue` で共用）
- `GENDER_TYPES`（male/female/mixed の `{value, label, tagType}` 配列）, `PREFECTURES`（都道府県名47件）
- `genderLabel(val)` / `genderTagType(val)`: `GENDER_TYPES` から表示ラベル・`el-tag`のtypeを取得
- `fullAddress(d)`: `prefecture/city/town/address_line/building_name` を結合した住所文字列を返す

### `utils/request.js`
- Axios共通インスタンス（`baseURL: import.meta.env.VITE_API_BASE_URL`、`timeout: 30000`）
- リクエストインターセプター: `localStorage.auth_token` を `Authorization: Bearer` ヘッダーに付与
- レスポンスインターセプター:
  - 成功時: `response.data` を直接返す（呼び出し側は `await xxxApi()` でそのままデータを受け取る）
  - 401 → ログアウト処理 + `/login` へリダイレクト
  - 409 → 「他のユーザーが同時に変更しました」（楽観ロック競合）メッセージ表示
  - その他 → `ElMessage.error()` でエラー表示

---

## 9. 典型的な呼び出しチェーン

### 9.1 カレンダー画面の初期表示
```
views/calendar/CalendarView.vue  onMounted()
    ↓
api/settings.js  getWarningSettings()  → warningDays
    ↓
views/calendar/CalendarView.vue  fetchCalendar()
    ↓
api/calendar.js  getCalendar({region, year, month})
    ↓
utils/request.js  request.get('/api/calendar')
    ↓
后端  CalendarController.getCalendar()
```

### 9.2 入退寮登録（カレンダー画面から）
```
views/calendar/CalendarView.vue  openCreateModal() → modalVisible=true
    ↓
views/calendar/ResidentModal.vue  handleSave()
    ↓
api/residents.js  createResident(payload)
    ↓
后端  ResidentController.create()
    ↓ (saved emit)
views/calendar/CalendarView.vue  fetchCalendar()  ← 再取得
```

### 9.3 入退寮編集・楽観ロック更新（入退寮管理画面から）
```
views/residents/ResidentsView.vue  openEditModal(row)
    ↓
views/residents/ResidentFormModal.vue  handleSave()
    ↓
api/residents.js  updateResident(id, {...payload, version})
    ↓
后端  ResidentController.update()  ← version不一致時 409
    ↓ 409の場合
utils/request.js  response interceptor → ElMessage.error('他のユーザーが同時に変更しました…')
```

### 9.4 入退寮削除
```
views/residents/ResidentFormModal.vue (or calendar/ResidentModal.vue)  handleDelete()
    ↓ ElMessageBox.confirm
api/residents.js  deleteResident(id)
    ↓
后端  ResidentController.delete()
    ↓ (saved emit)
views/residents/ResidentsView.vue  fetchResidents()  ← 再取得
```

### 9.5 空室管理 → 入居登録（画面間データ連携）
```
views/vacancy/VacancyView.vue  openRegisterDialog(row)
    ↓ prefill = {dorm_id: row.dormId, room_id: row.roomId}
views/residents/ResidentFormModal.vue  initForm()
    ↓ form.dorm_id = prefill.dorm_id
api/dormitories.js  getRooms(dormId)  → onDormChange()
    ↓ form.room_id = prefill.room_id
views/residents/ResidentFormModal.vue  handleSave() → createResident(payload)
    ↓ (saved emit)
views/vacancy/VacancyView.vue  fetchAll()  ← 再取得・空室数更新
```

### 9.6 寮基本費用 — 新規登録・履歴記録
```
views/costs/DormitoryCostsView.vue  openCreateCostModal()
    ↓
views/costs/CostModal.vue  handleSave()
    ↓
api/costs.js  createCost(dormId, payload)
    ↓
后端  CostController.create()  ← 変更前後データを履歴テーブルに記録
    ↓ (saved emit)
views/costs/DormitoryCostsView.vue  onCostSaved() → fetchCosts() + fetchHistory()
```

### 9.7 備品 → 寮基本費用への反映（画面間連携）
```
views/equipment/EquipmentView.vue  handleApplyCost(row)
    ↓ ElMessageBox.confirm
api/costs.js  createCost(row.dorm_id, {cost_type:'備品費', amount: row.total_cost, start_month: 今月, end_month: null})
    ↓
后端  CostController.create()
```

### 9.8 CSVインポート（4ステップ）
```
views/csv/ImportView.vue  startImport()
    ↓
api/csv.js  importCsv(formData)  ← ファイル→一時テーブル→バリデーション
    ↓
后端  ImportController.upload()  → {import_id, valid_count, error_count, errors[]}
    ↓ エラー0件 or ユーザー確認後
views/csv/ImportView.vue  commitImport()
    ↓
api/csv.js  commitImport({import_id})
    ↓
后端  ImportController.commit()  → 本登録（DBへ反映）
```

### 9.9 CSVエクスポート
```
views/csv/ExportView.vue  handleDownload()
    ↓ export_type に応じて
api/csv.js  exportFeesCsv() / exportHistoryCsv() / exportDiffCsv()  (responseType: 'blob')
    ↓
后端  ExportController.xxx()  → CSV Blob
    ↓
ブラウザ  Blobをaタグ経由でダウンロード
```

### 9.10 印刷プレビュー → 印刷
```
views/print/PrintView.vue  generatePreview()
    ↓
api/calendar.js  getCalendar({year, month})
    ↓ 選択寮でフィルタ・グループ化 → previewData
views/print/PrintView.vue  handlePrint() → window.print()
    ↓ @media print
print-only エリアのみ表示・A4/A3レイアウトで印刷
```

### 9.11 ダッシュボード — 退寮警告アラート
```
views/dashboard/DashboardView.vue  onMounted() → fetchAll()
    ↓
api/settings.js  getWarningSettings()  → warningDays
api/dormitories.js  getDormitories() → 各寮 getRooms(dormId)
api/residents.js  getResidents({})
    ↓
views/dashboard/DashboardView.vue  alerts computed
    ↓ diffDays = move_out_date - 今日 が 0〜warningDays の入居者を抽出・昇順表示
```

### 9.12 寮費計算 — 再計算・確定・CSV出力
```
views/costs/MonthlyCostView.vue  fetchCosts()
    ↓
api/costs.js  getMonthlyCosts({target_month, name?})
    ↓
后端  MonthlyCostController.search()  ← resident_monthly_cost + dormitory/room JOIN

views/costs/MonthlyCostView.vue  handleRecalculate() → ElMessageBox.confirm
    ↓
api/costs.js  recalculateMonthlyCosts(target_month)
    ↓
后端  MonthlyCostController.recalculate()
    ↓ resident.unit_price ?? room.unit_price で単価解決、overlapDays()で利用日数算出
    ↓ confirm_status='confirmed' の既存行はスキップ（ロック）
    ↓ (完了後)
views/costs/MonthlyCostView.vue  fetchCosts()  ← 再取得

views/costs/MonthlyCostView.vue  handleConfirm() → ElMessageBox.confirm
    ↓
api/costs.js  confirmMonthlyCosts(target_month)
    ↓
后端  MonthlyCostController.confirm()  ← unconfirmed → confirmed 一括更新
    ↓ (完了後)
views/costs/MonthlyCostView.vue  fetchCosts()  ← 再取得

views/costs/MonthlyCostView.vue  handleExport()
    ↓
api/costs.js  exportMonthlyCostCsv({target_month})  (responseType: 'blob')
    ↓
后端  ExportController.exportMonthlyCostCsv()  → 寮費計算_yyyyMMdd.csv
    ↓
ブラウザ  Blobをaタグ経由でダウンロード
```

### 9.13 ユーザー管理 — 登録・編集・無効化
```
views/settings/UserSettingsView.vue  openCreateDialog() / openEditDialog(row)
    ↓
views/settings/UserFormModal.vue  onMounted() → api/employees.js getEmployees()  ← 社員選択肢
    ↓ handleSave()
api/users.js  createUser(payload) / updateUser(id, {...payload, version})
    ↓
后端  UserController.create() / update()  ← パスワードはBCryptでハッシュ化、update時はversion不一致で409
    ↓ (saved emit)
views/settings/UserSettingsView.vue  fetchUsers()  ← 再取得

views/settings/UserSettingsView.vue  handleDisable(row) → ElMessageBox.confirm
    ↓
api/users.js  deleteUser(row.id)
    ↓
后端  UserController.delete()  ← ログイン中の自分自身は400で拒否、それ以外は論理削除
    ↓
views/settings/UserSettingsView.vue  fetchUsers()  ← 再取得
```

---

## 10. 命名規約（このプロジェクトでの実態）

- ページビュー: `src/views/{業務ドメイン}/{機能}View.vue`（例: `views/vacancy/VacancyView.vue`）
- モーダル/ダイアログ: `src/views/{業務ドメイン}/{対象}Modal.vue` または `{対象}FormModal.vue`（プロジェクト内に混在 — 新規追加時は `Modal.vue` 接尾辞に統一することを推奨）
- API モジュール: `src/api/{業務ドメイン}.js`（ドメイン単位、`index.js` ではなくドメイン名ファイル直下）
- Store: `src/store/{ドメイン}.js`（Pinia, `useXxxStore` 形式）
- Utils: `src/utils/{機能}.js`

---

## 11. 今後の追加・修正時のチェックリスト（frontend-code-checkスキル準拠）

- [ ] 本ドキュメント（`codegraphy/func_front.md`）の Views / Components / Api / Store / Utils を確認した
- [ ] 入退寮登録・編集機能を追加する場合、`ResidentModal.vue` と `ResidentFormModal.vue` の重複を悪化させないよう、可能であれば共通化を検討した
- [ ] 寮・部屋・入居者・社員・備品・費用に関する新規APIが既存の `api/*.js` に定義されていないか確認した
- [ ] 新規ページ追加時はサイドバー（`layout/Layout.vue`）への導線・`activeMenu` の対応漏れがないか確認した
- [ ] 新規呼び出しチェーンを追加した場合、本ドキュメント第9章に `A → B → C → 后端` 形式で追記した
