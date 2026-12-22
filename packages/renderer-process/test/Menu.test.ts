/**
@jest-environment jsdom
*/
// @ts-nocheck

import { beforeEach, expect, jest, test } from '@jest/globals'
import * as AriaBoolean from '../src/parts/AriaBoolean/AriaBoolean.ts'
import * as ComponentUid from '../src/parts/ComponentUid/ComponentUid.ts'
import * as DomAttributeType from '../src/parts/DomAttributeType/DomAttributeType.ts'
import * as MenuItemFlags from '../src/parts/MenuItemFlags/MenuItemFlags.ts'
import * as WhenExpression from '../src/parts/WhenExpression/WhenExpression.ts'
import * as Widget from '../src/parts/Widget/Widget.ts'

beforeEach(() => {
  jest.resetAllMocks()
  // document.body.innerHTML = ''
  Menu.state.$$Menus = []
  Menu.state.$BackDrop = undefined
  Widget.state.$Widgets = undefined
  Widget.state.widgetSet = new Set()
})

jest.unstable_mockModule('../src/parts/RendererWorker/RendererWorker.ts', () => {
  return {
    invoke: jest.fn(),
    send: jest.fn(() => {
      throw new Error('not implemented')
    }),
  }
})

const RendererWorker = await import('../src/parts/RendererWorker/RendererWorker.ts')
const Menu = await import('../src/parts/OldMenu/Menu.ts')

const getTextContent = ($Node) => {
  return $Node.textContent
}
const getSimpleList = ($Menu) => {
  return Array.from($Menu.children, getTextContent)
}

test('showControlled assigns parent component uid to menu', () => {
  const parent = document.createElement('div')
  ComponentUid.set(parent, 7)

  Menu.showControlled({
    $Parent: parent,
    handleFocusOut() {},
    handleKeyDown() {},
    height: 100,
    items: [],
    level: 1,
    width: 100,
    x: 0,
    y: 0,
  })

  expect(Menu.state.$$Menus).toHaveLength(1)
  expect(ComponentUid.get(Menu.state.$$Menus[0])).toBe(7)
})

test.skip('showControlled', () => {
  Menu.showControlled({
    $Parent: document.body,
    handleFocusOut() {},
    handleKeyDown() {},
    height: 100,
    items: [
      {
        flags: 0,
        id: 'item-1', // TODO probably don't need id -> just use index
        label: 'item 1',
      },
      {
        flags: MenuItemFlags.Separator,
        label: '__Separator',
      },
      {
        flags: MenuItemFlags.Checked,
        id: 'item-2',
        label: 'item 2',
      },
      {
        flags: MenuItemFlags.Unchecked,
        id: 'item-3',
        label: 'item 3',
      },
    ],
    level: 0,
    width: 100,
    x: 0,
    y: 0,
  })
  expect(Menu.state.$$Menus).toHaveLength(1)
  expect(getSimpleList(Menu.state.$$Menus[0])).toStrictEqual(['item 1', '', 'item 2', 'item 3'])
})

test.skip('focus', () => {
  Menu.showControlled({
    $Parent: document.body,
    handleFocusOut() {},
    handleKeyDown() {},
    height: 100,
    items: [
      {
        flags: 0,
        id: 'item-1', // TODO probably don't need id -> just use index
        label: 'item 1',
      },
      {
        flags: MenuItemFlags.Separator,
        label: '__Separator',
      },
      {
        flags: MenuItemFlags.Checked,
        id: 'item-2',
        label: 'item 2',
      },
      {
        flags: MenuItemFlags.Unchecked,
        id: 'item-3',
        label: 'item 3',
      },
    ],
    level: 0,
    width: 100,
    x: 0,
    y: 0,
  })
  // @ts-ignore
  Menu.focus()
  // @ts-ignore
  expect(document.activeElement).toBe(Menu.state.$$Menus[0].firstChild)
})

test.skip('accessibility - Menu show have role menu', () => {
  Menu.showControlled({
    $Parent: undefined,
    handleFocusOut() {},
    handleKeyDown() {},
    height: 100,
    items: [
      {
        flags: MenuItemFlags.None,
        id: 'item-1',
        label: 'item 1',
      },
      {
        flags: MenuItemFlags.Separator,
        label: '__Separator',
      },
      {
        flags: MenuItemFlags.Checked,
        id: 'item-2',
        label: 'item 2',
      },
      {
        flags: MenuItemFlags.Unchecked,
        id: 'item-3',
        label: 'item 3',
      },
    ],
    level: 0,
    width: 100,
    x: 0,
    y: 0,
  })
  // @ts-ignore
  expect(Menu.state.$$Menus[0].role).toBe('menu')
})

test.skip('accessibility - MenuItem show have role menuitem or separator', () => {
  Menu.showControlled({
    $Parent: undefined,
    handleFocusOut() {},
    handleKeyDown() {},
    height: 100,
    items: [
      {
        flags: 0,
        id: 'item-1',
        label: 'item 1',
      },
      {
        flags: MenuItemFlags.Separator,
        label: '__Separator',
      },
      {
        flags: MenuItemFlags.Checked,
        id: 'item-2',
        label: 'item 2',
      },
      {
        flags: MenuItemFlags.Unchecked,
        id: 'item-3',
        label: 'item 3',
      },
    ],
    level: 0,
    width: 100,
    x: 0,
    y: 0,
  })
  const $Menu = Menu.state.$$Menus[0]
  expect($Menu.firstChild.role).toBe('menuitem')
  expect($Menu.children[1].role).toBe('separator')
})

test.skip('showMenu - error - item has missing flags', () => {
  console.warn = jest.fn()
  // @ts-ignore
  Menu.showMenu(0, 0, 100, 250, [
    {
      label: 'item 1',
    },
  ])
  expect(console.warn).toHaveBeenCalledTimes(1)
  expect(console.warn).toHaveBeenCalledWith('invalid menu item flags:', {
    label: 'item 1',
  })
})

test.skip('showMenu - error - item has missing label', () => {
  console.warn = jest.fn()
  // @ts-ignore
  Menu.showMenu(0, 0, 100, 250, [
    {
      flags: MenuItemFlags.Checked,
      label: undefined,
    },
  ])
  expect(console.warn).toHaveBeenCalledTimes(1)
  expect(console.warn).toHaveBeenCalledWith('menu item has missing label', {
    flags: MenuItemFlags.Checked,
    label: undefined,
  })
  const $Menu = Menu.state.$$Menus[0]
  expect($Menu.children[0].textContent).toBe('n/a')
})

test.skip('showMenu - with sub menu', () => {
  // @ts-ignore
  Menu.showMenu(
    0,
    0,
    100,
    100,
    [
      {
        flags: MenuItemFlags.Disabled,
        id: 'newFile',
        label: 'New File',
      },
      {
        flags: MenuItemFlags.None,
        id: 'newWindow',
        label: 'New Window',
      },
      {
        flags: MenuItemFlags.Separator,
        id: 'separator',
        label: 'Separator',
      },
      {
        flags: MenuItemFlags.Disabled,
        id: 'openFile',
        label: 'Open File',
      },
      {
        flags: MenuItemFlags.None,
        id: 'openFolder',
        label: 'Open Folder',
      },
      {
        flags: MenuItemFlags.Submenu,
        id: 'openRecent',
        label: 'Open Recent',
      },
      {
        flags: MenuItemFlags.Separator,
        id: 'separator',
        label: 'Separator',
      },
      {
        flags: MenuItemFlags.None,
        id: 'exit',
        label: 'Exit',
      },
    ],
    0,
    -1,
  )
  // @ts-ignore
  Menu.showMenu(
    100,
    100,
    200,
    200,
    [
      {
        flags: MenuItemFlags.Separator,
        id: 'separator',
        label: 'Separator',
      },
      {
        flags: MenuItemFlags.None,
        id: 'more',
        label: 'More...',
      },
      {
        flags: MenuItemFlags.Separator,
        id: 'separator',
        label: 'Separator',
      },
      {
        flags: MenuItemFlags.None,
        id: 'clearRecentlyOpened',
        label: 'Clear Recently Opened',
      },
    ],
    1,
    5,
  )
  const $Menu = Menu.state.$$Menus[0]
  const $Submenu = Menu.state.$$Menus[1]
  expect($Menu.children).toHaveLength(8)
  expect($Submenu.children).toHaveLength(4)

  const $MenuItemOpenRecent = $Menu.children[5]
  expect($MenuItemOpenRecent.textContent).toBe('Open Recent')
  expect($MenuItemOpenRecent.ariaExpanded).toBe(AriaBoolean.True)
  expect($MenuItemOpenRecent.getAttribute(DomAttributeType.AriaOwns)).toBe('Menu-1')
})

test.skip('event - click', () => {
  // @ts-ignore
  Menu.showMenu(0, 0, 100, 250, [
    {
      flags: 0,
      label: 'item 1',
    },
  ])
  // @ts-ignore
  RendererWorker.send.mockImplementation(() => {})
  const $Menu = Menu.state.$$Menus[0]
  $Menu.children[0].dispatchEvent(
    new Event('mousedown', {
      bubbles: true,
      cancelable: true,
    }),
  )
  expect(RendererWorker.send).toHaveBeenCalledWith('Menu.selectIndex', 0, 0)
})

test.skip('event - click - outside', () => {
  // @ts-ignore
  Menu.showMenu(0, 0, 100, 250, [
    {
      flags: 0,
      label: 'item 1',
    },
    {
      flags: 0,
      label: 'item 2',
    },
  ])
  // @ts-ignore
  RendererWorker.send.mockImplementation(() => {})
  const $Menu = Menu.state.$$Menus[0]
  $Menu.dispatchEvent(
    new Event('mousedown', {
      bubbles: true,
      cancelable: true,
    }),
  )
  expect(RendererWorker.send).not.toHaveBeenCalled()
})

test.skip('event - right click outside', () => {
  Menu.showMenu(
    0,
    0,
    100,
    250,
    [
      {
        flags: 0,
        label: 'item 1',
      },
      {
        flags: 0,
        label: 'item 2',
      },
    ],
    0,
    -1,
    true,
  )
  // @ts-ignore
  RendererWorker.send.mockImplementation(() => {})
  const $BackDrop = document.querySelector('.BackDrop')
  // @ts-ignore
  $BackDrop.dispatchEvent(
    new MouseEvent('mousedown', {
      bubbles: true,
      button: MenuItemFlags.Checked,
      cancelable: true,
    }),
  )
  expect(RendererWorker.send).toHaveBeenCalledTimes(2)
  expect(RendererWorker.send).toHaveBeenCalledWith('Menu.hide')
})

test('event - mouseleave - to another menu item does not clear focus', () => {
  // @ts-ignore
  Menu.showMenu(0, 0, 100, 250, [
    {
      flags: 0,
      label: 'item 1',
    },
    {
      flags: 0,
      label: 'item 2',
    },
  ])
  // @ts-ignore
  RendererWorker.send.mockImplementation(() => {})
  const $Menu = Menu.state.$$Menus[0]
  const $MenuItem = document.createElement('div')
  $MenuItem.className = 'MenuItem'
  $Menu.append($MenuItem)
  const $RelatedTarget = document.createElement('div')
  $RelatedTarget.className = 'MenuItem'
  $MenuItem.dispatchEvent(
    new MouseEvent('mouseleave', {
      bubbles: true,
      cancelable: true,
      relatedTarget: $RelatedTarget,
    }),
  )
  expect(RendererWorker.send).not.toHaveBeenCalled()
})

test('event - mouseleave - outside clears focus at the correct level', () => {
  // @ts-ignore
  Menu.showMenu(0, 0, 100, 250, [
    {
      flags: 0,
      label: 'item 1',
    },
    {
      flags: 0,
      label: 'item 2',
    },
  ])
  // @ts-ignore
  RendererWorker.send.mockImplementation(() => {})
  const $Menu = Menu.state.$$Menus[0]
  const $MenuItem = document.createElement('div')
  $MenuItem.className = 'MenuItem'
  $Menu.append($MenuItem)
  $MenuItem.dispatchEvent(
    new MouseEvent('mouseleave', {
      bubbles: true,
      cancelable: true,
      relatedTarget: document.createElement('div'),
    }),
  )
  expect(RendererWorker.send).toHaveBeenCalledTimes(1)
  expect(RendererWorker.send).toHaveBeenCalledWith('Menu.handleMouseLeave', 0)
})

test.skip('event - context menu', () => {
  // @ts-ignore
  Menu.showMenu(0, 0, 100, 250, [
    {
      flags: 0,
      label: 'item 1',
    },
    {
      flags: 0,
      label: 'item 2',
    },
  ])
  // @ts-ignore
  RendererWorker.send.mockImplementation(() => {})
  const event = new MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true,
  })
  const $Menu = Menu.state.$$Menus[0]
  $Menu.children[0].dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  expect(RendererWorker.send).not.toHaveBeenCalled()
})

test.skip('event - context menu - outside', () => {
  Menu.showMenu(
    0,
    0,
    100,
    250,
    [
      {
        flags: 0,
        label: 'item 1',
      },
      {
        flags: 0,
        label: 'item 2',
      },
    ],
    0,
    -1,
    true,
  )
  // @ts-ignore
  RendererWorker.send.mockImplementation(() => {})
  const event = new MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true,
  })
  const $BackDrop = document.querySelector('.BackDrop')
  // @ts-ignore
  $BackDrop.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  expect(RendererWorker.send).toHaveBeenCalledTimes(1)
  expect(RendererWorker.send).toHaveBeenCalledWith('Focus.setFocus', WhenExpression.FocusMenu)
})

test.skip('hideSubMenu - removes backdrop when closing last menu', () => {
  Menu.showMenu(
    0,
    0,
    100,
    250,
    [
      {
        flags: 0,
        label: 'item 1',
      },
    ],
    0,
    -1,
    [],
    true,
  )
  expect(document.querySelector('.BackDrop')).not.toBeNull()

  Menu.hideSubmenu(0)

  expect(Menu.state.$$Menus).toStrictEqual([])
  expect(Menu.state.$BackDrop).toBeUndefined()
  expect(document.querySelector('.Menu')).toBeNull()
  expect(document.querySelector('.BackDrop')).toBeNull()
})

test('showMenu reuses the backdrop when menu opens overlap', async () => {
  // @ts-ignore
  RendererWorker.send.mockImplementation(() => {})

  await Menu.showMenu(0, 0, 100, 250, [], 0, -1, [], true)
  await Menu.showMenu(10, 10, 100, 250, [], 1, -1, [], true)

  expect(document.querySelectorAll('.BackDrop')).toHaveLength(1)

  Menu.hide(false)

  expect(Menu.state.$BackDrop).toBeUndefined()
  expect(document.querySelector('.BackDrop')).toBeNull()
})

test('showMenu applies measured width and height to the menu element', async () => {
  await Menu.showMenu(10, 20, 320, 240, [], 0)

  const $Menu = Menu.state.$$Menus[0]
  expect($Menu.style.width).toBe('320px')
  expect($Menu.style.height).toBe('240px')
})

// TODO test pageup/pagedown

test('showMenu waits for keyboard focus initialization', async () => {
  const { promise: focusReady, resolve: resolveFocus } = Promise.withResolvers<void>()
  RendererWorker.invoke.mockReturnValue(focusReady)

  const shown = Menu.showMenu(0, 0, 100, 100, [], 0)
  let completed = false
  const observeCompletion = async () => {
    await shown
    completed = true
  }
  const completion = observeCompletion()
  await Promise.resolve()

  expect(RendererWorker.invoke).toHaveBeenCalledWith('Focus.setFocus', WhenExpression.FocusMenu)
  expect(completed).toBe(false)

  resolveFocus()
  await completion
  expect(completed).toBe(true)
})
