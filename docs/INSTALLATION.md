# Installation Guide

Keystrokes Blocker for YouTube is available in two forms. Choose whichever fits your setup.

---

## Option A — Browser Extension (Recommended)

No userscript manager required. Installs natively into Chrome, Firefox, or Edge.

### Chrome and Edge

1. Go to [GitHub Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases/latest)
2. Download `youtube-hotkeys-blocker-vX.Y.Z-chrome.zip`
3. Unzip it to a permanent folder (don't delete it — Chrome loads it from there)
4. Open `chrome://extensions/` (Chrome) or `edge://extensions/` (Edge)
5. Enable **Developer Mode** (toggle, top-right)
6. Click **Load unpacked** → select the unzipped folder
7. The extension icon appears in your toolbar

> The extension is not yet on the Chrome Web Store or Edge Add-ons. Check [Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases) for updates.

### Firefox

1. Go to [GitHub Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases/latest)
2. Download `youtube-hotkeys-blocker-vX.Y.Z-firefox.zip`
3. Open `about:debugging#/runtime/this-firefox`
4. Click **Load Temporary Add-on…**
5. Select the `.zip` file directly (no need to unzip)

> Temporary add-ons are removed when Firefox closes. For a permanent install, Firefox requires a signed extension — AMO submission is in progress. Check [Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases) for the AMO link when available.

---

## Option B — Userscript

Requires a userscript manager. Works on any browser with Tampermonkey, Greasemonkey, or Violentmonkey.

### Step 1 — Install a userscript manager

| Manager | Chrome | Firefox | Edge | Safari |
|---|---|---|---|---|
| [Tampermonkey](https://www.tampermonkey.net/) ⭐ | ✅ | ✅ | ✅ | ✅ |
| [Violentmonkey](https://violentmonkey.github.io/) | ✅ | ✅ | ✅ | — |
| [Greasemonkey](https://www.greasespot.net/) | — | ✅ | — | — |

Install one from your browser's extension store.

### Step 2 — Install the script

**Easiest — from Greasy Fork (auto-updates):**

Click **Install** on the [Greasy Fork page](https://greasyfork.org/en/scripts/563265-disable-youtube-hotkeys-with-modern-settings-page) and confirm.

**Alternative — direct from GitHub:**

Click this link while your userscript manager is active:
`https://raw.githubusercontent.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/main/disable-yt-hotkeys.user.js`

Your manager will detect the `.user.js` URL and prompt to install.

---

## Verification

After installing (either method):

1. Open any YouTube video at `youtube.com/watch?v=...`
2. Look below the video — a **Hotkeys** button (⌨) appears in the actions bar next to Like and Share
3. Click it to open the settings panel

If the button does not appear on the first load, check the [Troubleshooting](#troubleshooting) section below.

---

## Updating

### Browser Extension

Download the latest ZIP from [GitHub Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases/latest), unzip, and reload the extension in your browser's extension manager.

### Userscript

Userscript managers auto-check for updates via the `@updateURL` header. To force an update:

- **Tampermonkey:** Click the icon → Check for updates
- **Violentmonkey:** Open dashboard → click the update icon for this script
- **Greasemonkey:** Dashboard → right-click the script → Check for updates

---

## Uninstalling

### Browser Extension

- **Chrome / Edge:** `chrome://extensions/` or `edge://extensions/` → find the extension → Remove
- **Firefox:** `about:addons` → Extensions → find it → Remove

### Userscript

Open your userscript manager's dashboard and delete or disable the script.

---

## Troubleshooting

**Hotkeys button doesn't appear on first page load**
This was a known bug in versions before v5.0.0 and is fixed in the current release. If you're still seeing it, make sure you have the latest version.

**Button doesn't appear in Firefox temporary install mode**
Firefox sometimes delays content scripts on the first page load after a temporary add-on install. Navigate to another YouTube video or refresh the tab.

**Settings aren't saving**
The extension stores settings in `chrome.storage.sync`. Make sure the extension has permission to run on `youtube.com` and that storage is not blocked by any browser policy.

**Userscript doesn't block hotkeys**
Make sure the script is enabled in your manager's dashboard. Check that the icon shows an active state on `youtube.com`.

**Other extensions conflict**
If you have other YouTube-modifying extensions, try disabling them temporarily to isolate the issue. Open a [GitHub Issue](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues) if the conflict persists.
