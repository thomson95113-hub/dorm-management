// src/utils/request.js
import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// リクエストインターセプター：Authorizationヘッダーにトークン付与
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// レスポンスインターセプター
request.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response

      // 401: 未認証 → ログインへリダイレクト
      if (status === 401) {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        window.location.href = '/login'
        return Promise.reject(error)
      }

      // 409: 楽観ロック競合
      if (status === 409) {
        ElMessage.error('他のユーザーが同時に変更しました。最新データを再取得して再度お試しください。')
        return Promise.reject(error)
      }

      // エラーメッセージ表示（バックエンドは msg フィールドで返す）
      const message =
        data?.msg ||
        data?.message ||
        `エラーが発生しました（${status}）`

      ElMessage.error(message)
    } else if (error.request) {
      ElMessage.error('サーバーに接続できませんでした。ネットワーク環境をご確認ください。')
    } else {
      ElMessage.error('リクエストの送信中にエラーが発生しました。')
    }

    return Promise.reject(error)
  }
)

export default request
