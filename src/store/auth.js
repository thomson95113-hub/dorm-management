// src/store/auth.js
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { loginApi } from '@/api/auth.js'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('auth_token') || null)
  const user = ref(
    localStorage.getItem('auth_user')
      ? JSON.parse(localStorage.getItem('auth_user'))
      : null
  )

  const isLoggedIn = computed(() => !!token.value)

  async function login(credentials) {
    // res = { code: 200, msg: "...", data: { token: "...", user: {...} } }
    const res = await loginApi(credentials)
    const { token: newToken, user: newUser } = res.data
    token.value = newToken
    user.value = newUser
    localStorage.setItem('auth_token', newToken)
    localStorage.setItem('auth_user', JSON.stringify(newUser))
    return res.data
  }

  function logout() {
    token.value = null
    user.value = null
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
  }

  return {
    token,
    user,
    isLoggedIn,
    login,
    logout
  }
})
