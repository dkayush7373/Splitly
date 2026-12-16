import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.on('pageerror', console.error)
page.on('console', (m) => {
  if (m.type() !== 'debug') console.log(m.text().slice(0, 400))
})
await page.goto('http://localhost:3000', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await page.screenshot({ path: '/tmp/site.png' })
await page.setViewportSize({ width: 390, height: 844 })
await page.waitForTimeout(400)
await page.screenshot({ path: '/tmp/mobile.png' })
for (const width of [768, 1024, 1280, 320]) {
  await page.setViewportSize({ width, height: 900 })
  await page.waitForTimeout(300)
  await page.screenshot({ path: '/tmp/site' + width + '.png' })
}
await page.setViewportSize({ width: 1440, height: 1000 })
await page.waitForTimeout(400)
console.log(await page.evaluate(() => document.querySelector('canvas').width))
const { writeFileSync } = await import('node:fs')
writeFileSync(
  '/tmp/ring.png',
  Buffer.from(
    await page.evaluate(() => document.querySelector('canvas').toDataURL().split(',')[1]),
    'base64',
  ),
)
await browser.close()
