<!-- src/views/login/LoginView.vue -->
<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-header">
        <h1 class="login-title">寮管理システム</h1>
        <p class="login-subtitle">管理者ポータル</p>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        size="large"
        @submit.prevent="handleLogin"
      >
        <el-form-item label="ユーザー名" prop="username">
          <el-input
            v-model="form.username"
            placeholder="ユーザー名を入力"
            prefix-icon="User"
            :disabled="loading"
            autocomplete="username"
          />
        </el-form-item>

        <el-form-item label="パスワード" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="パスワードを入力"
            prefix-icon="Lock"
            :disabled="loading"
            show-password
            autocomplete="current-password"
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-button
          type="primary"
          class="login-button"
          :loading="loading"
          @click="handleLogin"
        >
          ログイン
        </el-button>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/store/auth.js'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const formRef = ref(null)
const loading = ref(false)

const form = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [
    { required: true, message: 'ユーザー名を入力してください', trigger: 'blur' }
  ],
  password: [
    { required: true, message: 'パスワードを入力してください', trigger: 'blur' }
  ]
}

async function handleLogin() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await authStore.login(form)
    ElMessage.success('ログインしました')
    const redirect = route.query.redirect || '/dashboard'
    router.push(redirect)
  } catch {
    // エラーはrequest.jsのインターセプターで表示済み
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f5f7fa 0%, #e8ecf0 100%);
}

.login-card {
  width: 400px;
  background: #ffffff;
  border-radius: 8px;
  padding: 40px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-title {
  font-size: 22px;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 6px;
}

.login-subtitle {
  font-size: 13px;
  color: #909399;
}

.login-button {
  width: 100%;
  margin-top: 8px;
  height: 44px;
  font-size: 15px;
}
</style>
