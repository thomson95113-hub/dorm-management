import { chromium } from 'playwright'

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })

// localStorageにダミートークンを注入してルートガードをバイパス
await context.addInitScript(() => {
  localStorage.setItem('auth_token', 'preview-token')
  localStorage.setItem('auth_user', JSON.stringify({ name: '管理者' }))
})

const page = await context.newPage()

// ログイン画面（トークンなし状態で別ページ）
const loginPage = await context.newPage()
await loginPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' })
await loginPage.waitForTimeout(1500)
await loginPage.screenshot({ path: 'ss-login.png', fullPage: true })
console.log('撮影完了: ss-login.png')
await loginPage.close()

// 認証済みページ一覧
const screens = [
  { url: 'http://localhost:3000/dashboard', file: 'ss-dashboard.png' },
  { url: 'http://localhost:3000/calendar', file: 'ss-calendar.png' },
  { url: 'http://localhost:3000/employees', file: 'ss-employees.png' },
  { url: 'http://localhost:3000/residents', file: 'ss-residents.png' },
  { url: 'http://localhost:3000/vacancy', file: 'ss-vacancy.png' },
  { url: 'http://localhost:3000/import', file: 'ss-import.png' },
  { url: 'http://localhost:3000/export', file: 'ss-export.png' },
  { url: 'http://localhost:3000/settings/warning', file: 'ss-warning.png' },
  { url: 'http://localhost:3000/print', file: 'ss-print.png' },
  { url: 'http://localhost:3000/dormitories/1/costs', file: 'ss-costs.png' },
  { url: 'http://localhost:3000/dormitories', file: 'ss-dormitories.png' },
  { url: 'http://localhost:3000/dormitories/1/rooms', file: 'ss-rooms.png' },
  { url: 'http://localhost:3000/equipment', file: 'ss-equipment.png' },
]

for (const { url, file } of screens) {
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(2000)
  await page.screenshot({ path: file, fullPage: true })
  console.log(`撮影完了: ${file}`)
}

await browser.close()
