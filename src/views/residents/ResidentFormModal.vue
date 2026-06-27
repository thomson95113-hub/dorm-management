<!-- src/views/residents/ResidentFormModal.vue -->
<template>
  <el-dialog
    :title="isEdit ? '入退寮情報を編集' : '入退寮登録'"
    :model-value="visible"
    width="560px"
    :close-on-click-modal="false"
    @update:model-value="emit('update:visible', $event)"
    @closed="resetForm"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="120px"
      label-position="right"
      size="default"
    >
      <!-- 寮選択 -->
      <el-form-item label="寮" prop="dorm_id">
        <el-select
          v-model="form.dorm_id"
          placeholder="寮を選択"
          style="width: 100%"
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
      </el-form-item>

      <!-- 部屋選択（寮連動） -->
      <el-form-item label="部屋" prop="room_id">
        <el-select
          v-model="form.room_id"
          placeholder="部屋を選択"
          style="width: 100%"
          filterable
          :disabled="!form.dorm_id"
        >
          <el-option
            v-for="r in rooms"
            :key="r.id"
            :label="r.room_number || r.name"
            :value="r.id"
          />
        </el-select>
      </el-form-item>

      <!-- 氏名 -->
      <el-form-item label="氏名" prop="name">
        <el-input v-model="form.name" placeholder="氏名を入力" maxlength="50" show-word-limit />
      </el-form-item>

      <!-- 所属 -->
      <el-form-item label="所属" prop="department_id">
        <el-select
          v-model="form.department_id"
          placeholder="所属を選択（任意）"
          style="width: 100%"
          clearable
          filterable
        >
          <el-option
            v-for="d in departments"
            :key="d.id"
            :label="d.name"
            :value="d.id"
          />
        </el-select>
      </el-form-item>

      <!-- 責任者 -->
      <el-form-item label="責任者">
        <el-checkbox v-model="form.is_responsible">
          この入居者を責任者（★）に設定する
        </el-checkbox>
      </el-form-item>

      <!-- 入寮日 -->
      <el-form-item label="入寮日" prop="move_in_date">
        <el-date-picker
          v-model="form.move_in_date"
          type="date"
          placeholder="入寮日を選択"
          format="YYYY/MM/DD"
          value-format="YYYY-MM-DD"
          style="width: 100%"
        />
      </el-form-item>

      <!-- 個別単価 -->
      <el-form-item label="個別単価">
        <el-input-number
          v-model="form.unit_price"
          :min="0"
          :max="999999"
          :step="100"
          controls-position="right"
          placeholder="未設定"
          clearable
          style="width: 160px"
        />
        <span class="unit-hint">円/日（空欄の場合は部屋の標準単価を使用）</span>
      </el-form-item>

      <!-- 退寮日 -->
      <el-form-item label="退寮日">
        <div class="move-out-row">
          <el-checkbox v-model="form.move_out_undecided" @change="onUndecidedChange">
            未定
          </el-checkbox>
          <el-date-picker
            v-model="form.move_out_date"
            type="date"
            placeholder="退寮日を選択（任意）"
            format="YYYY/MM/DD"
            value-format="YYYY-MM-DD"
            style="flex: 1"
            :disabled="form.move_out_undecided"
            clearable
          />
        </div>
        <div class="undecided-hint" v-if="form.move_out_undecided">
          未定の場合は内部的に 9999-12-31 で保存されます
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button
          v-if="isEdit"
          type="danger"
          plain
          @click="handleDelete"
          :loading="saving"
        >
          削除
        </el-button>
        <div style="flex: 1" />
        <el-button @click="emit('update:visible', false)" :disabled="saving">
          キャンセル
        </el-button>
        <el-button
          type="primary"
          @click="handleSave"
          :loading="saving"
        >
          保存
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getDormitories, getRooms } from '@/api/dormitories.js'
import { getDepartments } from '@/api/departments.js'
import { createResident, updateResident, deleteResident } from '@/api/residents.js'

const props = defineProps({
  visible:  { type: Boolean, required: true },
  resident: { type: Object, default: null },
  prefill:  { type: Object, default: null }
})

const emit = defineEmits(['update:visible', 'saved'])

const formRef    = ref(null)
const saving     = ref(false)
const dormitories = ref([])
const rooms       = ref([])
const departments = ref([])

const isEdit = computed(() => !!props.resident?.id)

const form = reactive({
  dorm_id:          null,
  room_id:          null,
  name:             '',
  department_id:    null,
  is_responsible:   false,
  move_in_date:     null,
  move_out_date:    null,
  move_out_undecided: false,
  unit_price:       null,
  version:          null
})

const rules = {
  dorm_id: [
    { required: true, message: '寮を選択してください', trigger: 'change' }
  ],
  room_id: [
    { required: true, message: '部屋を選択してください', trigger: 'change' }
  ],
  name: [
    { required: true, message: '氏名を入力してください', trigger: 'blur' },
    { max: 50, message: '50文字以内で入力してください', trigger: 'blur' }
  ],
  move_in_date: [
    { required: true, message: '入寮日を選択してください', trigger: 'change' }
  ]
}

// 寮変更時に部屋リスト更新
async function onDormChange(dormId) {
  form.room_id = null
  rooms.value = []
  if (!dormId) return
  try {
    const data = await getRooms(dormId)
    rooms.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    rooms.value = []
  }
}

// 未定チェックの操作
function onUndecidedChange(checked) {
  if (checked) {
    form.move_out_date = null
  }
}

// フォーム初期化
function initForm() {
  if (props.resident) {
    // 編集モード
    const r = props.resident
    form.dorm_id       = r.dorm_id
    form.room_id       = r.room_id
    form.name          = r.name
    form.department_id = r.department_id
    form.is_responsible = !!r.is_responsible
    form.move_in_date  = r.move_in_date || null
    form.unit_price    = r.unit_price ?? null
    form.version       = r.version

    if (!r.move_out_date || r.move_out_date === '9999-12-31') {
      form.move_out_undecided = true
      form.move_out_date = null
    } else {
      form.move_out_undecided = false
      form.move_out_date = r.move_out_date
    }

    // 部屋リストを取得
    onDormChange(r.dorm_id)
  } else {
    resetForm()
    // 空室管理画面などからの遷移時、寮・部屋を事前選択
    if (props.prefill?.dorm_id) {
      form.dorm_id = props.prefill.dorm_id
      onDormChange(form.dorm_id).then(() => {
        if (props.prefill?.room_id) {
          form.room_id = props.prefill.room_id
        }
      })
    }
  }
}

function resetForm() {
  form.dorm_id          = null
  form.room_id          = null
  form.name             = ''
  form.department_id    = null
  form.is_responsible   = false
  form.move_in_date     = null
  form.move_out_date     = null
  form.move_out_undecided = false
  form.unit_price       = null
  form.version          = null
  rooms.value           = []
  formRef.value?.clearValidate()
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  // 退寮日の設定
  let moveOutDate = null
  if (form.move_out_undecided) {
    moveOutDate = '9999-12-31'
  } else if (form.move_out_date) {
    moveOutDate = form.move_out_date
  }

  // 入寮日 < 退寮日 バリデーション
  if (moveOutDate && moveOutDate !== '9999-12-31' && form.move_in_date) {
    if (form.move_in_date > moveOutDate) {
      ElMessage.error('退寮日は入寮日より後の日付を設定してください')
      return
    }
  }

  saving.value = true
  try {
    const payload = {
      dorm_id:       form.dorm_id,
      room_id:       form.room_id,
      name:          form.name,
      department_id: form.department_id,
      is_responsible: form.is_responsible,
      move_in_date:  form.move_in_date,
      move_out_date: moveOutDate,
      unit_price:    form.unit_price
    }

    if (isEdit.value) {
      await updateResident(props.resident.id, { ...payload, version: form.version })
      ElMessage.success('入居情報を更新しました')
    } else {
      await createResident(payload)
      ElMessage.success('入居登録が完了しました')
    }

    emit('update:visible', false)
    emit('saved')
  } catch {
    // エラーはインターセプターで処理済み
  } finally {
    saving.value = false
  }
}

async function handleDelete() {
  try {
    await ElMessageBox.confirm(
      `「${props.resident.name}」の入居情報を削除しますか？この操作は取り消せません。`,
      '削除確認',
      {
        confirmButtonText: '削除する',
        cancelButtonText:  'キャンセル',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
  } catch {
    return
  }

  saving.value = true
  try {
    await deleteResident(props.resident.id)
    ElMessage.success('入居情報を削除しました')
    emit('update:visible', false)
    emit('saved')
  } finally {
    saving.value = false
  }
}

// props変更を監視してフォームを初期化
watch(() => props.visible, (val) => {
  if (val) initForm()
})

onMounted(async () => {
  try {
    const [dormsData, deptsData] = await Promise.all([
      getDormitories(),
      getDepartments()
    ])
    dormitories.value = Array.isArray(dormsData) ? dormsData : (dormsData.dormitories || [])
    departments.value = Array.isArray(deptsData) ? deptsData : (deptsData.departments || [])
  } catch {
    dormitories.value = []
    departments.value = []
  }
})
</script>

<style scoped>
.move-out-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.undecided-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.unit-hint {
  margin-left: 8px;
  font-size: 12px;
  color: #909399;
}

.dialog-footer {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
