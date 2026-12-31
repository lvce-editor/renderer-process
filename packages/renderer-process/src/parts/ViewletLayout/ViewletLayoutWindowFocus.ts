import * as ViewletLayoutFunctions from './ViewletLayoutFunctions.ts'

// Focus moving into an iframe (for example a webview) fires a blur on the top window
// even though the window itself is still active. document.hasFocus() tells the two apart.
//
// When the window is deactivated while an iframe holds the focus, the top window gets no
// blur event, so the state is polled while an iframe is the active element.

const POLL_INTERVAL = 100

let windowFocused = true
let timer = 0

const isFrameActive = () => {
  return document.activeElement?.tagName === 'IFRAME'
}

const stopPolling = () => {
  if (timer) {
    clearInterval(timer)
    timer = 0
  }
}

const update = () => {
  const hasFocus = document.hasFocus()
  if (hasFocus !== windowFocused) {
    windowFocused = hasFocus
    if (hasFocus) {
      ViewletLayoutFunctions.handleFocus()
    } else {
      ViewletLayoutFunctions.handleBlur(false)
    }
  }
  if (isFrameActive()) {
    if (!timer) {
      timer = setInterval(update, POLL_INTERVAL)
    }
  } else {
    stopPolling()
  }
}

export const handleWindowBlur = () => {
  // document.hasFocus() may still report the previous state during the blur event.
  setTimeout(() => {
    if (document.hasFocus()) {
      // focus moved into an iframe of this window: close menus but keep the window active
      ViewletLayoutFunctions.handleBlur(true)
      update()
    } else {
      windowFocused = false
      ViewletLayoutFunctions.handleBlur(false)
      // an iframe may keep the focus while the window is inactive; keep polling for reactivation
      update()
    }
  }, 0)
}

export const handleWindowFocus = () => {
  windowFocused = true
  ViewletLayoutFunctions.handleFocus()
  update()
}
