<!-- src/views/dormitories/DormitoriesView.vue -->
<template>
  <div class="dormitories-page">

    <!-- ツールバー（固定ヘッダー） -->
    <div class="toolbar-card">
      <div class="toolbar-left">
        <!-- ① 契約有効月ナビゲーション -->
        <div class="month-nav">
          <el-button :icon="ArrowLeft" circle size="small" @click="prevContractMonth" />
          <span class="month-label" @click="showMonthPicker = true">
            {{ filterYear }}年{{ filterMonth }}月
          </span>
          <el-button :icon="ArrowRight" circle size="small" @click="nextContractMonth" />
        </div>
        <el-date-picker
          v-if="showMonthPicker"
          v-model="pickerDate"
          type="month"
          style="position:absolute;opacity:0;pointer-events:none;width:1px"
          ref="monthPickerRef"
          @change="onMonthPicked"
          @blur="showMonthPicker = false"
        />

        <!-- ② 寮名 -->
        <el-input
          v-model="filters.keyword"
          placeholder="寮名で絞り込み"
          clearable
          style="width: 180px"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <!-- ③ 地域 -->
        <el-autocomplete
          v-model="filters.regionLabel"
          :fetch-suggestions="queryRegions"
          placeholder="地域で絞り込み"
          clearable
          style="width: 152px"
          @clear="filters.regionLabel = ''"
        />

        <!-- ④ 性別区分 -->
        <el-autocomplete
          v-model="filters.genderLabel"
          :fetch-suggestions="queryGenderTypes"
          placeholder="性別区分で絞り込み"
          clearable
          style="width: 170px"
          @clear="filters.genderLabel = ''"
        />

        <el-button text @click="resetFilters" class="reset-btn">
          <el-icon><Refresh /></el-icon>
          リセット
        </el-button>
      </div>

      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>
        新規登録
      </el-button>
    </div>

    <!-- 件数バー（固定ヘッダー） -->
    <div class="count-bar">
      表示中：<strong>{{ filteredDormitories.length }}</strong> 件
      <span v-if="filteredDormitories.length !== allDormitories.length" class="count-total">
        / 全 {{ allDormitories.length }} 件
      </span>
    </div>

    <!-- 寮一覧テーブル（スクロール領域） -->
    <div class="table-wrapper" ref="tableWrapperRef">
      <el-table
        :data="filteredDormitories"
        v-loading="loading"
        stripe
        border
        :height="tableHeight"
        empty-text="該当する寮がありません"
        style="width: 100%"
      >
        <el-table-column prop="name" label="寮名" min-width="130" />

        <el-table-column prop="region" label="地域" width="80" align="center">
          <template #default="{ row }">
            {{ regionLabel(row.region) }}
          </template>
        </el-table-column>

        <el-table-column label="性別区分" width="90" align="center">
          <template #default="{ row }">
            <el-tag
              v-if="row.gender_type"
              :type="genderTagType(row.gender_type)"
              size="small"
              disable-transitions
            >
              {{ genderLabel(row.gender_type) }}
            </el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>

        <el-table-column label="契約期間" min-width="200" align="center">
          <template #default="{ row }">
            <div class="contract-cell">
              <el-tag
                :type="contractStatusTagType(row.contract_status)"
                size="small"
                disable-transitions
                class="contract-status-tag"
              >
                {{ contractStatusLabel(row.contract_status) }}
              </el-tag>
              <div class="contract-dates">
                <span v-if="row.contract_start_date">
                  {{ row.contract_start_date }}
                  <template v-if="row.contract_end_date"> 〜 {{ row.contract_end_date }}</template>
                  <template v-else> 〜 継続中</template>
                </span>
                <span v-else class="no-date">未設定</span>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="rooms_count" label="部屋数" width="75" align="center">
          <template #default="{ row }">
            {{ row.rooms_count ?? '-' }}
          </template>
        </el-table-column>

        <el-table-column label="住所" min-width="240">
          <template #default="{ row }">
            <div class="address-cell">
              <span v-if="row.postal_code" class="postal-code">〒{{ row.postal_code }}</span>
              <span>{{ fullAddress(row) }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="責任者" width="110" align="center">
          <template #default="{ row }">
            {{ row.responsible_person || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="300" align="center" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <el-button
                size="small"
                plain
                @click="goToRooms(row)"
              >
                <el-icon><HomeFilled /></el-icon>
                部屋管理
              </el-button>
              <el-button
                size="small"
                type="primary"
                plain
                @click="openEditDialog(row)"
              >
                <el-icon><Edit /></el-icon>
                編集
              </el-button>
              <el-button
                size="small"
                type="danger"
                plain
                @click="handleDelete(row)"
              >
                <el-icon><Delete /></el-icon>
                削除
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 登録・編集ダイアログ -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEditing ? '寮情報を編集' : '寮新規作成'"
      width="660px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="170px"
        label-position="left"
      >
        <el-form-item label="寮名" prop="name">
          <el-input v-model="form.name" placeholder="例）東京寮A" maxlength="100" show-word-limit />
        </el-form-item>

        <el-form-item label="地域" prop="region">
          <el-select v-model="form.region" placeholder="地域区分を選択してください" style="width: 100%">
            <el-option v-for="r in REGIONS" :key="r.value" :label="r.label" :value="r.value" />
          </el-select>
        </el-form-item>

        <el-form-item label="郵便番号" prop="postal_code_1" class="postal-form-item">
          <div class="postal-row">
            <el-input
              v-model="form.postal_code_1"
              placeholder="123"
              maxlength="3"
              style="width: 90px"
            />
            <span class="postal-sep">－</span>
            <el-input
              v-model="form.postal_code_2"
              placeholder="4567"
              maxlength="4"
              style="width: 100px"
              @blur="formRef?.validateField('postal_code_1')"
            />
            <span class="postal-note">（半角）</span>
            <el-button @click="searchAddressByPostalCode" :loading="searchingAddress">
              <el-icon><Search /></el-icon>
              郵便番号から住所を検索
            </el-button>
          </div>
          <div class="field-hint">郵便番号を入力後、【住所検索】ボタンを押してください</div>
        </el-form-item>

        <el-form-item label="住所（都道府県）" prop="prefecture">
          <el-select v-model="form.prefecture" placeholder="選択してください" filterable style="width: 100%">
            <el-option v-for="p in PREFECTURES" :key="p" :label="p" :value="p" />
          </el-select>
        </el-form-item>

        <el-form-item label="（市区町村）" prop="city">
          <el-input v-model="form.city" placeholder="例）中央区" maxlength="50" />
          <div class="field-hint">（全角）</div>
        </el-form-item>

        <el-form-item label="（町域）" prop="town">
          <el-input v-model="form.town" placeholder="例）日本橋" maxlength="50" />
          <div class="field-hint">（全角）</div>
        </el-form-item>

        <el-form-item label="（丁目・番地・号）" prop="address_line">
          <el-input v-model="form.address_line" placeholder="例）1-0-18-1" maxlength="50" />
          <div class="field-hint">（全角）</div>
        </el-form-item>

        <el-form-item label="（建物名・部屋番号）" prop="building_name">
          <el-input v-model="form.building_name" placeholder="例）日本郵便ビル 1階" maxlength="100" />
          <div class="field-hint">（全角）</div>
        </el-form-item>

        <el-form-item label="責任者" prop="responsible_person">
          <el-input v-model="form.responsible_person" placeholder="寮ごとに最大1名（任意）" maxlength="50" />
          <div class="field-hint">★表示対象</div>
        </el-form-item>

        <el-form-item label="性別区分" prop="gender_type">
          <el-select v-model="form.gender_type" placeholder="選択してください" style="width: 100%">
            <el-option v-for="g in GENDER_TYPES" :key="g.value" :label="g.label" :value="g.value" />
          </el-select>
        </el-form-item>

        <el-form-item label="部屋数" prop="rooms_count">
          <el-input-number v-model="form.rooms_count" :min="0" :max="999" placeholder="例）3" style="width: 160px" />
        </el-form-item>

        <el-divider content-position="left">
          <span class="divider-label">契約日付</span>
        </el-divider>

        <el-form-item label="契約開始日" prop="contract_start_date">
          <el-date-picker
            v-model="form.contract_start_date"
            type="date"
            placeholder="契約開始日（任意）"
            clearable
            value-format="YYYY-MM-DD"
            style="width: 200px"
          />
        </el-form-item>

        <el-form-item label="契約終了日" prop="contract_end_date">
          <el-date-picker
            v-model="form.contract_end_date"
            type="date"
            placeholder="契約終了日（未設定＝継続中）"
            clearable
            value-format="YYYY-MM-DD"
            style="width: 200px"
          />
          <div class="field-hint">未設定の場合は「継続中」として扱われます</div>
        </el-form-item>

        <el-form-item label="備考" prop="notes">
          <el-input
            v-model="form.notes"
            type="textarea"
            :rows="3"
            placeholder="任意"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">キャンセル</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">
          保存
        </el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Edit, Delete, HomeFilled, Refresh, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import {
  getDormitories,
  createDormitory,
  updateDormitory,
  deleteDormitory
} from '@/api/dormitories.js'
import { GENDER_TYPES, PREFECTURES, genderLabel, genderTagType, fullAddress } from '@/utils/dormitory.js'

const router = useRouter()

// ─── 定数 ───────────────────────────────
const REGIONS = [
  { value: 'tokyo',   label: '東京'   },
  { value: 'osaka',   label: '大阪'   },
  { value: 'nagoya',  label: '名古屋' },
  { value: 'other',   label: 'その他' }
]

const REGION_MAP = Object.fromEntries(REGIONS.map(r => [r.value, r.label]))

// ─── State ──────────────────────────────
const allDormitories   = ref([])
const loading          = ref(false)
const saving           = ref(false)
const searchingAddress = ref(false)
const dialogVisible    = ref(false)
const isEditing        = ref(false)
const editingId        = ref(null)
const formRef          = ref(null)
const tableWrapperRef  = ref(null)
const tableHeight      = ref(500)

// 月ナビゲーション（契約有効月フィルタ、初期値は当月）
const _today          = new Date()
const filterYear      = ref(_today.getFullYear())
const filterMonth     = ref(_today.getMonth() + 1)
const showMonthPicker = ref(false)
const monthPickerRef  = ref(null)
const pickerDate      = ref(null)

const filters = reactive({
  keyword:      '',
  regionLabel:  '',
  genderLabel:  ''
})

const form = reactive({
  name:                '',
  region:              '',
  postal_code_1:       '',
  postal_code_2:       '',
  prefecture:          '',
  city:                '',
  town:                '',
  address_line:        '',
  building_name:       '',
  responsible_person:  '',
  gender_type:         '',
  rooms_count:         null,
  contract_start_date: null,
  contract_end_date:   null,
  notes:               ''
})

// ─── テーブル高さをラッパーに追従させる ───────
let resizeObserver = null

onMounted(async () => {
  await nextTick()
  if (tableWrapperRef.value) {
    resizeObserver = new ResizeObserver(() => {
      tableHeight.value = tableWrapperRef.value?.clientHeight ?? 500
    })
    resizeObserver.observe(tableWrapperRef.value)
    tableHeight.value = tableWrapperRef.value.clientHeight
  }
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})

// 月ピッカー表示時に自動フォーカス
watch(showMonthPicker, async (val) => {
  if (val) {
    await nextTick()
    monthPickerRef.value?.focus()
  }
})

// ─── クライアントサイドリアルタイムフィルタ ──
const filteredDormitories = computed(() => {
  return allDormitories.value.filter(row => {
    if (filters.keyword && !row.name?.includes(filters.keyword)) return false
    if (filters.regionLabel) {
      const lbl = REGION_MAP[row.region] || ''
      if (!lbl.includes(filters.regionLabel)) return false
    }
    if (filters.genderLabel) {
      const lbl = genderLabel(row.gender_type) || ''
      if (!lbl.includes(filters.genderLabel)) return false
    }
    if (filterYear.value && filterMonth.value) {
      const y  = filterYear.value
      const m  = filterMonth.value
      const ms = `${y}-${String(m).padStart(2, '0')}-01`
      const ld = new Date(y, m, 0).getDate()
      const me = `${y}-${String(m).padStart(2, '0')}-${String(ld).padStart(2, '0')}`
      if (row.contract_start_date && row.contract_start_date > me) return false
      if (row.contract_end_date   && row.contract_end_date   < ms) return false
    }
    return true
  })
})

// ─── 契約状態ヘルパー ───────────────────
function contractStatusLabel(status) {
  const map = {
    active:  '契約中',
    pending: '契約前',
    expired: '契約終了',
    unknown: '未設定'
  }
  return map[status] || '未設定'
}

function contractStatusTagType(status) {
  const map = {
    active:  'success',
    pending: 'info',
    expired: 'danger',
    unknown: 'warning'
  }
  return map[status] || 'warning'
}

// ─── バリデーションルール ────────────────
const rules = {
  name: [
    { required: true, message: '寮名を入力してください', trigger: 'blur' },
    { min: 1, max: 100, message: '100文字以内で入力してください', trigger: 'blur' }
  ],
  region: [
    { required: true, message: '地域区分を選択してください', trigger: 'change' }
  ],
  postal_code_1: [
    {
      validator: (_rule, _value, callback) => {
        if (!/^\d{3}$/.test(form.postal_code_1) || !/^\d{4}$/.test(form.postal_code_2)) {
          callback(new Error('郵便番号を半角数字7桁（XXX-XXXX）で入力してください'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  prefecture: [
    { required: true, message: '都道府県を選択してください', trigger: 'change' }
  ],
  city: [
    { required: true, message: '市区町村を入力してください', trigger: 'blur' }
  ],
  town: [
    { required: true, message: '町域を入力してください', trigger: 'blur' }
  ],
  address_line: [
    { required: true, message: '丁目・番地・号を入力してください', trigger: 'blur' }
  ],
  gender_type: [
    { required: true, message: '性別区分を選択してください', trigger: 'change' }
  ],
  rooms_count: [
    { required: true, message: '部屋数を入力してください', trigger: 'blur' }
  ]
}

// ─── Autocomplete サジェスト ───────────────
function queryRegions(query, cb) {
  const all = REGIONS.map(r => ({ value: r.label }))
  cb(query ? all.filter(r => r.value.includes(query)) : all)
}

function queryGenderTypes(query, cb) {
  const all = GENDER_TYPES.map(g => ({ value: g.label }))
  cb(query ? all.filter(g => g.value.includes(query)) : all)
}

// ─── 契約有効月ナビゲーション ───────────────
function prevContractMonth() {
  if (!filterYear.value) {
    const t = new Date()
    filterYear.value  = t.getFullYear()
    filterMonth.value = t.getMonth() + 1
  } else if (filterMonth.value === 1) {
    filterMonth.value = 12
    filterYear.value -= 1
  } else {
    filterMonth.value -= 1
  }
}

function nextContractMonth() {
  if (!filterYear.value) {
    const t = new Date()
    filterYear.value  = t.getFullYear()
    filterMonth.value = t.getMonth() + 1
  } else if (filterMonth.value === 12) {
    filterMonth.value = 1
    filterYear.value += 1
  } else {
    filterMonth.value += 1
  }
}

function onMonthPicked(val) {
  if (val) {
    const d = new Date(val)
    filterYear.value  = d.getFullYear()
    filterMonth.value = d.getMonth() + 1
  }
  showMonthPicker.value = false
}

// ─── Helpers ────────────────────────────
function regionLabel(val) {
  return REGION_MAP[val] || val || '-'
}

// ─── 郵便番号から住所を検索 ────────────────
async function searchAddressByPostalCode() {
  const zipcode = `${form.postal_code_1}${form.postal_code_2}`
  if (!/^\d{7}$/.test(zipcode)) {
    ElMessage.warning('郵便番号を半角数字7桁で入力してください')
    return
  }

  searchingAddress.value = true
  try {
    const res = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${zipcode}`)
    const data = await res.json()
    const result = data.results?.[0]
    if (!result) {
      ElMessage.warning('該当する住所が見つかりませんでした')
      return
    }
    form.prefecture = result.address1 || form.prefecture
    form.city       = result.address2 || form.city
    form.town       = result.address3 || form.town
    ElMessage.success('住所を入力しました')
  } catch {
    ElMessage.error('住所検索に失敗しました')
  } finally {
    searchingAddress.value = false
  }
}

// ─── データ取得 ──────────────────────────
async function fetchDormitories() {
  loading.value = true
  try {
    const data = await getDormitories()
    allDormitories.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    allDormitories.value = []
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.keyword      = ''
  filters.regionLabel  = ''
  filters.genderLabel  = ''
  const t = new Date()
  filterYear.value      = t.getFullYear()
  filterMonth.value     = t.getMonth() + 1
  pickerDate.value      = null
  showMonthPicker.value = false
}

// ─── ダイアログ ──────────────────────────
function openCreateDialog() {
  isEditing.value     = false
  editingId.value     = null
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEditing.value = true
  editingId.value = row.id

  const [postalCode1, postalCode2] = (row.postal_code || '').split('-')

  Object.assign(form, {
    name:                row.name               || '',
    region:              row.region             || '',
    postal_code_1:       postalCode1            || '',
    postal_code_2:       postalCode2            || '',
    prefecture:          row.prefecture         || '',
    city:                row.city               || '',
    town:                row.town               || '',
    address_line:        row.address_line       || '',
    building_name:       row.building_name      || '',
    responsible_person:  row.responsible_person || '',
    gender_type:         row.gender_type        || '',
    rooms_count:         row.rooms_count ?? null,
    contract_start_date: row.contract_start_date || null,
    contract_end_date:   row.contract_end_date   || null,
    notes:               row.notes              || ''
  })
  dialogVisible.value = true
}

function resetForm() {
  Object.assign(form, {
    name:                '',
    region:              '',
    postal_code_1:       '',
    postal_code_2:       '',
    prefecture:          '',
    city:                '',
    town:                '',
    address_line:        '',
    building_name:       '',
    responsible_person:  '',
    gender_type:         '',
    rooms_count:         null,
    contract_start_date: null,
    contract_end_date:   null,
    notes:               ''
  })
  formRef.value?.clearValidate()
  isEditing.value = false
  editingId.value = null
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const payload = {
      name:                form.name,
      region:              form.region,
      postal_code:         `${form.postal_code_1}-${form.postal_code_2}`,
      prefecture:          form.prefecture,
      city:                form.city,
      town:                form.town,
      address_line:        form.address_line,
      building_name:       form.building_name       || undefined,
      responsible_person:  form.responsible_person  || undefined,
      gender_type:         form.gender_type,
      rooms_count:         form.rooms_count,
      contract_start_date: form.contract_start_date || undefined,
      contract_end_date:   form.contract_end_date   || undefined,
      notes:               form.notes               || undefined
    }

    if (isEditing.value) {
      await updateDormitory(editingId.value, payload)
      ElMessage.success('寮情報を更新しました')
    } else {
      await createDormitory(payload)
      ElMessage.success('寮を登録しました')
    }
    dialogVisible.value = false
    fetchDormitories()
  } finally {
    saving.value = false
  }
}

// ─── 削除 ────────────────────────────────
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `「${row.name}」を削除しますか？この操作は元に戻せません。`,
      '削除の確認',
      {
        confirmButtonText: '削除する',
        cancelButtonText:  'キャンセル',
        type:              'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
    await deleteDormitory(row.id)
    ElMessage.success('寮を削除しました')
    fetchDormitories()
  } catch (err) {
    if (err === 'cancel' || err?.toString() === 'cancel') return
  }
}

// ─── 画面遷移 ────────────────────────────
function goToRooms(row) {
  router.push({ name: 'DormitoryRooms', params: { id: row.id } })
}

// ─── 初期化 ──────────────────────────────
onMounted(fetchDormitories)
</script>

<style scoped>
/* ページ全体：カレンダー画面と同じ flex-column + height:100% 構成 */
.dormitories-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
}

/* ─── ツールバー（固定、スクロール対象外） ─── */
.toolbar-card {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 12px 16px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  flex-wrap: wrap;
  gap: 10px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.reset-btn {
  color: #909399;
  font-size: 13px;
}

/* ─── 月ナビゲーション（CalendarViewと同じスタイル） ─── */
.month-nav {
  display: flex;
  align-items: center;
  gap: 8px;
}

.month-label {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  min-width: 110px;
  text-align: center;
  cursor: pointer;
  padding: 2px 8px;
  border-radius: 4px;
  transition: background-color 0.15s;
  white-space: nowrap;
}

.month-label:hover {
  background-color: #f0f4f8;
}

.month-label-empty {
  font-size: 13px;
  font-weight: 400;
  color: #c0c4cc;
  min-width: 90px;
}

/* ─── 件数バー（固定、スクロール対象外） ─── */
.count-bar {
  flex-shrink: 0;
  font-size: 13px;
  color: #606266;
  padding: 0 4px;
}

.count-bar strong {
  color: #409eff;
  font-weight: 600;
}

.count-total {
  color: #909399;
}

/* ─── テーブルラッパー（縦スクロール領域） ─── */
.table-wrapper {
  flex: 1;
  min-height: 0;
  background: #ffffff;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  overflow: hidden;
}

/* ストライプ色をカレンダー画面に統一 */
:deep(.el-table__row--striped .el-table__cell) {
  background-color: #f0f4f8 !important;
}

/* ─── テーブル内 ─── */
.address-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
}

.postal-code {
  font-size: 12px;
  color: #909399;
}

/* 契約期間セル */
.contract-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.contract-status-tag {
  flex-shrink: 0;
}

.contract-dates {
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
}

.no-date {
  color: #c0c4cc;
}

/* 操作ボタン：4つを1行・折り返し禁止 */
.action-btns {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
}

/* ─── ダイアログ内フォーム ─── */
.field-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.4;
}

.postal-form-item .postal-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.postal-sep {
  color: #606266;
}

.postal-note {
  font-size: 12px;
  color: #909399;
  margin-right: 8px;
}

.divider-label {
  font-size: 13px;
  color: #606266;
  font-weight: 500;
}
</style>
