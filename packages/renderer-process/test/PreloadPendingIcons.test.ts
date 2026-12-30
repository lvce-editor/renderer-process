import { beforeEach, expect, jest, test } from '@jest/globals'
import * as PendingViewletCommands from '../src/parts/PendingViewletCommands/PendingViewletCommands.ts'

const preloadImages = jest.fn<(urls: readonly string[], timeout: number) => Promise<void>>(async () => {})

jest.unstable_mockModule('../src/parts/PreloadImages/PreloadImages.ts', () => ({ preloadImages }))

const PreloadPendingIcons = await import('../src/parts/PreloadPendingIcons/PreloadPendingIcons.ts')

const css = `.ActivityBar { --ItemHeight: 48px; }
.MaskIconCustomView1 {
  mask-image: url("/extensions/board/media/board.svg");
}
.MaskIconCustomView2 {
  mask-image: url("https://example.com/a\\"b\\\\c\\a d.svg");
}`

beforeEach(() => {
  preloadImages.mockClear()
  PendingViewletCommands.clear()
})

test('preloadPendingIcons - loads every icon of the queued css once', async () => {
  PendingViewletCommands.queue(1, [
    ['Viewlet.setDom2', 1, []],
    ['Viewlet.setCss', 1, css],
  ])
  PendingViewletCommands.queue(1, [['Viewlet.setCss', 1, css]])
  PendingViewletCommands.queue(2, [['Viewlet.setCss', 2, '.Other { mask-image: url("/other.svg"); }']])
  await PreloadPendingIcons.preloadPendingIcons(1, 500)
  expect(preloadImages.mock.calls).toStrictEqual([[['/extensions/board/media/board.svg', 'https://example.com/a"b\\c\nd.svg'], 500]])
})

test('preloadPendingIcons - keeps the queued commands', async () => {
  const commands = [['Viewlet.setCss', 1, css]]
  const transactionId = PendingViewletCommands.queue(1, commands)
  await PreloadPendingIcons.preloadPendingIcons(1, 500)
  expect(PendingViewletCommands.take(1, transactionId)).toStrictEqual(commands)
})

test('preloadPendingIcons - nothing queued', async () => {
  await PreloadPendingIcons.preloadPendingIcons(1, 500)
  expect(preloadImages.mock.calls).toStrictEqual([[[], 500]])
})
