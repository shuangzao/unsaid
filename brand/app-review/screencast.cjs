const { chromium } = require('playwright-core')

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome',
    args: ['--no-sandbox'],
  })
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: __dirname, size: { width: 390, height: 844 } },
  })
  const page = await context.newPage()
  await page.goto('http://127.0.0.1:3199/write', { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {})
  await page.waitForTimeout(2500)
  const editor = page.locator('.unsaid-editor').first()
  await editor.click()
  await page.keyboard.type('Kadang yang paling berat bukan masalahnya, tapi tidak punya tempat untuk mengatakannya. #gal', { delay: 45 })
  await page.waitForTimeout(2500)
  const suggestion = page.locator('.unsaid-suggestion-item').first()
  if (await suggestion.count()) {
    await suggestion.click()
    await page.waitForTimeout(1500)
  }
  await page.keyboard.type(' @unsaid.official.menfess', { delay: 45 })
  await page.waitForTimeout(2500)
  await page.screenshot({ path: __dirname + '/screencast-editor.png' })
  await context.close()
  await browser.close()
  console.log('done')
})().catch((e) => { console.error(e.message); process.exit(1) })
