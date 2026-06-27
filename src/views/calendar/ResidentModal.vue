<!-- src/views/calendar/ResidentModal.vue -->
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
          :disabled="isEdit || isLocked"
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
          :disabled="isEdit || !form.dorm_id || isLocked"
        >
          <el-option
            v-for="r in rooms"
            :key="r.id"
            :label="r.room_number"
            :value="r.id"
          />
        </el-select>
      </el-form-item>

      <!-- 氏名 -->
      <el-form-item label="氏名" prop="name">
        <el-input
          v-model="form.name"
          placeholder="氏名を入力"
          maxlength="50"
          show-word-limit
          :disabled="isEdit"
          @blur="onNameBlur"
        />
      </el-form-item>

      <!-- 所属（必須） -->
      <el-form-item label="所属" prop="department_id">
        <el-select
          v-model="form.department_id"
          placeholder="所属を選択"
          style="width: 100%"
          filterable
          :disabled="isEdit"
        >
          <el-option
            v-for="d in departments"
            :key="d.id"
            :label="d.name"
            :value="d.id"
          />
        </el-select>
      </el-form-item>

      <!-- 社員番号 -->
      <el-form-item label="社員番号">
        <div style="width: 100%" v-loading="employeeLooking" element-loading-spinner="el-icon-loading">
          <el-input
            v-model="form.employee_no"
            :placeholder="employeeNoReadonly || isEdit ? '' : '任意：省略時は保存時に自動採番'"
            :disabled="employeeNoReadonly || isEdit"
            maxlength="20"
          />
          <div v-if="!isEdit && employeeNoReadonly" class="field-hint">
            社員マスタより自動引き当て（変更不可）
          </div>
          <div v-else-if="!isEdit" class="field-hint">
            氏名入力後に自動引き当て。未登録の場合は空白のまま保存で自動採番
          </div>
        </div>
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
          :disabled="isEdit"
        />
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
import { lookupEmployeeNo } from '@/api/employees.js'

const props = defineProps({
  visible:  { type: Boolean, required: true },
  resident: { type: Object, default: null },
  year:     { type: Number, required: true },
  month:    { type: Number, required: true }
})

const emit = defineEmits(['update:visible', 'saved'])

const formRef    = ref(null)
const saving     = ref(false)
const dormitories     = ref([])
const rooms           = ref([])
const departments     = ref([])
const employeeNoReadonly  = ref(false)
const employeeLooking = ref(false)

const isEdit   = computed(() => !!props.resident?.id)
// 空室行クリック時: 寮・部屋は事前セット済みのため変更不可
const isLocked = computed(() => !isEdit.value && !!props.resident?.dorm_id)

const form = reactive({
  dorm_id:            null,
  room_id:            null,
  name:               '',
  department_id:      null,
  employee_no:        '',
  is_responsible:     false,
  move_in_date:       null,
  move_out_date:      null,
  move_out_undecided: false,
  version:            null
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
  department_id: [
    { required: true, message: '所属を選択してください', trigger: 'change' }
  ],
  move_in_date: [
    { required: true, message: '入寮日を選択してください', trigger: 'change' }
  ]
}

// 氏名で社員番号を引き当てる
async function lookupAndFillEmployeeNo(name) {
  if (!name || !name.trim()) {
    form.employee_no = ''
    employeeNoReadonly.value = false
    return
  }
  employeeLooking.value = true
  try {
    const res = await lookupEmployeeNo(name.trim())
    if (res.data) {
      form.employee_no = res.data
      employeeNoReadonly.value = true
    } else {
      form.employee_no = ''
      employeeNoReadonly.value = false
    }
  } catch {
    form.employee_no = ''
    employeeNoReadonly.value = false
  } finally {
    employeeLooking.value = false
  }
}

// 氏名入力フォーカスアウト時に社員番号を引き当て（編集モードでは不要）
async function onNameBlur() {
  if (isEdit.value) return
  await lookupAndFillEmployeeNo(form.name)
}

// 部屋リスト読み込み（room_idはリセットしない）
async function loadRooms(dormId) {
  rooms.value = []
  if (!dormId) return
  try {
    const data = await getRooms(dormId)
    rooms.value = data.data || []
  } catch {
    rooms.value = []
  }
}

// 寮変更時：部屋をリセットしてから再読み込み
async function onDormChange(dormId) {
  form.room_id = null
  await loadRooms(dormId)
}

// 未定チェックの操作
function onUndecidedChange(checked) {
  if (checked) {
    form.move_out_date = null
  }
}

// フォーム初期化
async function initForm() {
  formRef.value?.clearValidate()
  if (isEdit.value) {
    // 編集モード: 全フィールドを復元
    const r = props.resident
    form.dorm_id        = r.dorm_id
    form.room_id        = r.room_id
    form.name           = r.name || ''
    form.department_id  = r.department_id ?? null
    form.is_responsible = !!r.is_responsible
    form.move_in_date   = r.move_in_date || null
    form.version        = r.version ?? null
    if (!r.move_out_date || r.move_out_date === '9999-12-31') {
      form.move_out_undecided = true
      form.move_out_date = null
    } else {
      form.move_out_undecided = false
      form.move_out_date = r.move_out_date
    }
    await loadRooms(r.dorm_id)
    await lookupAndFillEmployeeNo(r.name)
  } else if (props.resident?.dorm_id) {
    // 空室行クリック: 寮・部屋のみ事前セット、その他はリセット
    resetForm()
    form.dorm_id = props.resident.dorm_id
    form.room_id = props.resident.room_id
    await loadRooms(props.resident.dorm_id)
  } else {
    // 新規登録（空白）
    resetForm()
  }
}

function resetForm() {
  form.dorm_id            = null
  form.room_id            = null
  form.name               = ''
  form.department_id      = null
  form.employee_no        = ''
  form.is_responsible     = false
  form.move_in_date       = null
  form.move_out_date      = null
  form.move_out_undecided = false
  form.version            = null
  rooms.value             = []
  employeeNoReadonly.value = false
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
      dorm_id:        form.dorm_id,
      room_id:        form.room_id,
      name:           form.name,
      department_id:  form.department_id,
      employee_no:    form.employee_no || null,
      is_responsible: form.is_responsible,
      move_in_date:   form.move_in_date,
      move_out_date:  moveOutDate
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
    dormitories.value = dormsData.data || []
    departments.value = deptsData.data || []
  } catch {
    dormitories.value = []
    departments.value = []
  }
  // マスタ取得後にフォームを初期化（v-if で毎回マウントされるため watch では取れない）
  await initForm()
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

.field-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.4;
}

.dialog-footer {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
