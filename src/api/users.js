// src/api/users.js
import request from '@/utils/request.js'

/**
 * ユーザー一覧取得
 * @param {{ keyword?: string }} params
 */
export function getUsers(params) {
  return request.get('/api/users', { params })
}

/**
 * ユーザー新規登録
 * @param {object} data - { username, password, employee_id, role, status }
 */
export function createUser(data) {
  return request.post('/api/users', data)
}

/**
 * ユーザー更新（楽観ロック: versionを含めて送信）
 * @param {number} id
 * @param {object} data - { employee_id, role, status, password, version }
 */
export function updateUser(id, data) {
  return request.put(`/api/users/${id}`, data)
}

/**
 * ユーザー削除（無効化）
 * @param {number} id
 */
export function deleteUser(id) {
  return request.delete(`/api/users/${id}`)
}
