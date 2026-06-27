// src/api/settings.js
import request from '@/utils/request.js'

/**
 * 警告日数設定取得
 * @returns {{ warning_days: number }}
 */
export function getWarningSettings() {
  return request.get('/api/settings/warning')
}

/**
 * 警告日数設定保存
 * @param {{ warning_days: number }} data
 */
export function saveWarningSettings(data) {
  return request.put('/api/settings/warning', data)
}
