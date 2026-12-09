import * as VirtualDom from '../VirtualDom/VirtualDom.ts'

type RememberFocusParameters = Parameters<typeof VirtualDom.rememberFocus>

export const rememberFocus = (
  $Viewlet: RememberFocusParameters[0],
  dom: RememberFocusParameters[1],
  eventMap: RememberFocusParameters[2],
  uid?: RememberFocusParameters[3],
): HTMLElement => {
  return VirtualDom.rememberFocus($Viewlet, dom, eventMap, uid)
}
