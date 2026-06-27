// src/api/equipment.js
import request from '@/utils/request.js'

/**
 * 備品一覧取得
 * @param {{ name?: string, category?: string, status?: string, dorm_id?: number }} params
 */
export function getEquipments(params) {
  return request.get('/api/equipment', { params })
}

/**
 * 備品登録
 * @param {object} data - { name, category, purchase_date, purchase_cost, dorm_id, status, note }
 */
export function createEquipment(data) {
  return request.post('/api/equipment', data)
}

/**
 * 備品更新
 * @param {number} id
 * @param {object} data
 */
export function updateEquipment(id, data) {
  return request.put(`/api/equipment/${id}`, data)
}

/**
 * 備品削除
 * @param {number} id
 */
export function deleteEquipment(id) {
  return request.delete(`/api/equipment/${id}`)
}

/**
 * 寮別備品費用集計取得
 * @returns {{ dorm_id, dorm_name, count, total_cost }[]}
 */
export function getEquipmentSummaryByDorm() {
  return request.get('/api/equipment/summary-by-dorm')
}
