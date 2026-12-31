import * as ViewletLayoutFunctions from './ViewletLayoutFunctions.ts'

// Focus moving into an iframe (for example a webview) fires a blur on the top window
// even though the window itself is still active. document.hasFocus() tells the two apart.
//
// When the window is deactivated while an iframe holds the focus, the top window gets no
// blur event, so the state is polled while an iframe is the active element.

const POLL_INTERVAL = 100

interface WindowFocusState {
  intervalId: ReturnType<typeof setInterval> | undefined
  windowFocused: boolean
}

const focusState: WindowFocusState = {
  intervalId: undefined,
  windowFocused: true,
}

const isFrameActive = (): boolean => {
  const { activeElement } = document
  return activeElement !== null && activeElement.tagName === 'IFRAME'
}

const stopPolling = (): void => {
  if (focusState.intervalId === undefined) {
    return
  }

  clearInterval(focusState.intervalId)
  focusState.intervalId = undefined
}

const update = (): void => {
  const hasFocus = document.hasFocus()
  if (hasFocus !== focusState.windowFocused) {
    focusState.windowFocused = hasFocus
    if (hasFocus) {
      ViewletLayoutFunctions.handleFocus()
    } else {
      ViewletLayoutFunctions.handleBlur(false)
    }
  }
  if (!isFrameActive()) {
    stopPolling()
    return
  }
  if (focusState.intervalId === undefined) {
    focusState.intervalId = setInterval(update, POLL_INTERVAL)
  }
}

export const handleWindowBlur = (): void => {
  // document.hasFocus() may still report the previous state during the blur event.
  setTimeout(() => {
    if (document.hasFocus()) {
      // focus moved into an iframe of this window: close menus but keep the window active
      ViewletLayoutFunctions.handleBlur(true)
    } else {
      focusState.windowFocused = false
      ViewletLayoutFunctions.handleBlur(false)
    }
    // an iframe may keep the focus while the window is inactive; keep polling for reactivation
    update()
  }, 0)
}

export const handleWindowFocus = (): void => {
  focusState.windowFocused = true
  ViewletLayoutFunctions.handleFocus()
  update()
}
