// src/api/costs.js
import request from '@/utils/request.js'

/**
 * 費用項目一覧取得
 * @param {number} dormId
 */
export function getCosts(dormId) {
  return request.get(`/api/dormitories/${dormId}/costs`)
}

/**
 * 費用項目登録
 * @param {number} dormId
 * @param {object} data - { cost_type, amount, start_month, end_month, notes }
 */
export function createCost(dormId, data) {
  return request.post(`/api/dormitories/${dormId}/costs`, data)
}

/**
 * 費用項目更新（変更履歴自動記録）
 * @param {number} dormId
 * @param {number} costId
 * @param {object} data
 */
export function updateCost(dormId, costId, data) {
  return request.put(`/api/dormitories/${dormId}/costs/${costId}`, data)
}

/**
 * 費用変更履歴取得
 * @param {number} dormId
 * @param {{ cost_type?: string }} params
 */
export function getCostHistory(dormId, params) {
  return request.get(`/api/dormitories/${dormId}/costs/history`, { params })
}

/**
 * 差額サマリー取得（原価合計・徴収額合計・差額）
 * @param {number} dormId
 * @param {{ start_month: string, end_month: string }} params
 */
export function getCostSummary(dormId, params) {
  return request.get(`/api/dormitories/${dormId}/costs/summary`, { params })
}

// ─────────────────────────────────────────
// 月次寮費計算 (Monthly Resident Cost)
// ─────────────────────────────────────────

/**
 * 月次寮費一覧取得
 * @param {{ target_month: string, name?: string }} params
 */
export function getMonthlyCosts(params) {
  return request.get('/api/costs/monthly', { params })
}

/**
 * 月次寮費再計算
 * @param {string} targetMonth - yyyy-MM
 */
export function recalculateMonthlyCosts(targetMonth) {
  return request.post('/api/costs/monthly/recalculate', { target_month: targetMonth })
}

/**
 * 月次寮費確定
 * @param {string} targetMonth - yyyy-MM
 */
export function confirmMonthlyCosts(targetMonth) {
  return request.post('/api/costs/monthly/confirm', { target_month: targetMonth })
}

/**
 * 寮費計算CSVエクスポート
 * @param {{ target_month: string }} params
 */
export function exportMonthlyCostCsv(params) {
  return request.get('/api/export/csv/monthly-cost', {
    params,
    responseType: 'blob'
  })
}
