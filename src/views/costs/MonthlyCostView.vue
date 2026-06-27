<!-- src/views/costs/MonthlyCostView.vue -->
<template>
  <div class="monthly-cost-page">

    <!-- ページヘッダー -->
    <div class="page-header">
      <h2 class="page-title">寮費計算</h2>
    </div>

    <!-- 説明バナー -->
    <el-alert
      title="寮費 = 利用日数 × 単価（日割り）"
      type="info"
      :closable="false"
      show-icon
      class="info-alert"
    />

    <!-- 検索・操作 -->
    <el-card class="filter-card">
      <div class="filter-row">
        <el-date-picker
          v-model="filters.target_month"
          type="month"
          placeholder="対象月を選択"
          format="YYYY-MM"
          value-format="YYYY-MM"
          style="width: 160px"
          :clearable="false"
        />

        <el-input
          v-model="filters.name"
          placeholder="氏名で検索"
          clearable
          style="width: 200px"
          @keyup.enter="fetchCosts"
          @clear="fetchCosts"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <el-button type="primary" plain @click="fetchCosts">
          <el-icon><Search /></el-icon>
          検索
        </el-button>

        <el-button type="warning" plain :loading="recalculating" @click="handleRecalculate">
          <el-icon><Refresh /></el-icon>
          再計算
        </el-button>

        <el-button type="success" plain :loading="confirming" @click="handleConfirm">
          <el-icon><CircleCheck /></el-icon>
          確定
        </el-button>

        <el-button plain :loading="exporting" @click="handleExport">
          <el-icon><Download /></el-icon>
          CSV出力
        </el-button>
      </div>
    </el-card>

    <!-- 寮費一覧テーブル -->
    <el-card class="table-card">
      <el-table
        :data="costs"
        v-loading="loading"
        stripe
        border
        empty-text="該当する寮費計算結果がありません"
        style="width: 100%"
      >
        <el-table-column label="No." width="60" align="center">
          <template #default="{ $index }">
            {{ $index + 1 }}
          </template>
        </el-table-column>

        <el-table-column prop="dorm_name" label="寮名" min-width="140" />

        <el-table-column prop="room_number" label="部屋番号" width="100" align="center" />

        <el-table-column prop="resident_name" label="氏名" min-width="120" />

        <el-table-column label="対象月" width="100" align="center">
          <template #default="{ row }">
            {{ row.target_month ? row.target_month.slice(0, 7) : '-' }}
          </template>
        </el-table-column>

        <el-table-column prop="move_in_date" label="入寮日" width="120" align="center">
          <template #default="{ row }">
            {{ row.move_in_date || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="退寮日" width="120" align="center">
          <template #default="{ row }">
            {{ row.move_out_date === '9999-12-31' ? '未定' : (row.move_out_date || '-') }}
          </template>
        </el-table-column>

        <el-table-column label="利用日数" width="90" align="center">
          <template #default="{ row }">
            {{ row.usage_days }} 日
          </template>
        </el-table-column>

        <el-table-column label="単価" width="110" align="right">
          <template #default="{ row }">
            {{ formatYen(row.unit_price) }}
          </template>
        </el-table-column>

        <el-table-column label="寮費" width="120" align="right">
          <template #default="{ row }">
            {{ formatYen(row.cost_amount) }}
          </template>
        </el-table-column>

        <el-table-column label="確認状態" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.confirm_status === 'confirmed' ? 'success' : 'info'"
              size="small"
              disable-transitions
            >
              {{ row.confirm_status === 'confirmed' ? '確定' : '未確定' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, CircleCheck, Download } from '@element-plus/icons-vue'
import {
  getMonthlyCosts,
  recalculateMonthlyCosts,
  confirmMonthlyCosts,
  exportMonthlyCostCsv
} from '@/api/costs.js'

const costs        = ref([])
const loading      = ref(false)
const recalculating = ref(false)
const confirming   = ref(false)
const exporting    = ref(false)

const filters = reactive({
  target_month: currentMonthStr(),
  name: ''
})

function currentMonthStr() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${now.getFullYear()}-${month}`
}

function formatYen(value) {
  if (value == null) return '-'
  return `¥${Number(value).toLocaleString()}`
}

async function fetchCosts() {
  loading.value = true
  try {
    const params = { target_month: filters.target_month }
    if (filters.name) params.name = filters.name
    const data = await getMonthlyCosts(params)
    costs.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    costs.value = []
  } finally {
    loading.value = false
  }
}

async function handleRecalculate() {
  try {
    await ElMessageBox.confirm(
      `${filters.target_month} の寮費を再計算しますか？（確定済みのデータは対象外です）`,
      '再計算の確認',
      {
        confirmButtonText: '再計算する',
        cancelButtonText: 'キャンセル',
        type: 'warning'
      }
    )
  } catch {
    return
  }

  recalculating.value = true
  try {
    await recalculateMonthlyCosts(filters.target_month)
    ElMessage.success('寮費を再計算しました')
    fetchCosts()
  } finally {
    recalculating.value = false
  }
}

async function handleConfirm() {
  try {
    await ElMessageBox.confirm(
      `${filters.target_month} の未確定データを確定しますか？確定後は再計算の対象外となります。`,
      '確定の確認',
      {
        confirmButtonText: '確定する',
        cancelButtonText: 'キャンセル',
        type: 'warning'
      }
    )
  } catch {
    return
  }

  confirming.value = true
  try {
    await confirmMonthlyCosts(filters.target_month)
    ElMessage.success('寮費を確定しました')
    fetchCosts()
  } finally {
    confirming.value = false
  }
}

async function handleExport() {
  exporting.value = true
  try {
    const blob = await exportMonthlyCostCsv({ target_month: filters.target_month })
    const url = window.URL.createObjectURL(new Blob([blob]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `寮費計算_${filters.target_month}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    ElMessage.success('CSVファイルをダウンロードしました')
  } catch {
    // エラーはインターセプターで処理済み
  } finally {
    exporting.value = false
  }
}

onMounted(() => {
  fetchCosts()
})
</script>

<style scoped>
.monthly-cost-page {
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

.info-alert {
  border-radius: 6px;
}

.filter-card,
.table-card {
  border-radius: 6px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
</style>
