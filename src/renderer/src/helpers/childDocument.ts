const MARK = 'data-op-style'

// Copies the opener's stylesheets (<style> / <link rel=stylesheet>) into a child window's document,
// replacing a previous copy. Links get absolute hrefs because about:blank has no useful base URL.
export function syncStyles(from: Document, to: Document): void {
  to.head.querySelectorAll(`[${MARK}]`).forEach((n) => n.remove())
  from.head.querySelectorAll<HTMLStyleElement | HTMLLinkElement>('style, link[rel="stylesheet"]').forEach((n) => {
    const copy = to.importNode(n, true)
    if (n instanceof HTMLLinkElement) (copy as HTMLLinkElement).href = n.href
    copy.setAttribute(MARK, '')
    to.head.appendChild(copy)
  })
}

// Keeps the copy in step with the source (dev HMR rewrites <style> text). Returns the stop function.
export function followStyles(from: Document, to: Document): () => void {
  const obs = new MutationObserver(() => syncStyles(from, to))
  obs.observe(from.head, { childList: true, subtree: true, characterData: true })
  return () => obs.disconnect()
}
