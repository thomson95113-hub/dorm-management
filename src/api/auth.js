// src/api/auth.js
import request from '@/utils/request.js'

/**
 * ログイン
 * @param {{ username: string, password: string }} credentials
 * @returns {{ token: string, user: object }}
 */
export function loginApi(credentials) {
  return request.post('/api/auth/login', credentials)
}

/**
 * ログアウト
 */
export function logoutApi() {
  return request.post('/api/auth/logout')
}
