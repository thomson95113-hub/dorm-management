<!-- src/views/csv/ExportView.vue -->
<template>
  <div class="export-page">
    <div class="page-header">
      <h2 class="page-title">CSVエクスポート</h2>
    </div>

    <el-card class="section-card">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="140px"
        label-position="right"
        size="default"
      >
        <!-- 出力種別 -->
        <el-form-item label="出力種別" prop="export_type">
          <el-radio-group v-model="form.export_type">
            <el-radio value="fees">
              <div class="radio-content">
                <span class="radio-label">寮費 CSV</span>
                <span class="radio-desc">入居者ごとの寮費データ</span>
              </div>
            </el-radio>
            <el-radio value="history">
              <div class="radio-content">
                <span class="radio-label">履歴 CSV</span>
                <span class="radio-desc">費用項目の変更履歴データ</span>
              </div>
            </el-radio>
            <el-radio value="diff">
              <div class="radio-content">
                <span class="radio-label">差額（雑収入・雑損失）CSV</span>
                <span class="radio-desc">原価と徴収額の差額データ</span>
              </div>
            </el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 対象期間 -->
        <el-form-item label="対象期間" prop="date_range">
          <el-date-picker
            v-model="form.date_range"
            type="daterange"
            range-separator="〜"
            start-placeholder="開始日"
            end-placeholder="終了日"
            format="YYYY/MM/DD"
            value-format="YYYY-MM-DD"
            style="width: 360px"
          />
        </el-form-item>

        <!-- 対象寮・地域 -->
        <el-form-item label="対象寮・地域">
          <div class="dorm-filter-row">
            <el-select
              v-model="form.region"
              placeholder="地域で絞り込み（任意）"
              clearable
              style="width: 180px"
              @change="onRegionChange"
            >
              <el-option label="東京"   value="東京" />
              <el-option label="大阪"   value="大阪" />
              <el-option label="名古屋" value="名古屋" />
              <el-option label="その他" value="その他" />
            </el-select>

            <el-select
              v-model="form.dorm_id"
              placeholder="寮を選択（任意）"
              clearable
              filterable
              style="width: 240px"
              :loading="dormLoading"
            >
              <el-option
                v-for="d in dormitories"
                :key="d.id"
                :label="d.name"
                :value="d.id"
              />
            </el-select>
          </div>
          <div class="field-hint">絞り込みなしの場合は全寮が対象となります</div>
        </el-form-item>

        <!-- ダウンロードボタン -->
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="downloading"
            @click="handleDownload"
          >
            <el-icon><Download /></el-icon>
            CSVダウンロード
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getDormitories } from '@/api/dormitories.js'
import { exportFeesCsv, exportHistoryCsv, exportDiffCsv } from '@/api/csv.js'

const formRef     = ref(null)
const downloading = ref(false)
const dormLoading = ref(false)
const dormitories = ref([])

const form = reactive({
  export_type: 'fees',
  date_range:  null,
  region:      '',
  dorm_id:     null
})

const rules = {
  export_type: [
    { required: true, message: '出力種別を選択してください', trigger: 'change' }
  ],
  date_range: [
    { required: true, message: '対象期間を指定してください', trigger: 'change' }
  ]
}

async function onRegionChange(region) {
  form.dorm_id = null
  dormLoading.value = true
  try {
    const data = await getDormitories(region ? { region } : {})
    dormitories.value = Array.isArray(data) ? data : (data.data || [])
  } finally {
    dormLoading.value = false
  }
}

async function handleDownload() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  downloading.value = true
  try {
    const params = {
      start_date: form.date_range[0],
      end_date:   form.date_range[1]
    }
    if (form.dorm_id)  params.dorm_id = form.dorm_id
    if (form.region)   params.region  = form.region

    let blob
    let filename
    const dateStr = `${form.date_range[0]}_${form.date_range[1]}`

    if (form.export_type === 'fees') {
      blob = await exportFeesCsv(params)
      filename = `寮費データ_${dateStr}.csv`
    } else if (form.export_type === 'history') {
      blob = await exportHistoryCsv(params)
      filename = `変更履歴_${dateStr}.csv`
    } else {
      blob = await exportDiffCsv(params)
      filename = `差額データ_${dateStr}.csv`
    }

    // Blobをダウンロードリンクとしてクリック
    const url = window.URL.createObjectURL(new Blob([blob]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)

    ElMessage.success('CSVファイルをダウンロードしました')
  } catch {
    // エラーはインターセプターで処理済み
  } finally {
    downloading.value = false
  }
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
.export-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 800px;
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

:deep(.el-radio) {
  display: flex;
  align-items: flex-start;
  margin-right: 0;
  margin-bottom: 12px;
}

:deep(.el-radio__label) {
  padding-top: 2px;
}

.radio-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.radio-label {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

.radio-desc {
  font-size: 12px;
  color: #909399;
}

.dorm-filter-row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.field-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 6px;
}
</style>
