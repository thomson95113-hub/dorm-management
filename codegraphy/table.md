# テーブル定義一覧（table.md）

本ドキュメントは、寮管理システムのフロントエンド画面（`src/views/**`・`src/api/**`）および
詳細設計書（`E:\ClassDemonClaudeCode\詳細設計書(md)\00〜15`）の項目定義を基に、
「フロントエンド駆動業務SQL生成エージェント」（`.claude/agents/03-フロントエンド駆動業務SQL生成エージェント.md`）の
Step1〜Step5 の手順に従って洗い出した業務テーブル定義の一覧（断片集）である。

- 正：フロントエンドコード（`src/views/**`・`src/api/**`・`src/utils/dormitory.js`）＋ 詳細設計書（md）
- 参考（フォーマットのみ）：`dorm-management-backend/codegraphy/table.md`、`sql/01_schema.sql`、`sql/02_test_data.sql`
- 共通カラム（CLAUDE.md準拠）：`version`（楽観ロック）、`created_at`／`updated_at`（作成・更新日時）、`deleted`（論理削除フラグ）を、業務上必要なテーブルに付与する
- 各テーブル末尾に、Step1/Step2で確認した「⚠️ 要確認事項」がある場合は記載する

---

## 1. sys_department（所属マスタ）

所属（部署）を管理するマスタテーブル。`05_データ基盤・マスタ管理.md`「所属マスタテーブル」、`src/api/departments.js`、各画面の所属セレクト（`ResidentModal.vue`／`ResidentFormModal.vue`／`EmployeesView.vue`／`UserFormModal.vue`等）で参照。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 所属ID |
| name | VARCHAR(50) | NOT NULL | 所属名 |
| is_active | TINYINT | NOT NULL, DEFAULT 1 | 有効フラグ（論理削除用、1:有効 0:無効） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（0:有効 1:削除） |

---

## 2. sys_employee（社員）

社員情報を管理するテーブル。`13_権限設定画面.md`（`sys_user`の`employee_id`参照元）、`src/views/employees/EmployeesView.vue`、`src/api/employees.js`より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 社員ID |
| employee_no | VARCHAR(20) | NOT NULL, UNIQUE | 社員番号（例：E0001、必須・20文字以内） |
| name | VARCHAR(50) | NOT NULL | 氏名（必須・50文字以内） |
| department_id | BIGINT | NOT NULL, FK→sys_department.id | 所属ID（必須） |
| hire_date | DATE | NOT NULL | 入社日（必須） |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | ステータス（`active`=在籍中／`retired`=退職済） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（0:有効 1:削除） |

### enum: status
| 値 | ラベル |
|---|---|
| active | 在籍中 |
| retired | 退職済 |

---

## 3. sys_user（システムユーザー）

ログインユーザーを管理するテーブル。`13_権限設定画面.md`、`src/views/settings/UserSettingsView.vue`／`UserFormModal.vue`、`src/api/users.js`より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | ユーザーID |
| username | VARCHAR(50) | NOT NULL, UNIQUE | ログインID（必須・50文字以内・編集不可） |
| password | VARCHAR(100) | NOT NULL | パスワード（ハッシュ化保存。新規登録時必須、編集時は入力時のみ更新） |
| employee_id | BIGINT | NULL, FK→sys_employee.id | 社員ID（任意。社員選択は`clearable`） |
| role | VARCHAR(20) | NOT NULL, DEFAULT 'staff' | ロール（`admin`=管理者／`staff`=担当者） |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | ステータス（`active`=有効／`disabled`=無効） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン（更新時の一致チェックに使用） |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（無効化＝論理削除、0:有効 1:削除） |

### enum: role
| 値 | ラベル | タグ種別 |
|---|---|---|
| admin | 管理者 | danger |
| staff | 担当者 | info |

### enum: status
| 値 | ラベル | タグ種別 |
|---|---|---|
| active | 有効 | success |
| disabled | 無効 | info |

⚠️ 要確認事項：
- `UserFormModal.vue` の初期値は `role: 'staff'` だが、旧スキーマ（`01_schema.sql`）のDEFAULTは `'admin'` だった。本ドキュメントはフロントエンド初期値（`staff`）を正としてDEFAULTを変更している。バックエンド実装時は初期値の取り扱いに注意。
- 「無効化（DELETE）」は論理削除（`deleted=1`）として扱う。`UserSettingsView.vue` の一覧表示では `deleted=0` のレコードのみを対象とする想定。

---

## 4. dormitory（寮）

寮マスタ。`14_寮一覧画面.md`、`src/views/dormitories/DormitoriesView.vue`、`src/api/dormitories.js`、`src/utils/dormitory.js`より。
旧フィールド `address`／`status`／`contract_start`／`contract_end` は本リニューアルで廃止し、住所6項目に統一。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 寮ID |
| name | VARCHAR(100) | NOT NULL | 寮名（必須・100文字以内。例：東京寮A） |
| region | VARCHAR(20) | NOT NULL | 地域区分（必須） |
| postal_code | VARCHAR(8) | NOT NULL | 郵便番号（`XXX-XXXX`形式、半角数字7桁＋ハイフン。必須） |
| prefecture | VARCHAR(10) | NOT NULL | 都道府県（必須。`PREFECTURES`47都道府県から選択） |
| city | VARCHAR(50) | NOT NULL | 市区町村（必須・全角・50文字以内。例：中央区） |
| town | VARCHAR(50) | NOT NULL | 町域（必須・全角・50文字以内。例：日本橋） |
| address_line | VARCHAR(50) | NOT NULL | 丁目・番地・号（必須・全角・50文字以内。例：1-0-18-1） |
| building_name | VARCHAR(100) | NULL | 建物名・部屋番号（任意・全角・100文字以内。例：日本郵便ビル 1階） |
| responsible_person | VARCHAR(50) | NULL | 責任者氏名（任意・50文字以内。寮ごとに最大1名。★表示対象） |
| gender_type | VARCHAR(10) | NOT NULL | 性別区分（必須） |
| rooms_count | INT | NOT NULL | 部屋数（必須・0〜999の整数。手入力のマスタ値） |
| notes | VARCHAR(500) | NULL | 備考（任意・500文字以内） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（0:有効 1:削除） |

### enum: region
| 値 | ラベル |
|---|---|
| tokyo | 東京 |
| osaka | 大阪 |
| nagoya | 名古屋 |
| other | その他 |

### enum: gender_type
| 値 | ラベル | タグ種別 |
|---|---|---|
| male | 男性専用 | primary |
| female | 女性専用 | danger |
| mixed | 男女混合 | warning |

⚠️ 要確認事項（`14_寮一覧画面.md`記載の既知課題を継承）：
- `rooms_count` の業務的定義（①登録時手入力のマスタ値／②`room`テーブルの実件数を表示する算出値）は未確定。本テーブルはフロントエンド仕様①（手入力・必須項目）として `INT NOT NULL` で定義している。将来②に変更する場合はカラム削除＋ビュー/集計クエリ化を検討。
- 旧スキーマの `address`／`status`／`contract_start`／`contract_end` は本テーブルには含めない（廃止済み）。既存データ移行が必要な場合は別途移行スクリプトで住所6項目へ変換する。
- `postal_code` はフロントエンドで `postal_code_1`（3桁）-`postal_code_2`（4桁）に分割入力されるが、API送信時は `"123-4567"` 形式の文字列に結合される。DBは結合済み文字列として保持する。

---

## 5. room（部屋）

部屋マスタ（寮に従属）。`03_部屋管理・重複チェック.md`、`src/views/dormitories/RoomsView.vue`、`src/api/dormitories.js`（Rooms関連）より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 部屋ID |
| dorm_id | BIGINT | NOT NULL, FK→dormitory.id | 寮ID |
| room_number | VARCHAR(20) | NOT NULL | 部屋番号（必須・20文字以内。例：101、A-201） |
| layout | VARCHAR(20) | NULL | 間取り（任意・20文字以内。例：1K、1DK、1LDK） |
| capacity | INT | NOT NULL, DEFAULT 1 | 定員（必須・1以上の整数、最大99） |
| unit_price | DECIMAL(10,2) | NOT NULL, DEFAULT 0 | 標準日割り単価（円/日）。0以上、登録・編集で必須 |
| notes | VARCHAR(500) | NULL | 備考（任意・500文字以内） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（0:有効 1:削除） |

⚠️ 要確認事項：
- `RoomsView.vue` の一覧には `occupancy_status`（`occupied`/`vacant`）が表示されるが、これは入退寮（`resident`）テーブルから算出する派生値であり、`room`テーブルにはカラムを持たない（算出ロジック側で対応）。

---

## 6. resident（入退寮／入居履歴）

入退寮管理の中心テーブル。`01_寮割カレンダー画面.md`、`02_入退寮登録管理.md`、`05_データ基盤・マスタ管理.md`、`src/views/calendar/ResidentModal.vue`、`src/views/residents/ResidentFormModal.vue`、`src/api/residents.js`より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 入居履歴ID |
| dorm_id | BIGINT | NOT NULL, FK→dormitory.id | 寮ID（必須） |
| room_id | BIGINT | NOT NULL, FK→room.id | 部屋ID（必須。寮選択に連動して絞り込み） |
| name | VARCHAR(50) | NOT NULL | 氏名（必須・50文字以内） |
| department_id | BIGINT | NULL, FK→sys_department.id | 所属ID（任意。所属マスタから選択） |
| is_responsible | TINYINT | NOT NULL, DEFAULT 0 | 責任者フラグ（0:否 1:責任者、★表示。寮ごとに最大1名） |
| move_in_date | DATE | NOT NULL | 入寮日（必須・DATE型のみ・時刻なし） |
| move_out_date | DATE | NOT NULL, DEFAULT '9999-12-31' | 退寮日（NULL入力＝無期限入居として内部的に`9999-12-31`を保存） |
| unit_price | DECIMAL(10,2) | NULL | 個別単価（円/日）。任意・0以上。未設定（NULL）の場合は`room.unit_price`を使用 |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン（更新時の一致チェックに使用） |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（0:有効 1:削除） |

### 業務ルール（再掲）
- 重複チェック：同一 `dorm_id` + `room_id` で `move_in_date`〜`move_out_date` の期間が日単位で重複する場合は登録をブロック
- 在籍判定：`move_in_date ≤ 対象日` かつ（`move_out_date` が `9999-12-31` または `move_out_date ≥ 対象日`）の場合に在籍中
- 責任者：`is_responsible=1` は寮（`dorm_id`）ごとに同時に1件まで。新たに設定する際は既存の責任者フラグを自動解除（確認ダイアログ表示）
- 退寮警告：`move_out_date − 現在日 ≤ warning_setting.warning_days` の場合に警告表示（`move_out_date='9999-12-31'`は対象外）

⚠️ 要確認事項：
- `02_入退寮登録管理.md` では `department_id` の必須・任意が明記されていないが、`ResidentModal.vue`／`ResidentFormModal.vue` のフォームでは「所属を選択（任意）」かつ `clearable` であり、バリデーションルール（`rules`）にも `department_id` の `required` が無い。一方、旧スキーマ（`01_schema.sql`）の `resident.department_id` は `NOT NULL` だった。本ドキュメントはフロントエンド仕様（任意・NULL許可）を正として `NULL` 許可に変更している。

---

## 7. resident_history（入退寮変更履歴）

入退寮データの変更履歴。`02_入退寮登録管理.md`「変更履歴の自動記録」、`05_データ基盤・マスタ管理.md`「変更履歴テーブル」より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 履歴ID |
| target_table | VARCHAR(50) | NOT NULL | 変更対象テーブル名（例：`resident`） |
| target_id | BIGINT | NOT NULL, FK→resident.id | 変更対象レコードID（入居履歴ID） |
| operation_type | VARCHAR(10) | NOT NULL | 操作種別（`INSERT`/`UPDATE`/`DELETE`） |
| before_data | JSON | NULL | 変更前データ（全カラムのスナップショット） |
| after_data | JSON | NULL | 変更後データ |
| updated_by | VARCHAR(50) | NULL | 更新者（ログインID） |
| updated_at | DATETIME | NOT NULL | 更新日時 |

### enum: operation_type
| 値 | 説明 |
|---|---|
| INSERT | 新規登録 |
| UPDATE | 更新 |
| DELETE | 削除 |

---

## 8. dormitory_cost（寮基本費用）

寮ごとの原価（家賃・水道光熱費等）管理。`07_寮基本費用管理.md`、`src/views/costs/DormitoryCostsView.vue`、`CostModal.vue`、`src/api/costs.js`（Costs関連）より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 費用ID |
| dorm_id | BIGINT | NOT NULL, FK→dormitory.id | 寮ID |
| cost_type | VARCHAR(20) | NOT NULL | 費用区分（マスタから動的取得。必須） |
| amount | DECIMAL(12,2) | NOT NULL | 金額（円、必須・0以上） |
| start_month | DATE | NOT NULL | 適用開始月（各月1日として保存。必須） |
| end_month | DATE | NULL | 適用終了月（各月1日として保存。任意・空欄＝継続中） |
| notes | VARCHAR(200) | NULL | 備考（任意・200文字以内） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時（一覧の「最終更新日時」に表示） |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（0:有効 1:削除） |

### enum: cost_type（`CostModal.vue` の costTypes、マスタから動的取得）
| 値 |
|---|
| 家賃 |
| 水道光熱費 |
| 通信費 |
| 雑費 |
| その他 |
| 備品費（`EquipmentView.vue`の「雑費として反映」機能で自動登録される値。上記マスタへの追加が必要） |

⚠️ 要確認事項：
- `EquipmentView.vue` の `handleApplyCost()` は `cost_type: '備品費'` で `createCost()` を呼び出すが、`CostModal.vue` の `costTypes` 選択肢（家賃／水道光熱費／通信費／雑費／その他）には「備品費」が含まれていない。`07_寮基本費用管理.md` の費用区分マスタにも「備品費」の記載が無いため、マスタへの追加またはモーダル側の選択肢拡張が必要（本ドキュメントでは`cost_type`を固定enumではなくマスタ管理のVARCHARとして広めに定義しているが、選択肢定義の不整合は別途解消すること）。
- `CostModal.vue` の `form.notes` は `maxlength="200"` だが、`dormitory.notes` 等の他の備考項目は500文字のものが多い。本テーブルはフロントエンド仕様（200文字）に合わせている。

---

## 9. dormitory_cost_history（寮基本費用変更履歴）

費用項目の変更履歴。`07_寮基本費用管理.md`「費用変更履歴管理」、`DormitoryCostsView.vue` の変更履歴テーブルより。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 履歴ID |
| cost_id | BIGINT | NOT NULL, FK→dormitory_cost.id | 費用ID |
| dorm_id | BIGINT | NOT NULL, FK→dormitory.id | 寮ID（寮・費用区分ごとの絞り込み用） |
| cost_type | VARCHAR(20) | NOT NULL | 費用区分（変更時点の値） |
| before_data | JSON | NULL | 変更前データ |
| after_data | JSON | NULL | 変更後データ |
| updated_by | VARCHAR(50) | NULL | 更新者 |
| updated_at | DATETIME | NOT NULL | 更新日時 |

---

## 10. resident_monthly_cost（入居者別月次寮費計算結果）

寮費計算（徴収額）の月次計算結果。`06_寮費計算.md`、`12_寮費計算画面.md`、`src/views/costs/MonthlyCostView.vue`、`src/api/costs.js`（月次寮費関連）より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 寮費計算結果ID |
| resident_id | BIGINT | NOT NULL, FK→resident.id | 入退寮ID |
| dorm_id | BIGINT | NOT NULL, FK→dormitory.id | 寮ID（計算時点のスナップショット） |
| room_id | BIGINT | NOT NULL, FK→room.id | 部屋ID（計算時点のスナップショット） |
| resident_name | VARCHAR(50) | NOT NULL | 氏名（計算時点のスナップショット） |
| target_month | DATE | NOT NULL | 対象月（各月1日として保存、画面表示は`YYYY-MM`） |
| move_in_date | DATE | NOT NULL | 入寮日（計算時点のスナップショット） |
| move_out_date | DATE | NOT NULL | 退寮日（計算時点のスナップショット、`9999-12-31`=無期限） |
| usage_days | INT | NOT NULL | 当月の利用日数（= 退寮日 − 入寮日 + 1、両端を含む） |
| unit_price | DECIMAL(10,2) | NOT NULL | 適用単価（円/日）。`resident.unit_price` → `room.unit_price` → `0` の優先順位で計算時点の値をスナップショット保存 |
| cost_amount | DECIMAL(12,2) | NOT NULL | 寮費（円） = `usage_days` × `unit_price` |
| confirm_status | VARCHAR(20) | NOT NULL, DEFAULT 'unconfirmed' | 確認状態（`unconfirmed`=未確定／`confirmed`=確定） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（0:有効 1:削除） |
| UNIQUE | (resident_id, target_month) | | 1入居者・1対象月につき1レコード |

### enum: confirm_status
| 値 | ラベル | タグ種別 |
|---|---|---|
| unconfirmed | 未確定 | info |
| confirmed | 確定 | success |

### 計算ルール（再掲）
- 利用日数 = 退寮日 − 入寮日 + 1
- 寮費（徴収額） = 利用日数 × 単価
- 「再計算」：対象月在籍者のうち `confirm_status='unconfirmed'` のレコードのみ再計算
- 「確定」：対象月の `unconfirmed` レコードを一括 `confirmed` に変更

---

## 11. equipment（備品）

備品管理。`src/views/equipment/EquipmentView.vue`、`src/api/equipment.js`より（`05_データ基盤・マスタ管理.md`では「表示UI対象外」とされていたが、現フロントエンドには専用画面が実装済みのため業務テーブルとして定義）。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 備品ID |
| name | VARCHAR(100) | NOT NULL | 備品名（必須・100文字以内） |
| category | VARCHAR(20) | NOT NULL | カテゴリ（必須） |
| purchase_date | DATE | NULL | 購入日（任意） |
| purchase_cost | DECIMAL(12,2) | NULL | 購入費用（円、任意・0以上・整数） |
| dorm_id | BIGINT | NULL, FK→dormitory.id | 紐付け寮ID（任意。NULL＝紐付けなし・共用備品） |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'active' | 状態（必須） |
| note | VARCHAR(500) | NULL | 備考（任意・500文字以内） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |
| deleted | TINYINT | NOT NULL, DEFAULT 0 | 論理削除フラグ（0:有効 1:削除） |

### enum: category
| 値 | ラベル |
|---|---|
| furniture | 家具 |
| electronics | 家電 |
| daily | 生活用品 |
| other | その他 |

### enum: status
| 値 | ラベル | タグ種別 |
|---|---|---|
| active | 使用中 | success |
| repair | 修理中 | warning |
| disposed | 廃棄済 | info |

---

## 12. warning_setting（退寮警告設定）

退寮警告のしきい値設定。`04_責任者管理・退寮警告.md`、`src/views/settings/WarningSettingsView.vue`、`src/api/settings.js`より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 設定ID |
| warning_days | INT | NOT NULL, DEFAULT 14 | 退寮警告を表示する日数（1〜365、初期値14） |
| version | INT | NOT NULL, DEFAULT 0 | 楽観ロック用バージョン |
| created_at | DATETIME | NOT NULL | 作成日時 |
| updated_at | DATETIME | NOT NULL | 更新日時 |

### 業務ルール
- 警告判定式：`退寮日 − 現在日 ≤ warning_days`（`move_out_date='9999-12-31'`は対象外）
- 履歴を保持し、`updated_at` が最新の行を現在の有効設定とする（または単一行をUPDATEで上書きする運用も可。実装方針はバックエンド設計時に確定）

---

## 13. import_temp（CSVインポート一時テーブル）

CSVインポートの一時格納・バリデーション結果。`09_CSV入出力.md`、`src/views/csv/ImportView.vue`、`src/api/csv.js`より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | 一時データID |
| import_id | VARCHAR(36) | NOT NULL | インポートバッチID（UUID） |
| row_number | INT | NOT NULL | CSV行番号 |
| dorm_name | VARCHAR(100) | NULL | 寮名（CSV値） |
| room_number | VARCHAR(20) | NULL | 部屋番号（CSV値） |
| resident_name | VARCHAR(50) | NULL | 氏名（CSV値） |
| department_name | VARCHAR(50) | NULL | 所属（CSV値） |
| is_responsible | TINYINT | NULL | 責任者フラグ（CSV値） |
| move_in_date | VARCHAR(20) | NULL | 入寮日（CSV値・未加工文字列） |
| move_out_date | VARCHAR(20) | NULL | 退寮日（CSV値・未加工文字列） |
| error_type | VARCHAR(20) | NULL | エラー種別（NULL＝正常） |
| error_message | VARCHAR(200) | NULL | エラー内容（`バリデーション結果`テーブルの「エラー内容」列） |
| created_at | DATETIME | NOT NULL | 作成日時 |

### enum: error_type（`ImportView.vue` の `getErrorTypeLabel`）
| 値 | ラベル | タグ種別 |
|---|---|---|
| required | 必須項目未入力 | danger |
| date_format | 日付形式エラー | warning |
| duplicate | 部屋重複 | danger |
| invalid | 値が不正 | warning |
| (NULL) | 正常（エラーなし） | — |

---

## 14. import_log（CSVインポート履歴）

CSVインポートの実行履歴。`09_CSV入出力.md`、`src/views/csv/ImportView.vue`（ステップ④本登録）、`src/api/csv.js`より。

| カラム名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT | インポート履歴ID |
| import_id | VARCHAR(36) | NOT NULL, UNIQUE | インポートバッチID（UUID） |
| file_name | VARCHAR(200) | NULL | アップロードファイル名 |
| valid_count | INT | NOT NULL, DEFAULT 0 | 正常件数 |
| error_count | INT | NOT NULL, DEFAULT 0 | エラー件数 |
| imported_count | INT | NULL | 本登録件数（本登録未実行時はNULL） |
| status | VARCHAR(20) | NOT NULL, DEFAULT 'validated' | ステータス（`validated`=検証済／`committed`=本登録済） |
| created_by | VARCHAR(50) | NULL | 実行者（ログインID） |
| created_at | DATETIME | NOT NULL | アップロード日時 |
| committed_at | DATETIME | NULL | 本登録日時 |

### enum: status
| 値 | ラベル |
|---|---|
| validated | 検証済（バリデーション完了、本登録待ち） |
| committed | 本登録済 |

---

## ER関係概要

```
sys_department 1 ── N sys_employee 1 ── 1 sys_user
sys_department 1 ── N resident（department_idはNULL許可）

dormitory 1 ── N room
dormitory 1 ── N resident
dormitory 1 ── N dormitory_cost 1 ── N dormitory_cost_history
dormitory 1 ── N equipment（dorm_id NULL可、紐付けなし）

room 1 ── N resident
room 1 ── N resident_monthly_cost
dormitory 1 ── N resident_monthly_cost
resident 1 ── N resident_monthly_cost（UNIQUE: resident_id + target_month）

resident 1 ── N resident_history（target_table='resident', target_id=resident.id）

import_log 1 ── N import_temp（import_id紐付け、テーブルJOINなし）
```

---

## CSVエクスポート（`/export`）との対応関係（参考・テーブル新設なし）

`09_CSV入出力.md` / `src/views/csv/ExportView.vue` / `src/api/csv.js` のエクスポート種別は、既存テーブルからの抽出データであり、専用テーブルは設けない。

| 出力種別 | 抽出元テーブル |
|---|---|
| 寮費 CSV（`fees`） | `resident_monthly_cost`（＋`resident`/`dormitory`/`room`結合） |
| 履歴 CSV（`history`） | `dormitory_cost_history`（費用項目の変更履歴） |
| 差額CSV（`diff`） | `dormitory_cost`（原価）＋`resident_monthly_cost`（徴収額）の集計差分 |

⚠️ 要確認事項：
- `08_差額算出（雑収入・雑損失）.md` の按分方式（÷期間日数×在籍日数）は「要経理確認」と明記されており、`dormitory_cost_history`／`resident_monthly_cost`からの差額算出ロジック・専用集計テーブルの要否は、経理部門との合意後に確定する必要がある。本ドキュメントでは新規テーブルを追加せず、既存テーブルからの算出値として扱う。
