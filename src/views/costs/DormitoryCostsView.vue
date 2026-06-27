<!-- src/views/costs/DormitoryCostsView.vue -->
<template>
  <div class="costs-page">
    <!-- ヘッダー -->
    <div class="page-header">
      <h2 class="page-title">寮基本費用管理</h2>
      <el-button @click="$router.push('/calendar')" text>
        <el-icon><ArrowLeft /></el-icon>
        カレンダーに戻る
      </el-button>
    </div>

    <!-- 寮選択 -->
    <el-card class="section-card">
      <div class="dorm-select-row">
        <label class="select-label">対象寮</label>
        <el-select
          v-model="selectedDormId"
          placeholder="寮を選択"
          style="width: 280px"
          filterable
          @change="onDormChange"
        >
          <el-option
            v-for="d in dormitories"
            :key="d.id"
            :label="`${d.name}（${d.region}）`"
            :value="d.id"
          />
        </el-select>
        <span v-if="selectedDorm" class="dorm-info">
          {{ selectedDorm.name }}　{{ selectedDorm.region }}
        </span>
      </div>
    </el-card>

    <template v-if="selectedDormId">
      <!-- 費用項目一覧 -->
      <el-card class="section-card">
        <div class="card-header-row">
          <h3 class="section-title">費用項目一覧</h3>
          <el-button type="primary" @click="openCreateCostModal">
            <el-icon><Plus /></el-icon>
            費用項目を追加
          </el-button>
        </div>

        <el-table
          :data="costs"
          v-loading="costsLoading"
          stripe
          border
          row-class-name="clickable-row"
          @row-click="openEditCostModal"
          empty-text="費用項目がありません"
        >
          <el-table-column prop="cost_type"   label="費用区分"   min-width="120" />
          <el-table-column prop="amount"      label="金額（円）" min-width="110" align="right">
            <template #default="{ row }">
              {{ row.amount.toLocaleString() }} 円
            </template>
          </el-table-column>
          <el-table-column prop="start_month" label="適用開始月" min-width="110" align="center" />
          <el-table-column prop="end_month"   label="適用終了月" min-width="110" align="center">
            <template #default="{ row }">
              {{ row.end_month || '継続中' }}
            </template>
          </el-table-column>
          <el-table-column prop="updated_at"  label="最終更新日時" min-width="150" align="center">
            <template #default="{ row }">
              {{ formatDatetime(row.updated_at) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80" align="center">
            <template #default="{ row }">
              <el-button size="small" text type="primary" @click.stop="openEditCostModal(row)">
                編集
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <!-- 差額サマリー -->
      <el-card class="section-card">
        <div class="card-header-row">
          <h3 class="section-title">差額サマリー</h3>
          <div class="summary-filter">
            <el-date-picker
              v-model="summaryRange"
              type="monthrange"
              range-separator="〜"
              start-placeholder="開始月"
              end-placeholder="終了月"
              format="YYYY年MM月"
              value-format="YYYY-MM"
              style="width: 260px"
            />
            <el-button
              type="primary"
              :disabled="!summaryRange || summaryRange.length < 2"
              :loading="summaryLoading"
              @click="fetchSummary"
            >
              集計
            </el-button>
          </div>
        </div>

        <div v-if="summary" class="summary-cards">
          <div class="summary-card">
            <div class="summary-card-label">原価合計</div>
            <div class="summary-card-value">{{ summary.total_cost.toLocaleString() }} 円</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-label">徴収額合計</div>
            <div class="summary-card-value">{{ summary.total_collected.toLocaleString() }} 円</div>
          </div>
          <div class="summary-card" :class="summary.diff >= 0 ? 'income' : 'loss'">
            <div class="summary-card-label">差額</div>
            <div class="summary-card-value">
              {{ summary.diff >= 0 ? '+' : '' }}{{ summary.diff.toLocaleString() }} 円
            </div>
            <div class="summary-card-sub">
              {{ summary.diff >= 0 ? '雑収入' : '雑損失' }}
            </div>
          </div>
        </div>
        <el-empty v-else description="期間を選択して集計してください" :image-size="60" />
      </el-card>

      <!-- 変更履歴 -->
      <el-card class="section-card">
        <div class="card-header-row">
          <h3 class="section-title">変更履歴</h3>
          <el-select
            v-model="historyFilter"
            placeholder="費用区分で絞り込み"
            clearable
            style="width: 160px"
            @change="fetchHistory"
          >
            <el-option v-for="t in costTypes" :key="t" :label="t" :value="t" />
          </el-select>
        </div>

        <el-table
          :data="history"
          v-loading="historyLoading"
          stripe
          border
          empty-text="変更履歴がありません"
        >
          <el-table-column prop="updated_at"  label="更新日時"   min-width="150" align="center">
            <template #default="{ row }">{{ formatDatetime(row.updated_at) }}</template>
          </el-table-column>
          <el-table-column prop="updated_by"  label="更新者"     min-width="100" />
          <el-table-column prop="cost_type"   label="費用区分"   min-width="110" />
          <el-table-column prop="before_data" label="変更前"     min-width="180">
            <template #default="{ row }">
              <span class="history-data before">{{ formatHistoryData(row.before_data) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="after_data"  label="変更後"     min-width="180">
            <template #default="{ row }">
              <span class="history-data after">{{ formatHistoryData(row.after_data) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>

    <!-- 費用項目登録・編集モーダル -->
    <CostModal
      v-if="costModalVisible"
      v-model:visible="costModalVisible"
      :dorm-id="selectedDormId"
      :cost="editingCost"
      @saved="onCostSaved"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import { getDormitories } from '@/api/dormitories.js'
import { getCosts, getCostHistory, getCostSummary } from '@/api/costs.js'
import CostModal from './CostModal.vue'

const route = useRoute()

const dormitories    = ref([])
const selectedDormId = ref(null)
const costs          = ref([])
const history        = ref([])
const summary        = ref(null)
const summaryRange   = ref(null)
const historyFilter  = ref('')

const costsLoading   = ref(false)
const historyLoading = ref(false)
const summaryLoading = ref(false)

const costModalVisible = ref(false)
const editingCost      = ref(null)

const costTypes = ['家賃', '水道光熱費', '通信費', '雑費', 'その他']

const selectedDorm = computed(() =>
  dormitories.value.find(d => d.id === selectedDormId.value)
)

async function onDormChange(dormId) {
  costs.value   = []
  history.value = []
  summary.value = null
  if (!dormId) return
  await Promise.all([fetchCosts(), fetchHistory()])
}

async function fetchCosts() {
  if (!selectedDormId.value) return
  costsLoading.value = true
  try {
    const data = await getCosts(selectedDormId.value)
    costs.value = Array.isArray(data) ? data : (data.data || [])
  } finally {
    costsLoading.value = false
  }
}

async function fetchHistory() {
  if (!selectedDormId.value) return
  historyLoading.value = true
  try {
    const params = historyFilter.value ? { cost_type: historyFilter.value } : {}
    const data = await getCostHistory(selectedDormId.value, params)
    history.value = Array.isArray(data) ? data : (data.data || [])
  } finally {
    historyLoading.value = false
  }
}

async function fetchSummary() {
  if (!selectedDormId.value || !summaryRange.value?.length) return
  summaryLoading.value = true
  try {
    const data = await getCostSummary(selectedDormId.value, {
      start_month: summaryRange.value[0],
      end_month:   summaryRange.value[1]
    })
    summary.value = data
  } finally {
    summaryLoading.value = false
  }
}

function openCreateCostModal() {
  editingCost.value  = null
  costModalVisible.value = true
}

function openEditCostModal(row) {
  editingCost.value  = { ...row }
  costModalVisible.value = true
}

function onCostSaved() {
  fetchCosts()
  fetchHistory()
}

function formatDatetime(str) {
  if (!str) return ''
  return str.replace('T', ' ').slice(0, 16)
}

function formatHistoryData(data) {
  if (!data) return ''
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return data }
  }
  if (typeof data === 'object') {
    return Object.entries(data)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' / ')
  }
  return String(data)
}

onMounted(async () => {
  try {
    const data = await getDormitories()
    dormitories.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    dormitories.value = []
  }

  // URLパラメータから寮IDを設定
  const paramId = parseInt(route.params.id)
  if (paramId && !isNaN(paramId)) {
    selectedDormId.value = paramId
    onDormChange(paramId)
  }
})

watch(() => route.params.id, (newId) => {
  const id = parseInt(newId)
  if (id && !isNaN(id)) {
    selectedDormId.value = id
    onDormChange(id)
  }
})
</script>

<style scoped>
.costs-page {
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
}

.section-card {
  border-radius: 6px;
}

.dorm-select-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.select-label {
  font-weight: 500;
  color: #606266;
  white-space: nowrap;
}

.dorm-info {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.card-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.summary-filter {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* サマリーカード */
.summary-cards {
  display: flex;
  gap: 16px;
}

.summary-card {
  flex: 1;
  background: #f5f7fa;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  border: 1px solid #e4e7ed;
}

.summary-card.income {
  background: #f0fdf4;
  border-color: #86efac;
}

.summary-card.loss {
  background: #fff7ed;
  border-color: #fca5a5;
}

.summary-card-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 8px;
}

.summary-card-value {
  font-size: 22px;
  font-weight: 700;
  color: #303133;
}

.summary-card.income .summary-card-value { color: #16a34a; }
.summary-card.loss   .summary-card-value { color: #dc2626; }

.summary-card-sub {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

/* 履歴データ */
.history-data {
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
}

.history-data.before {
  background: #fff1f0;
  color: #cf1322;
}

.history-data.after {
  background: #f6ffed;
  color: #389e0d;
}

:deep(.clickable-row) {
  cursor: pointer;
}
</style>
