// src/api/csv.js
import request from '@/utils/request.js'

/**
 * CSVインポート（一時テーブル格納 + バリデーション）
 * @param {FormData} formData - fileを含むFormData
 */
export function importCsv(formData) {
  return request.post('/api/import/csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

/**
 * バリデーション合格データの本登録
 * @param {{ import_id: string }} data - importセッションID
 */
export function commitImport(data) {
  return request.post('/api/import/csv/commit', data)
}

/**
 * 寮費CSVエクスポート
 * @param {{ start_date: string, end_date: string, dorm_id?: number, region?: string }} params
 */
export function exportFeesCsv(params) {
  return request.get('/api/export/csv/fees', {
    params,
    responseType: 'blob'
  })
}

/**
 * 履歴CSVエクスポート
 * @param {{ start_date: string, end_date: string, dorm_id?: number, region?: string }} params
 */
export function exportHistoryCsv(params) {
  return request.get('/api/export/csv/history', {
    params,
    responseType: 'blob'
  })
}

/**
 * 差額（雑収入・雑損失）CSVエクスポート
 * @param {{ start_date: string, end_date: string, dorm_id?: number, region?: string }} params
 */
export function exportDiffCsv(params) {
  return request.get('/api/export/csv/diff', {
    params,
    responseType: 'blob'
  })
}
