import { jest, beforeEach, test, expect } from '@jest/globals'

beforeEach(() => {
  jest.resetAllMocks()
  globalThis.alert = jest.fn()
})

jest.unstable_mockModule('../src/parts/Logger/Logger.ts', () => {
  return {
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  }
})

const UnhandledErrorHandling = await import('../src/parts/UnhandledErrorHandling/UnhandledErrorHandling.ts')
const Logger = await import('../src/parts/Logger/Logger.ts')

test.skip('handleError - normal error', () => {
  const message = 'oops'
  const filename = '/test/file.ts'
  const lineno = 1
  const colno = 1
  const mockError = new Error('oops')
  // @ts-ignore
  UnhandledErrorHandling.handleUnhandledError(message, filename, lineno, colno, mockError)
  expect(Logger.error).toHaveBeenCalledTimes(1)
  expect(Logger.error).toHaveBeenCalledWith(expect.stringContaining(`[renderer-process] Unhandled Error: Error: oops`))
})

test('handleError - null', async () => {
  const message = ''
  const filename = ''
  const lineno = 1
  const colno = 1
  const mockError = null
  const logged = Promise.withResolvers<void>()
  jest.mocked(Logger.error).mockImplementation(() => logged.resolve())
  UnhandledErrorHandling.handleUnhandledError(message, filename, lineno, colno, mockError)
  await logged.promise
  expect(Logger.error).toHaveBeenCalledTimes(1)
  expect(Logger.error).toHaveBeenCalledWith(`[renderer-process] Unhandled Error: null`)
})

test('handleError - error without stack', async () => {
  const logged = Promise.withResolvers<void>()
  jest.mocked(Logger.error).mockImplementation(() => logged.resolve())
  const error = new TypeError('pointerUp is not a function')
  error.stack = `TypeError: pointerUp is not a function\n    at handlePointerUp (/test/file.ts:1:1)`

  UnhandledErrorHandling.handleUnhandledError('', '', 1, 1, error)
  await logged.promise

  expect(Logger.error).toHaveBeenCalledTimes(1)
  expect(Logger.error).toHaveBeenCalledWith(`[renderer-process] Unhandled Error: TypeError: pointerUp is not a function`)
})
