// src/api/calendar.js
import request from '@/utils/request.js'

/**
 * 寮割カレンダー情報取得
 * @param {{ region?: string, year: number, month: number }} params
 * @returns {Array} カレンダーデータ（寮ごとの入居者リスト）
 */
export function getCalendar(params) {
  return request.get('/api/calendar', { params })
}
