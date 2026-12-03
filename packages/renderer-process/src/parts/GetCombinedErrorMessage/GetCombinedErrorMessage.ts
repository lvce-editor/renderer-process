export const getCombinedErrorMessage = (error, message) => {
  // DOMException.toString is different from what is displayed in console
  if (error && message && error instanceof DOMException) {
    return `${message} DOMException: ${error.message}`
  }
  if (message) {
    return `${message}: ${error}`
  }
  return String(error)
}
