// Decides what the header install button can do. No browser APIs, so Node can
// test it. Returns 'prompt', 'ios-steps', or null to hide the button.
export function installMode({ installed, hasPrompt, userAgent, maxTouchPoints }) {
  if (installed) return null;
  if (hasPrompt) return 'prompt'; // the browser can show its own install dialog
  // iPads report themselves as a Mac, but have a touch screen.
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return ios ? 'ios-steps' : null;
}
