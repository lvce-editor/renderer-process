/**
@jest-environment jsdom
*/
import { beforeAll, beforeEach, expect, jest, test } from '@jest/globals'

const terminalInstances: MockTerminal[] = []
const fitAddonInstances: MockFitAddon[] = []
const resizeObserverInstances: MockResizeObserver[] = []
const handleInput = jest.fn()
const handleLink = jest.fn()

class MockWebLinksAddon {
  constructor(public handler: (event: MouseEvent, uri: string) => void) {}
}
const resize = jest.fn()

class MockDisposable {
  public disposed = false

  dispose() {
    this.disposed = true
  }
}

class MockFitAddon {
  public fitCalls = 0

  constructor() {
    fitAddonInstances.push(this)
  }

  fit() {
    this.fitCalls++
  }
}

class MockResizeObserver {
  public disconnected = false
  public observed: Element[] = []

  constructor(public callback: ResizeObserverCallback) {
    resizeObserverInstances.push(this)
  }

  observe(element: Element) {
    this.observed.push(element)
  }

  disconnect() {
    this.disconnected = true
  }
}

class MockTerminal {
  attachCustomKeyEventHandler = jest.fn()
  reset = jest.fn()
  resize = jest.fn()
  public addons: any[] = []
  public dataDisposable = new MockDisposable()
  public dataListener = (_data: string) => {}
  public disposed = false
  public focused = false
  public opened: HTMLElement | undefined
  public resizeDisposable = new MockDisposable()
  public resizeListener = (_event: { cols: number; rows: number }) => {}
  public written: any[] = []

  constructor(public options: any) {
    terminalInstances.push(this)
  }

  loadAddon(addon) {
    this.addons.push(addon)
  }

  onData(listener) {
    this.dataListener = listener
    return this.dataDisposable
  }

  onResize(listener) {
    this.resizeListener = listener
    return this.resizeDisposable
  }

  open(element) {
    this.opened = element
  }

  write(data, callback?) {
    this.written.push(data)
    callback?.()
  }

  focus() {
    this.focused = true
  }

  dispose() {
    this.disposed = true
  }
}

beforeAll(() => {
  // @ts-ignore
  globalThis.ResizeObserver = MockResizeObserver
})

beforeEach(() => {
  terminalInstances.length = 0
  fitAddonInstances.length = 0
  resizeObserverInstances.length = 0
  handleInput.mockClear()
  handleLink.mockClear()
  resize.mockClear()
})

jest.unstable_mockModule('@xterm/addon-fit', () => {
  return {
    FitAddon: MockFitAddon,
  }
})

jest.unstable_mockModule('@xterm/addon-web-links', () => {
  return { WebLinksAddon: MockWebLinksAddon }
})

jest.unstable_mockModule('@xterm/xterm', () => {
  return {
    Terminal: MockTerminal,
  }
})

jest.unstable_mockModule('../src/parts/ForwardCommand/ForwardCommand.ts', () => {
  return {
    handleInput,
    handleLink,
    resize,
  }
})

const ViewletTerminal2 = await import('../src/parts/ViewletTerminal2/ViewletTerminal2.ts')
const KeyBindingsState = await import('../src/parts/KeyBindingsState/KeyBindingsState.ts')
const { KeyCode, KeyModifier } = await import('@lvce-editor/constants')

test('create', () => {
  const state = ViewletTerminal2.create()
  expect(state.$Viewlet.className).toBe('Viewlet Terminal XtermTerminal')
  expect(state.pendingData).toStrictEqual([])
  expect(state.pendingFocus).toBe(false)
  expect(state.terminal).toBeUndefined()
})

test('setTerminal disables cursor blinking by default', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 1)
  const terminal = terminalInstances[0]
  const fitAddon = fitAddonInstances[0]
  const resizeObserver = resizeObserverInstances[0]

  expect(terminal.opened).toBe(state.$Viewlet)
  expect(terminal.options).toMatchObject({
    allowTransparency: true,
    cols: 80,
    convertEol: true,
    cursorBlink: false,
    rows: 24,
    theme: {
      background: 'rgba(0, 0, 0, 0)',
    },
  })
  expect(terminal.addons).toStrictEqual([fitAddon, expect.any(MockWebLinksAddon)])
  expect(fitAddon.fitCalls).toBe(1)
  expect(resizeObserver.observed).toStrictEqual([state.$Viewlet])
})

test('setTerminal enables cursor blinking when requested', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 2, true)
  expect(terminalInstances[0].options.cursorBlink).toBe(true)
})

test('setTerminal disables cursor blinking when explicitly false', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 3, false)
  expect(terminalInstances[0].options.cursorBlink).toBe(false)
})

test('setTerminal reads foreground and ANSI colors from the active theme', async () => {
  const style = document.createElement('style')
  style.textContent = ':root { --TerminalForeground: #123456; --TerminalAnsiRed: #abcdef; --WorkbenchForeground: #654321; }'
  document.head.append(style)

  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 101)
  expect(terminalInstances[0].options.theme).toMatchObject({
    background: 'rgba(0, 0, 0, 0)',
    foreground: '#123456',
    red: '#abcdef',
  })
  expect(terminalInstances[0].options.theme.black).toBeUndefined()
  ViewletTerminal2.dispose(state)
  style.remove()
})

test('setTerminal falls back to the workbench foreground when terminal colors are omitted', async () => {
  const style = document.createElement('style')
  style.textContent = ':root { --WorkbenchForeground: #654321; }'
  document.head.append(style)

  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 103)
  expect(terminalInstances[0].options.theme).toStrictEqual({
    background: 'rgba(0, 0, 0, 0)',
    foreground: '#654321',
  })
  ViewletTerminal2.dispose(state)
  style.remove()
})

test('theme changes update a mounted terminal and disposal removes the listener', async () => {
  const style = document.createElement('style')
  style.textContent = ':root { --TerminalForeground: #123456; }'
  document.head.append(style)
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 102)
  const terminal = terminalInstances[0]

  style.textContent = ':root { --TerminalForeground: #654321; --TerminalAnsiBrightBlue: #abcdef; }'
  window.dispatchEvent(new Event('color-theme-changed'))

  expect(terminal.options.theme).toMatchObject({
    brightBlue: '#abcdef',
    foreground: '#654321',
  })
  ViewletTerminal2.dispose(state)
  terminal.options.theme = { foreground: 'unchanged' }
  window.dispatchEvent(new Event('color-theme-changed'))
  expect(terminal.options.theme).toStrictEqual({ foreground: 'unchanged' })
  style.remove()
})

test('setTerminal only mounts once while xterm is loading', async () => {
  const state = ViewletTerminal2.create()
  await Promise.all([ViewletTerminal2.setTerminal(state, 1), ViewletTerminal2.setTerminal(state, 1)])
  expect(terminalInstances).toHaveLength(1)
})

test('focus requested while xterm is mounting waits until the container is connected', async () => {
  const state = ViewletTerminal2.create()
  const mountPromise = ViewletTerminal2.setTerminal(state, 1)

  ViewletTerminal2.focus(state)
  await mountPromise

  expect(terminalInstances[0].focused).toBe(false)
  expect(state.pendingFocus).toBe(true)

  document.body.append(state.$Viewlet)
  resizeObserverInstances[0].callback([], resizeObserverInstances[0] as unknown as ResizeObserver)

  expect(terminalInstances[0].focused).toBe(true)
  expect(state.pendingFocus).toBe(false)
  state.$Viewlet.remove()
})

test('focus requested after xterm mounts waits until the container is connected', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 1)

  ViewletTerminal2.focus(state)

  expect(terminalInstances[0].focused).toBe(false)
  expect(state.pendingFocus).toBe(true)

  document.body.append(state.$Viewlet)
  resizeObserverInstances[0].callback([], resizeObserverInstances[0] as unknown as ResizeObserver)

  expect(terminalInstances[0].focused).toBe(true)
  expect(state.pendingFocus).toBe(false)
  state.$Viewlet.remove()
})

test('forwards xterm input and resize events', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 2)
  const terminal = terminalInstances[0]

  terminal.dataListener('abc')
  expect(handleInput).toHaveBeenCalledWith(2, 'abc')
  terminal.resizeListener({ cols: 120, rows: 40 })
  expect(resize).toHaveBeenCalledWith(2, { columns: 120, rows: 40 })
})

test('fits xterm when its container resizes', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 3)
  const fitAddon = fitAddonInstances[0]
  const resizeObserver = resizeObserverInstances[0]

  resizeObserver.callback([], resizeObserver as unknown as ResizeObserver)
  expect(fitAddon.fitCalls).toBe(2)
})

test('buffers pty output until xterm is mounted', async () => {
  const state = ViewletTerminal2.create()
  const first = new Uint8Array([97, 98, 99])
  const second = new Uint8Array([100, 101, 102])
  ViewletTerminal2.write(state, first)
  ViewletTerminal2.write(state, second)

  await ViewletTerminal2.setTerminal(state, 4)
  expect(terminalInstances[0].written).toStrictEqual([first, second])
  expect(state.pendingData).toStrictEqual([])
})

test('writes pty output to a mounted xterm', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 5)
  const data = new Uint8Array([97, 98, 99])
  ViewletTerminal2.write(state, data)
  expect(terminalInstances[0].written).toStrictEqual([data])
})

test('attachEvents focuses terminal on mousedown', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 6)
  ViewletTerminal2.attachEvents(state)
  document.body.append(state.$Viewlet)

  state.$Viewlet.dispatchEvent(new MouseEvent('mousedown'))
  expect(terminalInstances[0].focused).toBe(true)
  state.$Viewlet.remove()
})

test('dispose releases xterm resources and listeners', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 7)
  ViewletTerminal2.attachEvents(state)
  const terminal = terminalInstances[0]
  const resizeObserver = resizeObserverInstances[0]

  ViewletTerminal2.dispose(state)
  terminal.focused = false
  state.$Viewlet.dispatchEvent(new MouseEvent('mousedown'))

  expect(terminal.dataDisposable.disposed).toBe(true)
  expect(terminal.resizeDisposable.disposed).toBe(true)
  expect(terminal.disposed).toBe(true)
  expect(terminal.focused).toBe(false)
  expect(resizeObserver.disconnected).toBe(true)
  expect(state.terminal).toBeUndefined()
})

test('dispose while loading prevents xterm from mounting', async () => {
  const state = ViewletTerminal2.create()
  const mountPromise = ViewletTerminal2.setTerminal(state, 8)
  ViewletTerminal2.dispose(state)
  await mountPromise

  expect(terminalInstances[0].disposed).toBe(true)
  expect(state.terminal).toBeUndefined()
})

test.each(['http://localhost:3333/', 'https://example.com/path?query=value#section'])(
  'forwards a clicked web link to its terminal: %s',
  async (uri) => {
    const state = ViewletTerminal2.create()
    await ViewletTerminal2.setTerminal(state, 42)
    const addon: MockWebLinksAddon = terminalInstances[0].addons[1]
    const event = new MouseEvent('click', { cancelable: true })

    addon.handler(event, uri)

    expect(event.defaultPrevented).toBe(true)
    expect(handleLink).toHaveBeenCalledWith(42, uri)
  },
)

test('restore writes the snapshot at its original size before fitting and live data', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 91)
  const terminal = terminalInstances.at(-1)!
  const fit = fitAddonInstances.at(-1)!
  const before = fit.fitCalls
  ViewletTerminal2.restore(state, { columns: 120, data: 'screen', rows: 40 })
  ViewletTerminal2.write(state, 'live')
  expect(terminal.reset).toHaveBeenCalledTimes(1)
  expect(terminal.resize).toHaveBeenCalledWith(120, 40)
  expect(terminal.written).toStrictEqual(['screen', 'live'])
  expect(fit.fitCalls).toBe(before + 1)
  expect(state.restoring).toBe(false)
  ViewletTerminal2.dispose(state)
})

test('restore before mount preserves its order relative to live output', async () => {
  const state = ViewletTerminal2.create()
  ViewletTerminal2.restore(state, { columns: 100, data: 'snapshot', rows: 30 })
  ViewletTerminal2.write(state, 'live')
  await ViewletTerminal2.setTerminal(state, 92)
  expect(terminalInstances.at(-1)!.written).toStrictEqual(['snapshot', 'live'])
  expect(state.pendingData).toStrictEqual([])
  ViewletTerminal2.dispose(state)
})

test('bound Ctrl+P skips the shell so the workbench keybinding handler receives it', async () => {
  const state = ViewletTerminal2.create()
  await ViewletTerminal2.setTerminal(state, 93)
  const handler = terminalInstances.at(-1)!.attachCustomKeyEventHandler.mock.calls[0][0] as (event: KeyboardEvent) => boolean
  const ctrlP = new KeyboardEvent('keydown', { code: 'KeyP', ctrlKey: true, key: 'p' })
  const ctrlShiftP = new KeyboardEvent('keydown', { code: 'KeyP', ctrlKey: true, key: 'P', shiftKey: true })
  const ctrlR = new KeyboardEvent('keydown', { code: 'KeyR', ctrlKey: true, key: 'r' })
  KeyBindingsState.setIdentifiers(
    new Uint32Array([KeyModifier.CtrlCmd | KeyCode.KeyP, KeyModifier.CtrlCmd | KeyModifier.Shift | KeyCode.KeyP, KeyModifier.CtrlCmd | KeyCode.KeyR]),
  )
  try {
    expect(handler(ctrlP)).toBe(false)
    expect(handler(ctrlShiftP)).toBe(false)
    expect(handler(ctrlR)).toBe(true)
    expect(handler(new KeyboardEvent('keyup', { code: 'KeyP', ctrlKey: true, key: 'p' }))).toBe(true)
    expect(ctrlP.defaultPrevented).toBe(false)

    KeyBindingsState.setIdentifiers(new Uint32Array())
    expect(handler(ctrlP)).toBe(true)
  } finally {
    KeyBindingsState.setIdentifiers(new Uint32Array())
    ViewletTerminal2.dispose(state)
  }
})
