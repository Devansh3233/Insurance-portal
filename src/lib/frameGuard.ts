// Clickjacking protection: another website could load our app inside an
// invisible frame and trick people into clicking buttons in it.
//
// The usual fix is a response header (X-Frame-Options or the CSP rule
// frame-ancestors), but our hosting (the newer AWS Amplify) can't add headers
// to a static site, and browsers ignore frame-ancestors in a <meta> tag.
// So the app checks for itself: if it's inside a frame, it doesn't start, and
// shows a link that opens it in its own tab instead.

export function isShownInsideFrame(): boolean {
  try {
    return window.self !== window.top
  } catch {
    return true // some browsers throw when the top page is another website
  }
}

// Shows the message. Built with DOM methods and textContent (never innerHTML),
// so nothing from the address can be turned into HTML.
export function showFrameWarning(root: HTMLElement): void {
  const box = document.createElement('main')
  box.style.cssText = 'max-width:420px;margin:48px auto;padding:0 16px;text-align:center;'

  const message = document.createElement('p')
  message.textContent = "For your security, this app can't be shown inside another website."

  const link = document.createElement('a')
  link.href = window.location.href
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.textContent = 'Open it in a new tab'

  box.append(message, link)
  root.replaceChildren(box)
}
