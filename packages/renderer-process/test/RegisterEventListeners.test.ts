/**
@jest-environment jsdom
*/
import { beforeEach, expect, jest, test } from '@jest/globals'

const rendererWorkerSend = jest.fn()

jest.unstable_mockModule('../src/parts/RendererWorker/RendererWorker.ts', () => ({
  invoke: jest.fn(),
  send: rendererWorkerSend,
}))

const ComponentUid = await import('../src/parts/ComponentUid/ComponentUid.ts')
const Viewlet = await import('../src/parts/Viewlet/Viewlet.ts')
const ViewletEventRouter = await import('../src/parts/ViewletEventRouter/ViewletEventRouter.ts')
const VirtualDom = await import('../src/parts/VirtualDom/VirtualDom.ts')

const listeners = [
  { name: 'handleClick', params: ['handleClick'] },
  { name: 'handleWheel', params: ['handleWheel', 'event.deltaMode', 'event.deltaY'] },
]

const getMountCommands = (uid: number, key: number, scrollSpeed?: number): readonly any[] => [
  ['Viewlet.setEventListenerSet', uid, key, scrollSpeed],
  ['Viewlet.createFunctionalRoot', 'Test', uid, true],
  ['Viewlet.setDom2', uid, [{ childCount: 0, className: `View${uid}`, onClick: 'handleClick', onWheel: 'handleWheel', type: 4 }]],
  ['Viewlet.appendToBody', uid],
]

const click = (uid: number): void => {
  document.querySelector<HTMLElement>(`.View${uid}`)!.click()
}

const wheel = (uid: number): void => {
  document.querySelector(`.View${uid}`)!.dispatchEvent(new WheelEvent('wheel', { deltaMode: 0, deltaY: 10 }))
}

beforeEach(() => {
  rendererWorkerSend.mockClear()
  document.body.replaceChildren()
  VirtualDom.setIpc(ViewletEventRouter as any)
})

test('views that share an event listener set send events with their own uid and scroll speed', () => {
  Viewlet.registerEventListenerSet(1, listeners)
  Viewlet.executeCommands([...getMountCommands(101, 1, 2), ...getMountCommands(102, 1)])

  click(101)
  click(102)
  wheel(101)
  wheel(102)
  Viewlet.executeCommands([['Viewlet.setScrollSpeed', 102, 3]])
  wheel(101)
  wheel(102)

  expect(rendererWorkerSend.mock.calls).toStrictEqual([
    ['Viewlet.executeViewletCommand', 101, 'handleClick'],
    ['Viewlet.executeViewletCommand', 102, 'handleClick'],
    ['Viewlet.executeViewletCommand', 101, 'handleWheel', 0, 20],
    ['Viewlet.executeViewletCommand', 102, 'handleWheel', 0, 10],
    ['Viewlet.executeViewletCommand', 101, 'handleWheel', 0, 20],
    ['Viewlet.executeViewletCommand', 102, 'handleWheel', 0, 30],
  ])
  Viewlet.executeCommands([
    ['Viewlet.dispose', 101],
    ['Viewlet.dispose', 102],
  ])
})

test('disposing a view removes its reference and keeps the set for other and later views', () => {
  Viewlet.registerEventListenerSet(2, listeners)
  Viewlet.executeCommands([...getMountCommands(103, 2, 2), ...getMountCommands(104, 2, 2)])

  Viewlet.dispose(103)

  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
  VirtualDom.rememberFocus(document.createElement('div'), [{ childCount: 0, onClick: 'handleClick', type: 4 }], {}, 103)
  expect(warn).toHaveBeenCalledWith('listener not found', 'handleClick')
  warn.mockRestore()
  Viewlet.executeCommands(getMountCommands(105, 2, 3))
  click(104)
  wheel(104)
  wheel(105)
  expect(rendererWorkerSend.mock.calls).toStrictEqual([
    ['Viewlet.executeViewletCommand', 104, 'handleClick'],
    ['Viewlet.executeViewletCommand', 104, 'handleWheel', 0, 20],
    ['Viewlet.executeViewletCommand', 105, 'handleWheel', 0, 30],
  ])
  Viewlet.dispose(104)
  Viewlet.dispose(105)
})

test('an actions root shares the set of its view and sends events to the view', () => {
  Viewlet.registerEventListenerSet(3, listeners)
  Viewlet.executeCommands([...getMountCommands(106, 3), ...getMountCommands(107, 3), ['Viewlet.setUid', 107, 106]])

  click(107)

  expect(ComponentUid.get(document.querySelector('.View107'))).toBe(106)
  expect(rendererWorkerSend.mock.calls).toStrictEqual([['Viewlet.executeViewletCommand', 106, 'handleClick']])
  Viewlet.dispose(107)
  Viewlet.dispose(106)
})
