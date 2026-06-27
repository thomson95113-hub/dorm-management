<!-- src/views/settings/UserSettingsView.vue -->
<template>
  <div class="users-page">

    <!-- ページヘッダー -->
    <div class="page-header">
      <h2 class="page-title">権限・設定</h2>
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
          placeholder="ログインID・氏名で検索"
          clearable
          style="width: 240px"
          @keyup.enter="fetchUsers"
          @clear="fetchUsers"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <el-button type="primary" plain @click="fetchUsers">
          <el-icon><Search /></el-icon>
          検索
        </el-button>
      </div>
    </el-card>

    <!-- ユーザー一覧テーブル -->
    <el-card class="table-card">
      <el-table
        :data="users"
        v-loading="loading"
        stripe
        border
        empty-text="該当するユーザーがありません"
        style="width: 100%"
      >
        <el-table-column prop="username" label="ログインID" min-width="140" />

        <el-table-column label="氏名" min-width="120">
          <template #default="{ row }">
            {{ row.employee_name || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="所属" min-width="120">
          <template #default="{ row }">
            {{ row.department_name || '-' }}
          </template>
        </el-table-column>

        <el-table-column label="ロール" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.role === 'admin' ? 'danger' : 'info'"
              size="small"
              disable-transitions
            >
              {{ row.role === 'admin' ? '管理者' : '担当者' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="ステータス" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'active' ? 'success' : 'info'"
              size="small"
              disable-transitions
            >
              {{ row.status === 'active' ? '有効' : '無効' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="195" align="center" fixed="right">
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
              :disabled="row.username === authStore.user?.username"
              @click="handleDisable(row)"
            >
              <el-icon><Delete /></el-icon>
              無効化
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 登録・編集モーダル -->
    <UserFormModal
      v-model:visible="dialogVisible"
      :user="editingUser"
      @saved="fetchUsers"
    />

  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Edit, Delete } from '@element-plus/icons-vue'
import { useAuthStore } from '@/store/auth.js'
import { getUsers, deleteUser } from '@/api/users.js'
import UserFormModal from './UserFormModal.vue'

const authStore = useAuthStore()

const users   = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const editingUser   = ref(null)

const filters = reactive({
  keyword: ''
})

async function fetchUsers() {
  loading.value = true
  try {
    const params = {}
    if (filters.keyword) params.keyword = filters.keyword
    const data = await getUsers(params)
    users.value = Array.isArray(data) ? data : (data.data || [])
  } catch {
    users.value = []
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  editingUser.value = null
  dialogVisible.value = true
}

function openEditDialog(row) {
  editingUser.value = row
  dialogVisible.value = true
}

async function handleDisable(row) {
  try {
    await ElMessageBox.confirm(
      `ユーザー「${row.username}」を無効化しますか？`,
      '無効化の確認',
      {
        confirmButtonText: '無効化する',
        cancelButtonText: 'キャンセル',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
  } catch {
    return
  }

  try {
    await deleteUser(row.id)
    ElMessage.success('ユーザーを無効化しました')
    fetchUsers()
  } catch {
    // エラーはインターセプターで処理済み
  }
}

onMounted(() => {
  fetchUsers()
})
</script>

<style scoped>
.users-page {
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

.filter-card,
.table-card {
  border-radius: 6px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
</style>
