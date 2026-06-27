<!-- src/views/equipment/EquipmentView.vue -->
<template>
  <div class="equipment-page">

    <!-- 検索・フィルタパネル -->
    <el-card class="filter-card" shadow="never">
      <div class="filter-row">
        <el-input
          v-model="filters.name"
          placeholder="備品名で検索"
          clearable
          class="filter-input"
          @keyup.enter="handleSearch"
        />
        <el-select
          v-model="filters.category"
          placeholder="カテゴリ：すべて"
          clearable
          class="filter-select"
        >
          <el-option
            v-for="opt in CATEGORY_OPTIONS"
            :key="opt.value"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>
        <el-select
          v-model="filters.status"
          placeholder="状態：すべて"
          clearable
          class="filter-select"
        >
          <el-option
            v-for="opt in STATUS_OPTIONS"
            :key="opt.value"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>
        <el-select
          v-model="filters.dorm_id"
          placeholder="紐付け寮：すべて"
          clearable
          class="filter-select"
        >
          <el-option
            v-for="dorm in dormitoryList"
            :key="dorm.id"
            :label="dorm.name"
            :value="dorm.id"
          />
        </el-select>
        <el-button type="primary" @click="handleSearch">検索</el-button>
        <el-button @click="handleReset">リセット</el-button>
        <el-button type="success" class="add-btn" @click="openCreateDialog">
          <el-icon><Plus /></el-icon>
          備品登録
        </el-button>
      </div>
    </el-card>

    <!-- 備品一覧テーブル -->
    <el-card class="table-card" shadow="never">
      <el-table
        :data="equipmentList"
        v-loading="tableLoading"
        :row-class-name="getRowClass"
        border
        stripe
        style="width: 100%"
      >
        <el-table-column prop="name" label="備品名" min-width="140" show-overflow-tooltip />
        <el-table-column prop="category" label="カテゴリ" width="110">
          <template #default="{ row }">
            {{ getCategoryLabel(row.category) }}
          </template>
        </el-table-column>
        <el-table-column prop="purchase_date" label="購入日" width="120">
          <template #default="{ row }">
            {{ row.purchase_date || '—' }}
          </template>
        </el-table-column>
        <el-table-column prop="purchase_cost" label="購入費用（円）" width="140" align="right">
          <template #default="{ row }">
            {{ row.purchase_cost != null ? row.purchase_cost.toLocaleString() : '—' }}
          </template>
        </el-table-column>
        <el-table-column prop="dorm_name" label="紐付け寮" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.dorm_name || '—' }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状態" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)" size="small">
              {{ getStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="note" label="備考" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.note || '—' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              text
              @click="openEditDialog(row)"
            >
              編集
            </el-button>
            <el-button
              type="danger"
              size="small"
              text
              @click="handleDelete(row)"
            >
              削除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="empty-text">備品データがありません</div>
        </template>
      </el-table>
    </el-card>

    <!-- 寮別集計パネル -->
    <el-card class="summary-card" shadow="never">
      <template #header>
        <div class="summary-header">
          <span class="summary-title">寮別備品費用集計</span>
          <el-button
            size="small"
            :icon="Refresh"
            @click="loadSummary"
            :loading="summaryLoading"
          >
            更新
          </el-button>
        </div>
      </template>
      <el-table
        :data="summaryList"
        v-loading="summaryLoading"
        border
        style="width: 100%"
      >
        <el-table-column prop="dorm_name" label="寮名" min-width="160" show-overflow-tooltip />
        <el-table-column prop="count" label="備品数" width="90" align="right" />
        <el-table-column prop="total_cost" label="備品費用合計（円）" width="180" align="right">
          <template #default="{ row }">
            {{ row.total_cost != null ? row.total_cost.toLocaleString() : '0' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="175" align="center">
          <template #default="{ row }">
            <el-button
              type="warning"
              size="small"
              @click="handleApplyCost(row)"
              :disabled="!row.dorm_id"
            >
              雑費として反映
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="empty-text">集計データがありません</div>
        </template>
      </el-table>
    </el-card>

    <!-- 登録・編集モーダル -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '備品編集' : '備品登録'"
      width="560px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="140px"
        label-position="right"
      >
        <el-form-item label="備品名" prop="name">
          <el-input
            v-model="formData.name"
            placeholder="備品名を入力してください"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="カテゴリ" prop="category">
          <el-select v-model="formData.category" placeholder="カテゴリを選択" style="width: 100%">
            <el-option
              v-for="opt in CATEGORY_OPTIONS"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="購入日" prop="purchase_date">
          <el-date-picker
            v-model="formData.purchase_date"
            type="date"
            placeholder="購入日を選択"
            format="YYYY/MM/DD"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="購入費用（円）" prop="purchase_cost">
          <el-input-number
            v-model="formData.purchase_cost"
            :min="0"
            :precision="0"
            :controls="false"
            placeholder="0"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="紐付け寮" prop="dorm_id">
          <el-select
            v-model="formData.dorm_id"
            placeholder="寮を選択（任意）"
            clearable
            style="width: 100%"
          >
            <el-option label="紐付けなし" :value="null" />
            <el-option
              v-for="dorm in dormitoryList"
              :key="dorm.id"
              :label="dorm.name"
              :value="dorm.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="状態" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio
              v-for="opt in STATUS_OPTIONS"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="備考" prop="note">
          <el-input
            v-model="formData.note"
            type="textarea"
            :rows="3"
            placeholder="備考を入力（任意）"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">キャンセル</el-button>
        <el-button
          type="primary"
          :loading="submitLoading"
          @click="handleSubmit"
        >
          {{ isEdit ? '更新' : '登録' }}
        </el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import {
  getEquipments,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  getEquipmentSummaryByDorm
} from '@/api/equipment.js'
import { getDormitories } from '@/api/dormitories.js'
import { createCost } from '@/api/costs.js'

// ─── 定数 ───────────────────────────────────────────
const CATEGORY_OPTIONS = [
  { value: 'furniture',    label: '家具'     },
  { value: 'electronics',  label: '家電'     },
  { value: 'daily',        label: '生活用品' },
  { value: 'other',        label: 'その他'   }
]

const STATUS_OPTIONS = [
  { value: 'active',    label: '使用中'  },
  { value: 'repair',   label: '修理中'  },
  { value: 'disposed', label: '廃棄済'  }
]

// ─── 検索フィルタ ────────────────────────────────────
const filters = reactive({
  name:     '',
  category: '',
  status:   '',
  dorm_id:  null
})

// ─── テーブルデータ ───────────────────────────────────
const equipmentList = ref([])
const tableLoading  = ref(false)

// ─── 寮一覧 ──────────────────────────────────────────
const dormitoryList = ref([])

// ─── 集計データ ──────────────────────────────────────
const summaryList    = ref([])
const summaryLoading = ref(false)

// ─── ダイアログ ──────────────────────────────────────
const dialogVisible  = ref(false)
const isEdit         = ref(false)
const submitLoading  = ref(false)
const formRef        = ref(null)
const editingId      = ref(null)

const INITIAL_FORM = () => ({
  name:          '',
  category:      '',
  purchase_date: null,
  purchase_cost: null,
  dorm_id:       null,
  status:        'active',
  note:          ''
})

const formData = reactive(INITIAL_FORM())

const formRules = {
  name: [
    { required: true, message: '備品名は必須です', trigger: 'blur' },
    { max: 100, message: '100文字以内で入力してください', trigger: 'blur' }
  ],
  category: [
    { required: true, message: 'カテゴリを選択してください', trigger: 'change' }
  ],
  status: [
    { required: true, message: '状態を選択してください', trigger: 'change' }
  ]
}

// ─── ライフサイクル ──────────────────────────────────
onMounted(() => {
  loadDormitories()
  loadEquipments()
  loadSummary()
})

// ─── データ取得 ──────────────────────────────────────
async function loadDormitories() {
  try {
    const res = await getDormitories()
    dormitoryList.value = Array.isArray(res) ? res : (res?.data ?? [])
  } catch {
    // エラーはinterceptorで処理済み
  }
}

async function loadEquipments() {
  tableLoading.value = true
  try {
    const params = {}
    if (filters.name)     params.name     = filters.name
    if (filters.category) params.category = filters.category
    if (filters.status)   params.status   = filters.status
    if (filters.dorm_id)  params.dorm_id  = filters.dorm_id
    const res = await getEquipments(params)
    equipmentList.value = Array.isArray(res) ? res : (res?.data ?? [])
  } catch {
    // エラーはinterceptorで処理済み
  } finally {
    tableLoading.value = false
  }
}

async function loadSummary() {
  summaryLoading.value = true
  try {
    const res = await getEquipmentSummaryByDorm()
    summaryList.value = Array.isArray(res) ? res : (res?.data ?? [])
  } catch {
    // エラーはinterceptorで処理済み
  } finally {
    summaryLoading.value = false
  }
}

// ─── 検索・リセット ──────────────────────────────────
function handleSearch() {
  loadEquipments()
}

function handleReset() {
  filters.name     = ''
  filters.category = ''
  filters.status   = ''
  filters.dorm_id  = null
  loadEquipments()
}

// ─── ダイアログ操作 ──────────────────────────────────
function openCreateDialog() {
  isEdit.value      = false
  editingId.value   = null
  Object.assign(formData, INITIAL_FORM())
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEdit.value    = true
  editingId.value = row.id
  Object.assign(formData, {
    name:          row.name          ?? '',
    category:      row.category      ?? '',
    purchase_date: row.purchase_date ?? null,
    purchase_cost: row.purchase_cost ?? null,
    dorm_id:       row.dorm_id       ?? null,
    status:        row.status        ?? 'active',
    note:          row.note          ?? ''
  })
  dialogVisible.value = true
}

function resetForm() {
  formRef.value?.clearValidate()
  Object.assign(formData, INITIAL_FORM())
  editingId.value = null
}

// ─── 登録・更新 ──────────────────────────────────────
async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  submitLoading.value = true
  try {
    const payload = {
      name:          formData.name,
      category:      formData.category,
      purchase_date: formData.purchase_date || null,
      purchase_cost: formData.purchase_cost ?? null,
      dorm_id:       formData.dorm_id       || null,
      status:        formData.status,
      note:          formData.note          || null
    }

    if (isEdit.value) {
      await updateEquipment(editingId.value, payload)
      ElMessage.success('備品情報を更新しました')
    } else {
      await createEquipment(payload)
      ElMessage.success('備品を登録しました')
    }

    dialogVisible.value = false
    loadEquipments()
    loadSummary()
  } catch {
    // エラーはinterceptorで処理済み
  } finally {
    submitLoading.value = false
  }
}

// ─── 削除 ────────────────────────────────────────────
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `「${row.name}」を削除します。この操作は取り消せません。`,
      '削除の確認',
      {
        confirmButtonText:  '削除する',
        cancelButtonText:   'キャンセル',
        type:               'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
    await deleteEquipment(row.id)
    ElMessage.success('備品を削除しました')
    loadEquipments()
    loadSummary()
  } catch (err) {
    if (err === 'cancel' || err?.toString() === 'cancel') return
  }
}

// ─── 雑費として反映 ──────────────────────────────────
async function handleApplyCost(row) {
  if (!row.dorm_id) return

  const thisMonth = new Date()
  const startMonth = `${thisMonth.getFullYear()}-${String(thisMonth.getMonth() + 1).padStart(2, '0')}`

  try {
    await ElMessageBox.confirm(
      `「${row.dorm_name}」の備品費用合計 ${(row.total_cost ?? 0).toLocaleString()} 円を、`
      + `備品費として ${startMonth} 適用開始で寮基本費用に登録します。よろしいですか？`,
      '雑費反映の確認',
      {
        confirmButtonText: '反映する',
        cancelButtonText:  'キャンセル',
        type:              'info'
      }
    )

    await createCost(row.dorm_id, {
      cost_type:   '備品費',
      amount:      row.total_cost ?? 0,
      start_month: startMonth,
      end_month:   null,
      notes:       `備品管理画面から自動登録（備品数: ${row.count}件）`
    })

    ElMessage.success(`${row.dorm_name} の備品費用を寮基本費用に反映しました`)
  } catch (err) {
    if (err === 'cancel' || err?.toString() === 'cancel') return
  }
}

// ─── ヘルパー ────────────────────────────────────────
function getCategoryLabel(value) {
  return CATEGORY_OPTIONS.find(o => o.value === value)?.label ?? value ?? '—'
}

function getStatusLabel(value) {
  return STATUS_OPTIONS.find(o => o.value === value)?.label ?? value ?? '—'
}

function getStatusTagType(status) {
  switch (status) {
    case 'active':   return 'success'
    case 'repair':   return 'warning'
    case 'disposed': return 'info'
    default:         return ''
  }
}

function getRowClass({ row }) {
  return row.status === 'disposed' ? 'row-disposed' : ''
}
</script>

<style scoped>
.equipment-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* フィルタカード */
.filter-card :deep(.el-card__body) {
  padding: 16px 20px;
}

.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.filter-input {
  width: 200px;
}

.filter-select {
  width: 160px;
}

.add-btn {
  margin-left: auto;
}

/* テーブルカード */
.table-card :deep(.el-card__body) {
  padding: 0;
}

.table-card :deep(.el-table) {
  border-radius: 0;
}

/* 廃棄済行のグレー表示 */
.table-card :deep(.row-disposed) {
  color: #909399;
  background-color: #f5f5f5;
}

.table-card :deep(.row-disposed:hover > td) {
  background-color: #ececec !important;
}

/* 集計カード */
.summary-card :deep(.el-card__header) {
  padding: 12px 20px;
  border-bottom: 1px solid #ebeef5;
}

.summary-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.summary-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.summary-card :deep(.el-card__body) {
  padding: 0;
}

/* 空行テキスト */
.empty-text {
  color: #909399;
  font-size: 13px;
  padding: 20px 0;
}

/* ダイアログ */
:deep(.el-dialog__body) {
  padding: 20px 28px 8px;
}

:deep(.el-dialog__footer) {
  padding: 12px 28px 20px;
}

:deep(.el-input-number .el-input__inner) {
  text-align: left;
}
</style>
