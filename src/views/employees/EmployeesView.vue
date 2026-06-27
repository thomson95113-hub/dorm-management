<!-- src/views/employees/EmployeesView.vue -->
<template>
  <div class="employees-page">

    <!-- ページヘッダー -->
    <div class="page-header">
      <h2 class="page-title">社員管理</h2>
      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>
        新規登録
      </el-button>
    </div>

    <!-- 検索・フィルタ -->
    <el-card class="filter-card">
      <div class="filter-row">
        <el-input
          v-model="filters.keyword"
          placeholder="氏名・社員番号で検索"
          clearable
          style="width: 220px"
          @keyup.enter="fetchEmployees"
          @clear="fetchEmployees"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <el-select
          v-model="filters.department_id"
          placeholder="所属（すべて）"
          clearable
          filterable
          style="width: 180px"
          @change="fetchEmployees"
        >
          <el-option
            v-for="d in departments"
            :key="d.id"
            :label="d.name"
            :value="d.id"
          />
        </el-select>

        <el-select
          v-model="filters.status"
          placeholder="ステータス（すべて）"
          clearable
          style="width: 160px"
          @change="fetchEmployees"
        >
          <el-option label="在籍中" value="active"  />
          <el-option label="退職済" value="retired" />
        </el-select>

        <el-button @click="fetchEmployees" type="primary" plain>
          <el-icon><Search /></el-icon>
          検索
        </el-button>
        <el-button @click="resetFilters" plain>リセット</el-button>
      </div>
    </el-card>

    <!-- 社員一覧テーブル -->
    <el-card class="table-card">
      <el-table
        :data="employees"
        v-loading="loading"
        stripe
        border
        empty-text="該当する社員がいません"
        style="width: 100%"
      >
        <el-table-column prop="employee_no" label="社員番号" width="120" align="center">
          <template #default="{ row }">
            {{ row.employee_no || '-' }}
          </template>
        </el-table-column>

        <el-table-column prop="name" label="氏名" min-width="140" />

        <el-table-column label="所属" min-width="140">
          <template #default="{ row }">
            {{ departmentName(row.department_id) }}
          </template>
        </el-table-column>

        <el-table-column prop="hire_date" label="入社日" width="120" align="center">
          <template #default="{ row }">
            {{ row.hire_date || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="ステータス" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'active' ? 'success' : 'info'"
              size="small"
              disable-transitions
            >
              {{ row.status === 'active' ? '在籍中' : '退職済' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="185" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              size="small"
              type="primary"
              plain
              @click="openEditDialog(row)"
            >
              <el-icon><Edit /></el-icon>
              編集
            </el-button>
            <el-button
              size="small"
              type="danger"
              plain
              @click="handleDelete(row)"
            >
              <el-icon><Delete /></el-icon>
              削除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 登録・編集ダイアログ -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEditing ? '社員情報を編集' : '社員を新規登録'"
      width="520px"
      :close-on-click-modal="false"
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        label-position="left"
      >
        <el-form-item label="社員番号" prop="employee_no">
          <el-input v-model="form.employee_no" placeholder="例：E0001" maxlength="20" show-word-limit />
        </el-form-item>

        <el-form-item label="氏名" prop="name">
          <el-input v-model="form.name" placeholder="氏名を入力" maxlength="50" show-word-limit />
        </el-form-item>

        <el-form-item label="所属" prop="department_id">
          <el-select
            v-model="form.department_id"
            placeholder="所属を選択"
            style="width: 100%"
            filterable
            clearable
          >
            <el-option
              v-for="d in departments"
              :key="d.id"
              :label="d.name"
              :value="d.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="入社日" prop="hire_date">
          <el-date-picker
            v-model="form.hire_date"
            type="date"
            placeholder="日付を選択"
            format="YYYY/MM/DD"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="ステータス" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="active">在籍中</el-radio>
            <el-radio value="retired">退職済</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">キャンセル</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">
          {{ isEditing ? '更新' : '登録' }}
        </el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Edit, Delete } from '@element-plus/icons-vue'
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee
} from '@/api/employees.js'
import { getDepartments } from '@/api/departments.js'

// ─── State ──────────────────────────────
const employees    = ref([])
const departments  = ref([])
const loading      = ref(false)
const saving       = ref(false)
const dialogVisible = ref(false)
const isEditing    = ref(false)
const editingId    = ref(null)
const editingVersion = ref(null)
const formRef      = ref(null)

const filters = reactive({
  keyword:       '',
  department_id: null,
  status:        ''
})

const form = reactive({
  employee_no:  '',
  name:         '',
  department_id: null,
  hire_date:    '',
  status:       'active'
})

// ─── バリデーションルール ────────────────
const rules = {
  employee_no: [
    { required: true, message: '社員番号を入力してください', trigger: 'blur' },
    { max: 20, message: '20文字以内で入力してください', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '氏名を入力してください', trigger: 'blur' },
    { max: 50, message: '50文字以内で入力してください', trigger: 'blur' }
  ],
  department_id: [
    { required: true, message: '所属を選択してください', trigger: 'change' }
  ],
  hire_date: [
    { required: true, message: '入社日を選択してください', trigger: 'change' }
  ],
  status: [
    { required: true, message: 'ステータスを選択してください', trigger: 'change' }
  ]
}

// ─── Helpers ────────────────────────────
function departmentName(id) {
  return departments.value.find(d => d.id === id)?.name || '-'
}

// ─── データ取得 ──────────────────────────
async function fetchEmployees() {
  loading.value = true
  try {
    const params = {}
    if (filters.keyword)       params.keyword       = filters.keyword
    if (filters.department_id) params.department_id = filters.department_id
    if (filters.status)        params.status        = filters.status

    const data = await getEmployees(params)
    employees.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    employees.value = []
  } finally {
    loading.value = false
  }
}

async function fetchDepartments() {
  try {
    const data = await getDepartments()
    departments.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    departments.value = []
  }
}

function resetFilters() {
  filters.keyword       = ''
  filters.department_id = null
  filters.status        = ''
  fetchEmployees()
}

// ─── ダイアログ ──────────────────────────
function openCreateDialog() {
  isEditing.value     = false
  editingId.value     = null
  editingVersion.value = null
  dialogVisible.value = true
}

function openEditDialog(row) {
  isEditing.value      = true
  editingId.value      = row.id
  editingVersion.value = row.version
  Object.assign(form, {
    employee_no:   row.employee_no   || '',
    name:          row.name          || '',
    department_id: row.department_id ?? null,
    hire_date:     row.hire_date     || '',
    status:        row.status        || 'active'
  })
  dialogVisible.value = true
}

function resetForm() {
  Object.assign(form, {
    employee_no:   '',
    name:          '',
    department_id: null,
    hire_date:     '',
    status:        'active'
  })
  formRef.value?.clearValidate()
  isEditing.value      = false
  editingId.value      = null
  editingVersion.value = null
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  saving.value = true
  try {
    if (isEditing.value) {
      await updateEmployee(editingId.value, { ...form, version: editingVersion.value })
      ElMessage.success('社員情報を更新しました')
    } else {
      await createEmployee(form)
      ElMessage.success('社員を登録しました')
    }
    dialogVisible.value = false
    fetchEmployees()
  } finally {
    saving.value = false
  }
}

// ─── 削除 ────────────────────────────────
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(
      `「${row.name}」を削除しますか？この操作は元に戻せません。`,
      '削除の確認',
      {
        confirmButtonText: '削除する',
        cancelButtonText:  'キャンセル',
        type:              'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
    await deleteEmployee(row.id)
    ElMessage.success('社員情報を削除しました')
    fetchEmployees()
  } catch (err) {
    if (err === 'cancel' || err?.toString() === 'cancel') return
  }
}

// ─── 初期化 ──────────────────────────────
onMounted(() => {
  fetchDepartments()
  fetchEmployees()
})
</script>

<style scoped>
.employees-page {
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

.filter-card {
  border-radius: 6px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.table-card {
  border-radius: 6px;
}
</style>
