/**
@jest-environment jsdom
*/
import { beforeEach, expect, jest, test } from '@jest/globals'
import { VirtualDomElements } from '@lvce-editor/virtual-dom'
import * as ComponentUid from '../src/parts/ComponentUid/ComponentUid.ts'
import * as DirectViewRpcRegistry from '../src/parts/DirectViewRpcRegistry/DirectViewRpcRegistry.ts'
import * as Layout from '../src/parts/Layout/Layout.ts'
import * as TypeAhead from '../src/parts/TypeAhead/TypeAhead.ts'
import * as Viewlet from '../src/parts/Viewlet/Viewlet.ts'
import * as ViewletState from '../src/parts/ViewletState/ViewletState.ts'

beforeEach(() => {
  document.body.replaceChildren()
  DirectViewRpcRegistry.clear()
})

test('mounts two application layouts into independent roots', () => {
  const sourceRoot = document.createElement('div')
  sourceRoot.id = 'source-root'
  const previewRoot = document.createElement('div')
  previewRoot.id = 'preview-root'
  document.body.append(sourceRoot, previewRoot)

  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'Layout', 801, true],
    ['Viewlet.createFunctionalRoot', 'Layout', 802, true],
    ['Viewlet.appendToRoot', 801, 'source-root'],
    ['Viewlet.appendToRoot', 802, 'preview-root'],
  ])

  expect(sourceRoot.children).toHaveLength(1)
  expect(previewRoot.children).toHaveLength(1)
  expect(sourceRoot.firstElementChild).not.toBe(previewRoot.firstElementChild)
  expect(ComponentUid.get(sourceRoot.firstElementChild)).toBe(801)
  expect(ComponentUid.get(previewRoot.firstElementChild)).toBe(802)

  Viewlet.executeCommands([['Viewlet.dispose', 802]])
  expect(sourceRoot.children).toHaveLength(1)
  expect(previewRoot.children).toHaveLength(0)
})

test('rejects a missing application root without moving the viewlet', () => {
  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'Layout', 803, true],
    ['Viewlet.appendToBody', 803],
  ])
  const originalRoot = document.body.firstElementChild
  expect(() => Viewlet.executeCommands([['Viewlet.appendToRoot', 803, 'missing-root']])).toThrow('Application root not found')
  expect(document.body.firstElementChild).toBe(originalRoot)
})

test('ignores title updates for missing viewlet instances', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})

  Viewlet.invoke(804, 'setTitle', 'Updated title')
  expect(warn).not.toHaveBeenCalled()

  Viewlet.invoke(804, 'setDom2', [])
  expect(warn).toHaveBeenCalledWith('cannot execute setDom2 viewlet instance 804 not found')
  warn.mockRestore()
})

test.skip('appendViewlet', async () => {
  // @ts-ignore
  await Viewlet.hydrate('SideBar', [])
  // @ts-ignore
  expect(Layout.state.$Sidebar.children).toHaveLength(2)
})

test.skip('appendViewlet - callbacks should be invoked', async () => {
  // @ts-ignore
  await Viewlet.hydrate('SideBar', [])
  Viewlet.invoke('Extensions', 'setExtensions', [])
  // @ts-ignore
  await Viewlet.appendViewlet('SideBar', 'Extensions')
  // @ts-ignore
  expect(ViewletState.state.instances.Sidebar.state.$Sidebar.textContent).toContain('ExtensionsNo extensions found.')
})

test('appendViewlet applies pending selector focus after mounting child viewlet', () => {
  let parentState
  ViewletState.state.modules.TestParent = {
    appendViewlet(state, name, $Viewlet) {
      state.$Viewlet.append($Viewlet)
    },
    create() {
      parentState = {
        $Viewlet: document.createElement('div'),
      }
      return parentState
    },
  }
  ViewletState.state.modules.TestEditor = {
    create() {
      const $Viewlet = document.createElement('div')
      $Viewlet.className = 'Viewlet Editor'
      $Viewlet.innerHTML = '<div class="EditorInput"><textarea name="editor"></textarea></div>'
      return {
        $Viewlet,
      }
    },
  }

  Viewlet.create('TestParent')
  Viewlet.create('TestEditor')
  document.body.append(parentState.$Viewlet)
  Viewlet.focusSelector('TestEditor', '.EditorInput textarea')
  Viewlet.appendViewlet('TestParent', 'TestEditor', false)

  expect(document.activeElement).toBe(document.querySelector('.EditorInput textarea'))
})

test('focusSelector focuses the viewlet root when it matches the selector', () => {
  let viewletState
  ViewletState.state.modules.TestFocusRoot = {
    create() {
      const $Viewlet = document.createElement('div')
      $Viewlet.id = 'TestFocusRoot'
      $Viewlet.tabIndex = 0
      viewletState = {
        $Viewlet,
      }
      return viewletState
    },
  }

  Viewlet.create('TestFocusRoot')
  document.body.append(viewletState.$Viewlet)
  Viewlet.focusSelector('TestFocusRoot', '#TestFocusRoot')

  expect(document.activeElement).toBe(viewletState.$Viewlet)
})

test('focusSelector preserves the containing page scroll when embedded', () => {
  let viewletState
  const parentDescriptor = Object.getOwnPropertyDescriptor(window, 'parent')
  const focus = jest.spyOn(HTMLElement.prototype, 'focus')
  Object.defineProperty(window, 'parent', { configurable: true, value: {} })
  ViewletState.state.modules.TestEmbeddedFocus = {
    create() {
      const $Viewlet = document.createElement('div')
      $Viewlet.innerHTML = '<textarea name="embedded-focus"></textarea>'
      viewletState = { $Viewlet }
      return viewletState
    },
  }

  try {
    Viewlet.create('TestEmbeddedFocus')
    document.body.append(viewletState.$Viewlet)
    Viewlet.focusSelector('TestEmbeddedFocus', '[name="embedded-focus"]')

    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  } finally {
    focus.mockRestore()
    if (parentDescriptor) Object.defineProperty(window, 'parent', parentDescriptor)
  }
})

test('focusSelectorAfterRender focuses after two animation frames', () => {
  const callbacks: FrameRequestCallback[] = []
  let viewletState
  const originalRequestAnimationFrame = globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame = (callback): number => {
    callbacks.push(callback)
    return callbacks.length
  }
  ViewletState.state.modules.TestDeferredFocus = {
    create() {
      const $Viewlet = document.createElement('div')
      $Viewlet.innerHTML = '<textarea name="deferred-focus"></textarea>'
      viewletState = {
        $Viewlet,
      }
      return viewletState
    },
  }

  Viewlet.create('TestDeferredFocus')
  document.body.append(viewletState.$Viewlet)
  const input = document.querySelector('[name="deferred-focus"]')

  Viewlet.focusSelectorAfterRender('TestDeferredFocus', '[name="deferred-focus"]')

  expect(document.activeElement).toBe(document.body)
  callbacks.shift()?.(0)
  expect(document.activeElement).toBe(document.body)
  callbacks.shift()?.(0)
  expect(document.activeElement).toBe(input)
  globalThis.requestAnimationFrame = originalRequestAnimationFrame
})

test('scrollSelectorIntoView reveals the matching element without changing focus', () => {
  const scrollIntoView = jest.fn()
  let viewletState
  ViewletState.state.modules.TestRevealSelector = {
    create() {
      const $Viewlet = document.createElement('div')
      const $Tab = document.createElement('div')
      $Tab.className = 'SelectedTab'
      Object.defineProperty($Tab, 'scrollIntoView', { value: scrollIntoView })
      $Viewlet.append($Tab)
      viewletState = {
        $Viewlet,
      }
      return viewletState
    },
  }

  Viewlet.create('TestRevealSelector')
  document.body.append(viewletState.$Viewlet)

  Viewlet.scrollSelectorIntoView('TestRevealSelector', '.SelectedTab')

  expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' })
  expect(document.activeElement).toBe(document.body)
})

test('scrollSelectorBy scrolls the matching element horizontally', () => {
  let viewletState
  ViewletState.state.modules.TestScrollSelector = {
    create() {
      const $Viewlet = document.createElement('div')
      $Viewlet.innerHTML = '<div class="Tabs"></div>'
      viewletState = {
        $Viewlet,
      }
      return viewletState
    },
  }

  Viewlet.create('TestScrollSelector')
  document.body.append(viewletState.$Viewlet)
  const tabs = document.querySelector<HTMLElement>('.Tabs')
  if (!tabs) {
    throw new Error('tabs not found')
  }
  tabs.scrollLeft = 25

  Viewlet.scrollSelectorBy('TestScrollSelector', '.Tabs', 75)

  expect(tabs.scrollLeft).toBe(100)
})

test('setDom2 preserves focused input state', () => {
  Object.defineProperty(globalThis, 'CSS', {
    configurable: true,
    value: {
      escape: (value: string) => value,
    },
  })
  const initialDom = [
    {
      childCount: 1,
      className: 'FindWidget',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'MultilineInputBox before',
      name: 'search-value',
      placeholder: 'Find',
      type: VirtualDomElements.TextArea,
    },
  ]
  const updatedDom = [
    {
      childCount: 1,
      className: 'FindWidget',
      type: VirtualDomElements.Div,
    },
    {
      childCount: 0,
      className: 'MultilineInputBox after',
      name: 'search-value',
      placeholder: 'Find in file',
      type: VirtualDomElements.TextArea,
    },
  ]

  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'TestFindWidget', 101, true],
    ['Viewlet.setDom2', 101, initialDom],
    ['Viewlet.appendToBody', 101],
  ])
  const input = document.querySelector<HTMLTextAreaElement>('[name="search-value"]')
  expect(input).not.toBeNull()
  input?.focus()
  input?.setRangeText('content')
  input?.setSelectionRange(3, 5)

  Viewlet.executeCommands([['Viewlet.setDom2', 101, updatedDom]])

  const updatedInput = document.querySelector<HTMLTextAreaElement>('[name="search-value"]')
  expect(updatedInput).toBe(input)
  expect(document.activeElement).toBe(updatedInput)
  expect(updatedInput?.value).toBe('content')
  expect(updatedInput?.selectionStart).toBe(3)
  expect(updatedInput?.selectionEnd).toBe(5)
  expect(updatedInput?.className).toBe('MultilineInputBox after')
  expect(updatedInput?.placeholder).toBe('Find in file')
})

test('getDragData returns the latest registered drag data', () => {
  const dragData = {
    items: [
      {
        data: 'file:///workspace/file.txt',
        type: 'text/uri-list',
      },
    ],
    label: '1',
  }

  Viewlet.executeCommands([['Viewlet.setDragData', 42, dragData]])

  expect(Viewlet.getDragData()).toBe(dragData)
})

test('executeCommands removes an adopted stylesheet', () => {
  // @ts-ignore
  globalThis.CSSStyleSheet = class {
    replaceSync() {}
  }
  document.adoptedStyleSheets = []

  Viewlet.executeCommands([
    ['Css.addCssStyleSheet', 'Css-Explorer', '.Explorer {}'],
    ['Css.removeCssStyleSheet', 'Css-Explorer'],
  ])

  expect(document.adoptedStyleSheets).toStrictEqual([])
})

test('createFunctionalRoot registers and dispose removes its direct worker route', () => {
  const rpc = { dispose() {} }
  DirectViewRpcRegistry.registerRpc('Panel', rpc as never)

  Viewlet.createFunctionalRoot('TestPanel', 101, true, 'Panel')

  expect(DirectViewRpcRegistry.get(101)).toBe(rpc)
  Viewlet.dispose(101)
  expect(DirectViewRpcRegistry.get(101)).toBeUndefined()
})

test('sendMultiple commits queued viewlet commands at the marker position', () => {
  const parentUid = 1
  const uid = 202
  ViewletState.state.modules.TestDirectRenderParent = {
    create() {
      return {
        $Viewlet: document.createElement('div'),
      }
    },
  }
  const dom = [
    {
      childCount: 0,
      className: 'DirectRenderContent',
      text: 'ready',
      type: VirtualDomElements.Div,
    },
  ]
  const transactionId = Viewlet.queueCommands(uid, [['Viewlet.setDom2', uid, dom]])

  expect(document.querySelector('.DirectRenderContent')).toBeNull()

  Viewlet.sendMultiple([
    ['Viewlet.create', 'TestDirectRenderParent', parentUid],
    ['Viewlet.createFunctionalRoot', 'TestDirectRender', uid, true],
    ['Viewlet.append', parentUid, uid],
    ['Viewlet.commitPending', uid, transactionId],
    ['Viewlet.appendToBody', parentUid],
  ])

  const content = document.querySelector<HTMLElement>('.DirectRenderContent')
  expect(content).not.toBeNull()
  expect(ComponentUid.get(content)).toBe(uid)
})

const createComponentDomFixture = (uid: number): Element => {
  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'Layout', uid, true],
    ['Viewlet.appendToBody', uid],
    [
      'Viewlet.setDom2',
      uid,
      [
        { childCount: 1, className: 'Original', type: VirtualDomElements.Div },
        { childCount: 0, text: 'Original text', type: VirtualDomElements.Text },
      ],
    ],
  ])
  return document.body.firstElementChild!
}

const editedComponentDom = [{ childCount: 0, className: 'Edited', type: VirtualDomElements.Div }]

test('a single tree Add patch appends suggestions without replacing the browser or its focused input', () => {
  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'Layout', 910, true],
    ['Viewlet.appendToBody', 910],
    [
      'Viewlet.setDom2',
      910,
      [
        { childCount: 1, className: 'SimpleBrowser', type: VirtualDomElements.Div },
        { childCount: 0, name: 'simple-browser-address', type: VirtualDomElements.Input },
      ],
    ],
  ])
  const browser = document.body.firstElementChild!
  const input = browser.querySelector('input')!
  input.value = 'example'
  input.focus()
  input.setSelectionRange(2, 5)

  Viewlet.executeCommands([
    ['Viewlet.setTreePatches', 910, [{ nodes: [{ childCount: 0, className: 'SimpleBrowserSuggestions', type: VirtualDomElements.Div }], type: 6 }]],
  ])

  expect(document.body.firstElementChild).toBe(browser)
  expect(browser.querySelector('input')).toBe(input)
  expect(document.activeElement).toBe(input)
  expect(input.value).toBe('example')
  expect([input.selectionStart, input.selectionEnd]).toStrictEqual([2, 5])
  expect(browser.lastElementChild!.className).toBe('SimpleBrowserSuggestions')
  Viewlet.dispose(910)
})

test('legacy single Add patches still initialize the complete viewlet root', () => {
  createComponentDomFixture(911)
  Viewlet.setPatches(911, [{ nodes: [{ childCount: 0, className: 'Fresh', type: VirtualDomElements.Div }], type: 6 }])

  expect(document.body.firstElementChild!.className).toBe('Fresh')
  Viewlet.dispose(911)
})

test('restores the original tree before applying incremental patches after structural DOM edits', () => {
  const original = createComponentDomFixture(901)
  Viewlet.setComponentDom(901, editedComponentDom)
  expect(document.body.firstElementChild!.className).toBe('Edited')
  expect(Viewlet.getComponentDom(901)).toStrictEqual(editedComponentDom)
  expect(ComponentUid.get(document.body.firstElementChild)).toBe(901)
  expect(original.textContent).toBe('Original text')

  Viewlet.setPatches(901, [
    { index: 0, type: 7 },
    { type: 1, value: 'Updated text' },
  ])
  expect(document.body.firstElementChild).toBe(original)
  expect(original.textContent).toBe('Updated text')
  expect(Viewlet.getComponentDom(901)).toBeUndefined()
  Viewlet.dispose(901)
})

test('repeated edits and empty patches preserve the same original DOM', () => {
  const original = createComponentDomFixture(902)
  Viewlet.setComponentDom(902, editedComponentDom)
  Viewlet.setComponentDom(902, [{ ...editedComponentDom[0], className: 'EditedAgain' }])
  Viewlet.setPatches(902, [])
  expect(document.body.firstElementChild!.className).toBe('EditedAgain')
  Viewlet.setPatches(902, [
    { index: 0, type: 7 },
    { type: 1, value: 'Updated again' },
  ])
  expect(document.body.firstElementChild).toBe(original)
  expect(original.textContent).toBe('Updated again')
  Viewlet.dispose(902)
})

test('a full render discards the DOM preview and its baseline', () => {
  createComponentDomFixture(903)
  Viewlet.setComponentDom(903, editedComponentDom)
  Viewlet.executeCommands([['Viewlet.setDom2', 903, [{ ...editedComponentDom[0], className: 'Fresh' }]]])
  expect(document.body.firstElementChild!.className).toBe('Fresh')
  expect(Viewlet.getComponentDom(903)).toBeUndefined()
  Viewlet.dispose(903)
})

test('disposing a DOM preview removes the preview and releases the retained baseline', () => {
  const original = createComponentDomFixture(904)
  Viewlet.setComponentDom(904, editedComponentDom)
  Viewlet.dispose(904)
  expect(document.body.children).toHaveLength(0)
  expect(original.isConnected).toBe(false)
  expect(Viewlet.getComponentDom(904)).toBeUndefined()
})

test('parent previews restore child component references before incremental rendering', () => {
  createComponentDomFixture(905)
  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'Layout', 906, true],
    ['Viewlet.appendToBody', 906],
    [
      'Viewlet.setDom2',
      906,
      [
        { childCount: 1, className: 'Parent', type: VirtualDomElements.Div },
        { childCount: 0, type: VirtualDomElements.Reference, uid: 905 },
      ],
    ],
  ])
  const parent = document.body.firstElementChild!
  const child = parent.firstElementChild
  const dom = [
    { childCount: 1, className: 'ParentEdited', type: VirtualDomElements.Div },
    { childCount: 0, type: VirtualDomElements.Reference, uid: 905 },
  ]
  Viewlet.setComponentDom(906, dom)
  expect(document.body.firstElementChild!.firstElementChild).toBe(child)
  Viewlet.setComponentDom(906, dom)
  Viewlet.setPatches(906, [
    { index: 0, type: 7 },
    { index: 0, type: 7 },
    { type: 1, value: 'Child updated' },
  ])
  expect(document.body.firstElementChild).toBe(parent)
  expect(parent.firstElementChild).toBe(child)
  expect(parent.textContent).toBe('Child updated')
  Viewlet.dispose(905)
  Viewlet.dispose(906)
})

test('parent DOM previews preserve editor focus and selection through incremental rendering', () => {
  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'Layout', 907, true],
    [
      'Viewlet.setDom2',
      907,
      [
        { childCount: 1, type: VirtualDomElements.Div },
        { childCount: 0, name: 'editor', type: VirtualDomElements.Input, value: 'editing' },
      ],
    ],
    ['Viewlet.createFunctionalRoot', 'Layout', 908, true],
    ['Viewlet.appendToBody', 908],
    [
      'Viewlet.setDom2',
      908,
      [
        { childCount: 1, type: VirtualDomElements.Div },
        { childCount: 0, type: VirtualDomElements.Reference, uid: 907 },
      ],
    ],
  ])
  const input = document.querySelector('input')!
  input.focus()
  input.setSelectionRange(1, 3)
  const dom = [
    { childCount: 1, className: 'Preview', type: VirtualDomElements.Div },
    { childCount: 0, type: VirtualDomElements.Reference, uid: 907 },
  ]
  Viewlet.setComponentDom(908, dom)
  expect(document.activeElement).toBe(input)
  expect(input.selectionStart).toBe(1)
  expect(input.selectionEnd).toBe(3)
  Viewlet.setComponentDom(908, dom)
  expect(document.activeElement).toBe(input)
  Viewlet.setPatches(908, [{ key: 'className', type: 3, value: 'Rendered' }])
  expect(document.activeElement).toBe(input)
  expect(input.selectionStart).toBe(1)
  expect(input.selectionEnd).toBe(3)
  Viewlet.dispose(907)
  Viewlet.dispose(908)
})

test('setValueByName updates an owned toolbar input outside the view content', () => {
  const uid = 901
  Viewlet.createFunctionalRoot('Problems', uid, true)
  Viewlet.executeCommands([['Viewlet.appendToBody', uid]])

  const otherToolbar = document.createElement('div')
  const otherInput = document.createElement('input')
  otherInput.name = 'ProblemsInput'
  otherInput.value = 'other view'
  otherToolbar.append(otherInput)
  ComponentUid.set(otherToolbar, 902)

  const toolbar = document.createElement('div')
  const input = document.createElement('input')
  input.name = 'ProblemsInput'
  toolbar.append(input)
  ComponentUid.set(toolbar, uid)
  document.body.prepend(otherToolbar, toolbar)
  input.focus()

  for (const value of ['first', 'a/b ☃', '', 'restored']) {
    Viewlet.setValueByName(uid, 'ProblemsInput', value)
    expect(input.value).toBe(value)
    expect(otherInput.value).toBe('other view')
    expect(document.activeElement).toBe(input)
  }
})

test('deferred editor focus does not override a newer menu focus', () => {
  const callbacks: FrameRequestCallback[] = []
  const originalRequestAnimationFrame = globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame = (callback): number => {
    callbacks.push(callback)
    return callbacks.length
  }
  try {
    const editor = document.createElement('textarea')
    editor.id = 'DeferredEditor'
    const menu = document.createElement('button')
    document.body.append(editor, menu)
    ViewletState.state.modules.DeferredEditor = { create: () => ({ $Viewlet: editor }) }
    Viewlet.create('DeferredEditor')
    editor.focus()
    Viewlet.focusSelectorAfterRender('DeferredEditor', '#DeferredEditor')
    callbacks.shift()?.(0)
    menu.focus()
    callbacks.shift()?.(0)
    expect(document.activeElement).toBe(menu)
  } finally {
    globalThis.requestAnimationFrame = originalRequestAnimationFrame
  }
})

test('only the latest deferred focus request runs', () => {
  const callbacks: FrameRequestCallback[] = []
  const originalRequestAnimationFrame = globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame = (callback): number => {
    callbacks.push(callback)
    return callbacks.length
  }
  try {
    const first = document.createElement('textarea')
    const second = document.createElement('textarea')
    first.id = 'FirstDeferredEditor'
    second.id = 'SecondDeferredEditor'
    document.body.append(first, second)
    ViewletState.state.modules.FirstDeferredEditor = { create: () => ({ $Viewlet: first }) }
    ViewletState.state.modules.SecondDeferredEditor = { create: () => ({ $Viewlet: second }) }
    Viewlet.create('FirstDeferredEditor')
    Viewlet.create('SecondDeferredEditor')
    const firstFocus = jest.spyOn(first, 'focus')
    Viewlet.focusSelectorAfterRender('FirstDeferredEditor', '#FirstDeferredEditor')
    Viewlet.focusSelectorAfterRender('SecondDeferredEditor', '#SecondDeferredEditor')
    while (callbacks.length > 0) {
      callbacks.shift()?.(0)
    }
    expect(firstFocus).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(second)
  } finally {
    globalThis.requestAnimationFrame = originalRequestAnimationFrame
  }
})

test('queued focus cannot steal a newer focus choice while DOM updates still commit', () => {
  const explorer = document.createElement('div')
  explorer.tabIndex = 0
  explorer.className = 'QueuedExplorer'
  const address = document.createElement('input')
  document.body.append(explorer, address)
  ViewletState.state.modules.QueuedExplorer = { create: () => ({ $Viewlet: explorer }) }
  Viewlet.create('QueuedExplorer', 901)
  explorer.focus()
  const transaction = Viewlet.queueCommands(901, [
    ['Viewlet.setBounds', 901, 0, 0, 321, 100],
    ['Viewlet.focusSelector', 901, '.QueuedExplorer'],
  ])
  address.focus()
  Viewlet.commitPending(901, transaction)
  expect(document.activeElement).toBe(address)
  expect(explorer.style.width).toBe('321px')
})

test('queued focus still runs when focus ownership has not changed', () => {
  const explorer = document.createElement('div')
  explorer.tabIndex = 0
  explorer.className = 'QueuedExplorerCurrent'
  document.body.append(explorer)
  ViewletState.state.modules.QueuedExplorerCurrent = { create: () => ({ $Viewlet: explorer }) }
  Viewlet.create('QueuedExplorerCurrent', 902)
  const transaction = Viewlet.queueCommands(902, [['Viewlet.focusSelector', 902, '.QueuedExplorerCurrent']])
  Viewlet.commitPending(902, transaction)
  expect(document.activeElement).toBe(explorer)
})

const createQueuedQuickInput = (uid: number): { readonly input: HTMLInputElement; readonly previous: HTMLInputElement } => {
  const previous = document.createElement('input')
  const $Viewlet = document.createElement('div')
  const input = document.createElement('input')
  input.name = 'QuickPickInput'
  $Viewlet.append(input)
  document.body.append(previous, $Viewlet)
  ViewletState.state.modules.QueuedQuickInput = { create: () => ({ $Viewlet }) }
  Viewlet.create('QueuedQuickInput', uid)
  return { input, previous }
}

test('queued focus still runs when the window regains focus on the already focused element', () => {
  const { input, previous } = createQueuedQuickInput(903)
  previous.focus()
  const transaction = Viewlet.queueCommands(903, [['Viewlet.focusElementByName', 903, 'QuickPickInput']])
  // The browser dispatches this when a native dialog closes and the window becomes active again.
  previous.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
  Viewlet.commitPending(903, transaction)
  expect(document.activeElement).toBe(input)
})

test('queued focus still runs when focus is returned to the element used before a dialog', () => {
  jest.useFakeTimers()
  try {
    const { input, previous } = createQueuedQuickInput(904)
    previous.focus()
    TypeAhead.begin()
    TypeAhead.end()
    const transaction = Viewlet.queueCommands(904, [['Viewlet.focusElementByName', 904, 'QuickPickInput']])
    jest.advanceTimersByTime(TypeAhead.restoreDelay)
    expect(document.activeElement).toBe(previous)
    Viewlet.commitPending(904, transaction)
    expect(document.activeElement).toBe(input)
  } finally {
    jest.useRealTimers()
  }
})

test('delayed selection preserves newer input while matching and unconditional requests still apply', () => {
  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'TestAddressSelection', 901, true],
    [
      'Viewlet.setDom2',
      901,
      [
        { childCount: 1, type: VirtualDomElements.Div },
        { childCount: 0, name: 'address', type: VirtualDomElements.Input },
      ],
    ],
    ['Viewlet.appendToBody', 901],
  ])
  const input = document.querySelector<HTMLInputElement>('[name="address"]')!
  input.value = 'https://example.com'
  Viewlet.setSelectionByName(901, 'address', 0, 19, input.value)
  expect([input.selectionStart, input.selectionEnd]).toStrictEqual([0, 19])
  input.setRangeText('k', 0, 19, 'end')
  Viewlet.setSelectionByName(901, 'address', 0, 19, 'https://example.com')
  expect(input.value).toBe('k')
  expect([input.selectionStart, input.selectionEnd]).toStrictEqual([1, 1])
  Viewlet.setSelectionByName(901, 'address', 0, 1)
  expect([input.selectionStart, input.selectionEnd]).toStrictEqual([0, 1])
  input.value = ''
  Viewlet.setSelectionByName(901, 'address', 0, 0, '')
  expect([input.selectionStart, input.selectionEnd]).toStrictEqual([0, 0])
  Viewlet.executeCommands([['Viewlet.dispose', 901]])
})

test('a newer input focus cancels focus queued while a viewlet was detached', () => {
  const root = document.createElement('div')
  root.innerHTML = '<button>Full width</button><input name="address">'
  ViewletState.state.modules.DetachedBrowserFocus = {
    create: () => ({ $Viewlet: root }),
  }
  Viewlet.create('DetachedBrowserFocus')
  Viewlet.focusSelector('DetachedBrowserFocus', 'button')
  document.body.append(root)
  const input = root.querySelector('input')!
  input.focus()
  input.value = 'h'
  input.setSelectionRange(1, 1)
  Viewlet.executeCommands([['Viewlet.setTreePatches', 'DetachedBrowserFocus', [{ key: 'title', type: 3, value: 'updated' }]]])
  expect(document.activeElement).toBe(input)
  expect([input.selectionStart, input.selectionEnd]).toStrictEqual([1, 1])
})

test('disposing or replacing a root prevents queued patches from reaching the new root', () => {
  const uid = 9801
  Viewlet.createFunctionalRoot('TestDirectRender', uid, true)
  const stale = Viewlet.queueCommands(uid, [['Viewlet.setDom2', uid, [{ childCount: 0, text: 'stale', type: VirtualDomElements.Div }]]])
  Viewlet.dispose(uid)
  Viewlet.createFunctionalRoot('TestDirectRender', uid, true)
  expect(() => Viewlet.commitPending(uid, stale)).not.toThrow()
  const old = Viewlet.queueCommands(uid, [['Viewlet.setDom2', uid, [{ childCount: 0, text: 'old', type: VirtualDomElements.Div }]]])
  Viewlet.createFunctionalRoot('TestDirectRender', uid, true)
  expect(() => Viewlet.commitPending(uid, old)).not.toThrow()
  Viewlet.executeCommands([['Viewlet.appendToBody', uid]])
  expect(document.body.textContent).not.toContain('stale')
  expect(document.body.textContent).not.toContain('old')
  Viewlet.dispose(uid)
})

const textDom = (text: string): readonly any[] => [
  { childCount: 1, className: `Direct${text}`, type: VirtualDomElements.Div },
  { childCount: 0, text, type: VirtualDomElements.Text },
]

const mountDirectView = (uid: number, text: string): void => {
  Viewlet.executeCommands([
    ['Viewlet.createFunctionalRoot', 'TestDirectRender', uid, true],
    ['Viewlet.setDom2', uid, textDom(text)],
    ['Viewlet.appendToBody', uid],
  ])
}

const queueDom = (uid: number, text: string, applyIfMounted?: boolean): number => {
  return Viewlet.queueCommands(uid, [['Viewlet.setDom2', uid, textDom(text)]], applyIfMounted)
}

test('queueCommands applies an update of a mounted view without a commit', () => {
  const uid = 9811
  mountDirectView(uid, 'Before')

  expect(queueDom(uid, 'After', true)).toBe(0)

  expect(document.querySelector('.DirectBefore')).toBeNull()
  expect(document.querySelector('.DirectAfter')?.textContent).toBe('After')
  Viewlet.dispose(uid)
})

test('queueCommands waits for a commit when applyIfMounted is not set', () => {
  const uid = 9812
  mountDirectView(uid, 'Before')

  const transactionId = queueDom(uid, 'After')

  expect(transactionId).toBeGreaterThan(0)
  expect(document.querySelector('.DirectAfter')).toBeNull()
  Viewlet.commitPending(uid, transactionId)
  expect(document.querySelector('.DirectAfter')).not.toBeNull()
  Viewlet.dispose(uid)
})

test('queueCommands applies a direct update after all earlier uncommitted batches', () => {
  const uid = 9813
  mountDirectView(uid, 'Initial')
  const first = queueDom(uid, 'First')
  const second = queueDom(uid, 'Second')

  expect(queueDom(uid, 'Third', true)).toBe(0)

  expect(document.querySelector('.DirectInitial')).not.toBeNull()
  Viewlet.commitPending(uid, first)
  expect(document.querySelector('.DirectFirst')).not.toBeNull()
  Viewlet.commitPending(uid, second)
  expect(document.querySelector('.DirectThird')).not.toBeNull()
  expect(queueDom(uid, 'Fourth', true)).toBe(0)
  expect(document.querySelector('.DirectFourth')).not.toBeNull()
  Viewlet.dispose(uid)
})

test('queueCommands is not delayed by an uncommitted batch of another view', () => {
  const uid = 9814
  const otherUid = 9815
  mountDirectView(uid, 'Initial')
  mountDirectView(otherUid, 'Other')
  const other = queueDom(otherUid, 'OtherLater')

  expect(queueDom(uid, 'Updated', true)).toBe(0)

  expect(document.querySelector('.DirectUpdated')).not.toBeNull()
  expect(document.querySelector('.DirectOther')).not.toBeNull()
  Viewlet.commitPending(otherUid, other)
  expect(document.querySelector('.DirectOtherLater')).not.toBeNull()
  Viewlet.dispose(uid)
  Viewlet.dispose(otherUid)
})

test('queueCommands requires a commit when the view does not exist or is not attached', () => {
  const uid = 9816
  const missing = queueDom(uid, 'Missing', true)
  expect(missing).toBeGreaterThan(0)
  Viewlet.createFunctionalRoot('TestDirectRender', uid, true)
  Viewlet.commitPending(uid, missing)

  const detached = queueDom(uid, 'Detached', true)
  expect(detached).toBeGreaterThan(0)

  Viewlet.executeCommands([
    ['Viewlet.commitPending', uid, detached],
    ['Viewlet.appendToBody', uid],
  ])
  expect(document.querySelector('.DirectDetached')).not.toBeNull()
  Viewlet.dispose(uid)
})

test('queueCommands discards a waiting direct update when its view is disposed or recreated', () => {
  const uid = 9817
  mountDirectView(uid, 'Initial')
  const disposed = queueDom(uid, 'DisposedFirst')
  queueDom(uid, 'DisposedSecond', true)
  Viewlet.dispose(uid)
  mountDirectView(uid, 'Recreated')
  Viewlet.commitPending(uid, disposed)
  expect(document.querySelector('.DirectRecreated')).not.toBeNull()

  const replaced = queueDom(uid, 'ReplacedFirst')
  queueDom(uid, 'ReplacedSecond', true)
  mountDirectView(uid, 'RecreatedAgain')
  Viewlet.commitPending(uid, replaced)
  expect(document.querySelector('.DirectRecreatedAgain')).not.toBeNull()

  expect(queueDom(uid, 'Current', true)).toBe(0)
  expect(document.querySelector('.DirectCurrent')).not.toBeNull()
  Viewlet.dispose(uid)
})

test('queueCommands ignores stale focus of a direct update that waited for an earlier batch', () => {
  const uid = 9818
  mountDirectView(uid, 'Initial')
  const input = document.createElement('input')
  document.body.append(input)
  const first = queueDom(uid, 'First')
  Viewlet.queueCommands(
    uid,
    [
      ['Viewlet.setBounds', uid, 0, 0, 123, 100],
      ['Viewlet.focusSelector', uid, '.DirectFirst'],
    ],
    true,
  )
  input.focus()

  Viewlet.commitPending(uid, first)

  expect(document.activeElement).toBe(input)
  expect(document.querySelector<HTMLElement>('.DirectFirst')?.style.width).toBe('123px')
  input.remove()
  Viewlet.dispose(uid)
})
