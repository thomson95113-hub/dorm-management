<!-- src/views/dormitories/RoomsView.vue -->
<template>
  <div class="rooms-page">

    <!-- 戻るリンク -->
    <el-button text @click="router.push({ name: 'Dormitories' })" class="back-btn">
      <el-icon><ArrowLeft /></el-icon>
      寮一覧に戻る
    </el-button>

    <!-- 寮情報サマリー -->
    <el-card class="summary-card" v-loading="dormLoading">
      <div v-if="dorm" class="dorm-summary">
        <div class="dorm-summary-main">
          <span class="dorm-name">{{ dorm.name }}</span>
          <el-tag
            v-if="dorm.gender_type"
            :type="genderTagType(dorm.gender_type)"
            size="small"
            disable-transitions
            class="dorm-status-tag"
          >
            {{ genderLabel(dorm.gender_type) }}
          </el-tag>
        </div>
        <div class="dorm-summary-meta">
          <span class="meta-item">
            <el-icon><Location /></el-icon>
            <span v-if="dorm.postal_code" class="postal-code">〒{{ dorm.postal_code }}</span>
            {{ fullAddress(dorm) }}
          </span>
          <span class="meta-item">
            <el-icon><HomeFilled /></el-icon>
            登録部屋数（予定）：{{ dorm.rooms_count ?? '-' }} 室
          </span>
          <span v-if="dorm.responsible_person" class="meta-item">
            責任者：{{ dorm.responsible_person }}
          </span>
        </div>
      </div>
      <div v-else-if="!dormLoading" class="dorm-not-found">
        寮情報を取得できませんでした
      </div>
    </el-card>

    <!-- 部屋一覧ヘッダー -->
    <div class="section-header">
      <h3 class="section-title">部屋一覧</h3>
      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>
        部屋を追加
      </el-button>
    </div>

    <!-- 部屋一覧テーブル -->
    <el-card class="table-card">
      <el-table
        :data="rooms"
        v-loading="roomsLoading"
        stripe
        border
        empty-text="この寮に部屋が登録されていません"
        style="width: 100%"
      >
        <el-table-column prop="room_number" label="部屋番号" width="110" align="center" />

        <el-table-column prop="layout" label="間取り" width="90" align="center">
          <template #default="{ row }">
            {{ row.layout || '-' }}
          </template>
        </el-table-column>

        <el-table-column prop="capacity" label="定員" width="70" align="center">
          <template #default="{ row }">
            {{ row.capacity ?? '-' }} 名
          </template>
        </el-table-column>

        <el-table-column label="単価" width="110" align="right">
          <template #default="{ row }">
            {{ row.unit_price != null ? `¥${Number(row.unit_price).toLocaleString()}` : '-' }}
          </template>
        </el-table-column>

        <el-table-column label="入居状況" width="110" align="center">
          <template #default="{ row }">
            <template v-if="row.occupancy_status != null">
              <el-tag
                :type="row.occupancy_status === 'occupied' ? 'warning' : 'success'"
                size="small"
                disable-transitions
              >
                {{ row.occupancy_status === 'occupied' ? '入居中' : '空室' }}
              </el-tag>
            </template>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>

        <el-table-column prop="notes" label="備考" min-width="160">
          <template #default="{ row }">
            {{ row.notes || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="185" align="center" fixed="right">
          <template #default="{ row }">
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
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 部屋登録・編集ダイアログ -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEditing ? '部屋情報を編集' : '部屋を追加'"
      width="480px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="110px"
        label-position="left"
      >
        <el-form-item label="部屋番号" prop="room_number">
          <el-input
            v-model="form.room_number"
            placeholder="例：101、A-201"
            maxlength="20"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="間取り" prop="layout">
          <el-input
            v-model="form.layout"
            placeholder="例：1K、1DK、1LDK（任意）"
            maxlength="20"
          />
        </el-form-item>

        <el-form-item label="定員" prop="capacity">
          <el-input-number
            v-model="form.capacity"
            :min="1"
            :max="99"
            controls-position="right"
            style="width: 120px"
          />
          <span class="unit-label">名</span>
        </el-form-item>

        <el-form-item label="単価" prop="unit_price">
          <el-input-number
            v-model="form.unit_price"
            :min="0"
            :max="999999"
            :step="100"
            controls-position="right"
            style="width: 140px"
          />
          <span class="unit-label">円/日</span>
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
          {{ isEditing ? '更新' : '追加' }}
        </el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, Plus, Edit, Delete, HomeFilled, Location } from '@element-plus/icons-vue'
import {
  getDormitory,
  getRooms,
  createRoom,
  updateRoom,
  deleteRoom
} from '@/api/dormitories.js'
import { genderLabel, genderTagType, fullAddress } from '@/utils/dormitory.js'

const route  = useRoute()
const router = useRouter()

const dormId = Number(route.params.id)

// ─── State ──────────────────────────────
const dorm         = ref(null)
const rooms        = ref([])
const dormLoading  = ref(false)
const roomsLoading = ref(false)
const saving       = ref(false)
const dialogVisible = ref(false)
const isEditing    = ref(false)
const editingRoomId = ref(null)
const formRef      = ref(null)

const form = reactive({
  room_number: '',
  layout:      '',
  capacity:    1,
  unit_price:  0,
  notes:       ''
})

// ─── バリデーションルール ────────────────
const rules = {
  room_number: [
    { required: true, message: '部屋番号を入力してください', trigger: 'blur' },
    { max: 20, message: '20文字以内で入力してください', trigger: 'blur' }
  ],
  capacity: [
    { required: true, message: '定員を入力してください', trigger: 'blur' },
    {
      type: 'number',
      min: 1,
      message: '定員は1以上で入力してください',
      trigger: 'blur'
    }
  ],
  unit_price: [
    { required: true, message: '単価を入力してください', trigger: 'blur' },
    {
      type: 'number',
      min: 0,
      message: '単価は0以上で入力してください',
      trigger: 'blur'
    }
  ]
}

// ─── データ取得 ──────────────────────────
async function fetchDorm() {
  dormLoading.value = true
  try {
    const data = await getDormitory(dormId)
    dorm.value = data?.dormitory ?? data
  } catch {
    dorm.value = null
  } finally {
    dormLoading.value = false
  }
}

async function fetchRooms() {
  roomsLoading.value = true
  try {
    const data = await getRooms(dormId)
    rooms.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    rooms.value = []
  } finally {
    roomsLoading.value = false
  }
}

// ─── ダイアログ ──────────────────────────
function openCreateDialog() {
  isEditing.value     = false
  editingRoomId.value = null
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEditing.value     = true
  editingRoomId.value = row.id
  Object.assign(form, {
    room_number: row.room_number || '',
    layout:      row.layout      || '',
    capacity:    row.capacity    ?? 1,
    unit_price:  row.unit_price  ?? 0,
    notes:       row.notes       || ''
  })
  dialogVisible.value = true
}

function resetForm() {
  Object.assign(form, {
    room_number: '',
    layout:      '',
    capacity:    1,
    unit_price:  0,
    notes:       ''
  })
  formRef.value?.clearValidate()
  isEditing.value     = false
  editingRoomId.value = null
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    const payload = {
      room_number: form.room_number,
      capacity:    form.capacity,
      unit_price:  form.unit_price
    }
    if (form.layout) payload.layout = form.layout
    if (form.notes)  payload.notes  = form.notes

    if (isEditing.value) {
      await updateRoom(dormId, editingRoomId.value, payload)
      ElMessage.success('部屋情報を更新しました')
    } else {
      await createRoom(dormId, payload)
      ElMessage.success('部屋を追加しました')
    }
    dialogVisible.value = false
    fetchRooms()
  } finally {
    saving.value = false
  }
}

// ─── 削除 ────────────────────────────────
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `部屋「${row.room_number}」を削除しますか？この操作は元に戻せません。`,
      '削除の確認',
      {
        confirmButtonText:  '削除する',
        cancelButtonText:   'キャンセル',
        type:               'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
    await deleteRoom(dormId, row.id)
    ElMessage.success('部屋を削除しました')
    fetchRooms()
  } catch (err) {
    if (err === 'cancel' || err?.toString() === 'cancel') return
  }
}

// ─── 初期化 ──────────────────────────────
onMounted(() => {
  fetchDorm()
  fetchRooms()
})
</script>

<style scoped>
.rooms-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.back-btn {
  align-self: flex-start;
  color: #606266;
  padding: 0;
  font-size: 14px;
}

/* 寮サマリー */
.summary-card {
  border-radius: 6px;
}

.dorm-summary {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dorm-summary-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dorm-name {
  font-size: 17px;
  font-weight: 600;
  color: #303133;
}

.dorm-status-tag {
  flex-shrink: 0;
}

.dorm-summary-meta {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: #606266;
}

.meta-item .el-icon {
  font-size: 14px;
  color: #909399;
}

.meta-item .postal-code {
  color: #909399;
  margin-right: 2px;
}

.dorm-not-found {
  color: #909399;
  font-size: 14px;
}

/* セクションヘッダー */
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.table-card {
  border-radius: 6px;
}

.text-muted {
  color: #c0c4cc;
}

/* 定員入力の単位 */
.unit-label {
  margin-left: 8px;
  font-size: 14px;
  color: #606266;
}
</style>
