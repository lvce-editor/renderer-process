import * as VirtualDom from '@lvce-editor/virtual-dom'
import * as ScrollSpeed from '../ScrollSpeed/ScrollSpeed.ts'

export const registerEventListeners = (uid: number, listeners: readonly any[], scrollSpeed: unknown = 1): void => {
  ScrollSpeed.register(uid, listeners, scrollSpeed)
  VirtualDom.registerEventListeners(uid, listeners)
}

/**
Registers event listeners once, so that views can refer to them by key. Sets stay registered for the whole session.
*/
export const registerEventListenerSet = (key: number | string, listeners: readonly any[]): void => {
  ScrollSpeed.registerSet(key, listeners)
  VirtualDom.registerEventListenerSet(key, listeners)
}

export const setEventListenerSet = (uid: number, key: number | string, scrollSpeed: unknown = 1): void => {
  ScrollSpeed.setSet(uid, key, scrollSpeed)
  VirtualDom.setEventListenerSet(uid, key)
}

export const disposeEventListeners = (uid: number): void => {
  ScrollSpeed.dispose(uid)
  VirtualDom.unregisterEventListeners(uid)
}
