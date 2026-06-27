// src/api/departments.js
import request from '@/utils/request.js'

/**
 * 所属マスタ一覧取得
 */
export function getDepartments() {
  return request.get('/api/departments')
}
