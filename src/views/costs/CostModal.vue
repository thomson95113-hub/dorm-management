<!-- src/views/costs/CostModal.vue -->
<template>
  <el-dialog
    :title="isEdit ? '費用項目を編集' : '費用項目を追加'"
    :model-value="visible"
    width="480px"
    :close-on-click-modal="false"
    @update:model-value="emit('update:visible', $event)"
    @closed="resetForm"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="140px"
      label-position="right"
    >
      <!-- 費用区分 -->
      <el-form-item label="費用区分" prop="cost_type">
        <el-select
          v-model="form.cost_type"
          placeholder="費用区分を選択"
          style="width: 100%"
        >
          <el-option v-for="t in costTypes" :key="t" :label="t" :value="t" />
        </el-select>
      </el-form-item>

      <!-- 金額 -->
      <el-form-item label="金額（円）" prop="amount">
        <el-input-number
          v-model="form.amount"
          :min="0"
          :max="99999999"
          :step="1000"
          :precision="0"
          style="width: 100%"
          placeholder="金額を入力"
        />
      </el-form-item>

      <!-- 適用開始月 -->
      <el-form-item label="適用開始月" prop="start_month">
        <el-date-picker
          v-model="form.start_month"
          type="month"
          placeholder="適用開始月を選択"
          format="YYYY年MM月"
          value-format="YYYY-MM"
          style="width: 100%"
        />
      </el-form-item>

      <!-- 適用終了月 -->
      <el-form-item label="適用終了月">
        <el-date-picker
          v-model="form.end_month"
          type="month"
          placeholder="任意（空欄は継続中）"
          format="YYYY年MM月"
          value-format="YYYY-MM"
          style="width: 100%"
          clearable
        />
        <div class="field-hint">空欄の場合は「継続中」として登録されます</div>
      </el-form-item>

      <!-- 備考 -->
      <el-form-item label="備考">
        <el-input
          v-model="form.notes"
          type="textarea"
          :rows="3"
          placeholder="備考を入力（任意）"
          maxlength="200"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="emit('update:visible', false)" :disabled="saving">
        キャンセル
      </el-button>
      <el-button type="primary" @click="handleSave" :loading="saving">
        保存
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { createCost, updateCost } from '@/api/costs.js'

const props = defineProps({
  visible: { type: Boolean, required: true },
  dormId:  { type: Number, required: true },
  cost:    { type: Object, default: null }
})

const emit = defineEmits(['update:visible', 'saved'])

const formRef = ref(null)
const saving  = ref(false)

const costTypes = ['家賃', '水道光熱費', '通信費', '雑費', 'その他']

const isEdit = computed(() => !!props.cost?.id)

const form = reactive({
  cost_type:   '',
  amount:      null,
  start_month: null,
  end_month:   null,
  notes:       ''
})

const rules = {
  cost_type: [
    { required: true, message: '費用区分を選択してください', trigger: 'change' }
  ],
  amount: [
    { required: true, message: '金額を入力してください', trigger: 'blur' },
    { type: 'number', min: 0, message: '0以上の金額を入力してください', trigger: 'blur' }
  ],
  start_month: [
    { required: true, message: '適用開始月を選択してください', trigger: 'change' }
  ]
}

function initForm() {
  if (props.cost) {
    form.cost_type   = props.cost.cost_type   || ''
    form.amount      = props.cost.amount      || null
    form.start_month = props.cost.start_month || null
    form.end_month   = props.cost.end_month   || null
    form.notes       = props.cost.notes       || ''
  } else {
    resetForm()
  }
}

function resetForm() {
  form.cost_type   = ''
  form.amount      = null
  form.start_month = null
  form.end_month   = null
  form.notes       = ''
  formRef.value?.clearValidate()
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  // 開始月 ≤ 終了月バリデーション
  if (form.end_month && form.start_month && form.start_month > form.end_month) {
    ElMessage.error('適用終了月は開始月より後の月を選択してください')
    return
  }

  saving.value = true
  try {
    const payload = {
      cost_type:   form.cost_type,
      amount:      form.amount,
      start_month: form.start_month,
      end_month:   form.end_month || null,
      notes:       form.notes
    }

    if (isEdit.value) {
      await updateCost(props.dormId, props.cost.id, payload)
      ElMessage.success('費用項目を更新しました')
    } else {
      await createCost(props.dormId, payload)
      ElMessage.success('費用項目を登録しました')
    }

    emit('update:visible', false)
    emit('saved')
  } catch {
    // エラーはインターセプターで処理済み
  } finally {
    saving.value = false
  }
}

watch(() => props.visible, (val) => {
  if (val) initForm()
})
</script>

<style scoped>
.field-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.4;
}
</style>
