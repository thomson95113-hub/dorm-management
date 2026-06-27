<!-- src/views/settings/UserFormModal.vue -->
<template>
  <el-dialog
    :title="isEdit ? 'ユーザー情報を編集' : 'ユーザー新規登録'"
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
      label-width="100px"
      label-position="right"
      size="default"
    >
      <!-- ログインID -->
      <el-form-item label="ログインID" prop="username">
        <el-input
          v-model="form.username"
          placeholder="ログインIDを入力"
          maxlength="50"
          :disabled="isEdit"
        />
      </el-form-item>

      <!-- 社員選択 -->
      <el-form-item label="氏名" prop="employee_id">
        <el-select
          v-model="form.employee_id"
          placeholder="社員を選択（任意）"
          style="width: 100%"
          clearable
          filterable
        >
          <el-option
            v-for="e in employees"
            :key="e.id"
            :label="e.name"
            :value="e.id"
          />
        </el-select>
      </el-form-item>

      <!-- パスワード -->
      <el-form-item label="パスワード" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          :placeholder="isEdit ? '変更する場合のみ入力' : 'パスワードを入力'"
          maxlength="50"
        />
      </el-form-item>

      <!-- ロール -->
      <el-form-item label="ロール" prop="role">
        <el-radio-group v-model="form.role">
          <el-radio value="admin">管理者</el-radio>
          <el-radio value="staff">担当者</el-radio>
        </el-radio-group>
      </el-form-item>

      <!-- ステータス -->
      <el-form-item label="ステータス" prop="status">
        <el-switch
          v-model="form.status"
          active-value="active"
          inactive-value="disabled"
          active-text="有効"
          inactive-text="無効"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="emit('update:visible', false)" :disabled="saving">
          キャンセル
        </el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">
          保存
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getEmployees } from '@/api/employees.js'
import { createUser, updateUser } from '@/api/users.js'

const props = defineProps({
  visible: { type: Boolean, required: true },
  user:    { type: Object, default: null }
})

const emit = defineEmits(['update:visible', 'saved'])

const formRef   = ref(null)
const saving    = ref(false)
const employees = ref([])

const isEdit = computed(() => !!props.user?.id)

const form = reactive({
  username:    '',
  employee_id: null,
  password:    '',
  role:        'staff',
  status:      'active',
  version:     null
})

const rules = computed(() => ({
  username: [
    { required: true, message: 'ログインIDを入力してください', trigger: 'blur' },
    { max: 50, message: '50文字以内で入力してください', trigger: 'blur' }
  ],
  password: [
    {
      required: !isEdit.value,
      message: 'パスワードを入力してください',
      trigger: 'blur'
    }
  ],
  role: [
    { required: true, message: 'ロールを選択してください', trigger: 'change' }
  ]
}))

function initForm() {
  if (props.user) {
    const u = props.user
    form.username    = u.username
    form.employee_id = u.employee_id ?? null
    form.password    = ''
    form.role        = u.role   || 'staff'
    form.status      = u.status || 'active'
    form.version     = u.version
  } else {
    resetForm()
  }
}

function resetForm() {
  form.username    = ''
  form.employee_id = null
  form.password    = ''
  form.role        = 'staff'
  form.status      = 'active'
  form.version     = null
  formRef.value?.clearValidate()
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    if (isEdit.value) {
      const payload = {
        employee_id: form.employee_id,
        role:        form.role,
        status:      form.status,
        version:     form.version
      }
      if (form.password) payload.password = form.password
      await updateUser(props.user.id, payload)
      ElMessage.success('ユーザー情報を更新しました')
    } else {
      await createUser({
        username:    form.username,
        password:    form.password,
        employee_id: form.employee_id,
        role:        form.role,
        status:      form.status
      })
      ElMessage.success('ユーザーを登録しました')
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

onMounted(async () => {
  try {
    const data = await getEmployees()
    employees.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    employees.value = []
  }
})
</script>

<style scoped>
.dialog-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
</style>
