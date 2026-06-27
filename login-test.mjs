import { chromium } from 'playwright'

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

await page.goto('http://localhost:3001/login', { waitUntil: 'networkidle' })
await page.fill('input[placeholder="ユーザー名を入力"]', 'cnc')
await page.fill('input[placeholder="パスワードを入力"]', 'cnc123')
await page.click('button:has-text("ログイン")')
await page.waitForTimeout(1500)
console.log('URL after login:', page.url())
await page.screenshot({ path: 'ss-login-cnc-dashboard.png', fullPage: true })
console.log('撮影完了: ss-login-cnc-dashboard.png')

await browser.close()
