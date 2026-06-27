<!-- src/views/residents/ResidentsView.vue -->
<template>
  <div class="residents-page">

    <!-- ページヘッダー -->
    <div class="page-header">
      <h2 class="page-title">入退寮管理</h2>
      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>
        新規登録
      </el-button>
    </div>

    <!-- 検索・フィルタ -->
    <el-card class="filter-card">
      <div class="filter-row">
        <el-input
          v-model="filters.keyword"
          placeholder="氏名で検索"
          clearable
          style="width: 200px"
          @keyup.enter="applyFilters"
          @clear="applyFilters"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <el-select
          v-model="filters.dorm_id"
          placeholder="寮（すべて）"
          clearable
          filterable
          style="width: 180px"
          @change="fetchResidents"
        >
          <el-option
            v-for="d in dormitories"
            :key="d.id"
            :label="d.name"
            :value="d.id"
          />
        </el-select>

        <el-select
          v-model="filters.department_id"
          placeholder="所属（すべて）"
          clearable
          filterable
          style="width: 160px"
          @change="applyFilters"
        >
          <el-option
            v-for="d in departments"
            :key="d.id"
            :label="d.name"
            :value="d.id"
          />
        </el-select>

        <el-select
          v-model="filters.status"
          placeholder="在籍状況（すべて）"
          clearable
          style="width: 150px"
          @change="applyFilters"
        >
          <el-option label="在籍中" value="active"    />
          <el-option label="退寮済" value="moved_out" />
        </el-select>

        <el-button @click="applyFilters" type="primary" plain>
          <el-icon><Search /></el-icon>
          検索
        </el-button>
        <el-button @click="resetFilters" plain>リセット</el-button>
      </div>
    </el-card>

    <!-- 入退寮一覧テーブル -->
    <el-card class="table-card">
      <el-table
        :data="pagedResidents"
        v-loading="loading"
        stripe
        border
        empty-text="該当する入退寮記録がありません"
        style="width: 100%"
      >
        <el-table-column label="寮名" min-width="140">
          <template #default="{ row }">
            {{ dormName(row.dorm_id) }}
          </template>
        </el-table-column>

        <el-table-column label="部屋番号" width="100" align="center">
          <template #default="{ row }">
            {{ roomNumber(row.room_id) }}
          </template>
        </el-table-column>

        <el-table-column prop="name" label="氏名" min-width="120" />

        <el-table-column label="所属" min-width="120">
          <template #default="{ row }">
            {{ departmentName(row.department_id) }}
          </template>
        </el-table-column>

        <el-table-column prop="move_in_date" label="入寮日" width="120" align="center">
          <template #default="{ row }">
            {{ row.move_in_date || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="退寮日" width="140" align="center">
          <template #default="{ row }">
            {{ moveOutDisplay(row.move_out_date) }}
          </template>
        </el-table-column>

        <el-table-column label="責任者" width="70" align="center">
          <template #default="{ row }">
            <span v-if="row.is_responsible" class="star-icon">★</span>
            <span v-else>-</span>
          </template>
        </el-table-column>

        <el-table-column label="在籍状況" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="isActiveResident(row) ? 'success' : 'info'"
              size="small"
              disable-transitions
            >
              {{ isActiveResident(row) ? '在籍中' : '退寮済' }}
            </el-tag>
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

      <!-- ページネーション -->
      <div class="pagination-bar">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="filteredResidents.length"
          layout="total, prev, pager, next"
        />
      </div>
    </el-card>

    <!-- 登録・編集モーダル -->
    <ResidentFormModal
      v-model:visible="dialogVisible"
      :resident="editingResident"
      @saved="fetchResidents"
    />

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Edit, Delete } from '@element-plus/icons-vue'
import { getDormitories, getRooms } from '@/api/dormitories.js'
import { getDepartments } from '@/api/departments.js'
import { getResidents, deleteResident } from '@/api/residents.js'
import ResidentFormModal from './ResidentFormModal.vue'

// ─── State ──────────────────────────────
const dormitories = ref([])
const departments = ref([])
const roomsByDorm  = ref({}) // dormId -> rooms[]
const residents    = ref([])
const loading      = ref(false)
const dialogVisible = ref(false)
const editingResident = ref(null)
const currentPage  = ref(1)
const pageSize     = 10

const filters = reactive({
  keyword:       '',
  dorm_id:       null,
  department_id: null,
  status:        ''
})

// ─── Helpers ────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function dormName(id) {
  return dormitories.value.find(d => d.id === id)?.name || '-'
}

function roomNumber(id) {
  for (const rooms of Object.values(roomsByDorm.value)) {
    const room = rooms.find(r => r.id === id)
    if (room) return room.room_number || '-'
  }
  return '-'
}

function departmentName(id) {
  return departments.value.find(d => d.id === id)?.name || '-'
}

function moveOutDisplay(moveOutDate) {
  if (!moveOutDate || moveOutDate === '9999-12-31') return '未定（無期限）'
  return moveOutDate
}

function isActiveResident(row) {
  const moveOut = row.move_out_date
  if (!moveOut || moveOut === '9999-12-31') return true
  return moveOut >= todayStr()
}

// ─── データ取得 ──────────────────────────
async function fetchDormitories() {
  try {
    const data = await getDormitories()
    dormitories.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    dormitories.value = []
  }
}

async function fetchDepartments() {
  try {
    const data = await getDepartments()
    departments.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    departments.value = []
  }
}

async function fetchRoomsForDormitories() {
  const map = {}
  await Promise.all(
    dormitories.value.map(async (d) => {
      try {
        const data = await getRooms(d.id)
        map[d.id] = Array.isArray(data) ? data : (data.data || [])
      } catch {
        map[d.id] = []
      }
    })
  )
  roomsByDorm.value = map
}

async function fetchResidents() {
  loading.value = true
  currentPage.value = 1
  try {
    const params = {}
    if (filters.dorm_id) params.dorm_id = filters.dorm_id

    const data = await getResidents(params)
    residents.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    residents.value = []
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  currentPage.value = 1
}

function resetFilters() {
  filters.keyword       = ''
  filters.dorm_id       = null
  filters.department_id = null
  filters.status        = ''
  fetchResidents()
}

// ─── フィルタ済み・ページング ────────────
const filteredResidents = computed(() => {
  return residents.value.filter(row => {
    if (filters.keyword && !row.name?.includes(filters.keyword)) return false
    if (filters.department_id && row.department_id !== filters.department_id) return false
    if (filters.status === 'active' && !isActiveResident(row)) return false
    if (filters.status === 'moved_out' && isActiveResident(row)) return false
    return true
  })
})

const pagedResidents = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredResidents.value.slice(start, start + pageSize)
})

// ─── ダイアログ ──────────────────────────
function openCreateDialog() {
  editingResident.value = null
  dialogVisible.value = true
}

function openEditDialog(row) {
  editingResident.value = row
  dialogVisible.value = true
}

// ─── 削除 ────────────────────────────────
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `「${row.name}」の入退寮記録を削除しますか？この操作は元に戻せません。`,
      '削除の確認',
      {
        confirmButtonText: '削除する',
        cancelButtonText:  'キャンセル',
        type:              'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
    await deleteResident(row.id)
    ElMessage.success('入退寮記録を削除しました')
    fetchResidents()
  } catch (err) {
    if (err === 'cancel' || err?.toString() === 'cancel') return
  }
}

// ─── 初期化 ──────────────────────────────
onMounted(async () => {
  await fetchDormitories()
  await Promise.all([fetchDepartments(), fetchRoomsForDormitories()])
  await fetchResidents()
})
</script>

<style scoped>
.residents-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.filter-card {
  border-radius: 6px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.table-card {
  border-radius: 6px;
}

.star-icon {
  color: #f59e0b;
  font-size: 16px;
}

.pagination-bar {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
