<!-- src/layout/Layout.vue -->
<template>
  <div class="layout-wrapper" :class="themeClass">
    <!-- サイドバー -->
    <aside class="sidebar">
      <div class="sidebar-logo">
        <span class="logo-badge">寮</span>
        <span class="logo-text">寮管理システム</span>
      </div>

      <el-menu
        class="sidebar-menu"
        :default-active="activeMenu"
        :default-openeds="['dormitory', 'movein', 'cost', 'import', 'system']"
        :background-color="menuColors.bg"
        :text-color="menuColors.text"
        :active-text-color="menuColors.activeText"
        router
      >
        <el-menu-item index="/dashboard">
          <el-icon><Odometer /></el-icon>
          <span>ダッシュボード</span>
        </el-menu-item>

        <el-sub-menu index="dormitory">
          <template #title>
            <el-icon><OfficeBuilding /></el-icon>
            <span>寮管理</span>
          </template>
          <el-menu-item index="/calendar">
            <el-icon><Calendar /></el-icon>寮割カレンダー
          </el-menu-item>
          <el-menu-item index="/dormitories">
            <el-icon><Grid /></el-icon>寮一覧
          </el-menu-item>
          <el-menu-item index="/employees">
            <el-icon><User /></el-icon>社員管理
          </el-menu-item>
          <el-menu-item index="/equipment">
            <el-icon><Box /></el-icon>備品管理
          </el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="movein">
          <template #title>
            <el-icon><Tickets /></el-icon>
            <span>入退寮管理</span>
          </template>
          <el-menu-item index="/residents">
            <el-icon><DocumentChecked /></el-icon>入居管理
          </el-menu-item>
          <el-menu-item index="/vacancy">
            <el-icon><Key /></el-icon>空室管理
          </el-menu-item>
          <el-menu-item index="/settings/warning">
            <el-icon><Bell /></el-icon>警告管理
          </el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="cost">
          <template #title>
            <el-icon><Money /></el-icon>
            <span>寮費管理</span>
          </template>
          <el-menu-item index="/costs/monthly">
            <el-icon><Wallet /></el-icon>寮費計算
          </el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="import">
          <template #title>
            <el-icon><UploadFilled /></el-icon>
            <span>取込処理</span>
          </template>
          <el-menu-item index="/import">
            <el-icon><Upload /></el-icon>取込管理
          </el-menu-item>
          <el-menu-item index="/export">
            <el-icon><Download /></el-icon>CSVエクスポート
          </el-menu-item>
          <el-menu-item index="/print">
            <el-icon><Printer /></el-icon>印刷
          </el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="system">
          <template #title>
            <el-icon><Lock /></el-icon>
            <span>システム設定</span>
          </template>
          <el-menu-item index="/settings/users">
            <el-icon><Setting /></el-icon>権限・設定
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </aside>

    <!-- メインエリア -->
    <div class="main-wrapper">
      <!-- トップバー -->
      <header class="topbar">
        <div class="topbar-left">
          <span class="page-title">{{ currentPageTitle }}</span>
        </div>
        <div class="topbar-right">
          <!-- フォントサイズ調節（5段階バー） -->
          <el-tooltip
            content="文字サイズ調整（5段階）"
            placement="bottom"
            :show-after="400"
          >
            <div class="font-size-ctrl">
              <span class="fz-label-a">A</span>
              <button
                v-for="lv in 5"
                :key="lv"
                class="fz-btn"
                :class="{ 'fz-btn--active': fontLevel === lv }"
                @click.stop="setFontLevel(lv)"
                :aria-label="`文字サイズ ${ ['小', 'やや小', '標準', 'やや大', '大'][lv - 1] }`"
              />
            </div>
          </el-tooltip>

          <el-divider direction="vertical" style="height:20px;margin:0 8px" />

          <!-- テーマ切替スイッチ -->
          <div class="theme-toggle-wrap">
            <el-icon class="theme-icon"><Sunny /></el-icon>
            <el-switch
              v-model="isDark"
              @change="onThemeChange"
              :active-color="isDark ? '#3b6cf4' : '#3b6cf4'"
              inactive-color="#dcdfe6"
              style="--el-switch-on-color: #3b6cf4"
            />
            <el-icon class="theme-icon"><Moon /></el-icon>
          </div>

          <el-divider direction="vertical" style="height:20px;margin:0 4px" />

          <span class="user-name">{{ authStore.user?.name || authStore.user?.username }}</span>
          <el-button
            size="small"
            text
            @click="handleLogout"
            class="logout-btn"
          >
            <el-icon><SwitchButton /></el-icon>
            ログアウト
          </el-button>
        </div>
      </header>

      <!-- コンテンツ -->
      <main class="main-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/store/auth.js'
import { ElMessageBox } from 'element-plus'
import {
  Odometer, OfficeBuilding, Tickets, Money, UploadFilled, Lock, SwitchButton,
  Calendar, Grid, User, Box, DocumentChecked, Key, Bell, Wallet,
  Upload, Download, Printer, Setting, Sunny, Moon
} from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

// ─── フォントサイズ管理 ────────────────────
// body.style.zoom で全要素を一括スケール。El-Plusのpx固定値にも確実に効く。
// Level 1〜5: zoom 0.857 / 1.0 / 1.143（標準・スクロールなし基準）/ 1.286 / 1.429
// html { overflow: hidden } により標準(Level3)以上でもページスクロールバーは出ない
const ZOOM_LEVELS = [0.857, 1.0, 1.143, 1.286, 1.429]
const FONT_LEVEL_KEY = 'dorm-app-font-level'
const fontLevel = ref(parseInt(localStorage.getItem(FONT_LEVEL_KEY) || '3'))

function applyZoom(level) {
  const zoom = ZOOM_LEVELS[level - 1]
  document.body.style.zoom = String(zoom)
  // zoom > 1 のとき body が物理的に viewport を超えて下部が切れる問題を補正。
  // レイアウトルートの高さを viewport/zoom に設定することで物理的に 100vh に収める。
  document.documentElement.style.setProperty(
    '--app-height',
    `${(100 / zoom).toFixed(4)}vh`
  )
}

function setFontLevel(level) {
  fontLevel.value = level
  localStorage.setItem(FONT_LEVEL_KEY, String(level))
  applyZoom(level)
}

onMounted(() => {
  applyZoom(fontLevel.value)
})

// ─── テーマ管理 ──────────────────────────
const STORAGE_KEY = 'dorm-app-theme'
const isDark = ref(localStorage.getItem(STORAGE_KEY) !== 'light')

const themeClass = computed(() => isDark.value ? 'theme-dark' : 'theme-light')

function onThemeChange(val) {
  localStorage.setItem(STORAGE_KEY, val ? 'dark' : 'light')
}

// el-menu に渡す色をテーマ別に切替
const menuColors = computed(() => isDark.value
  ? { bg: '#1c2440', text: '#aab4d4', activeText: '#ffffff' }
  : { bg: '#ffffff', text: '#5c6b8a', activeText: '#3b6cf4' }
)

// ─── ルーティング ────────────────────────
const currentPageTitle = computed(() => route.meta?.title || '')

const activeMenu = computed(() => {
  const path = route.path
  if (path.startsWith('/dormitories'))    return '/dormitories'
  if (path.startsWith('/costs'))          return '/costs/monthly'
  if (path.startsWith('/settings/users')) return '/settings/users'
  if (path.startsWith('/settings'))       return '/settings/warning'
  return path
})

async function handleLogout() {
  try {
    await ElMessageBox.confirm('ログアウトしますか？', '確認', {
      confirmButtonText: 'ログアウト',
      cancelButtonText: 'キャンセル',
      type: 'warning'
    })
    authStore.logout()
    router.push('/login')
  } catch {
    // キャンセル時は何もしない
  }
}
</script>

<style scoped>
/* ─── レイアウト基盤 ──────────────────── */
.layout-wrapper {
  display: flex;
  /* zoom 補正: body.style.zoom > 1 のとき 100vh は物理的に viewport を超える。
     JS が --app-height = 100/zoom vh を設定し、物理的にちょうど viewport に収める */
  height: var(--app-height, 100vh);
  overflow: hidden;
}

/* ─── サイドバー共通 ─────────────────── */
.sidebar {
  width: 220px;
  min-width: 220px;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  transition: background-color 0.25s, box-shadow 0.25s;
}

.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 16px;
  flex-shrink: 0;
}

.logo-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  background-color: var(--color-primary);
  color: #ffffff;
  font-size: 15px;
  font-weight: 700;
  border-radius: 6px;
}

.sidebar-menu {
  flex: 1;
  border-right: none !important;
}

/* サブメニュー項目のアイコン整列 */
.sidebar-menu :deep(.el-menu-item),
.sidebar-menu :deep(.el-sub-menu__title) {
  font-size: 13px;
  height: 42px;
  line-height: 42px;
  display: flex;
  align-items: center;
  gap: 4px;
}

/* ─── ダークテーマ（藍染めパレット）──────
   表面レイヤー:
     サブメニュー   #18243e  ← 最暗層
     メインコンテンツ #1b2640 ← 背景
     サイドバー/TB   #1e2d4a ← 中間層
     カード          #243558 ← 浮上面
   ────────────────────────────────────── */
.theme-dark .sidebar {
  background-color: #1e2d4a;
}

.theme-dark .sidebar-logo {
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
}

.theme-dark .logo-text {
  color: #e0e6f5;
  font-size: 15px;
  font-weight: 600;
}

.theme-dark .sidebar-menu :deep(.el-menu) {
  background-color: #1e2d4a !important;
}

.theme-dark .sidebar-menu :deep(.el-menu-item:hover),
.theme-dark .sidebar-menu :deep(.el-sub-menu__title:hover) {
  background-color: rgba(255, 255, 255, 0.07) !important;
  color: #e8edf8 !important;
}

.theme-dark .sidebar-menu :deep(.el-menu-item.is-active) {
  background-color: #2f4a85 !important;
  border-left: 3px solid #5b82e8;
  color: #ffffff !important;
}

/* ダーク：サブメニュー展開時の背景（階層を深くして奥行きを出す） */
.theme-dark .sidebar-menu :deep(.el-sub-menu .el-menu) {
  background-color: #18243e !important;
}

/* ダーク：サブメニュータイトルの色 */
.theme-dark .sidebar-menu :deep(.el-sub-menu__title) {
  color: #9aaac8 !important;
}
.theme-dark .sidebar-menu :deep(.el-sub-menu__title .el-icon) {
  color: #9aaac8 !important;
}
.theme-dark .sidebar-menu :deep(.el-menu-item .el-icon) {
  color: #9aaac8;
}
.theme-dark .sidebar-menu :deep(.el-menu-item.is-active .el-icon) {
  color: #ffffff !important;
}

/* ─── ライトテーマ ───────────────────── */
.theme-light .sidebar {
  background-color: #ffffff;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.06);
}

.theme-light .sidebar-logo {
  border-bottom: 1px solid #e4e7ed;
}

.theme-light .logo-text {
  color: #1c2440;
  font-size: 15px;
  font-weight: 600;
}

.theme-light .sidebar-menu :deep(.el-menu) {
  background-color: #ffffff !important;
}

.theme-light .sidebar-menu :deep(.el-menu-item:hover),
.theme-light .sidebar-menu :deep(.el-sub-menu__title:hover) {
  background-color: #f0f4ff !important;
  color: #3b6cf4 !important;
}

.theme-light .sidebar-menu :deep(.el-menu-item.is-active) {
  background-color: #eff3ff !important;
  border-left: 3px solid #3b6cf4;
  color: #3b6cf4 !important;
}

/* ライト：サブメニューヘッダー */
.theme-light .sidebar-menu :deep(.el-sub-menu__title) {
  color: #303133 !important;
  font-weight: 600;
}

/* ライト：サブメニュー展開時の背景 */
.theme-light .sidebar-menu :deep(.el-sub-menu .el-menu) {
  background-color: #fafbff !important;
}

/* ─── トップバー共通 ─────────────────── */
.main-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

.topbar {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  flex-shrink: 0;
  transition: background-color 0.25s, border-color 0.25s;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* フォントサイズ調節バー */
.font-size-ctrl {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 22px;
  padding-bottom: 2px;
  cursor: default;
}

/* "A" ラベル（視覚的ヒント） */
.fz-label-a {
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
  margin-right: 3px;
  user-select: none;
  align-self: flex-end;
  margin-bottom: 0px;
}

.theme-dark .fz-label-a  { color: #aab4d4; }
.theme-light .fz-label-a { color: #909399; }

.fz-btn {
  border: none;
  border-radius: 2px;
  cursor: pointer;
  padding: 0;
  width: 4px;
  background: rgba(170, 180, 212, 0.5);
  transition: background 0.15s;
}

/* span.fz-label-a が1番目の子なのでボタンは2〜6番目 */
.fz-btn:nth-child(2) { height: 8px; }
.fz-btn:nth-child(3) { height: 10px; }
.fz-btn:nth-child(4) { height: 13px; }
.fz-btn:nth-child(5) { height: 16px; }
.fz-btn:nth-child(6) { height: 20px; }

.fz-btn--active {
  background: #3b6cf4 !important;
}

.fz-btn:hover {
  background: rgba(170, 180, 212, 0.9);
}

.fz-btn--active:hover {
  background: #5a85f6 !important;
}

/* テーマ別バー色 */
.theme-light .fz-btn {
  background: rgba(96, 98, 102, 0.3);
}

.theme-light .fz-btn:hover {
  background: rgba(96, 98, 102, 0.6);
}

/* テーマ切替スイッチ */
.theme-toggle-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}

.theme-icon {
  font-size: 15px;
  transition: color 0.2s;
}

/* ─── ダーク：トップバー ─────────────── */
.theme-dark .topbar {
  background-color: #1e2d4a;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.theme-dark .page-title  { color: #e0e6f5; }
.theme-dark .user-name   { color: #9aaac8; font-size: 13px; }
.theme-dark .logout-btn  { color: #9aaac8; font-size: 13px; }
.theme-dark .logout-btn:hover { color: #e0e6f5; }
.theme-dark .theme-icon  { color: #9aaac8; }

/* ─── ライト：トップバー ─────────────── */
.theme-light .topbar {
  background-color: #ffffff;
  border-bottom: 1px solid #e4e7ed;
}

.theme-light .page-title  { color: #303133; font-size: 16px; font-weight: 600; }
.theme-light .user-name   { color: #606266; font-size: 13px; }
.theme-light .logout-btn  { color: #606266; font-size: 13px; }
.theme-light .logout-btn:hover { color: #3b6cf4; }
.theme-light .theme-icon  { color: #606266; }

/* ─── メインコンテンツ ───────────────── */
/* テーマに関わらず常にライト配色を維持する */
.main-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
  background-color: #f5f7fa;
}
</style>
