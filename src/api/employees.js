// src/api/employees.js
import request from '@/utils/request.js'

/**
 * 社員一覧取得
 * @param {{ keyword?: string, department_id?: number, status?: string }} params
 */
export function getEmployees(params) {
  return request.get('/api/employees', { params })
}

/**
 * 社員新規登録
 * @param {object} data
 */
export function createEmployee(data) {
  return request.post('/api/employees', data)
}

/**
 * 社員情報更新（楽観ロック: versionを含めて送信）
 * @param {number} id
 * @param {object} data - { version, ...fields }
 */
export function updateEmployee(id, data) {
  return request.put(`/api/employees/${id}`, data)
}

/**
 * 社員削除
 * @param {number} id
 */
export function deleteEmployee(id) {
  return request.delete(`/api/employees/${id}`)
}

/**
 * 氏名で社員番号を引き当てる（入退寮登録のオートフィル用）
 * @param {string} name
 */
export function lookupEmployeeNo(name) {
  return request.get('/api/employees/lookup', { params: { name } })
}
