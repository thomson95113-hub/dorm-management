// src/api/residents.js
import request from '@/utils/request.js'

/**
 * 入居者一覧取得
 * @param {{ dorm_id?: number, year?: number, month?: number }} params
 */
export function getResidents(params) {
  return request.get('/api/residents', { params })
}

/**
 * 入居者登録（重複チェックを含む）
 * @param {object} data
 */
export function createResident(data) {
  return request.post('/api/residents', data)
}

/**
 * 入居情報更新（楽観ロック: versionを含めて送信）
 * @param {number} id
 * @param {object} data - { version, ...fields }
 */
export function updateResident(id, data) {
  return request.put(`/api/residents/${id}`, data)
}

/**
 * 入居情報削除
 * @param {number} id
 */
export function deleteResident(id) {
  return request.delete(`/api/residents/${id}`)
}
