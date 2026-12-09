import * as VirtualDom from '@lvce-editor/virtual-dom'

// Renderer process viewlet instances carry more state (factory, component dom, ...)
// than the minimal instance shape that virtual-dom declares for its own use.
export const getViewletInstance = (viewletId: string | number): any => {
  return VirtualDom.getViewletInstance(viewletId)
}

export const setViewletInstance = (viewletId: string | number, instance: any): void => {
  VirtualDom.setViewletInstance(viewletId, instance)
}
