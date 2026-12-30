// The browser may evict an image that nothing references, so the last images are kept until the next call.
const state: { images: readonly HTMLImageElement[] } = {
  images: [],
}

const loadImage = async (image: HTMLImageElement, url: string): Promise<void> => {
  // CSS mask images are requested with CORS, and only an image requested the same way is reused for them.
  image.crossOrigin = 'anonymous'
  image.src = url
  try {
    await image.decode()
  } catch {
    // An icon that fails to load must not prevent the view from being shown.
  }
}

// Loads images before the elements that use them are added, so that they are painted together.
// Resolves after `timeout` milliseconds at the latest.
export const preloadImages = async (urls: readonly string[], timeout: number): Promise<void> => {
  if (urls.length === 0) {
    return
  }
  const newImages = urls.map(() => new Image())
  state.images = newImages
  const { promise: timedOut, resolve } = Promise.withResolvers<void>()
  const timer = setTimeout(resolve, timeout)
  try {
    await Promise.race([Promise.all(newImages.map((image, index) => loadImage(image, urls[index]))), timedOut])
  } finally {
    clearTimeout(timer)
  }
}

export const getImages = (): readonly HTMLImageElement[] => {
  return state.images
}
