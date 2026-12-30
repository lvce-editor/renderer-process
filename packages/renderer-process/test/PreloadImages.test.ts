/**
@jest-environment jsdom
*/
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals'
import * as PreloadImages from '../src/parts/PreloadImages/PreloadImages.ts'

const pending = new Map<string, PromiseWithResolvers<void>>()

beforeEach(() => {
  jest.useFakeTimers()
  pending.clear()
  // jsdom does not implement decode
  HTMLImageElement.prototype.decode = function (this: HTMLImageElement) {
    const deferred = Promise.withResolvers<void>()
    pending.set(this.src, deferred)
    return deferred.promise
  }
})

afterEach(() => {
  jest.useRealTimers()
  // @ts-ignore
  delete HTMLImageElement.prototype.decode
})

const isSettled = async (promise: Promise<void>): Promise<boolean> => {
  let settled = false
  const waitForPromise = async (): Promise<void> => {
    await promise
    settled = true
  }
  void waitForPromise()
  await jest.advanceTimersByTimeAsync(0)
  return settled
}

test('preloadImages - waits for all images', async () => {
  const promise = PreloadImages.preloadImages(['https://example.com/a.svg', 'https://example.com/b.svg'], 500)
  pending.get('https://example.com/a.svg')!.resolve()
  expect(await isSettled(promise)).toBe(false)
  pending.get('https://example.com/b.svg')!.resolve()
  expect(await isSettled(promise)).toBe(true)
  expect(jest.getTimerCount()).toBe(0)
})

test('preloadImages - requests images like css masks and keeps them', async () => {
  const promise = PreloadImages.preloadImages(['https://example.com/a.svg'], 500)
  pending.get('https://example.com/a.svg')!.resolve()
  await promise
  expect(PreloadImages.getImages().map((image) => [image.src, image.crossOrigin])).toStrictEqual([['https://example.com/a.svg', 'anonymous']])
})

test('preloadImages - image fails to load', async () => {
  const promise = PreloadImages.preloadImages(['https://example.com/a.svg'], 500)
  pending.get('https://example.com/a.svg')!.reject(new Error('The source image cannot be decoded.'))
  await expect(promise).resolves.toBeUndefined()
})

test('preloadImages - slow image', async () => {
  const promise = PreloadImages.preloadImages(['https://example.com/a.svg'], 500)
  await jest.advanceTimersByTimeAsync(499)
  expect(await isSettled(promise)).toBe(false)
  await jest.advanceTimersByTimeAsync(1)
  expect(await isSettled(promise)).toBe(true)
})

test('preloadImages - no images', async () => {
  await PreloadImages.preloadImages([], 500)
  expect(pending.size).toBe(0)
  expect(jest.getTimerCount()).toBe(0)
})
