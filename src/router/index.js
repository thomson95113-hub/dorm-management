// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/store/auth.js'

const routes = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/LoginView.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layout/Layout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/DashboardView.vue'),
        meta: { title: 'ダッシュボード' }
      },
      {
        path: 'calendar',
        name: 'Calendar',
        component: () => import('@/views/calendar/CalendarView.vue'),
        meta: { title: '寮割カレンダー' }
      },
      {
        path: 'employees',
        name: 'Employees',
        component: () => import('@/views/employees/EmployeesView.vue'),
        meta: { title: '社員管理' }
      },
      {
        path: 'residents',
        name: 'Residents',
        component: () => import('@/views/residents/ResidentsView.vue'),
        meta: { title: '入退寮管理' }
      },
      {
        path: 'vacancy',
        name: 'Vacancy',
        component: () => import('@/views/vacancy/VacancyView.vue'),
        meta: { title: '空室管理' }
      },
      {
        path: 'dormitories/:id/costs',
        name: 'DormitoryCosts',
        component: () => import('@/views/costs/DormitoryCostsView.vue'),
        meta: { title: '寮基本費用管理' }
      },
      {
        path: 'import',
        name: 'Import',
        component: () => import('@/views/csv/ImportView.vue'),
        meta: { title: 'CSVインポート' }
      },
      {
        path: 'export',
        name: 'Export',
        component: () => import('@/views/csv/ExportView.vue'),
        meta: { title: 'CSVエクスポート' }
      },
      {
        path: 'settings/warning',
        name: 'WarningSettings',
        component: () => import('@/views/settings/WarningSettingsView.vue'),
        meta: { title: '退寮警告設定' }
      },
      {
        path: 'print',
        name: 'Print',
        component: () => import('@/views/print/PrintView.vue'),
        meta: { title: '印刷プレビュー' }
      },
      {
        path: 'dormitories',
        name: 'Dormitories',
        component: () => import('@/views/dormitories/DormitoriesView.vue'),
        meta: { title: '寮管理' }
      },
      {
        path: 'dormitories/:id/rooms',
        name: 'DormitoryRooms',
        component: () => import('@/views/dormitories/RoomsView.vue'),
        meta: { title: '部屋管理' }
      },
      {
        path: 'equipment',
        name: 'Equipment',
        component: () => import('@/views/equipment/EquipmentView.vue'),
        meta: { title: '備品管理' }
      },
      {
        path: 'costs/monthly',
        name: 'MonthlyCost',
        component: () => import('@/views/costs/MonthlyCostView.vue'),
        meta: { title: '寮費計算' }
      },
      {
        path: 'settings/users',
        name: 'UserSettings',
        component: () => import('@/views/settings/UserSettingsView.vue'),
        meta: { title: '権限・設定' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// ナビゲーションガード：未ログイン時は /login へリダイレクト
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.meta.requiresAuth !== false

  if (requiresAuth && !authStore.isLoggedIn) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
  } else if (to.name === 'Login' && authStore.isLoggedIn) {
    next({ name: 'Dashboard' })
  } else {
    next()
  }
})

export default router
