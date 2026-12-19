import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
mkdirSync('artifacts', { recursive: true })
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
const extension = resolve('dist/extension')
const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html')
  res.end(
    '<html><body style="background:white"><h1>Audit playground</h1><input placeholder="Email"><button>Submit</button><p style="color:#aaa">Fine print</p></body></html>',
  )
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let ctx
try {
  ctx = await chromium.launchPersistentContext('', {
    headless: true,
    executablePath: process.env.CHROMIUM_PATH,
    args: [
      '--disable-extensions-except=' + extension,
      '--load-extension=' + extension,
      '--headless=new',
      '--enable-unsafe-extension-debugging',
    ],
  })
  let [sw] = ctx.serviceWorkers()
  if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 6000 })
  assert.equal(await sw.evaluate(() => chrome.runtime.getManifest().name), 'FocusArc')
  console.log('MV3 worker loaded')
  const page = ctx.pages()[0] || (await ctx.newPage())
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.bringToFront()
  const id = new URL(sw.url()).hostname
  const control = await ctx.browser().newBrowserCDPSession()
  const { targetInfos } = await control.send('Target.getTargets', { filter: [{ type: 'tab' }] })
  const { targetId } = targetInfos.find((x) => x.url === page.url()) ?? targetInfos[0]
  const action = () => control.send('Extensions.triggerAction', { id, targetId })
  await action()
  await page.locator('focus-arc-panel').waitFor({ state: 'attached', timeout: 3500 })
  await page.screenshot({ path: 'artifacts/panel.png' })
  await action()
  await page.locator('focus-arc-panel').waitFor({ state: 'detached', timeout: 3000 })
  console.log('Extension invoked and dismissed')
} finally {
  await ctx?.close()
  server.close()
}
