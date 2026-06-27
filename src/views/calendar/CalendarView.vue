<!-- src/views/calendar/CalendarView.vue -->
<template>
  <div class="calendar-page">
    <!-- 操作バー -->
    <div class="toolbar">
      <div class="toolbar-left">
        <!-- ① 月ナビゲーション（先頭に配置） -->
        <div class="month-nav">
          <el-button :icon="ArrowLeft" circle size="small" @click="prevMonth" />
          <span class="month-label" @click="showMonthPicker = true">
            {{ currentYear }}年{{ currentMonth }}月
          </span>
          <el-button :icon="ArrowRight" circle size="small" @click="nextMonth" />
        </div>

        <!-- 月選択ピッカー（クリック時表示） -->
        <el-date-picker
          v-if="showMonthPicker"
          v-model="pickerDate"
          type="month"
          style="position:absolute;opacity:0;pointer-events:none;width:1px"
          ref="monthPickerRef"
          @change="onMonthPicked"
          @blur="showMonthPicker = false"
        />

        <!-- ② 地域 -->
        <el-autocomplete
          v-model="selectedRegion"
          :fetch-suggestions="queryRegions"
          placeholder="地域で絞り込み"
          clearable
          style="width: 152px"
          @clear="selectedRegion = ''"
        />

        <!-- ③ 寮名 -->
        <el-autocomplete
          v-model="selectedDorm"
          :fetch-suggestions="queryDormNames"
          placeholder="寮名で絞り込み"
          clearable
          style="width: 160px"
          @clear="selectedDorm = ''"
        />

        <!-- ④ 氏名 -->
        <el-autocomplete
          v-model="searchName"
          :fetch-suggestions="queryResidentNames"
          placeholder="氏名で検索"
          prefix-icon="Search"
          clearable
          style="width: 180px"
          @clear="searchName = ''"
        />

        <!-- ⑤ 寮名順ソート -->
        <el-button
          :type="sortByDorm ? 'primary' : ''"
          @click="sortByDorm = !sortByDorm"
          size="default"
        >
          <el-icon><Sort /></el-icon>
          寮名順
        </el-button>

        <!-- ⑥ リセット -->
        <el-button text @click="resetFilters" class="reset-btn">
          <el-icon><Refresh /></el-icon>
          リセット
        </el-button>
      </div>

      <div class="toolbar-right">
        <!-- 新規登録 -->
        <el-button type="primary" @click="openCreateModal">
          <el-icon><Plus /></el-icon>
          入退寮登録
        </el-button>
      </div>
    </div>

    <!-- 件数・凡例 -->
    <div class="info-bar">
      <span class="count-label">該当する入居者：{{ filteredResidentCount }}件</span>
      <div class="legend">
        <span class="legend-item"><span class="legend-box yellow"></span>在籍中</span>
        <span class="legend-item"><span class="legend-box red"></span>重複エラー</span>
        <span class="legend-item"><span class="star-icon">★</span>責任者</span>
        <span class="legend-item"><el-icon color="#f59e0b"><Warning /></el-icon>退寮間近</span>
      </div>
    </div>

    <!-- カレンダーテーブル -->
    <div class="calendar-wrapper" v-loading="loading">
      <div class="table-scroll-container">
        <table class="calendar-table" v-if="displayGroups.length > 0" :style="colVars">
          <thead>
            <tr>
              <th class="col-fixed col-dorm">
                寮名
                <div class="resize-handle" @mousedown.prevent="startColResize($event, 'dorm')"></div>
              </th>
              <th class="col-fixed col-room">
                部屋
                <div class="resize-handle" @mousedown.prevent="startColResize($event, 'room')"></div>
              </th>
              <th class="col-fixed col-empno">
                社員番号
                <div class="resize-handle" @mousedown.prevent="startColResize($event, 'empno')"></div>
              </th>
              <th class="col-fixed col-name">
                氏名
                <div class="resize-handle" @mousedown.prevent="startColResize($event, 'name')"></div>
              </th>
              <th class="col-fixed col-chief">★</th>
              <th class="col-fixed col-dept">
                所属
                <div class="resize-handle" @mousedown.prevent="startColResize($event, 'dept')"></div>
              </th>
              <th
                v-for="day in daysInMonth"
                :key="day"
                class="col-day"
                :class="{ 'col-day-weekend': isWeekend(day) }"
              >
                {{ day }}
              </th>
            </tr>
          </thead>
          <tbody>
            <template v-for="group in displayGroups" :key="group.dormId">
              <!-- 寮グループ行 -->
              <tr class="dorm-group-row">
                <td :colspan="6 + daysInMonth.length" class="dorm-group-cell">
                  <span class="dorm-group-name">{{ group.dormName }}</span>
                  <span class="dorm-region-badge">{{ group.region }}</span>
                  <router-link
                    :to="`/dormitories/${group.dormId}/costs`"
                    class="cost-link"
                  >
                    費用管理
                  </router-link>
                </td>
              </tr>

              <!-- 入居者行 / 空室行 -->
              <tr
                v-for="resident in group.residents"
                :key="(resident.id ?? 'v') + '-' + resident.room_id"
                :class="resident.name ? 'resident-row' : 'vacant-row'"
                @click="resident.name ? openEditModal(resident) : openCreateModal(resident)"
              >
                <td class="col-fixed col-dorm">{{ resident.dorm_name }}</td>
                <td class="col-fixed col-room">{{ resident.room_name }}</td>
                <td class="col-fixed col-empno">{{ resident.employee_no }}</td>
                <td class="col-fixed col-name">
                  <template v-if="resident.name">
                    <div class="name-cell">
                      <el-icon
                        v-if="isWarningSoon(resident)"
                        color="#f59e0b"
                        class="warning-icon"
                        :title="`退寮予定日：${formatDate(resident.move_out_date)}`"
                      >
                        <Warning />
                      </el-icon>
                      {{ resident.name }}
                    </div>
                  </template>
                  <span v-else class="vacant-badge">空室</span>
                </td>
                <td class="col-fixed col-chief">
                  <span v-if="resident.is_responsible" class="star-mark">★</span>
                </td>
                <td class="col-fixed col-dept">{{ resident.department }}</td>

                <!-- 日別セル（空室は常に空） -->
                <td
                  v-for="day in daysInMonth"
                  :key="day"
                  :class="resident.name ? getDayCellClass(resident, day) : ''"
                  :title="resident.name ? getDayCellTooltip(resident, day) : ''"
                  class="day-cell"
                >
                </td>
              </tr>
            </template>
          </tbody>
        </table>

        <el-empty
          v-else-if="!loading"
          description="表示できる入居者がいません"
          :image-size="80"
        />
      </div>
    </div>

    <!-- 入退寮登録・編集モーダル -->
    <ResidentModal
      v-if="modalVisible"
      v-model:visible="modalVisible"
      :resident="editingResident"
      :year="currentYear"
      :month="currentMonth"
      @saved="fetchCalendar"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { ArrowLeft, ArrowRight, Sort, Refresh } from '@element-plus/icons-vue'
import { getCalendar } from '@/api/calendar.js'
import { getWarningSettings } from '@/api/settings.js'
import ResidentModal from './ResidentModal.vue'

// 日付状態
const today = new Date()
const currentYear  = ref(today.getFullYear())
const currentMonth = ref(today.getMonth() + 1)

// フィルタ・ソート状態
const selectedRegion = ref('')
const selectedDorm   = ref('')
const searchName     = ref('')
const sortByDorm     = ref(false)

// ローディング・データ
const loading         = ref(false)
const calendarData    = ref([])
const warningDays     = ref(14)
const showMonthPicker = ref(false)
const pickerDate      = ref(null)
const monthPickerRef  = ref(null)

// モーダル状態
const modalVisible    = ref(false)
const editingResident = ref(null)

// ─── 固定列幅（ドラッグリサイズ対応） ───────────────────────
const colWidths = reactive({ dorm: 100, room: 70, empno: 80, name: 90, chief: 32, dept: 80 })

// テーブルにインライン CSS 変数として注入
const colVars = computed(() => ({
  '--col-dorm-w':  colWidths.dorm  + 'px',
  '--col-room-w':  colWidths.room  + 'px',
  '--col-empno-w': colWidths.empno + 'px',
  '--col-name-w':  colWidths.name  + 'px',
  '--col-chief-w': colWidths.chief + 'px',
  '--col-dept-w':  colWidths.dept  + 'px',
}))

let _resizingCol = null

function startColResize(e, col) {
  _resizingCol = { col, startX: e.clientX, startW: colWidths[col] }
  document.addEventListener('mousemove', _onColResize)
  document.addEventListener('mouseup',   _stopColResize)
}

function _onColResize(e) {
  if (!_resizingCol) return
  const newW = Math.max(40, _resizingCol.startW + (e.clientX - _resizingCol.startX))
  colWidths[_resizingCol.col] = newW
}

function _stopColResize() {
  _resizingCol = null
  document.removeEventListener('mousemove', _onColResize)
  document.removeEventListener('mouseup',   _stopColResize)
}

// 対象月の日数配列（1〜月末日）
const daysInMonth = computed(() => {
  const lastDay = new Date(currentYear.value, currentMonth.value, 0).getDate()
  return Array.from({ length: lastDay }, (_, i) => i + 1)
})

// 週末判定
function isWeekend(day) {
  const d = new Date(currentYear.value, currentMonth.value - 1, day)
  const dow = d.getDay()
  return dow === 0 || dow === 6
}

// ─── オートコンプリート候補 ───────────────────────────────
// ロード済み calendarData から重複なし・五十音順に抽出
const regionOptions = computed(() => {
  const vals = new Set(calendarData.value.map(r => r.region).filter(Boolean))
  return [...vals].sort((a, b) => a.localeCompare(b, 'ja'))
})

const dormNameOptions = computed(() => {
  const names = new Set(calendarData.value.map(r => r.dorm_name).filter(Boolean))
  return [...names].sort((a, b) => a.localeCompare(b, 'ja'))
})

const residentNameOptions = computed(() => {
  const names = new Set(calendarData.value.map(r => r.name).filter(Boolean))
  return [...names].sort((a, b) => a.localeCompare(b, 'ja'))
})

// el-autocomplete の fetch-suggestions コールバック
function queryRegions(query, cb) {
  const q = query.trim()
  const results = regionOptions.value
    .filter(v => !q || v.includes(q))
    .map(v => ({ value: v }))
  cb(results)
}

function queryDormNames(query, cb) {
  const q = query.trim()
  const results = dormNameOptions.value
    .filter(name => !q || name.includes(q))
    .map(name => ({ value: name }))
  cb(results)
}

function queryResidentNames(query, cb) {
  const q = query.trim()
  const results = residentNameOptions.value
    .filter(name => !q || name.includes(q))
    .map(name => ({ value: name }))
  cb(results)
}

// ─── 地域・寮名・氏名でクライアント側フィルタ ───────────────
const filteredData = computed(() => {
  let data = calendarData.value
  const region = selectedRegion.value.trim()
  const dorm   = selectedDorm.value.trim()
  const name   = searchName.value.trim()
  if (region) data = data.filter(r => r.region && r.region.includes(region))
  if (dorm)   data = data.filter(r => r.dorm_name && r.dorm_name.includes(dorm))
  if (name)   data = data.filter(r => r.name && r.name.includes(name))
  return data
})

// 寮ごとにグループ化して表示用データ生成
const displayGroups = computed(() => {
  const groups = {}
  filteredData.value.forEach(r => {
    const key = r.dorm_id ?? r.dormId
    if (!groups[key]) {
      groups[key] = {
        dormId:   r.dorm_id ?? r.dormId,
        dormName: r.dorm_name ?? r.dormName,
        region:   r.region,
        residents: []
      }
    }
    groups[key].residents.push(r)
  })

  let arr = Object.values(groups)
  if (sortByDorm.value) {
    arr = arr.sort((a, b) => a.dormName.localeCompare(b.dormName, 'ja'))
  }
  return arr
})

const filteredResidentCount = computed(() =>
  displayGroups.value.reduce((sum, g) =>
    sum + g.residents.filter(r => r.name).length, 0)
)

// 在籍判定
function isResident(resident, day) {
  const target = new Date(currentYear.value, currentMonth.value - 1, day)
  const moveIn = resident.move_in_date ? new Date(resident.move_in_date) : null
  const moveOut = resident.move_out_date
    ? (resident.move_out_date === '9999-12-31'
        ? null
        : new Date(resident.move_out_date))
    : null

  if (!moveIn) return false
  // 日付比較（時刻を無視）
  const inDate  = new Date(moveIn.getFullYear(),  moveIn.getMonth(),  moveIn.getDate())
  const outDate = moveOut
    ? new Date(moveOut.getFullYear(), moveOut.getMonth(), moveOut.getDate())
    : null
  const tgt = new Date(target.getFullYear(), target.getMonth(), target.getDate())

  if (tgt < inDate) return false
  if (outDate && tgt > outDate) return false
  return true
}

// 重複エラー判定（同一部屋・同一日に複数在籍）
const duplicateCells = computed(() => {
  const map = {}
  filteredData.value.forEach(r => {
    daysInMonth.value.forEach(day => {
      if (isResident(r, day)) {
        const key = `${r.room_id}-${day}`
        if (!map[key]) map[key] = []
        map[key].push(r.name)
      }
    })
  })
  // 2件以上は重複
  const result = {}
  Object.entries(map).forEach(([key, names]) => {
    if (names.length >= 2) result[key] = names
  })
  return result
})

function isDuplicate(resident, day) {
  const key = `${resident.room_id}-${day}`
  return !!duplicateCells.value[key]
}

// セルのCSSクラス
function getDayCellClass(resident, day) {
  if (isDuplicate(resident, day)) return 'cell-duplicate'
  if (isResident(resident, day))  return 'cell-resident'
  return ''
}

function getDayCellTooltip(resident, day) {
  if (isDuplicate(resident, day)) {
    const key = `${resident.room_id}-${day}`
    const names = duplicateCells.value[key]
    return `重複エラー：${names.join('、')}`
  }
  if (isResident(resident, day)) {
    return `在籍中（${resident.name}）`
  }
  return ''
}

// 退寮警告判定
function isWarningSoon(resident) {
  if (!resident.move_out_date || resident.move_out_date === '9999-12-31') return false
  const moveOut = new Date(resident.move_out_date)
  const now = new Date()
  const diffDays = Math.floor((moveOut - now) / (1000 * 60 * 60 * 24))
  return diffDays >= 0 && diffDays <= warningDays.value
}

function formatDate(dateStr) {
  if (!dateStr || dateStr === '9999-12-31') return '未定'
  return dateStr.slice(0, 10)
}

// API呼び出し
async function fetchCalendar() {
  loading.value = true
  try {
    const data = await getCalendar({
      year:  currentYear.value,
      month: currentMonth.value
    })
    calendarData.value = Array.isArray(data) ? data : (data.data || [])
  } finally {
    loading.value = false
  }
}

// 月ナビゲーション
function prevMonth() {
  if (currentMonth.value === 1) {
    currentMonth.value = 12
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
  fetchCalendar()
}

function nextMonth() {
  if (currentMonth.value === 12) {
    currentMonth.value = 1
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
  fetchCalendar()
}

function onMonthPicked(val) {
  if (val) {
    const d = new Date(val)
    currentYear.value  = d.getFullYear()
    currentMonth.value = d.getMonth() + 1
    fetchCalendar()
  }
  showMonthPicker.value = false
}

// モーダル
function openCreateModal(vacantRow = null) {
  // 空室行クリック時は寮・部屋のみ事前セットして渡す（idなし → 新規登録扱い）
  editingResident.value = vacantRow
    ? { dorm_id: vacantRow.dorm_id, room_id: vacantRow.room_id,
        dorm_name: vacantRow.dorm_name, room_name: vacantRow.room_name }
    : null
  modalVisible.value = true
}

function openEditModal(resident) {
  editingResident.value = { ...resident }
  modalVisible.value = true
}

// フィルタリセット
function resetFilters() {
  selectedRegion.value = ''
  selectedDorm.value   = ''
  searchName.value     = ''
  sortByDorm.value     = false
}

// ピッカー表示時にフォーカス
watch(showMonthPicker, async (val) => {
  if (val) {
    await nextTick()
    monthPickerRef.value?.focus()
  }
})

onUnmounted(() => {
  document.removeEventListener('mousemove', _onColResize)
  document.removeEventListener('mouseup',   _stopColResize)
})

onMounted(async () => {
  try {
    const settings = await getWarningSettings()
    warningDays.value = settings?.data?.warning_days ?? 14
  } catch {
    warningDays.value = 14
  }
  fetchCalendar()
})
</script>

<style scoped>
.calendar-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
}

/* 操作バー */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #ffffff;
  padding: 12px 16px;
  border-radius: 6px;
  border: 1px solid #e4e7ed;
  gap: 12px;
  flex-wrap: wrap;
  position: relative;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.reset-btn {
  color: #909399;
  font-size: 13px;
}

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
}

.month-label:hover {
  background-color: #f0f4f8;
}

/* 件数・凡例 */
.info-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 4px;
}

.count-label {
  font-size: 13px;
  color: #606266;
}

.legend {
  display: flex;
  align-items: center;
  gap: 16px;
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
.legend-box.red    { background-color: #fee2e2; border: 1px solid #fca5a5; }

.star-icon {
  color: #f59e0b;
  font-size: 13px;
}

/* カレンダーテーブル */
.calendar-wrapper {
  flex: 1;
  background: #ffffff;
  border-radius: 6px;
  border: 1px solid #e4e7ed;
  overflow: hidden;
  min-height: 0;
}

.table-scroll-container {
  overflow: auto;
  height: 100%;
}

.calendar-table {
  border-collapse: collapse;
  width: max-content;
  min-width: 100%;
  font-size: 12px;
}

.calendar-table thead tr {
  background: #f5f7fa;
  position: sticky;
  top: 0;
  z-index: 10;
}

.calendar-table th,
.calendar-table td {
  border: 1px solid #e4e7ed;
  white-space: nowrap;
  text-align: center;
  padding: 4px 6px;
}

/* 固定列 */
.col-fixed {
  position: sticky;
  left: 0;
  background: #f5f7fa;
  z-index: 5;
}

/* リサイズハンドル */
.calendar-table thead th.col-fixed {
  position: sticky;
}

.resize-handle {
  position: absolute;
  top: 0;
  right: -2px;
  width: 5px;
  height: 100%;
  cursor: col-resize;
  background: transparent;
  z-index: 2;
  user-select: none;
}

.resize-handle:hover,
.resize-handle:active {
  background: rgba(64, 158, 255, 0.35);
}

.resident-row .col-fixed {
  background: #ffffff;
}

/* 固定列幅：CSS変数で管理し JavaScript でリサイズ可能 */
.col-dorm {
  width: var(--col-dorm-w, 100px);
  min-width: var(--col-dorm-w, 100px);
  left: 0;
  z-index: 6;
}
.col-room {
  width: var(--col-room-w, 70px);
  min-width: var(--col-room-w, 70px);
  left: var(--col-dorm-w, 100px);
  z-index: 6;
}
.col-empno {
  width: var(--col-empno-w, 80px);
  min-width: var(--col-empno-w, 80px);
  left: calc(var(--col-dorm-w, 100px) + var(--col-room-w, 70px));
  z-index: 6;
}
.col-name {
  width: var(--col-name-w, 90px);
  min-width: var(--col-name-w, 90px);
  left: calc(var(--col-dorm-w, 100px) + var(--col-room-w, 70px) + var(--col-empno-w, 80px));
  z-index: 6;
}
.col-chief {
  width: var(--col-chief-w, 32px);
  min-width: var(--col-chief-w, 32px);
  left: calc(var(--col-dorm-w, 100px) + var(--col-room-w, 70px) + var(--col-empno-w, 80px) + var(--col-name-w, 90px));
  z-index: 6;
}
.col-dept {
  width: var(--col-dept-w, 80px);
  min-width: var(--col-dept-w, 80px);
  left: calc(var(--col-dorm-w, 100px) + var(--col-room-w, 70px) + var(--col-empno-w, 80px) + var(--col-name-w, 90px) + var(--col-chief-w, 32px));
  z-index: 6;
}

/* 日付列 */
.col-day {
  min-width: 26px;
  width: 26px;
  max-width: 26px;
  color: #606266;
  font-size: 11px;
}

.col-day-weekend {
  background-color: #fdf0f0;
  color: #f56c6c;
}

/* 在籍・重複セル */
.day-cell {
  cursor: default;
}

.cell-resident {
  background-color: #fef9c3 !important;
}

.cell-duplicate {
  background-color: #fee2e2 !important;
  cursor: help;
}

/* 寮グループ行 */
.dorm-group-row {
  background: #f0f4f8 !important;
}

.dorm-group-cell {
  text-align: left !important;
  padding: 5px 12px !important;
  font-weight: 600;
  position: sticky;
  left: 0;
  background: #f0f4f8;
  z-index: 4;
  display: flex;
  align-items: center;
  gap: 8px;
}

.dorm-group-name {
  font-size: 13px;
  color: #2c3e50;
}

.dorm-region-badge {
  font-size: 11px;
  background: #e4e7ed;
  color: #606266;
  padding: 2px 8px;
  border-radius: 10px;
}

.cost-link {
  font-size: 13px;
  font-weight: 500;
  color: #ffffff;
  text-decoration: none;
  padding: 5px 16px;
  border: 1px solid #409eff;
  border-radius: 4px;
  background: #409eff;
  transition: background-color 0.15s, border-color 0.15s;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  line-height: 1;
  cursor: pointer;
}

.cost-link:hover {
  background: #337ecc;
  border-color: #337ecc;
}

/* 入居者行 */
.resident-row {
  cursor: pointer;
  transition: background-color 0.1s;
}

.resident-row:hover td {
  background-color: #f5f7fa !important;
}

/* 空室行 */
.vacant-row {
  cursor: pointer;
  background-color: #fafafa;
}

.vacant-row td {
  color: #c0c4cc;
}

.vacant-row:hover td {
  background-color: #f0f4ff !important;
}

.vacant-badge {
  font-size: 11px;
  color: #909399;
  background: #f4f4f5;
  border: 1px solid #e9e9eb;
  border-radius: 3px;
  padding: 1px 5px;
}

.name-cell {
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: flex-start;
}

.warning-icon {
  flex-shrink: 0;
}

.star-mark {
  color: #f59e0b;
  font-size: 13px;
}
</style>
