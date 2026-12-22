import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { build } from 'esbuild'
import { chromium } from 'playwright'

test('a queued Explorer render preserves a newer address-bar focus choice', async () => {
  const result = await build({
    bundle: true,
    entryPoints: [fileURLToPath(new URL('../../renderer-process/src/parts/Viewlet/Viewlet.ts', import.meta.url))],
    external: ['node:*', 'electron', 'ws'],
    format: 'iife',
    globalName: 'Viewlet',
    write: false,
  })
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ content: result.outputFiles[0].text })
    const transaction = await page.evaluate(() => {
      const viewlet = (globalThis as any).Viewlet
      viewlet.createFunctionalRoot('Explorer', 901, true)
      viewlet.executeCommands([['Viewlet.appendToBody', 901]])
      const explorer = document.body.firstElementChild as HTMLElement
      explorer.className = 'Explorer'
      explorer.tabIndex = 0
      const address = document.createElement('input')
      address.name = 'address'
      document.body.append(address)
      explorer.focus()
      return viewlet.queueCommands(901, [
        ['Viewlet.setBounds', 901, 0, 0, 321, 100],
        ['Viewlet.focusSelector', 901, '.Explorer'],
      ])
    })
    await page.locator('[name="address"]').fill('known')
    await page.evaluate((id) => (globalThis as any).Viewlet.commitPending(901, id), transaction)
    assert.equal(await page.locator('[name="address"]').evaluate((input) => document.activeElement === input), true)
    assert.equal(await page.locator('[name="address"]').inputValue(), 'known')
    assert.equal(await page.locator('.Explorer').evaluate((element) => element.style.width), '321px')
  } finally {
    await browser.close()
  }
})

test('a queued quick input takes focus when the window becomes active again before it commits', async () => {
  const result = await build({
    bundle: true,
    entryPoints: [fileURLToPath(new URL('../../renderer-process/src/parts/Viewlet/Viewlet.ts', import.meta.url))],
    external: ['node:*', 'electron', 'ws'],
    format: 'iife',
    globalName: 'Viewlet',
    write: false,
  })
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ content: result.outputFiles[0].text })
    await page.evaluate(() => {
      const { FocusEvent, Viewlet: viewlet } = globalThis as any
      const message = document.createElement('input')
      message.name = 'message'
      document.body.append(message)
      message.focus()
      viewlet.createFunctionalRoot('QuickPick', 902, true)
      viewlet.executeCommands([['Viewlet.appendToBody', 902]])
      const input = document.createElement('input')
      input.name = 'branch'
      document.body.lastElementChild!.append(input)
      const transaction = viewlet.queueCommands(902, [['Viewlet.focusElementByName', 902, 'branch']])
      // Browsers repeat focusin for the active element when a native dialog closes.
      message.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      viewlet.commitPending(902, transaction)
    })
    await page.keyboard.type('feature/a')
    assert.equal(await page.locator('[name="branch"]').inputValue(), 'feature/a')
    assert.equal(await page.locator('[name="message"]').inputValue(), '')
  } finally {
    await browser.close()
  }
})
