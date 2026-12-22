import { getViewletInstance, setViewletInstance } from '../ViewletInstances/ViewletInstances.ts'
import * as ApplyPatch from '../ApplyPatch/ApplyPatch.ts'
import * as Assert from '../Assert/Assert.ts'
import * as AttachEvents from '../AttachEvents/AttachEvents.ts'
import * as ChatRouteFocus from '../ChatRouteFocus/ChatRouteFocus.ts'
import * as ComponentUid from '../ComponentUid/ComponentUid.ts'
import { addCssStyleSheet, patchCssStyleSheet, removeCssStyleSheet } from '../Css/Css.ts'
import * as DomEventType from '../DomEventType/DomEventType.ts'
import * as DirectViewRpcRegistry from '../DirectViewRpcRegistry/DirectViewRpcRegistry.ts'
import * as DragInfo from '../DragInfo/DragInfo.ts'
import * as KeyBindings from '../KeyBindings/KeyBindings.ts'
import * as Logger from '../Logger/Logger.ts'
import * as OutsideEventListeners from '../OutsideEventListeners/OutsideEventListeners.ts'
import * as PendingViewletCommands from '../PendingViewletCommands/PendingViewletCommands.ts'
import * as RegisterEventListeners from '../RegisterEventListeners/RegisterEventListeners.ts'
import * as ScrollSpeed from '../ScrollSpeed/ScrollSpeed.ts'
import * as Promises from '../Promises/Promises.ts'
import * as RememberFocus from '../RememberFocus/RememberFocus.ts'
import * as RenderCanvas from '../RenderCanvas/RenderCanvas.ts'
import * as SetBounds from '../SetBounds/SetBounds.ts'
import * as TypeAhead from '../TypeAhead/TypeAhead.ts'
import { VError } from '../VError/VError.ts'
import * as ViewletModule from '../ViewletModule/ViewletModule.ts'
import { state } from '../ViewletState/ViewletState.ts'
import * as VirtualDom from '../VirtualDom/VirtualDom.ts'
import * as ViewletLayoutEvents from '../ViewletLayout/ViewletLayoutEvents.ts'

export const mount = ($Parent, state) => {
  $Parent.replaceChildren(state.$Viewlet)
}

export const create = (id, uid = id) => {
  const module = state.modules[id]
  if (!module) {
    throw new Error(`module not found: ${id}`)
  }
  const existing = getViewletInstance(uid)
  if (existing?.state.$Viewlet.isConnected) {
    existing.state.$Viewlet.remove()
  }
  const instanceState = module.create()
  ComponentUid.set(instanceState.$Viewlet, uid)
  if (module.attachEvents) {
    module.attachEvents(instanceState)
  }
  setViewletInstance(uid, {
    factory: module,
    state: instanceState,
  })
}

export const createFunctionalRoot = (id, uid = id, hasFunctionalEvents, directEventRpcId?: string, eventTargetUid = uid) => {
  let module = state.modules[id]
  if (hasFunctionalEvents) {
    module ||= {}
  }
  if (!module) {
    throw new Error(`module not found: ${id}`)
  }
  const existing = getViewletInstance(uid)
  OutsideEventListeners.dispose(uid)
  if (existing?.state.$Viewlet.isConnected) {
    existing.state.$Viewlet.remove()
  }
  const instanceState = { $Viewlet: document.createElement('div') }
  ComponentUid.set(instanceState.$Viewlet, uid)
  if (existing) PendingViewletCommands.dispose(uid)
  ComponentUid.set(instanceState.$Viewlet, eventTargetUid)
  DirectViewRpcRegistry.registerView(uid, directEventRpcId)
  setViewletInstance(uid, {
    factory: module,
    state: instanceState,
  })
}

export const addKeyBindings = (id, keyBindings) => {
  // @ts-expect-error
  KeyBindings.addKeyBindings(id, keyBindings)
}

export const removeKeyBindings = (id) => {
  // @ts-expect-error
  KeyBindings.removeKeyBindings(id)
}

export const loadModule = async (id) => {
  try {
    const module = await ViewletModule.load(id)
    state.modules[id] = module
  } catch (error) {
    throw new VError(error, `Failed to load ${id}`)
  }
}

export const invoke = (viewletId, method, ...args) => {
  Assert.string(method)
  const instance = getViewletInstance(viewletId)
  if (!instance?.factory) {
    if (viewletId && method !== 'setActionsDom' && method !== 'setTitle') {
      Logger.warn(`cannot execute ${method} viewlet instance ${viewletId} not found`)
    }
    return
  }
  if (typeof instance.factory[method] !== 'function') {
    Logger.warn(`method ${method} in ${viewletId} not implemented`)
    return
  }
  return instance.factory[method](instance.state, ...args)
}

export const focus = (viewletId) => {
  if (location.search.includes('traceFocus')) {
    // eslint-disable-next-line no-console
    console.trace(`focus ${viewletId}`)
  }
  const instance = getViewletInstance(viewletId)
  if (instance.factory?.setFocused) {
    instance.factory.setFocused(instance.state, true)
  } else if (instance?.factory?.focus) {
    instance.factory.focus(instance.state)
  } else {
    // TODO push focusContext
  }
}

export const focusElementByName = (viewletId, name) => {
  if (!name) {
    return
  }
  const selector = `[name="${name}"]`
  if (location.search.includes('traceFocus')) {
    // eslint-disable-next-line no-console
    console.trace(`focusByName ${viewletId} ${name}`)
  }
  const instance = getViewletInstance(viewletId)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  const $Element = $Viewlet.querySelector(selector)
  if (!$Element) {
    return
  }
  $Element.focus()
}

export const setElementProperty = (viewletId, name, key, value) => {
  const selector = `[name="${name}"]`
  const instance = getViewletInstance(viewletId)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  const $Element =
    $Viewlet.querySelector(selector) || [...document.querySelectorAll(selector)].find(($Candidate) => ComponentUid.get($Candidate) === viewletId)
  if (!$Element) {
    return
  }
  $Element[key] = value
}

export const setValueByName = (viewletId, name, value) => {
  setElementProperty(viewletId, name, 'value', value)
}

export const setInputValues = (viewletId, items) => {
  for (const { name, value } of items) {
    setElementProperty(viewletId, name, 'value', value)
  }
}

export const setCheckboxValue = (viewletId, name, value) => {
  setElementProperty(viewletId, name, 'checked', value)
}

export const setSelectionByName = (viewletId: number, name: string, start: number, end: number, expectedValue?: string): void => {
  const selector = `[name="${name}"]`
  const instance = getViewletInstance(viewletId)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  const $Element = $Viewlet.querySelector(selector) as HTMLInputElement
  if (!$Element) {
    return
  }
  // A focus response may arrive after the user has already edited the input.
  if (expectedValue !== undefined && $Element.value !== expectedValue) {
    return
  }
  $Element.selectionStart = start
  $Element.selectionEnd = end
}

export const setUid = (viewletId, uid) => {
  const instance = getViewletInstance(viewletId)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  ComponentUid.set($Viewlet, uid)
}

const focusCallback = {
  id: 0,
  selector: '',
}

const resetFocusCallback = () => {
  document.removeEventListener('focusin', resetFocusCallback, true)
  focusCallback.id = 0
  focusCallback.selector = ''
}

export const focusSelector = (viewletId, selector) => {
  resetFocusCallback()
  const instance = getViewletInstance(viewletId)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  const $Element = $Viewlet.matches(selector) ? $Viewlet : $Viewlet.querySelector(selector)
  if (!$Element) {
    return
  }
  if ($Element && $Element instanceof HTMLElement) {
    if ($Element.isConnected) {
      $Element.focus({ preventScroll: window.parent !== window })
    } else {
      focusCallback.id = viewletId
      focusCallback.selector = selector
      document.addEventListener('focusin', resetFocusCallback, { capture: true })
    }
  }
}

const pendingFocusAfterRender: { cancel?: () => void } = {}

export const focusSelectorAfterRender = (viewletId, selector) => {
  pendingFocusAfterRender.cancel?.()
  const instance = getViewletInstance(viewletId)
  let cancelled = false
  const cancel = (): void => {
    cancelled = true
    document.removeEventListener('focusin', cancel, true)
    if (pendingFocusAfterRender.cancel === cancel) {
      pendingFocusAfterRender.cancel = undefined
    }
  }
  pendingFocusAfterRender.cancel = cancel
  // A newer focus choice owns focus, even while this viewlet is still rendering.
  document.addEventListener('focusin', cancel, { capture: true })
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const shouldFocus = !cancelled && getViewletInstance(viewletId) === instance
      cancel()
      if (shouldFocus) {
        focusSelector(viewletId, selector)
      }
    })
  })
}

/**
@deprecated
*/
export const refresh = (viewletId, viewletContext) => {
  const instance = getViewletInstance(viewletId)
  if (instance) {
    instance.factory.refresh(instance.state, viewletContext)
  } else {
    // @ts-expect-error
    state.refreshContext[viewletId] = viewletContext
  }
}

// TODO handle error when viewlet creation fails

// TODO remove send -> use invoke instead
export const send = (viewletId, method, ...args) => {
  const instance = getViewletInstance(viewletId)
  if (instance) {
    instance.factory[method](...args)
  } else {
    // TODO
    Logger.warn('instance not present')
  }
}

const specialIds = new Set(['TitleBar', 'SideBar', 'Main', 'ActivityBar', 'StatusBar', 'Panel'])

const isSpecial = (id) => {
  return specialIds.has(id)
}

const createPlaceholder = (viewletId, parentId, top, left, width, height) => {
  const $Placeholder = document.createElement('div')
  $Placeholder.className = `Viewlet ${viewletId}`
  SetBounds.setBounds($Placeholder, left, top, width, height)
  if (isSpecial(viewletId)) {
    $Placeholder.id = viewletId
  }
  const parentInstance = getViewletInstance(parentId)
  const $Parent = parentInstance.state.$Viewlet
  $Parent.append($Placeholder)
  setViewletInstance(viewletId, {
    state: {
      $Viewlet: $Placeholder,
    },
  })
}

const setDragData = (viewletId: number, dragData: any): void => {
  DragInfo.set(viewletId, dragData)
}

export const getDragData = (): any => {
  return DragInfo.getCurrent()
}

const preserveComponentDomFocus = ($Viewlet: HTMLElement) => {
  const $Active = document.activeElement
  const hadFocus = $Active instanceof HTMLElement && $Viewlet.contains($Active)
  const hadRootFocus = $Active === $Viewlet
  const name = $Active?.getAttribute('name')
  return ($Replacement: HTMLElement): void => {
    if (!hadFocus || !($Active instanceof HTMLElement)) {
      return
    }
    let $Target: HTMLElement | null | undefined
    if ($Replacement.contains($Active)) {
      $Target = $Active
    } else if (hadRootFocus) {
      $Target = $Replacement
    } else if (name) {
      $Target = [...$Replacement.querySelectorAll<HTMLElement>('[name]')].find((element) => element.getAttribute('name') === name)
    } else if ($Active.getAttribute('role') === 'tree') {
      $Target = $Replacement.querySelector<HTMLElement>('[role="tree"]')
    }
    $Target?.focus({ preventScroll: true })
  }
}

// Keep the actual patch baseline intact while a component DOM preview is displayed.
const restoreComponentDom = (viewletId) => {
  const instance = getViewletInstance(viewletId)
  const $Original = instance?.componentDomOriginal
  if (!$Original) {
    return
  }
  const restoreFocus = preserveComponentDomFocus(instance.state.$Viewlet)
  const references = instance.componentDomReferences || []
  for (const { placeholder, uid } of references) {
    const $Child = getViewletInstance(uid)?.state.$Viewlet
    if ($Child) {
      placeholder.replaceWith($Child)
    } else {
      placeholder.remove()
    }
  }
  instance.state.$Viewlet.replaceWith($Original)
  setViewletInstance(viewletId, {
    ...instance,
    componentDom: undefined,
    componentDomOriginal: undefined,
    componentDomReferences: undefined,
    state: { ...instance.state, $Viewlet: $Original },
  })
  restoreFocus($Original)
}

export const setComponentDom = (viewletId, dom) => {
  const instance = getViewletInstance(viewletId)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  const restoreFocus = preserveComponentDomFocus($Viewlet)
  const $Original = instance.componentDomOriginal || $Viewlet
  const references = [...(instance.componentDomReferences || [])]
  const newReferences: any[] = []
  for (const node of dom) {
    if (node.type !== VirtualDom.VirtualDomElements.Reference || references.some((reference) => reference.uid === node.uid)) {
      continue
    }
    const $Child = getViewletInstance(node.uid)?.state.$Viewlet
    if (!$Child || $Child === $Original || !$Original.contains($Child)) {
      throw new Error('Component DOM references must belong to the edited component')
    }
    newReferences.push({ child: $Child, uid: node.uid })
  }
  for (const { child, uid } of newReferences) {
    const placeholder = document.createComment('component-dom-reference')
    child.before(placeholder)
    references.push({ placeholder, uid })
  }
  setViewletInstance(viewletId, { ...instance, componentDomOriginal: $Original, componentDomReferences: references })
  // Render against a detached copy so focus preservation cannot move nodes out of the baseline.
  let $Preview
  try {
    $Preview = RememberFocus.rememberFocus($Viewlet.cloneNode(true), dom, instance.factory.Events, viewletId)
  } catch (error) {
    restoreComponentDom(viewletId)
    throw error
  }
  $Viewlet.replaceWith($Preview)
  setViewletInstance(viewletId, {
    ...instance,
    componentDom: dom,
    componentDomOriginal: $Original,
    componentDomReferences: references,
    state: { ...instance.state, $Viewlet: $Preview },
  })
  restoreFocus($Preview)
}

export const getComponentDom = (viewletId) => getViewletInstance(viewletId)?.componentDom

const setDom = (viewletId, dom) => {
  restoreComponentDom(viewletId)
  const instance = getViewletInstance(viewletId)
  if (!instance) {
    return
  }
  const { Events } = instance.factory
  const { $Viewlet } = instance.state
  VirtualDom.renderInto($Viewlet, dom, { eventMap: Events })
}

const setDom2 = (viewletId, dom) => {
  restoreComponentDom(viewletId)
  const instance = getViewletInstance(viewletId)
  if (!instance) {
    return
  }
  const { Events } = instance.factory
  const { $Viewlet } = instance.state
  let uid
  if ($Viewlet) {
    try {
      uid = ComponentUid.get($Viewlet)
    } catch {}
  }
  // TODO optimize rendering with virtual DOM diffing
  const $NewViewlet = RememberFocus.rememberFocus($Viewlet, dom, Events, viewletId)
  if (uid) {
    // @ts-ignore
    ComponentUid.set($NewViewlet, uid)
  }
  setViewletInstance(viewletId, { ...instance, state: { ...instance.state, $Viewlet: $NewViewlet } })
  ChatRouteFocus.focus(viewletId)
}

const setTreePatches = (uid, patches) => {
  if (patches.length === 0) {
    return
  }
  restoreComponentDom(uid)
  const instance = getViewletInstance(uid)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  if (!$Viewlet) {
    throw new Error('element not found')
  }
  ApplyPatch.applyPatch($Viewlet, patches, {}, uid)
  applyLateFocusMaybe()
}

export const setPatches = (uid, patches) => {
  // Legacy flat diffs encode a complete initial render as one Add patch.
  // Tree diffs use Add to append children to an existing root instead.
  if (patches.length === 1 && patches[0].type === 6) {
    setDom2(uid, patches[0].nodes)
    return
  }
  setTreePatches(uid, patches)
}

const waitForElement = (selector: string): Promise<Element> => {
  const element = document.querySelector(selector)
  if (element) {
    return Promise.resolve(element)
  }

  const { promise, resolve } = Promises.withResolvers<Element>()
  const observer = new MutationObserver(() => {
    const element = document.querySelector(selector)
    if (!element) {
      return
    }

    observer.disconnect()
    resolve(element)
  })

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  })
  return promise
}

export const move = async (uid: number, selector: string, target: string) => {
  const $Source = document.querySelector(selector)
  if (!$Source) {
    throw new Error(`Source element not found: ${selector}`)
  }
  const $Target = await waitForElement(target)
  // @ts-ignore
  $Target.moveBefore($Source, null)
}

export const attachWindowEvents = () => {
  AttachEvents.attachEvents(window, {
    [DomEventType.Blur]: ViewletLayoutEvents.handleBlur,
    [DomEventType.Focus]: ViewletLayoutEvents.handleFocus,
    [DomEventType.KeyDown]: ViewletLayoutEvents.handleKeyDown,
    [DomEventType.KeyUp]: ViewletLayoutEvents.handleKeyUp,
    [DomEventType.Resize]: ViewletLayoutEvents.handleResize,
  })
}

// TODO this code is bad
export const sendMultiple = (commands) => {
  executeCommands(commands)
}

const queuedFocus: { $Last: WeakRef<Element> | undefined; listening: boolean; version: number } = {
  $Last: undefined,
  listening: false,
  version: 0,
}

const setLastFocused = ($Element: Element | null): void => {
  queuedFocus.$Last = $Element ? new WeakRef($Element) : undefined
}

const handleQueuedFocusIn = (event: FocusEvent): void => {
  // When the window regains focus, for example after a native dialog closes, the browser
  // focuses the already active element again. That is not a newer focus choice.
  const $Target = event.target as Element
  if (queuedFocus.$Last?.deref() === $Target) {
    return
  }
  setLastFocused($Target)
  if (!TypeAhead.isRestoring()) {
    queuedFocus.version++
  }
}

const getFocusVersion = (): number => {
  if (!queuedFocus.listening) {
    // One observer for this document's lifetime, without retaining focused elements.
    document.addEventListener('focusin', handleQueuedFocusIn, { capture: true })
    queuedFocus.listening = true
    setLastFocused(document.activeElement)
  }
  return queuedFocus.version
}

const noCommitNeeded = 0

const isMounted = (uid: number): boolean => {
  return Boolean(getViewletInstance(uid)?.state.$Viewlet?.isConnected)
}

// Returns the transaction id that must be passed to `Viewlet.commitPending`, or 0 when no commit is needed.
//
// View workers and renderer worker use different message ports, so there is no order between their messages.
// First renders, widgets and focus changes depend on commands from renderer worker and must wait for a commit.
// With `applyIfMounted`, a view worker declares that the commands only change the content of its own view.
export const queueCommands = (uid: number, commands: readonly (readonly unknown[])[], applyIfMounted = false): number => {
  if (applyIfMounted && PendingViewletCommands.hasPending(uid)) {
    // Patches are based on the earlier batches, so they are applied when those are committed.
    PendingViewletCommands.queueCommitted(uid, commands, getFocusVersion())
    return noCommitNeeded
  }
  if (applyIfMounted && isMounted(uid)) {
    executeCommands(commands)
    return noCommitNeeded
  }
  return PendingViewletCommands.queue(uid, commands, getFocusVersion())
}

export const commitPending = (uid: number, transactionId: number): void => {
  executeCommands(PendingViewletCommands.take(uid, transactionId, getFocusVersion()))
}

export const dispose = (id) => {
  ChatRouteFocus.dispose(id)
  try {
    Assert.number(id)
    restoreComponentDom(id)
    OutsideEventListeners.dispose(id)
    RegisterEventListeners.disposeEventListeners(id)
    DirectViewRpcRegistry.unregisterView(id)
    PendingViewletCommands.dispose(id)
    const instance = getViewletInstance(id)
    if (!instance) {
      Logger.warn(`viewlet instance ${id} not found and cannot be disposed`)
      return
    }
    if (instance.factory.dispose) {
      instance.factory.dispose(instance.state)
    }
    VirtualDom.dispose(instance.state.$Viewlet)
    if (instance.state.$Viewlet?.isConnected) {
      instance.state.$Viewlet.remove()
    }
    removeCssStyleSheet(id)
    setViewletInstance(id, undefined)
  } catch {
    throw new Error(`Failed to dispose ${id}`)
  }
}

/**
@deprecated
*/
export const replace = () => {
  // TODO maybe check if viewlet can be recycled
}

export const handleError = (id, parentId, message) => {
  Logger.info(`[viewlet-error] ${id}: ${message}`)
  const instance = getViewletInstance(id)
  if (instance?.state.$Viewlet.isConnected) {
    instance.state.$Viewlet.remove()
  }
  if (instance?.factory?.handleError) {
    instance.factory.handleError(instance.state, message)
    return
  }
  if (instance?.state.$Viewlet) {
    instance.state.$Viewlet.textContent = String(message)
  }
  // TODO error should bubble up to until highest possible component
  const parentInstance = getViewletInstance(parentId)
  if (parentInstance?.factory?.handleError) {
    parentInstance.factory.handleError(instance.state, message)
  }
}

/**
@deprecated
*/
export const appendViewlet = (parentId, childId, focus) => {
  if (parentId === 'Widget') {
    // TODO
    return
  }
  const parentInstanceState = getViewletInstance(parentId) // TODO must ensure that parent is already created
  const parentModule = parentInstanceState.factory
  const childInstance = getViewletInstance(childId)
  if (!childInstance) {
    throw new Error(`child instance ${childId} must be defined to be appended to parent ${parentId}`)
  }
  if (!parentModule) {
    throw new Error(`parent module ${parentId} must be defined to append child components`)
  }
  parentModule.appendViewlet(parentInstanceState.state, childInstance.factory.name, childInstance.state.$Viewlet)
  if (focus && childInstance.factory.focus) {
    childInstance.factory.focus(childInstance.state)
  }
  applyLateFocusMaybe()
}

const ariaAnnounce = async (message) => {
  const AriaAlert = await import('../AriaAlert/AriaAlert.ts')
  AriaAlert.alert(message)
}

const prependChild = ($Parent, $Child) => {
  $Parent.prepend($Child)
  return true
}

const appendAfterPreviousReference = (referenceNodes, childIndex, $Child) => {
  for (let i = childIndex - 1; i >= 0; i--) {
    const beforeId = referenceNodes[i]
    const beforeInstance = getViewletInstance(beforeId)
    if (beforeInstance) {
      const $ReferenceNode = beforeInstance.state.$Viewlet
      $ReferenceNode.after($Child)
      return true
    }
  }
  return false
}

const appendBeforeNextReference = (referenceNodes, childIndex, $Child) => {
  for (let i = childIndex + 1; i < referenceNodes.length; i++) {
    const afterId = referenceNodes[i]
    const afterInstance = getViewletInstance(afterId)
    if (afterInstance) {
      const $ReferenceNode = afterInstance.state.$Viewlet
      $ReferenceNode.before($Child)
      return true
    }
  }
  return false
}

const appendWithReferenceNodes = ($Parent, $Child, childId, referenceNodes) => {
  if (childId === referenceNodes[0]) {
    return prependChild($Parent, $Child)
  }
  const childIndex = referenceNodes.indexOf(childId)
  if (childIndex === -1) {
    $Parent.append($Child)
    return false
  }
  if (appendAfterPreviousReference(referenceNodes, childIndex, $Child) || appendBeforeNextReference(referenceNodes, childIndex, $Child)) {
    return true
  }
  $Parent.append($Child)
  return false
}

const append = (parentId, childId, referenceNodes) => {
  Assert.number(parentId)
  Assert.number(childId)
  const parentInstance = getViewletInstance(parentId)
  if (!parentInstance) {
    throw new Error(`cannot append child: instance ${parentId} not found`)
  }
  const $Parent = parentInstance.state.$Viewlet
  const childInstance = getViewletInstance(childId)
  if (!childInstance) {
    throw new Error(`cannot append child: child instance not found ${childId}`)
  }
  const $Child = childInstance.state.$Viewlet
  if (referenceNodes) {
    // TODO this might be too inefficient
    if (appendWithReferenceNodes($Parent, $Child, childId, referenceNodes)) {
      return
    }
  } else {
    $Parent.append($Child)
  }
  if (childInstance.factory?.postAppend) {
    childInstance.factory.postAppend(childInstance.state)
  }

  applyLateFocusMaybe()
}

const replaceChildren = (parentId, childIds) => {
  const parentInstance = getViewletInstance(parentId)
  const $Parent = parentInstance.state.$Viewlet

  const $Fragment = document.createDocumentFragment()
  for (const childId of childIds) {
    const childInstance = getViewletInstance(childId)
    const $Child = childInstance.state.$Viewlet
    $Fragment.append($Child)
  }
  $Parent.replaceChildren($Fragment)
}

const applyLateFocusMaybe = () => {
  if (!focusCallback.id) {
    return
  }
  const { id, selector } = focusCallback
  resetFocusCallback()
  const instance = getViewletInstance(id)
  const $Element = instance?.state.$Viewlet.querySelector(selector)
  $Element?.focus()
}

const appendToBody = (childId) => {
  const $Parent = document.body
  const childInstance = getViewletInstance(childId)
  const $Child = childInstance.state.$Viewlet
  $Parent.append($Child)
  applyLateFocusMaybe()
}

const appendToRoot = (childId: number, rootId: string): void => {
  const parent = document.getElementById(rootId)
  if (!parent) {
    throw new Error(`Application root not found: ${rootId}`)
  }
  const childInstance = getViewletInstance(childId)
  if (!childInstance) {
    throw new Error(`Viewlet not found: ${childId}`)
  }
  parent.append(childInstance.state.$Viewlet)
  applyLateFocusMaybe()
}

export const executeCommands = (commands) => {
  for (const [command, ...args] of commands) {
    const fn = getFn(command)
    // @ts-ignore
    fn(...args)
  }
}

export const show = (id) => {
  const instance = getViewletInstance(id)
  const $Viewlet = instance.state.$Viewlet
  const $Workbench = document.getElementById('Workbench')
  // @ts-expect-error
  $Workbench.append($Viewlet)
  if (instance.factory.focus) {
    instance.factory.focus(instance.state)
  }
}

export const setBounds = (id, left, top, width, height) => {
  const instance = getViewletInstance(id)
  if (!instance) {
    return
  }
  const $Viewlet = instance.state.$Viewlet
  SetBounds.setBounds($Viewlet, left, top, width, height)
}

export const setProperty = (id: any, selector: string, property: string, value: any) => {
  const instance = getViewletInstance(id)
  if (!instance) {
    return
  }
  const $Viewlet = instance.state.$Viewlet
  const $Element = $Viewlet.querySelector(selector) as HTMLHtmlElement
  if (!$Element) {
    return
  }
  $Element[property] = value
}

export const scrollSelectorBy = (id: any, selector: string, delta: number): void => {
  const instance = getViewletInstance(id)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  const $Element = $Viewlet.matches(selector) ? $Viewlet : $Viewlet.querySelector(selector)
  if (!($Element instanceof HTMLElement)) {
    return
  }
  $Element.scrollLeft += delta
}

export const scrollSelectorIntoView = (id: any, selector: string): void => {
  const instance = getViewletInstance(id)
  if (!instance) {
    return
  }
  const { $Viewlet } = instance.state
  const $Element = $Viewlet.matches(selector) ? $Viewlet : $Viewlet.querySelector(selector)
  if (!($Element instanceof HTMLElement)) {
    return
  }
  $Element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

export const renderCanvas = (id, selector, canvasClassName, width, height, rectangles, revision) => {
  const instance = getViewletInstance(id)
  if (!instance) {
    return
  }
  RenderCanvas.renderCanvas(instance.state.$Viewlet, selector, canvasClassName, width, height, rectangles, revision)
}

const commandHandlers = {
  'Css.addCssStyleSheet': addCssStyleSheet,
  'Css.removeCssStyleSheet': removeCssStyleSheet,
  'Viewlet.addCss': addCssStyleSheet,
  'Viewlet.addKeyBindings': addKeyBindings,
  'Viewlet.append': append,
  'Viewlet.appendToBody': appendToBody,
  'Viewlet.appendToRoot': appendToRoot,
  'Viewlet.appendViewlet': appendViewlet,
  'Viewlet.ariaAnnounce': ariaAnnounce,
  'Viewlet.attachWindowEvents': attachWindowEvents,
  'Viewlet.commitPending': commitPending,
  'Viewlet.create': create,
  'Viewlet.createFunctionalRoot': createFunctionalRoot,
  'Viewlet.createPlaceholder': createPlaceholder,
  'Viewlet.dispose': dispose,
  'Viewlet.focus': focus,
  'Viewlet.focusElementByName': focusElementByName,
  'Viewlet.focusSelector': focusSelector,
  'Viewlet.focusSelectorAfterRender': focusSelectorAfterRender,
  'Viewlet.getComponentDom': getComponentDom,
  'Viewlet.handleError': handleError,
  'Viewlet.move': move,
  'Viewlet.patchCss': patchCssStyleSheet,
  'Viewlet.registerEventListeners': RegisterEventListeners.registerEventListeners,
  'Viewlet.registerEventListenerSet': RegisterEventListeners.registerEventListenerSet,
  'Viewlet.registerOutsideEventListeners': OutsideEventListeners.register,
  'Viewlet.removeKeyBindings': removeKeyBindings,
  'Viewlet.renderCanvas': renderCanvas,
  'Viewlet.replaceChildren': replaceChildren,
  'Viewlet.scrollSelectorBy': scrollSelectorBy,
  'Viewlet.scrollSelectorIntoView': scrollSelectorIntoView,
  'Viewlet.send': invoke,
  'Viewlet.setBounds': setBounds,
  'Viewlet.setCheckBoxValue': setCheckboxValue,
  'Viewlet.setComponentDom': setComponentDom,
  'Viewlet.setCss': addCssStyleSheet,
  'Viewlet.setDom': setDom,
  'Viewlet.setDom2': setDom2,
  'Viewlet.setDragData': setDragData,
  'Viewlet.setEventListenerSet': RegisterEventListeners.setEventListenerSet,
  'Viewlet.setInputValues': setInputValues,
  'Viewlet.setPatches': setPatches,
  'Viewlet.setProperty': setProperty,
  'Viewlet.setScrollSpeed': ScrollSpeed.set,
  'Viewlet.setSelectionByName': setSelectionByName,
  'Viewlet.setTreePatches': setTreePatches,
  'Viewlet.setUid': setUid,
  'Viewlet.setValueByName': setValueByName,
  'Viewlet.show': show,
}

const getFn = (command) => {
  const fn = commandHandlers[command]
  if (!fn) {
    throw new Error(`unknown command ${command}`)
  }
  return fn
}

export * from '../RegisterEventListeners/RegisterEventListeners.ts'
