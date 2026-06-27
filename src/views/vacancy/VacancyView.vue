<!-- src/views/vacancy/VacancyView.vue -->
<template>
  <div class="vacancy-page">

    <!-- ページヘッダー -->
    <div class="page-header">
      <h2 class="page-title">空室管理</h2>
    </div>

    <!-- サマリーカード -->
    <div class="summary-row">
      <el-card class="summary-card" v-loading="loading">
        <div class="summary-label">総部屋数</div>
        <div class="summary-value">{{ totalRooms }} <span class="unit">室</span></div>
      </el-card>
      <el-card class="summary-card" v-loading="loading">
        <div class="summary-label">空室数</div>
        <div class="summary-value vacant">{{ totalVacantRooms }} <span class="unit">室</span></div>
      </el-card>
      <el-card class="summary-card" v-loading="loading">
        <div class="summary-label">全体入居率</div>
        <div class="summary-value">{{ overallRate }} <span class="unit">%</span></div>
        <el-progress :percentage="overallRate" :stroke-width="8" :show-text="false" />
      </el-card>
    </div>

    <!-- 検索・フィルタ -->
    <el-card class="filter-card">
      <div class="filter-row">
        <el-select
          v-model="filters.dorm_id"
          placeholder="寮（すべて）"
          clearable
          filterable
          style="width: 180px"
        >
          <el-option
            v-for="d in dormitories"
            :key="d.id"
            :label="d.name"
            :value="d.id"
          />
        </el-select>

        <el-select
          v-model="filters.region"
          placeholder="地域（すべて）"
          clearable
          style="width: 160px"
        >
          <el-option v-for="r in REGIONS" :key="r.value" :label="r.label" :value="r.value" />
        </el-select>

        <el-switch
          v-model="filters.vacancyOnly"
          active-text="空室のみ表示"
          inline-prompt
        />
      </div>
    </el-card>

    <!-- 部屋一覧テーブル -->
    <el-card class="table-card">
      <el-table
        :data="filteredRooms"
        v-loading="loading"
        stripe
        border
        empty-text="該当する部屋がありません"
        style="width: 100%"
      >
        <el-table-column label="寮名" min-width="140">
          <template #default="{ row }">
            {{ row.dormName }}
          </template>
        </el-table-column>

        <el-table-column label="部屋番号" width="100" align="center">
          <template #default="{ row }">
            {{ row.roomNumber }}
          </template>
        </el-table-column>

        <el-table-column label="間取り" width="90" align="center">
          <template #default="{ row }">
            {{ row.layout || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="定員" width="80" align="center">
          <template #default="{ row }">
            {{ row.capacity }} 名
          </template>
        </el-table-column>

        <el-table-column label="現在入居数" width="100" align="center">
          <template #default="{ row }">
            {{ row.occupants }} 名
          </template>
        </el-table-column>

        <el-table-column label="空室数" width="90" align="center">
          <template #default="{ row }">
            <span :class="{ 'vacant-count': row.vacancy > 0 }">{{ row.vacancy }}</span>
          </template>
        </el-table-column>

        <el-table-column label="入居率" min-width="160" align="center">
          <template #default="{ row }">
            <el-progress :percentage="row.rate" :stroke-width="8" />
          </template>
        </el-table-column>

        <el-table-column label="操作" width="120" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              size="small"
              type="primary"
              plain
              :disabled="row.vacancy <= 0"
              @click="openRegisterDialog(row)"
            >
              入居登録
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 入居登録モーダル -->
    <ResidentFormModal
      v-model:visible="dialogVisible"
      :resident="null"
      :prefill="prefill"
      @saved="fetchAll"
    />

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { getDormitories, getRooms } from '@/api/dormitories.js'
import { getResidents } from '@/api/residents.js'
import ResidentFormModal from '@/views/residents/ResidentFormModal.vue'

// ─── 定数 ───────────────────────────────
const REGIONS = [
  { value: 'tokyo',   label: '東京'   },
  { value: 'osaka',   label: '大阪'   },
  { value: 'nagoya',  label: '名古屋' },
  { value: 'other',   label: 'その他' }
]

// ─── State ──────────────────────────────
const dormitories = ref([])
const residents    = ref([])
const roomRows     = ref([])
const loading      = ref(false)
const dialogVisible = ref(false)
const prefill      = ref(null)

const filters = reactive({
  dorm_id:     null,
  region:      '',
  vacancyOnly: false
})

// ─── Helpers ────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function isActiveResident(row) {
  const moveOut = row.move_out_date
  if (!moveOut || moveOut === '9999-12-31') return true
  return moveOut >= todayStr()
}

// ─── データ取得 ──────────────────────────
async function fetchAll() {
  loading.value = true
  try {
    const dormsData = await getDormitories()
    dormitories.value = Array.isArray(dormsData) ? dormsData : (dormsData.dormitories || [])

    let residentsData = []
    try {
      const data = await getResidents({})
      residentsData = Array.isArray(data) ? data : (data.data || [])
    } catch {
      residentsData = []
    }
    residents.value = residentsData

    const rows = []
    for (const dorm of dormitories.value) {
      let rooms = []
      try {
        const data = await getRooms(dorm.id)
        rooms = Array.isArray(data) ? data : (data.data || [])
      } catch {
        rooms = []
      }

      for (const room of rooms) {
        const occupants = residents.value.filter(
          r => r.dorm_id === dorm.id && r.room_id === room.id && isActiveResident(r)
        ).length
        const capacity = room.capacity ?? 0
        const vacancy  = Math.max(capacity - occupants, 0)
        const rate     = capacity > 0 ? Math.round((occupants / capacity) * 100) : 0

        rows.push({
          dormId:     dorm.id,
          dormName:   dorm.name,
          region:     dorm.region,
          roomId:     room.id,
          roomNumber: room.room_number || '-',
          layout:     room.layout,
          capacity,
          occupants,
          vacancy,
          rate
        })
      }
    }
    roomRows.value = rows
  } finally {
    loading.value = false
  }
}

// ─── フィルタ済み一覧 ────────────────────
const filteredRooms = computed(() => {
  return roomRows.value.filter(row => {
    if (filters.dorm_id && row.dormId !== filters.dorm_id) return false
    if (filters.region && row.region !== filters.region) return false
    if (filters.vacancyOnly && row.vacancy <= 0) return false
    return true
  })
})

// ─── サマリー ────────────────────────────
const totalRooms = computed(() => roomRows.value.length)
const totalVacantRooms = computed(() => roomRows.value.filter(r => r.vacancy > 0).length)
const overallRate = computed(() => {
  const totalCapacity  = roomRows.value.reduce((sum, r) => sum + r.capacity, 0)
  const totalOccupants = roomRows.value.reduce((sum, r) => sum + r.occupants, 0)
  return totalCapacity > 0 ? Math.round((totalOccupants / totalCapacity) * 100) : 0
})

// ─── 入居登録 ────────────────────────────
function openRegisterDialog(row) {
  prefill.value = { dorm_id: row.dormId, room_id: row.roomId }
  dialogVisible.value = true
}

// ─── 初期化 ──────────────────────────────
onMounted(fetchAll)
</script>

<style scoped>
.vacancy-page {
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

.summary-row {
  display: flex;
  gap: 16px;
}

.summary-card {
  flex: 1;
  border-radius: 6px;
}

.summary-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}

.summary-value {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.summary-value.vacant {
  color: #e6a23c;
}

.summary-value .unit {
  font-size: 14px;
  font-weight: 400;
  color: #909399;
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

.vacant-count {
  color: #e6a23c;
  font-weight: 600;
}
</style>
