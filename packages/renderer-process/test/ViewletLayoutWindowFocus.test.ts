/**
@jest-environment jsdom
*/
import { beforeEach, expect, jest, test } from '@jest/globals'

const send = jest.fn<(...args: unknown[]) => void>()

jest.unstable_mockModule('../src/parts/RendererWorker/RendererWorker.ts', () => ({ send }))

const ViewletLayoutWindowFocus = await import('../src/parts/ViewletLayout/ViewletLayoutWindowFocus.ts')

const focus: { hasFocus: boolean; activeElement: Element } = { activeElement: document.body, hasFocus: true }

beforeEach(() => {
  jest.useFakeTimers()
  jest.restoreAllMocks()
  focus.hasFocus = true
  focus.activeElement = document.body
  jest.spyOn(document, 'hasFocus').mockImplementation(() => focus.hasFocus)
  Object.defineProperty(document, 'activeElement', { configurable: true, get: () => focus.activeElement })
  // the module keeps its focus state between tests: return it to a focused window without a polling timer
  ViewletLayoutWindowFocus.handleWindowFocus()
  send.mockClear()
})

const createIframe = () => {
  const iframe = document.createElement('iframe')
  document.body.replaceChildren(iframe)
  return iframe
}

test('blur while the window keeps focus (focus moved into an iframe) closes menus only', () => {
  focus.activeElement = createIframe()
  ViewletLayoutWindowFocus.handleWindowBlur()
  jest.runOnlyPendingTimers()
  expect(send).toHaveBeenCalledTimes(1)
  expect(send).toHaveBeenCalledWith('Layout.handleBlur', true)
})

test('real window blur dims the window', () => {
  focus.hasFocus = false
  ViewletLayoutWindowFocus.handleWindowBlur()
  jest.runOnlyPendingTimers()
  expect(send).toHaveBeenCalledTimes(1)
  expect(send).toHaveBeenCalledWith('Layout.handleBlur', false)
})

test('window focus restores the window', () => {
  focus.hasFocus = false
  ViewletLayoutWindowFocus.handleWindowBlur()
  jest.runOnlyPendingTimers()
  send.mockClear()
  focus.hasFocus = true
  ViewletLayoutWindowFocus.handleWindowFocus()
  expect(send).toHaveBeenCalledTimes(1)
  expect(send).toHaveBeenCalledWith('Layout.handleFocus')
})

test('window deactivated while an iframe has focus dims the window without a top window blur', () => {
  focus.activeElement = createIframe()
  ViewletLayoutWindowFocus.handleWindowBlur()
  jest.runOnlyPendingTimers()
  send.mockClear()

  focus.hasFocus = false
  jest.advanceTimersByTime(100)
  expect(send).toHaveBeenCalledTimes(1)
  expect(send).toHaveBeenCalledWith('Layout.handleBlur', false)
})

test('returning to an iframe that holds the focus restores the window without a top window focus', () => {
  focus.activeElement = createIframe()
  ViewletLayoutWindowFocus.handleWindowBlur()
  jest.runOnlyPendingTimers()
  focus.hasFocus = false
  jest.advanceTimersByTime(100)
  send.mockClear()

  focus.hasFocus = true
  jest.advanceTimersByTime(100)
  expect(send).toHaveBeenCalledTimes(1)
  expect(send).toHaveBeenCalledWith('Layout.handleFocus')
})

test('polling stops once the focus is no longer in an iframe', () => {
  focus.activeElement = createIframe()
  ViewletLayoutWindowFocus.handleWindowBlur()
  jest.runOnlyPendingTimers()
  focus.activeElement = document.body
  jest.advanceTimersByTime(100)
  send.mockClear()

  focus.hasFocus = false
  jest.advanceTimersByTime(1000)
  expect(send).not.toHaveBeenCalled()
})
