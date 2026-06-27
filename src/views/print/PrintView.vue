<!-- src/views/print/PrintView.vue -->
<template>
  <div class="print-page no-print">
    <div class="page-header">
      <h2 class="page-title">印刷プレビュー</h2>
    </div>

    <!-- 出力条件 -->
    <el-card class="section-card no-print">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="140px"
        label-position="right"
        size="default"
      >
        <!-- 対象月 -->
        <el-form-item label="対象月" prop="target_month">
          <el-date-picker
            v-model="form.target_month"
            type="month"
            placeholder="対象月を選択"
            format="YYYY年MM月"
            value-format="YYYY-MM"
            style="width: 200px"
          />
        </el-form-item>

        <!-- 対象寮（複数選択） -->
        <el-form-item label="対象寮" prop="dorm_ids">
          <el-select
            v-model="form.dorm_ids"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            placeholder="印刷する寮を選択（複数可）"
            style="width: 400px"
            :loading="dormLoading"
          >
            <el-option
              v-for="d in dormitories"
              :key="d.id"
              :label="`${d.name}（${d.region}）`"
              :value="d.id"
            />
          </el-select>
          <el-button
            text
            style="margin-left: 8px"
            @click="selectAllDorms"
          >
            すべて選択
          </el-button>
          <el-button text @click="form.dorm_ids = []">
            クリア
          </el-button>
        </el-form-item>

        <!-- 用紙サイズ -->
        <el-form-item label="用紙サイズ">
          <el-radio-group v-model="form.paper_size">
            <el-radio value="A4">A4（横）</el-radio>
            <el-radio value="A3">A3（横）</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- ボタン -->
        <el-form-item>
          <el-button
            type="default"
            size="large"
            :loading="previewLoading"
            @click="generatePreview"
          >
            <el-icon><View /></el-icon>
            プレビュー生成
          </el-button>
          <el-button
            type="primary"
            size="large"
            :disabled="!previewData"
            @click="handlePrint"
          >
            <el-icon><Printer /></el-icon>
            印刷する
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- プレビューエリア -->
    <div v-if="previewData" class="preview-area no-print">
      <div
        v-for="group in previewData"
        :key="group.dorm_id"
        :class="`print-sheet paper-${form.paper_size}`"
      >
        <div class="print-header">
          <h1 class="print-dorm-name">{{ group.dorm_name }}</h1>
          <span class="print-month">{{ formatMonth(form.target_month) }}　寮割表</span>
        </div>

        <table class="print-table">
          <thead>
            <tr>
              <th class="pt-name">氏名</th>
              <th class="pt-chief">★</th>
              <th class="pt-dept">所属</th>
              <th class="pt-room">部屋</th>
              <th
                v-for="day in group.days"
                :key="day"
                class="pt-day"
              >
                {{ day }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="resident in group.residents" :key="resident.id">
              <td class="pt-name">{{ resident.name }}</td>
              <td class="pt-chief">{{ resident.is_responsible ? '★' : '' }}</td>
              <td class="pt-dept">{{ resident.department }}</td>
              <td class="pt-room">{{ resident.room_name }}</td>
              <td
                v-for="day in group.days"
                :key="day"
                :class="{ 'pt-cell-filled': isResidentDay(resident, day, group.year, group.month) }"
                class="pt-day-cell"
              >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <el-empty
      v-else-if="!previewLoading"
      description="条件を設定して「プレビュー生成」をクリックしてください"
      :image-size="80"
      class="no-print"
    />
  </div>

  <!-- 印刷専用エリア（print-only） -->
  <div class="print-only" style="display: none;" id="printArea">
    <div
      v-if="previewData"
      v-for="group in previewData"
      :key="`print-${group.dorm_id}`"
      :class="`print-sheet paper-${form.paper_size}`"
    >
      <div class="print-header">
        <h1 class="print-dorm-name">{{ group.dorm_name }}</h1>
        <span class="print-month">{{ formatMonth(form.target_month) }}　寮割表</span>
      </div>

      <table class="print-table">
        <thead>
          <tr>
            <th class="pt-name">氏名</th>
            <th class="pt-chief">★</th>
            <th class="pt-dept">所属</th>
            <th class="pt-room">部屋</th>
            <th v-for="day in group.days" :key="day" class="pt-day">{{ day }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="resident in group.residents" :key="resident.id">
            <td class="pt-name">{{ resident.name }}</td>
            <td class="pt-chief">{{ resident.is_responsible ? '★' : '' }}</td>
            <td class="pt-dept">{{ resident.department }}</td>
            <td class="pt-room">{{ resident.room_name }}</td>
            <td
              v-for="day in group.days"
              :key="day"
              :class="{ 'pt-cell-filled': isResidentDay(resident, day, group.year, group.month) }"
              class="pt-day-cell"
            ></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getDormitories } from '@/api/dormitories.js'
import { getCalendar } from '@/api/calendar.js'

const formRef      = ref(null)
const dormLoading  = ref(false)
const previewLoading = ref(false)
const dormitories  = ref([])
const previewData  = ref(null)

const today = new Date()
const form = reactive({
  target_month: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`,
  dorm_ids:     [],
  paper_size:   'A4'
})

const rules = {
  target_month: [
    { required: true, message: '対象月を選択してください', trigger: 'change' }
  ],
  dorm_ids: [
    { required: true, type: 'array', min: 1, message: '寮を1つ以上選択してください', trigger: 'change' }
  ]
}

function selectAllDorms() {
  form.dorm_ids = dormitories.value.map(d => d.id)
}

function formatMonth(ym) {
  if (!ym) return ''
  const [y, m] = ym.split('-')
  return `${y}年${parseInt(m)}月`
}

function isResidentDay(resident, day, year, month) {
  const target = new Date(year, month - 1, day)
  const moveIn = resident.move_in_date ? new Date(resident.move_in_date) : null
  const moveOutStr = resident.move_out_date
  const moveOut = moveOutStr && moveOutStr !== '9999-12-31'
    ? new Date(moveOutStr)
    : null

  if (!moveIn) return false
  const inDate  = new Date(moveIn.getFullYear(),  moveIn.getMonth(),  moveIn.getDate())
  const outDate = moveOut ? new Date(moveOut.getFullYear(), moveOut.getMonth(), moveOut.getDate()) : null
  const tgt     = new Date(target.getFullYear(), target.getMonth(), target.getDate())

  if (tgt < inDate) return false
  if (outDate && tgt > outDate) return false
  return true
}

async function generatePreview() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  previewLoading.value = true
  previewData.value    = null

  try {
    const [y, m] = form.target_month.split('-').map(Number)
    const lastDay = new Date(y, m, 0).getDate()
    const days = Array.from({ length: lastDay }, (_, i) => i + 1)

    // 対象寮のカレンダーデータを取得
    const data = await getCalendar({ year: y, month: m })
    const residents = Array.isArray(data) ? data : (data.data || [])

    // 選択した寮でフィルタしてグループ化
    const groups = {}
    residents
      .filter(r => form.dorm_ids.includes(r.dorm_id))
      .forEach(r => {
        if (!groups[r.dorm_id]) {
          groups[r.dorm_id] = {
            dorm_id:   r.dorm_id,
            dorm_name: r.dorm_name,
            year:      y,
            month:     m,
            days,
            residents: []
          }
        }
        groups[r.dorm_id].residents.push(r)
      })

    previewData.value = Object.values(groups)

    if (previewData.value.length === 0) {
      ElMessage.warning('選択した寮に対象月の入居者がいません')
    }
  } catch {
    // エラーはインターセプターで処理済み
  } finally {
    previewLoading.value = false
  }
}

function handlePrint() {
  window.print()
}

onMounted(async () => {
  dormLoading.value = true
  try {
    const data = await getDormitories()
    dormitories.value = Array.isArray(data) ? data : (data.data || [])
  } finally {
    dormLoading.value = false
  }
})
</script>

<style scoped>
.print-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header {
  display: flex;
  align-items: center;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.section-card {
  border-radius: 6px;
}

/* プレビューエリア */
.preview-area {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.print-sheet {
  background: #ffffff;
  border: 1px solid #d0d7de;
  border-radius: 4px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  overflow-x: auto;
}

.paper-A4 {
  width: 297mm;
  min-height: 210mm;
}

.paper-A3 {
  width: 420mm;
  min-height: 297mm;
}

.print-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 2px solid #303133;
}

.print-dorm-name {
  font-size: 18px;
  font-weight: 700;
  color: #303133;
}

.print-month {
  font-size: 14px;
  color: #606266;
}

/* 印刷テーブル */
.print-table {
  border-collapse: collapse;
  width: max-content;
  min-width: 100%;
  font-size: 11px;
}

.print-table th,
.print-table td {
  border: 1px solid #c0c4cc;
  padding: 3px 4px;
  text-align: center;
  white-space: nowrap;
}

.print-table thead th {
  background: #f5f7fa;
  font-weight: 600;
}

.pt-name  { min-width: 80px; text-align: left !important; }
.pt-chief { width: 24px; }
.pt-dept  { min-width: 70px; }
.pt-room  { min-width: 60px; }
.pt-day   { width: 20px; font-size: 10px; }

.pt-day-cell {
  width: 20px;
}

.pt-cell-filled {
  background-color: #fef9c3 !important;
}

/* 印刷メディアクエリ */
@media print {
  .no-print {
    display: none !important;
  }

  .print-sheet {
    page-break-after: always;
    border: none;
    box-shadow: none;
    padding: 8mm;
    width: 100%;
  }

  .paper-A4 {
    width: 297mm;
  }

  .paper-A3 {
    width: 420mm;
  }

  @page {
    margin: 8mm;
  }
}
</style>
