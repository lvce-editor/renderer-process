import * as RendererWorker from '../RendererWorker/RendererWorker.ts'
import * as WebStorageType from '../WebStorageType/WebStorageType.ts'

// Storage events are only dispatched for changes made by other documents, e.g. another window.
// The key is null when the other document cleared the storage.
const handleStorage = (event: StorageEvent): void => {
  if (!RendererWorker.state.rpc) {
    return
  }
  const storageType = event.storageArea === sessionStorage ? WebStorageType.SessionStorage : WebStorageType.LocalStorage
  RendererWorker.send('WebStorage.handleExternalChange', storageType, event.key)
}

export const observeChanges = (): void => {
  // adding the same listener again has no effect
  window.addEventListener('storage', handleStorage)
}
