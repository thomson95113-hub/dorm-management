<!-- src/views/settings/WarningSettingsView.vue -->
<template>
  <div class="settings-page">
    <div class="page-header">
      <h2 class="page-title">退寮警告設定</h2>
    </div>

    <el-card class="section-card" v-loading="loading" style="max-width: 560px">
      <div class="section-description">
        <el-icon color="#409eff" size="16"><InfoFilled /></el-icon>
        <p>
          退寮日が迫っている入居者に対して、カレンダー画面で警告アイコン（<el-icon color="#f59e0b"><Warning /></el-icon>）を表示します。<br>
          警告を表示する日数のしきい値を設定してください。
        </p>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="260px"
        label-position="right"
        style="margin-top: 24px"
      >
        <el-form-item
          label="退寮警告を表示する日数（現在日から）"
          prop="warning_days"
        >
          <div class="days-input-row">
            <el-input-number
              v-model="form.warning_days"
              :min="1"
              :max="365"
              :step="1"
              :precision="0"
              size="large"
              style="width: 140px"
            />
            <span class="days-unit">日以内</span>
          </div>
          <div class="field-hint">
            例：14 を設定すると、退寮日の14日前から警告アイコンが表示されます
          </div>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="saving"
            @click="handleSave"
          >
            設定を保存
          </el-button>
        </el-form-item>
      </el-form>

      <!-- 現在の設定確認 -->
      <el-divider />
      <div class="current-setting">
        <span class="current-label">現在の設定：</span>
        <el-tag type="info" size="large">
          退寮日の {{ savedDays }} 日前から警告を表示
        </el-tag>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getWarningSettings, saveWarningSettings } from '@/api/settings.js'

const formRef   = ref(null)
const loading   = ref(false)
const saving    = ref(false)
const savedDays = ref(14)

const form = reactive({
  warning_days: 14
})

const rules = {
  warning_days: [
    { required: true, message: '日数を入力してください', trigger: 'blur' },
    { type: 'number', min: 1, max: 365, message: '1〜365の範囲で入力してください', trigger: 'blur' }
  ]
}

async function fetchSettings() {
  loading.value = true
  try {
    const data = await getWarningSettings()
    form.warning_days = data?.data?.warning_days ?? 14
    savedDays.value   = data?.data?.warning_days ?? 14
  } catch {
    form.warning_days = 14
    savedDays.value   = 14
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    await saveWarningSettings({ warning_days: form.warning_days })
    savedDays.value = form.warning_days
    ElMessage.success('警告日数の設定を保存しました')
  } catch {
    // エラーはインターセプターで処理済み
  } finally {
    saving.value = false
  }
}

onMounted(fetchSettings)
</script>

<style scoped>
.settings-page {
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

.section-description {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px 16px;
  background: #ecf5ff;
  border-radius: 6px;
  border: 1px solid #c6e2ff;
}

.section-description p {
  font-size: 14px;
  color: #303133;
  line-height: 1.6;
  margin: 0;
}

.days-input-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.days-unit {
  font-size: 15px;
  color: #303133;
  white-space: nowrap;
}

.field-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 6px;
  line-height: 1.5;
}

.current-setting {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 4px;
}

.current-label {
  font-size: 14px;
  color: #606266;
}
</style>
