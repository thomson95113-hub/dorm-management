import { chromium } from 'playwright'

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })

await context.addInitScript(() => {
  localStorage.setItem('auth_token', 'preview-token')
  localStorage.setItem('auth_user', JSON.stringify({ name: '管理者' }))
})

const page = await context.newPage()

// ダッシュボード
await page.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle' })
await page.waitForTimeout(2000)
await page.screenshot({ path: 'ss-dashboard-new.png', fullPage: true })
console.log('撮影完了: ss-dashboard-new.png')

// 寮一覧
await page.goto('http://localhost:3000/dormitories', { waitUntil: 'networkidle' })
await page.waitForTimeout(2000)
await page.screenshot({ path: 'ss-dormitories-new.png', fullPage: true })
console.log('撮影完了: ss-dormitories-new.png')

// 寮新規作成モーダル
await page.click('button:has-text("新規登録")')
await page.waitForTimeout(800)
await page.screenshot({ path: 'ss-dormitory-create-modal.png', fullPage: true })
console.log('撮影完了: ss-dormitory-create-modal.png')

await browser.close()
