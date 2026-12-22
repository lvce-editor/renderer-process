// While a native modal dialog is open, the element focused before it keeps DOM focus.
// After the dialog closes, keys typed before the follow-up UI (e.g. a quick input)
// takes focus would otherwise go into that element. Buffer them instead and move
// them to the element that is focused next.

export const restoreDelay = 500

interface State {
  $Previous: HTMLElement | undefined
  $Sink: HTMLInputElement | undefined
  restoring: boolean
  timeout: ReturnType<typeof setTimeout> | undefined
}

const state: State = {
  $Previous: undefined,
  $Sink: undefined,
  restoring: false,
  timeout: undefined,
}

// Returning focus to the previous element is a fallback, not a newer focus choice.
export const isRestoring = (): boolean => {
  return state.restoring
}

const isEditable = ($Element: Element | null): $Element is HTMLInputElement | HTMLTextAreaElement => {
  if ($Element instanceof HTMLTextAreaElement) {
    return !$Element.readOnly && !$Element.disabled
  }
  if ($Element instanceof HTMLInputElement) {
    return !$Element.readOnly && !$Element.disabled && typeof $Element.selectionStart === 'number'
  }
  return false
}

const insertText = ($Element: HTMLInputElement | HTMLTextAreaElement, text: string): void => {
  // execCommand keeps native editing semantics (beforeinput, undo) where supported.
  if (typeof document.execCommand === 'function' && document.execCommand('insertText', false, text)) {
    return
  }
  const start = $Element.selectionStart ?? $Element.value.length
  const end = $Element.selectionEnd ?? start
  $Element.setRangeText(text, start, end, 'end')
  $Element.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }))
}

const transferText = ($Target: Element | null, text: string): void => {
  if (!text || !isEditable($Target) || document.activeElement !== $Target) {
    return
  }
  insertText($Target, text)
}

const finish = ($Target: Element | null): void => {
  const { $Sink } = state
  if (!$Sink) {
    return
  }
  document.removeEventListener('focusin', handleFocusIn, true)
  clearTimeout(state.timeout)
  const text = $Sink.value
  state.$Sink = undefined
  state.$Previous = undefined
  state.timeout = undefined
  $Sink.remove()
  transferText($Target, text)
}

const handleFocusIn = (event: FocusEvent): void => {
  const $Target = event.target
  if (!($Target instanceof Element) || $Target.isSameNode(state.$Sink || null)) {
    return
  }
  // Another element took focus, for example a quick input opened after the dialog.
  // Insert after the focus change completes so the element's own focus handling runs first.
  queueMicrotask(() => finish($Target))
}

const ignoredKeys = new Set(['Enter', 'Escape', 'Tab'])

const handleKeyDown = (event: KeyboardEvent): void => {
  // Keep confirmation keys from being replayed or acting on the hidden input.
  if (ignoredKeys.has(event.key)) {
    event.preventDefault()
  }
}

const createSink = (): HTMLInputElement => {
  const $Sink = document.createElement('input')
  $Sink.className = 'TypeAheadSink'
  $Sink.setAttribute('aria-hidden', 'true')
  $Sink.tabIndex = -1
  $Sink.style.position = 'fixed'
  $Sink.style.top = '0'
  $Sink.style.left = '0'
  $Sink.style.width = '1px'
  $Sink.style.height = '1px'
  $Sink.style.opacity = '0'
  $Sink.style.pointerEvents = 'none'
  $Sink.addEventListener('keydown', handleKeyDown)
  return $Sink
}

export const begin = (): void => {
  if (state.$Sink) {
    clearTimeout(state.timeout)
    state.timeout = undefined
    return
  }
  const $Active = document.activeElement
  state.$Previous = $Active instanceof HTMLElement && $Active !== document.body ? $Active : undefined
  const $Sink = createSink()
  state.$Sink = $Sink
  document.body.append($Sink)
  $Sink.focus({ preventScroll: true })
  document.addEventListener('focusin', handleFocusIn, { capture: true })
}

export const end = (): void => {
  if (!state.$Sink) {
    return
  }
  clearTimeout(state.timeout)
  state.timeout = setTimeout(() => {
    const { $Previous, $Sink } = state
    if (!$Sink) {
      return
    }
    if (document.activeElement !== $Sink) {
      finish(document.activeElement)
      return
    }
    // Nothing else took focus: return focus and the buffered text to the original element.
    document.removeEventListener('focusin', handleFocusIn, true)
    if ($Previous?.isConnected) {
      state.restoring = true
      try {
        $Previous.focus({ preventScroll: true })
      } finally {
        state.restoring = false
      }
    } else {
      $Sink.blur()
    }
    finish($Previous?.isConnected ? $Previous : null)
  }, restoreDelay)
}
