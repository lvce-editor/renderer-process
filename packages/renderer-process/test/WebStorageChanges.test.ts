/**
@jest-environment jsdom
*/
import { beforeEach, expect, jest, test } from '@jest/globals'

const state: { rpc: any } = { rpc: {} }
const send = jest.fn()

jest.unstable_mockModule('../src/parts/RendererWorker/RendererWorker.ts', () => ({
  invoke: jest.fn(),
  send,
  state,
}))

const WebStorageChanges = await import('../src/parts/WebStorageChanges/WebStorageChanges.ts')

beforeEach(() => {
  send.mockClear()
  state.rpc = {}
  WebStorageChanges.observeChanges()
})

test('observeChanges - forwards a change from another window once', () => {
  WebStorageChanges.observeChanges()
  window.dispatchEvent(new StorageEvent('storage', { key: 'a', storageArea: localStorage }))
  expect(send).toHaveBeenCalledTimes(1)
  expect(send).toHaveBeenCalledWith('WebStorage.handleExternalChange', 1, 'a')
})

test('observeChanges - forwards session storage changes', () => {
  window.dispatchEvent(new StorageEvent('storage', { key: 'a', storageArea: sessionStorage }))
  expect(send).toHaveBeenCalledWith('WebStorage.handleExternalChange', 2, 'a')
})

test('observeChanges - forwards clear', () => {
  window.dispatchEvent(new StorageEvent('storage', { key: null, storageArea: localStorage }))
  expect(send).toHaveBeenCalledWith('WebStorage.handleExternalChange', 1, null)
})

test('observeChanges - ignores changes while no renderer worker is connected', () => {
  state.rpc = undefined
  window.dispatchEvent(new StorageEvent('storage', { key: 'a', storageArea: localStorage }))
  expect(send).not.toHaveBeenCalled()
})
