import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { chromium, type Browser } from 'playwright'

const Escape = '\u{1B}'
const ControlC = '\u{3}'
const ControlP = '\u{10}'

let browser: Browser
let bundle: string
let css: string

before(async () => {
  const result = await build({
    bundle: true,
    format: 'iife',
    globalName: 'ViewletTerminal',
    plugins: [
      {
        name: 'capture-terminal-commands',
        setup(builder) {
          builder.onResolve({ filter: /ForwardCommand\.ts$/ }, () => ({ namespace: 'test', path: 'commands' }))
          builder.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
            contents: `
              export const handleInput = (uid, data) => globalThis.inputs.push([uid, data])
              export const handleLink = (uid, uri) => globalThis.links.push([uid, uri])
              export const resize = () => {}
            `,
          }))
        },
      },
    ],
    stdin: {
      contents: `
        export * from './ViewletTerminal2/ViewletTerminal2.ts'
        export * as KeyBindingsState from './KeyBindingsState/KeyBindingsState.ts'
        export { KeyCode, KeyModifier } from '@lvce-editor/constants'
      `,
      loader: 'ts',
      resolveDir: fileURLToPath(new URL('../../renderer-process/src/parts/', import.meta.url)),
    },
    write: false,
  })
  bundle = result.outputFiles[0].text
  css = await readFile(new URL(import.meta.resolve('@xterm/xterm/css/xterm.css')), 'utf8')
  browser = await chromium.launch({ headless: true })
})

after(async () => {
  await browser?.close()
})

for (const modifiers of [[], ['Control'], ['Alt']]) {
  test(`opening a terminal link with ${modifiers[0] || 'no modifier'} sends no shell input`, async () => {
    const page = await browser.newPage()
    try {
      await page.setContent('<div></div>')
      await page.addStyleTag({ content: `${css} .XtermTerminal { width: 800px; height: 340px; }` })
      await page.addScriptTag({ content: bundle })
      await page.evaluate(`(async () => {
        globalThis.inputs = []
        globalThis.links = []
        globalThis.state = ViewletTerminal.create()
        document.body.append(state.$Viewlet)
        ViewletTerminal.attachEvents(state)
        await ViewletTerminal.setTerminal(state, 42)
        await new Promise(resolve => state.terminal.write(
          'server listening on http://localhost:3000/\\r\\nwatching for changes\\r\\n\\r\\n\\r\\n', resolve))
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      })()`)
      const point = await page.evaluate<{ x: number; y: number }>(`(() => {
        const rect = state.$Viewlet.querySelector('.xterm-screen').getBoundingClientRect()
        return { x: rect.x + 25.5 * rect.width / state.terminal.cols, y: rect.y + 0.5 * rect.height / state.terminal.rows }
      })()`)
      await page.mouse.move(point.x, point.y)
      await page.waitForFunction("state.$Viewlet.querySelector('.xterm-screen').classList.contains('xterm-cursor-pointer')")
      for (const modifier of modifiers) {
        await page.keyboard.down(modifier)
      }
      await page.mouse.click(point.x, point.y)
      for (const modifier of modifiers) {
        await page.keyboard.up(modifier)
      }
      assert.deepEqual(await page.evaluate('links'), [[42, 'http://localhost:3000/']])
      assert.deepEqual(await page.evaluate('inputs'), [])

      await page.keyboard.type('test')
      await page.keyboard.press('ArrowLeft')
      assert.equal(await page.evaluate("inputs.map(([, data]) => data).join('')"), `test${Escape}[D`)
      await page.evaluate('ViewletTerminal.dispose(state)')
    } finally {
      await page.close()
    }
  })
}

test('Ctrl+Shift+C copies the terminal selection without sending a shell interrupt', async () => {
  const page = await browser.newPage({ permissions: ['clipboard-read', 'clipboard-write'] })
  try {
    await page.route('http://localhost/', (route) => route.fulfill({ body: '<!doctype html>', contentType: 'text/html' }))
    await page.goto('http://localhost/')
    await page.addStyleTag({ content: `${css} .XtermTerminal { width: 800px; height: 340px; }` })
    await page.addScriptTag({ content: bundle })
    await page.evaluate(`(async () => {
      globalThis.inputs = []
      globalThis.state = ViewletTerminal.create()
      document.body.append(state.$Viewlet)
      await ViewletTerminal.setTerminal(state, 42)
      await new Promise(resolve => state.terminal.write('before copy me after', resolve))
      state.terminal.select(7, 0, 7)
      ViewletTerminal.focus(state)
      await navigator.clipboard.writeText('original clipboard')
    })()`)
    assert.equal(await page.evaluate('state.terminal.getSelection()'), 'copy me')

    // The shortcut must work even when the host never dispatches a native copy event.
    await page.locator('.xterm-helper-textarea').dispatchEvent('keydown', {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
      key: 'C',
      shiftKey: true,
    })
    assert.equal(await page.evaluate('navigator.clipboard.readText()'), 'copy me')
    assert.deepEqual(await page.evaluate('inputs'), [])

    await page.evaluate('state.terminal.clearSelection()')
    await page.keyboard.press('Control+c')
    assert.deepEqual(await page.evaluate('inputs'), [[42, ControlC]])
    await page.evaluate('ViewletTerminal.dispose(state)')
  } finally {
    await page.close()
  }
})

test('Ctrl+P reaches the workbench keybinding handler instead of the shell while it is bound', async () => {
  const page = await browser.newPage()
  try {
    await page.setContent('<div></div>')
    await page.addStyleTag({ content: `${css} .XtermTerminal { width: 800px; height: 340px; }` })
    await page.addScriptTag({ content: bundle })
    await page.evaluate(`(async () => {
      globalThis.inputs = []
      globalThis.workbenchKeys = []
      window.addEventListener('keydown', (event) => {
        if (event.key.toLowerCase() === 'p') {
          workbenchKeys.push([event.ctrlKey, event.shiftKey, event.key.toLowerCase()])
          event.preventDefault()
        }
      })
      const { KeyCode, KeyModifier } = ViewletTerminal
      ViewletTerminal.KeyBindingsState.setIdentifiers(new Uint32Array([
        KeyModifier.CtrlCmd | KeyCode.KeyP,
        KeyModifier.CtrlCmd | KeyModifier.Shift | KeyCode.KeyP,
      ]))
      globalThis.state = ViewletTerminal.create()
      document.body.append(state.$Viewlet)
      await ViewletTerminal.setTerminal(state, 42)
      ViewletTerminal.focus(state)
    })()`)
    assert.equal(await page.evaluate("document.activeElement?.classList.contains('xterm-helper-textarea')"), true)

    await page.keyboard.press('Control+p')
    await page.keyboard.press('Control+Shift+p')
    assert.deepEqual(await page.evaluate('workbenchKeys'), [
      [true, false, 'p'],
      [true, true, 'p'],
    ])
    assert.deepEqual(await page.evaluate('inputs'), [])

    await page.evaluate(`(() => {
      workbenchKeys.length = 0
      ViewletTerminal.KeyBindingsState.setIdentifiers(new Uint32Array())
    })()`)
    await page.keyboard.press('Control+p')
    assert.deepEqual(await page.evaluate('inputs'), [[42, ControlP]])
    assert.deepEqual(await page.evaluate('workbenchKeys'), [])
    await page.evaluate('ViewletTerminal.dispose(state)')
  } finally {
    await page.close()
  }
})
