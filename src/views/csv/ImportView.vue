<!-- src/views/csv/ImportView.vue -->
<template>
  <div class="import-page">
    <div class="page-header">
      <h2 class="page-title">CSVインポート</h2>
    </div>

    <!-- ステップ表示 -->
    <el-card class="section-card">
      <el-steps :active="currentStep" finish-status="success" align-center>
        <el-step title="アップロード"  description="ファイルを選択" />
        <el-step title="一時格納"     description="サーバーへ転送" />
        <el-step title="バリデーション" description="データ検証" />
        <el-step title="本登録"       description="データベースへ保存" />
      </el-steps>
    </el-card>

    <!-- ファイル選択エリア -->
    <el-card class="section-card" v-if="currentStep === 0 || currentStep === -1">
      <h3 class="section-title">ファイルを選択</h3>
      <div class="upload-area">
        <el-upload
          ref="uploadRef"
          :auto-upload="false"
          :limit="1"
          accept=".csv,.xlsx,.xls"
          :on-change="onFileChange"
          :on-exceed="onExceed"
          :file-list="fileList"
          drag
          class="file-upload"
        >
          <el-icon class="upload-icon"><Upload /></el-icon>
          <div class="upload-text">
            <span class="upload-primary">クリックまたはドラッグでファイルを選択</span>
            <span class="upload-hint">Excel（.xlsx / .xls）または CSV（.csv）ファイル</span>
          </div>
        </el-upload>
      </div>

      <div class="upload-actions">
        <el-button
          type="primary"
          size="large"
          :disabled="!selectedFile"
          :loading="uploading"
          @click="startImport"
        >
          <el-icon><Upload /></el-icon>
          インポート開始
        </el-button>
      </div>
    </el-card>

    <!-- バリデーション結果 -->
    <el-card class="section-card" v-if="currentStep >= 2 && validationResult">
      <div class="card-header-row">
        <h3 class="section-title">バリデーション結果</h3>
        <div class="validation-summary">
          <el-tag type="success">正常：{{ validationResult.valid_count }} 件</el-tag>
          <el-tag type="danger" v-if="validationResult.error_count > 0">
            エラー：{{ validationResult.error_count }} 件
          </el-tag>
        </div>
      </div>

      <div
        v-if="validationResult.errors && validationResult.errors.length > 0"
        class="error-table-wrap"
      >
        <el-alert
          type="warning"
          :closable="false"
          style="margin-bottom: 12px"
          show-icon
        >
          <template #title>
            {{ validationResult.error_count }} 件のエラーが検出されました。エラー行は本登録されません。
          </template>
        </el-alert>

        <el-table
          :data="validationResult.errors"
          border
          stripe
          max-height="320"
          style="width: 100%"
        >
          <el-table-column prop="row_number" label="行番号" width="80" align="center">
            <template #default="{ row }">
              <el-tag type="danger" size="small">{{ row.row_number }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="error_type" label="エラー種別" min-width="140">
            <template #default="{ row }">
              <el-tag :type="getErrorTagType(row.error_type)" size="small">
                {{ getErrorTypeLabel(row.error_type) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="message" label="エラー内容" min-width="200" />
          <el-table-column prop="data"    label="対象データ" min-width="200">
            <template #default="{ row }">
              <span class="error-data">{{ formatErrorData(row.data) }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <el-alert
        v-else
        type="success"
        title="エラーは検出されませんでした。全データを本登録できます。"
        :closable="false"
        show-icon
      />

      <!-- 本登録ボタン -->
      <div class="commit-actions">
        <el-button @click="resetImport">やり直す</el-button>
        <el-button
          type="primary"
          size="large"
          :loading="committing"
          :disabled="validationResult.valid_count === 0"
          @click="commitImport"
        >
          エラーなしデータを本登録する（{{ validationResult.valid_count }}件）
        </el-button>
      </div>
    </el-card>

    <!-- 本登録完了 -->
    <el-card class="section-card" v-if="currentStep === 3 && commitResult">
      <el-result
        icon="success"
        :title="`${commitResult.imported_count} 件を本登録しました`"
        sub-title="インポートが正常に完了しました"
      >
        <template #extra>
          <el-button type="primary" @click="resetImport">別のファイルをインポート</el-button>
          <el-button @click="$router.push('/calendar')">カレンダーへ戻る</el-button>
        </template>
      </el-result>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { importCsv, commitImport as commitImportApi } from '@/api/csv.js'

const uploadRef      = ref(null)
const selectedFile   = ref(null)
const fileList       = ref([])
const uploading      = ref(false)
const committing     = ref(false)
const currentStep    = ref(-1)
const validationResult = ref(null)
const commitResult   = ref(null)
const importId       = ref(null)

function onFileChange(file) {
  selectedFile.value = file.raw
}

function onExceed() {
  ElMessage.warning('ファイルは1つのみ選択できます。')
  uploadRef.value?.clearFiles()
}

async function startImport() {
  if (!selectedFile.value) return

  uploading.value = true
  currentStep.value = 0

  try {
    const formData = new FormData()
    formData.append('file', selectedFile.value)

    currentStep.value = 1 // 一時格納中
    const result = await importCsv(formData)

    currentStep.value = 2 // バリデーション完了
    validationResult.value = result
    importId.value = result.import_id

    if (result.error_count === 0) {
      ElMessage.success('バリデーションが完了しました。エラーはありません。')
    } else {
      ElMessage.warning(`バリデーション完了。${result.error_count} 件のエラーがあります。`)
    }
  } catch {
    currentStep.value = -1
    validationResult.value = null
  } finally {
    uploading.value = false
  }
}

async function commitImport() {
  if (!importId.value) return

  committing.value = true
  try {
    const result = await commitImportApi({ import_id: importId.value })
    commitResult.value = result
    currentStep.value = 3
    ElMessage.success(`${result.imported_count} 件のデータを本登録しました`)
  } catch {
    // エラーはインターセプターで処理済み
  } finally {
    committing.value = false
  }
}

function resetImport() {
  selectedFile.value    = null
  fileList.value        = []
  currentStep.value     = -1
  validationResult.value = null
  commitResult.value    = null
  importId.value        = null
  uploadRef.value?.clearFiles()
}

function getErrorTagType(type) {
  const map = {
    'required':   'danger',
    'date_format':'warning',
    'duplicate':  'danger',
    'invalid':    'warning'
  }
  return map[type] || 'info'
}

function getErrorTypeLabel(type) {
  const map = {
    'required':    '必須項目未入力',
    'date_format': '日付形式エラー',
    'duplicate':   '部屋重複',
    'invalid':     '値が不正'
  }
  return map[type] || type
}

function formatErrorData(data) {
  if (!data) return ''
  if (typeof data === 'object') return JSON.stringify(data)
  return String(data)
}
</script>

<style scoped>
.import-page {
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

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
}

.upload-area {
  margin-bottom: 16px;
}

:deep(.file-upload .el-upload-dragger) {
  width: 100%;
  padding: 40px 20px;
  background-color: #fafafa;
  border-color: #dcdfe6;
}

:deep(.file-upload .el-upload-dragger:hover) {
  border-color: #409eff;
}

.upload-icon {
  font-size: 48px;
  color: #c0c4cc;
  margin-bottom: 12px;
}

.upload-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.upload-primary {
  font-size: 14px;
  color: #606266;
}

.upload-hint {
  font-size: 12px;
  color: #909399;
}

.upload-actions {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.card-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.validation-summary {
  display: flex;
  gap: 8px;
}

.error-table-wrap {
  margin-bottom: 16px;
}

.error-data {
  font-family: monospace;
  font-size: 12px;
  color: #606266;
}

.commit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}
</style>
