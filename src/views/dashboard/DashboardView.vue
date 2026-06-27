<!-- src/views/dashboard/DashboardView.vue -->
<template>
  <div class="dashboard-page">

    <!-- 統計カード -->
    <div class="stat-row">
      <el-card v-for="stat in statCards" :key="stat.key" class="stat-card" v-loading="loading">
        <div class="stat-icon" :class="stat.colorClass">
          <el-icon><component :is="stat.icon" /></el-icon>
        </div>
        <div class="stat-body">
          <div class="stat-label">{{ stat.label }}</div>
          <div class="stat-value">{{ stat.value }}<span class="unit">{{ stat.unit }}</span></div>
        </div>
      </el-card>
    </div>

    <div class="content-row">
      <!-- 残数カレンダー -->
      <el-card class="calendar-card">
        <template #header>
          <div class="panel-header">
            <div class="header-left">
              <span><el-icon><Calendar /></el-icon> 残数カレンダー</span>
              <div class="month-nav">
                <el-button :icon="ArrowLeft" circle size="small" @click="prevMonth" />
                <span class="month-label">{{ currentYear }}年{{ currentMonth }}月</span>
                <el-button :icon="ArrowRight" circle size="small" @click="nextMonth" />
              </div>
            </div>
            <div class="legend">
              <span class="legend-item"><span class="legend-box yellow"></span>在籍中</span>
              <span class="legend-item"><span class="legend-box empty"></span>空室</span>
            </div>
          </div>
        </template>

        <div class="mini-calendar-wrapper" v-loading="loading">
          <div v-if="calendarRows.length > 0" class="cal-container">
            <div class="table-scroll-container">
              <table class="cal-table">
                <colgroup>
                  <col :style="{ width: colWidths.dorm + 'px' }">
                  <col :style="{ width: colWidths.room + 'px' }">
                  <col v-for="day in daysInMonth" :key="day">
                </colgroup>
                <thead>
                  <tr class="hdr-row">
                    <th class="col-dorm">
                      寮名
                      <div class="col-resize-handle" @mousedown.stop="onColResizeStart($event, 'dorm')"></div>
                    </th>
                    <th class="col-room">
                      部屋
                      <div class="col-resize-handle" @mousedown.stop="onColResizeStart($event, 'room')"></div>
                    </th>
                    <th v-for="day in daysInMonth" :key="day" class="col-day">{{ day }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in calendarRows" :key="row.roomId">
                    <td class="col-dorm">{{ row.dormName }}</td>
                    <td class="col-room">{{ row.roomNumber }}</td>
                    <td
                      v-for="(occupied, idx) in row.occupied"
                      :key="idx"
                      class="day-cell"
                      :class="occupied ? 'cell-resident' : ''"
                    ></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <el-empty v-else-if="!loading" description="部屋情報がありません" :image-size="80" />
        </div>

      </el-card>

      <!-- お知らせ -->
      <el-card class="notice-card">
        <template #header>
          <div class="panel-header">
            <span><el-icon><Bell /></el-icon> お知らせ</span>
          </div>
        </template>
        <ul class="notice-list">
          <li v-for="notice in notices" :key="notice.date + notice.title" class="notice-item">
            <span class="notice-date">{{ notice.date }}</span>
            <span class="notice-title">{{ notice.title }}</span>
          </li>
        </ul>
      </el-card>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, reactive } from 'vue'
import {
  OfficeBuilding, HomeFilled, User, Key, Bell, Money, Calendar, ArrowLeft, ArrowRight
} from '@element-plus/icons-vue'
import { getDormitories, getRooms } from '@/api/dormitories.js'
import { getResidents } from '@/api/residents.js'
import { getWarningSettings } from '@/api/settings.js'
import { getMonthlyCosts } from '@/api/costs.js'

// ─── State ──────────────────────────────
const dormitories      = ref([])
const residents         = ref([])
const roomsByDorm        = ref({}) // dormId -> rooms[]
const warningDays        = ref(14)
const monthlyCostTotal   = ref(0)
const loading            = ref(false)

const today = new Date()
const currentYear  = ref(today.getFullYear())
const currentMonth = ref(today.getMonth() + 1)

// ─── お知らせ（静的プレースホルダー） ─────
const notices = [
  { date: '2026-06-01', title: '寮費管理機能（寮費計算）を追加しました' },
  { date: '2026-06-01', title: 'システム設定にユーザー管理機能を追加しました' },
  { date: '2026-04-01', title: '退寮警告日数の初期値を14日に設定しました' }
]

// ─── Helpers ────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

/** 指定年月に寮の契約が有効かどうかを判定する */
function isContractActiveForMonth(dorm, year, month) {
  const start = dorm.contract_start_date
  const end   = dorm.contract_end_date
  if (!start) return true  // 契約日付未設定は含める
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`
  const lastDay    = new Date(year, month, 0).getDate()
  const monthEnd   = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
  if (start > monthEnd) return false       // 契約開始が月の末日より後
  if (end && end < monthStart) return false // 契約終了が月の初日より前
  return true
}

function isActiveResident(row) {
  const moveOut = row.move_out_date
  if (!moveOut || moveOut === '9999-12-31') return true
  return moveOut >= todayStr()
}

function diffDays(dateStr) {
  const today = new Date(todayStr())
  const target = new Date(dateStr)
  return Math.round((target - today) / (1000 * 60 * 60 * 24))
}

// ─── データ取得 ──────────────────────────
async function fetchAll() {
  loading.value = true
  try {
    try {
      const settings = await getWarningSettings()
      warningDays.value = settings?.data?.warning_days ?? 14
    } catch {
      warningDays.value = 14
    }

    const dormsData = await getDormitories()
    dormitories.value = Array.isArray(dormsData) ? dormsData : (dormsData.data || [])

    const roomsMap = {}
    await Promise.all(
      dormitories.value.map(async (d) => {
        try {
          const data = await getRooms(d.id)
          roomsMap[d.id] = Array.isArray(data) ? data : (data.data || [])
        } catch {
          roomsMap[d.id] = []
        }
      })
    )
    roomsByDorm.value = roomsMap

    try {
      const data = await getResidents({})
      residents.value = Array.isArray(data) ? data : (data.data || [])
    } catch {
      residents.value = []
    }

    await fetchMonthlyCostTotal()
  } finally {
    loading.value = false
  }
}

async function fetchMonthlyCostTotal() {
  try {
    const targetMonth = `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}`
    const data = await getMonthlyCosts({ target_month: targetMonth })
    const list = Array.isArray(data) ? data : (data.data || [])
    monthlyCostTotal.value = list.reduce((sum, r) => sum + Number(r.cost_amount || 0), 0)
  } catch {
    monthlyCostTotal.value = 0
  }
}

// ─── 契約有効寮フィルタ ────────────────────
/** 表示中の月に契約が有効な寮（残数カレンダー用） */
const activeDormsForCalendar = computed(() =>
  dormitories.value.filter(d => isContractActiveForMonth(d, currentYear.value, currentMonth.value))
)

/** 今日時点で契約が有効な寮（統計カード用） */
const activeDormsToday = computed(() => {
  const t    = todayStr()
  const year = Number(t.slice(0, 4))
  const mon  = Number(t.slice(5, 7))
  return dormitories.value.filter(d => isContractActiveForMonth(d, year, mon))
})

// ─── サマリー ────────────────────────────
const totalDorms = computed(() => activeDormsToday.value.length)

const totalRooms = computed(() => {
  const activeIds = new Set(activeDormsToday.value.map(d => d.id))
  return Object.entries(roomsByDorm.value)
    .filter(([id]) => activeIds.has(Number(id)))
    .reduce((sum, [, rooms]) => sum + rooms.length, 0)
})

const totalResidents = computed(() => {
  return residents.value.filter(isActiveResident).length
})

const totalCapacity = computed(() => {
  const activeIds = new Set(activeDormsToday.value.map(d => d.id))
  return Object.entries(roomsByDorm.value)
    .filter(([id]) => activeIds.has(Number(id)))
    .flatMap(([, rooms]) => rooms)
    .reduce((sum, r) => sum + (r.capacity ?? 0), 0)
})

const totalVacancy = computed(() => {
  return Math.max(totalCapacity.value - totalResidents.value, 0)
})

// ─── 退寮予定アラート件数 ─────────────────
const alerts = computed(() => {
  return residents.value
    .filter(r => r.move_out_date && r.move_out_date !== '9999-12-31')
    .map(r => ({ ...r, daysLeft: diffDays(r.move_out_date) }))
    .filter(r => r.daysLeft >= 0 && r.daysLeft <= warningDays.value)
})

// ─── 統計カード ──────────────────────────
const statCards = computed(() => [
  { key: 'dorms',     label: '総寮数',       value: totalDorms.value,                         unit: '棟', icon: OfficeBuilding, colorClass: 'c-dorm'     },
  { key: 'rooms',     label: '総部屋数',     value: totalRooms.value,                         unit: '室', icon: HomeFilled,     colorClass: 'c-room'     },
  { key: 'residents', label: '入居者数',     value: totalResidents.value,                     unit: '人', icon: User,           colorClass: 'c-resident' },
  { key: 'vacancy',   label: '空室数',       value: totalVacancy.value,                       unit: '室', icon: Key,            colorClass: 'c-vacant'   },
  { key: 'warning',   label: '退寮警告',     value: alerts.value.length,                      unit: '件', icon: Bell,           colorClass: 'c-warning'  },
  { key: 'cost',      label: '今月の寮費合計', value: monthlyCostTotal.value.toLocaleString(), unit: '円', icon: Money,          colorClass: 'c-cost'     }
])

// ─── 残数カレンダー ──────────────────────
const daysInMonth = computed(() => {
  const lastDay = new Date(currentYear.value, currentMonth.value, 0).getDate()
  return Array.from({ length: lastDay }, (_, i) => i + 1)
})

function isOccupied(roomId, day) {
  const target = new Date(currentYear.value, currentMonth.value - 1, day)
  const tgt = new Date(target.getFullYear(), target.getMonth(), target.getDate())

  return residents.value.some(r => {
    if (r.room_id !== roomId) return false
    if (!r.move_in_date) return false

    const moveIn  = new Date(r.move_in_date)
    const inDate  = new Date(moveIn.getFullYear(), moveIn.getMonth(), moveIn.getDate())
    const moveOut = (r.move_out_date && r.move_out_date !== '9999-12-31') ? new Date(r.move_out_date) : null
    const outDate = moveOut ? new Date(moveOut.getFullYear(), moveOut.getMonth(), moveOut.getDate()) : null

    if (tgt < inDate) return false
    if (outDate && tgt > outDate) return false
    return true
  })
}

const calendarRows = computed(() => {
  const rows = []
  activeDormsForCalendar.value.forEach(d => {
    const rooms = roomsByDorm.value[d.id] || []
    rooms.forEach(room => {
      rows.push({
        roomId:     room.id,
        dormName:   d.name,
        roomNumber: room.room_number,
        occupied:   daysInMonth.value.map(day => isOccupied(room.id, day))
      })
    })
  })
  return rows
})

// ─── 月ナビゲーション ────────────────────
function prevMonth() {
  if (currentMonth.value === 1) {
    currentMonth.value = 12
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
  fetchMonthlyCostTotal()
}

function nextMonth() {
  if (currentMonth.value === 12) {
    currentMonth.value = 1
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
  fetchMonthlyCostTotal()
}

// ─── 残数カレンダー 列幅リサイズ管理 ────
const colWidths = reactive({ dorm: 90, room: 52 })

// 列リサイズ（th右端をドラッグ）
function onColResizeStart(e, colKey) {
  e.preventDefault()
  const th = e.currentTarget.closest('th')
  const startWidth = th.offsetWidth
  const startX     = e.clientX

  function onMove(ev) {
    colWidths[colKey] = Math.max(30, startWidth + ev.clientX - startX)
  }
  function onUp() {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
  }
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}

// ─── 初期化 ──────────────────────────────
onMounted(fetchAll)
</script>

<style scoped>
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
}

/* 統計カード */
.stat-row {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.stat-card {
  flex: 1;
  min-width: 160px;
  border-radius: 6px;
}

.stat-card :deep(.el-card__body) {
  display: flex;
  align-items: center;
  gap: 14px;
}

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #fff;
  flex-shrink: 0;
}

.stat-icon.c-dorm     { background: #909399; }
.stat-icon.c-room     { background: #67c23a; }
.stat-icon.c-resident { background: #409eff; }
.stat-icon.c-vacant   { background: #e6a23c; }
.stat-icon.c-warning  { background: #f56c6c; }
.stat-icon.c-cost     { background: #3b6cf4; }

.stat-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 22px;
  font-weight: 600;
  color: #303133;
  white-space: nowrap;
}

.stat-value .unit {
  font-size: 13px;
  font-weight: 400;
  color: #909399;
  margin-left: 2px;
}

/* コンテンツ行 */
.content-row {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: 16px;
  align-items: stretch;
}

.calendar-card {
  flex: 3;
  border-radius: 6px;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.calendar-card :deep(.el-card) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.calendar-card :deep(.el-card__body) {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 12px;
}

.notice-card {
  flex: 1;
  min-width: 240px;
  border-radius: 6px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.panel-header .el-icon {
  margin-right: 4px;
}

/* 月ナビゲーション */
.month-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 400;
}

.month-label {
  min-width: 90px;
  text-align: center;
}

/* ─── 残数カレンダー ─────────────────────────── */
.mini-calendar-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.cal-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

/* 縦スクロールのみ。単一テーブルのため横スクロール不要 */
.table-scroll-container {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}

/* 単一カレンダーテーブル */
.cal-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  table-layout: fixed;
}

.cal-table th,
.cal-table td {
  border: 1px solid #e4e7ed;
  white-space: nowrap;
  text-align: center;
  padding: 4px 6px;
}

/* ヘッダー行は上部に固定 */
.hdr-row {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f5f7fa;
}

/* 寮名・部屋列 — リサイズハンドル基点 */
.col-dorm,
.col-room {
  padding-left: 1em;
  padding-right: 1em;
  position: relative;
}

/* ─── 列リサイズハンドル（th右端） ─── */
.col-resize-handle {
  position: absolute;
  top: 0;
  right: 0;
  width: 5px;
  height: 100%;
  cursor: col-resize;
  z-index: 4;
  background: transparent;
  transition: background 0.15s;
}

.col-resize-handle:hover,
.col-resize-handle:active {
  background: rgba(59, 108, 244, 0.35);
}


/* 日付列 — table-layout: fixed で均等分配、最小幅のみ保証 */
.col-day {
  min-width: 24px;
  color: #606266;
  font-size: 11px;
  overflow: hidden;
}

.day-cell {
  cursor: default;
}

.cell-resident {
  background-color: #fef9c3;
  border-color: #fde047 !important;
}

/* ヘッダー左グループ（タイトル + 月ナビ） */
.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

/* 凡例 */
.legend {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: #606266;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.legend-box {
  width: 14px;
  height: 14px;
  border-radius: 2px;
  display: inline-block;
}

.legend-box.yellow { background-color: #fef9c3; border: 1px solid #fde047; }
.legend-box.empty  { background-color: #ffffff; border: 1px solid #e4e7ed; }

/* お知らせ */
.notice-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.notice-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-bottom: 10px;
  border-bottom: 1px solid #f0f2f5;
}

.notice-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.notice-date {
  font-size: 12px;
  color: #909399;
}

.notice-title {
  font-size: 13px;
  color: #303133;
  line-height: 1.5;
}
</style>
