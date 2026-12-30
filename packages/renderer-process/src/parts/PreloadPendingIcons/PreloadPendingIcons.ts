import * as PendingViewletCommands from '../PendingViewletCommands/PendingViewletCommands.ts'
import * as PreloadImages from '../PreloadImages/PreloadImages.ts'

const maskImageRegex = /mask-image:\s*url\("((?:\\.|[^"\\])*)"\)/g
const cssEscapeRegex = /\\(?:([\da-f]{1,6})\s?|(.))/gi

const unescapeCssString = (value: string): string => {
  return value.replaceAll(cssEscapeRegex, (_match, hex: string | undefined, character: string) =>
    hex ? String.fromCodePoint(Number.parseInt(hex, 16)) : character,
  )
}

const getIconUrls = (css: string): readonly string[] => {
  return Array.from(css.matchAll(maskImageRegex), (match) => unescapeCssString(match[1]))
}

// Mask images start loading when the elements that use them are added, so every icon of a view would
// appear on its own. Loading the icons of the queued css first shows them together with the view.
export const preloadPendingIcons = async (uid: number, timeout: number): Promise<void> => {
  const urls = PendingViewletCommands.getCommands(uid)
    .filter((command) => command[0] === 'Viewlet.setCss')
    .flatMap((command) => getIconUrls(command[2] as string))
  await PreloadImages.preloadImages([...new Set(urls)], timeout)
}
