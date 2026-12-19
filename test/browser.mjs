import { launch } from '../scripts/chrome.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('artifacts', { recursive: true })
const browser = await launch()
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 930 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = new URL('../dist/FocusArc.html', import.meta.url).href
  await page.goto(url)
  page.setDefaultTimeout(4000)
  await page.screenshot({ path: 'artifacts/demo.png' })

  const count = () => page.locator('#issues button').count()
  assert.equal(await count(), 6)
  await page.click('#start')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), '预约席位 ↗')
  await page.keyboard.press('Tab')
  assert.match(await page.innerText('#trail'), /1.*2/)
  await page.keyboard.press('Escape')
  for (let i = 5; i >= 0; i--) {
    await page.click('#fix')
    assert.equal(await count(), i)
  }
  await page.click('#back')
  assert.equal(await count(), 6)
  await page.click('#paste')
  await page.fill(
    '#source',
    '<label for="x">Name</label><input id="x"><b id="x">B</b><script>window.pwned=true</script><img src="https://invalid.example/pixel" onerror="alert(1)"><button id="action" aria-labelledby="missing"></button>',
  )
  await page.click('#run')
  assert.equal(await count(), 4)
  assert.equal(await page.locator('#example script, #example [onerror]').count(), 0)
  assert.equal(await page.evaluate(() => window.pwned), undefined)
  assert.equal(
    await page
      .locator('#example img')
      .getAttribute('src')
      .then((v) => v.startsWith('data:')),
    true,
  )
  const wait = page.waitForEvent('download')
  await page.click('#export')
  assert.equal((await wait).suggestedFilename(), 'focusarc.json')
  await page.click('#reset')
  const sample = await browser.newPage()
  await sample.setContent(
    '<body><button></button><button style="background:linear-gradient(blue,white)">Next</button></body>',
  )
  await sample.addScriptTag({ path: 'dist/extension/panel.js' })
  assert.equal(await sample.locator('focus-arc-panel').count(), 1)
  await sample.addScriptTag({ path: 'dist/extension/panel.js' })
  assert.equal(await sample.locator('focus-arc-panel').count(), 0)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await page.screenshot({ path: 'artifacts/mobile.png' })
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
    'mobile overflow',
  )
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
