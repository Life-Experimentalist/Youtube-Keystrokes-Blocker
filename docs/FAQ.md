# Frequently Asked Questions

---

## General

### What is Keystrokes Blocker for YouTube?

A browser extension and userscript that gives you fine-grained control over YouTube's keyboard shortcuts. Block only the keys that disrupt you, leave everything else working normally.

### Why would I need this?

- Prevent number keys from jumping the timeline when you accidentally press them
- Stop Ctrl+Left/Right from skipping chapters unexpectedly
- Mute/unmute toggle (M key) too easy to hit by mistake
- You want full mouse-only control during a focus session

### Is it safe?

Yes. The code is open-source and auditable on GitHub. It requests only the `storage` and `activeTab` permissions. It runs only on `www.youtube.com`. No data is sent anywhere.

### Does it work on mobile?

The browser extension targets desktop Chrome, Firefox, and Edge. The userscript works on Firefox for Android with Tampermonkey. Other mobile browsers are not supported.

---

## Installation

### Which install method should I use?

**Browser extension** if you want the cleanest experience — no extra software needed beyond the extension itself. **Userscript** if you already have Tampermonkey/Violentmonkey and want the flexibility of a userscript manager.

### Which userscript manager is recommended?

Tampermonkey. It has the broadest browser support and is actively maintained. Violentmonkey is a good open-source alternative.

### Do I need an account?

No. No login, no registration.

---

## Usage

### Where is the settings button?

The **Hotkeys** button appears in the YouTube actions bar below the video — next to Like, Dislike, Share, and Clip. It injects on first page load without requiring a reload (fixed in v5.0.0).

**If it doesn't appear:** confirm the extension is enabled, check you are on a `/watch` URL, and reload the tab once.

### What does the toggle state mean?

| Toggle | Meaning |
|---|---|
| ON (coloured) | That key is **blocked** — pressing it does nothing on YouTube |
| OFF (grey) | That key works normally |

### Why are some keys blocked by default?

The defaults block keys that are most commonly triggered by accident: number keys (timeline jump), M (mute), Ctrl+Left/Right (chapter skip). All defaults can be changed.

### Do settings sync across devices?

Yes, if you are signed into Chrome/Edge sync or Firefox Sync. Settings are stored in `chrome.storage.sync`.

---

## Troubleshooting

### Settings don't save

The popup and options page save immediately when you click Save. The in-page modal also has an explicit Save button. If settings still don't persist, check the extension has the `storage` permission and is not blocked by a browser policy.

To inspect current storage in the browser console on a YouTube tab:
```js
chrome.storage.sync.get(null, console.log)
```

### Hotkeys still work after I enabled the toggle

Click Save if you're using the in-page modal — changes are not live until saved. The popup and options page save on click.

### Keyboard icon doesn't appear

This was a first-load bug fixed in v5.0.0. If you're on v5.0.0+ and still seeing it: reload the YouTube tab and confirm the extension is enabled. The button injects on every `/watch` navigation.

### Script is blocking keys when I type in the search bar

This shouldn't happen. The blocker checks for `<input>`, `<textarea>`, and `contentEditable` focus and skips blocking entirely. If you reproduce it reliably, please open a GitHub issue with your browser and OS.

### Conflict with another extension

Disable other YouTube-modifying extensions one at a time to isolate the conflict. If confirmed, open a GitHub issue.

---

## Privacy & Storage

### Where are settings stored?

In `chrome.storage.sync` (browser extension) or the userscript manager's built-in storage (`GM_setValue`). Both are local to your browser profile. No data is sent to any external server.

### Does it collect analytics?

No. Zero telemetry, no tracking, no external calls.

### Can it access my YouTube account?

No. It cannot read your history, subscriptions, or any account data. It only intercepts keyboard events on the YouTube page.

---

## Technical

### How does it work?

1. The content script runs at `document_start` on `www.youtube.com`
2. Navigation listeners are registered before the async storage load — this captures YouTube's SPA navigation events even during startup
3. Once settings are loaded, any pending navigation events are replayed and the Hotkeys button is injected
4. On each video page, `keydown` events are intercepted; blocked keys receive `preventDefault()` + `stopImmediatePropagation()`
5. Blocking is bypassed when focus is in any text input

### What's the difference between the extension and the userscript?

The userscript is self-contained and uses the userscript manager's GM APIs for storage. The extension assembles the same hotkey logic with a shim layer (`src/gm-shims.js`) that maps GM APIs to `chrome.storage.sync`. Both distributions share the same codebase — any change to hotkey logic goes in `disable-yt-hotkeys.user.js` and the extension is rebuilt from it.

### Does it slow down YouTube?

No. The script processes only key events — no continuous polling, no observers beyond a one-time `MutationObserver` for button injection. Memory overhead is negligible.

---

## Support

Bug reports and feature requests: [GitHub Issues](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues)

For usage questions: [GitHub Discussions](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/discussions)
