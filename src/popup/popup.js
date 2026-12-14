// Popup-only behaviour; the list itself is rendered by ui/ui.js.
/* global chrome */
document.getElementById("open-options").onclick = () =>
  chrome.runtime.openOptionsPage();
