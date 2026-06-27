// src/api/dormitories.js
import request from '@/utils/request.js'

// ─────────────────────────────────────────
// 寮 (Dormitories)
// ─────────────────────────────────────────

/**
 * 寮一覧取得
 * @param {{ region?: string, status?: string, keyword?: string }} params
 */
export function getDormitories(params) {
  return request.get('/api/dormitories', { params })
}

/**
 * 寮詳細1件取得
 * @param {number} id
 */
export function getDormitory(id) {
  return request.get(`/api/dormitories/${id}`)
}

/**
 * 寮新規登録
 * @param {object} data
 */
export function createDormitory(data) {
  return request.post('/api/dormitories', data)
}

/**
 * 寮更新
 * @param {number} id
 * @param {object} data
 */
export function updateDormitory(id, data) {
  return request.put(`/api/dormitories/${id}`, data)
}

/**
 * 寮削除
 * @param {number} id
 */
export function deleteDormitory(id) {
  return request.delete(`/api/dormitories/${id}`)
}

/**
 * 寮契約日付変更履歴取得
 * @param {number} dormitoryId
 */
export function getDormitoryContractHistory(dormitoryId) {
  return request.get(`/api/dormitories/${dormitoryId}/contract-history`)
}

// ─────────────────────────────────────────
// 部屋 (Rooms)
// ─────────────────────────────────────────

/**
 * 部屋一覧取得
 * @param {number} dormId
 */
export function getRooms(dormId) {
  return request.get(`/api/dormitories/${dormId}/rooms`)
}

/**
 * 部屋新規登録
 * @param {number} dormId
 * @param {object} data
 */
export function createRoom(dormId, data) {
  return request.post(`/api/dormitories/${dormId}/rooms`, data)
}

/**
 * 部屋更新
 * @param {number} dormId
 * @param {number} roomId
 * @param {object} data
 */
export function updateRoom(dormId, roomId, data) {
  return request.put(`/api/dormitories/${dormId}/rooms/${roomId}`, data)
}

/**
 * 部屋削除
 * @param {number} dormId
 * @param {number} roomId
 */
export function deleteRoom(dormId, roomId) {
  return request.delete(`/api/dormitories/${dormId}/rooms/${roomId}`)
}
