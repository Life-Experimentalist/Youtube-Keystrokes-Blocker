# Keystrokes Blocker for YouTube

<img src="src/icons/icon.svg" alt="Keystrokes Blocker for YouTube Logo" width="128" height="128" align="right">

Disable YouTube keyboard shortcuts one by one: stop number keys skipping the video, M muting it or spacebar pausing it, and keep the hotkeys you need — available as a **native browser extension** and a **userscript**.

[![Version](https://img.shields.io/badge/version-5.3.0-brightgreen?style=flat-square)](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases/latest)
[![GitHub Stars](https://img.shields.io/github/stars/Life-Experimentalist/Youtube-Keystrokes-Blocker?style=flat-square&logo=github)](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/stargazers)
[![GitHub Issues](https://img.shields.io/github/issues/Life-Experimentalist/Youtube-Keystrokes-Blocker?style=flat-square)](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues)
[![GitHub Last Commit](https://img.shields.io/github/last-commit/Life-Experimentalist/Youtube-Keystrokes-Blocker?style=flat-square)](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/commits/main)
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-install-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/keystrokes-blocker-for-yo/nlnifkfkacoegaaomciccoflimmadcan)
[![Greasy Fork](https://img.shields.io/badge/Greasy%20Fork-563265-FF0000?style=flat-square&logo=tampermonkey&logoColor=white)](https://greasyfork.org/en/scripts/563265-disable-youtube-hotkeys-with-modern-settings-page)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue?style=flat-square)](LICENSE.md)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2020+-yellow?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?style=flat-square&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Edge Add-on](https://img.shields.io/badge/Edge-Add--on-0078D7?style=flat-square&logo=microsoftedge&logoColor=white)](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases/latest)
[![Firefox MV3](https://img.shields.io/badge/Firefox-Manifest%20V3-FF7139?style=flat-square&logo=firefox&logoColor=white)](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions)

---

## Features

**Fine-grained control** — individually toggle each YouTube hotkey. Enable only what you need, block everything else.

**30+ hotkeys covered:**
- Number keys (0–9) — jump to timeline percentage
- Spacebar — play/pause
- Arrow keys — seek (±5 s) and volume (±5%)
- Ctrl + Left/Right — chapter navigation
- F — fullscreen, M — mute, K — alternate play/pause
- J / L — seek ±10 s, T — theatre mode, C — captions, I — miniplayer
- Shift + < / > — playback speed, Period/Comma — frame-by-frame

**Smart text detection** — blocking is automatically suspended when you type in search, comments, or any other input field.

**Persistent settings** — stored in `chrome.storage.sync` (extension) or the userscript manager (userscript). No external servers, no accounts.

**Two install paths** — native browser extension (Chrome, Firefox, Edge) or userscript (Tampermonkey, Violentmonkey, Greasemonkey).

---

## Installation

### Browser Extension

#### Chrome

Install from the [Chrome Web Store](https://chromewebstore.google.com/detail/keystrokes-blocker-for-yo/nlnifkfkacoegaaomciccoflimmadcan).

#### Chrome and Edge (manual)

1. Download `youtube-hotkeys-blocker-v5.0.0-chrome.zip` from [GitHub Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases/latest)
2. Unzip to a permanent folder
3. Open `chrome://extensions/` (Chrome) or `edge://extensions/` (Edge)
4. Enable **Developer Mode**
5. Click **Load unpacked** and select the unzipped folder

#### Firefox

1. Download `youtube-hotkeys-blocker-v5.0.0-firefox.zip` from [GitHub Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases/latest)
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on…** and select the `.zip`

> Temporary add-ons are removed when Firefox closes. For a permanent install, wait for the AMO listing or self-sign the extension.

---

### Userscript

1. Install [Tampermonkey](https://www.tampermonkey.net/) (recommended), [Violentmonkey](https://violentmonkey.github.io/), or [Greasemonkey](https://www.greasespot.net/)
2. Install from [Greasy Fork](https://greasyfork.org/en/scripts/563265-disable-youtube-hotkeys-with-modern-settings-page) (auto-updates) or click the [direct GitHub link](https://raw.githubusercontent.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/main/disable-yt-hotkeys.user.js)

---

## Usage

Open any YouTube video. A **Hotkeys** button appears in the actions bar below the video (next to Like, Share, Clip). Click it to open the settings panel.

**Extension users** also have a toolbar popup (click the extension icon) and a full options page (gear icon in the popup). All three surfaces stay in sync — any change in one is reflected in the others immediately.

**Keyboard shortcut:** Alt+Shift+H (Windows/Linux) or Cmd+Shift+H (Mac) opens the popup from any YouTube page.

### Default configuration

| Hotkey            | Default   |
| ----------------- | --------- |
| Numbers (0–9)     | Blocked   |
| Ctrl + Left/Right | Blocked   |
| M (Mute)          | Blocked   |
| Spacebar          | Allowed   |
| Arrow Keys        | Allowed   |
| F (Fullscreen)    | Allowed   |
| J / L (seek ±10s) | Allowed   |
| Speed (Shift+<>)  | Allowed   |

---

## Settings Reference

All settings are flat keys in `chrome.storage.sync` (extension) or `GM_setValue` storage (userscript).

| Action | Key | Setting | Blocked by default |
|---|---|---|---|
| Play / pause | `Space` | `disableSpacebar` | OFF |
| Play / pause | `K` | `disablePlayPauseK` | OFF |
| Rewind 10 seconds | `J` | `disableRewindJ` | OFF |
| Forward 10 seconds | `L` | `disableFastForwardL` | OFF |
| Seek back / forward | `← →` | `disableHorizontalArrows` | OFF |
| Jump to a point in the video | `0-9` | `disableNumericKeys` | ON |
| Previous chapter | `Ctrl ←` | `disableCtrlLeft` | ON |
| Next chapter | `Ctrl →` | `disableCtrlRight` | ON |
| Playback speed | `Shift < >` | `disableSpeedControl` | OFF |
| Frame step | `, .` | `disableFrameSkip` | OFF |
| Previous video | `Shift P` | `disablePreviousVideoP` | OFF |
| Next video | `Shift N` | `disableNextVideoN` | OFF |
| Volume up / down | `↑ ↓` | `disableVerticalArrows` | OFF |
| Mute | `M` | `disableMKey` | ON |
| Fullscreen | `F` | `disableFKey` | OFF |
| Theatre mode | `T` | `disableTheatreModeT` | OFF |
| Miniplayer | `I` | `disableMiniPlayerI` | OFF |
| Close dialog | `Esc` | `disableCloseDialogEsc` | OFF |
| Shortcuts help | `Shift /` | `disableShiftSlash` | OFF |
| Captions on / off | `C` | `disableCaptionsC` | OFF |
| Captions | `V` | `disableVKey` | OFF |
| Text opacity | `O` | `disableTextOpacityO` | OFF |
| Window opacity | `W` | `disableWindowOpacityW` | OFF |
| Bigger text | `+` | `disableFontIncrease` | OFF |
| Smaller text | `-` | `disableFontDecrease` | OFF |
| Pan up | `W` | `disablePanUpW` | OFF |
| Pan left | `A` | `disablePanLeftA` | OFF |
| Pan down | `S` | `disablePanDownS` | OFF |
| Pan right | `D` | `disablePanRightD` | OFF |
| Zoom in | `+ ]` | `disableZoomIn` | OFF |
| Zoom out | `- [` | `disableZoomOut` | OFF |

---

## How It Works

1. Content script runs at `document_start` on `www.youtube.com`
2. Early navigation listeners are registered synchronously — before storage loads
3. `chrome.storage.sync` settings are loaded asynchronously
4. Any `yt-navigate-finish` / `yt-page-data-updated` events that fired during loading are replayed once storage resolves — this is what makes the button appear on the first page load without a reload
5. On each `/watch` navigation, `tryInjectButton()` injects the **Hotkeys** button into YouTube's actions bar
6. Key events are intercepted; blocked keys get `preventDefault()` + `stopImmediatePropagation()`
7. Blocking is skipped when focus is in any `<input>`, `<textarea>`, or `contentEditable` element

The browser extension is assembled from `src/gm-shims.js` (shim layer) + `disable-yt-hotkeys.user.js` (hotkey logic) by `scripts/build.js`. The userscript is self-contained.

---

## Development

### Project Structure

```
Youtube-Keystrokes-Blocker/
├── disable-yt-hotkeys.user.js    # Userscript (master source for hotkey logic)
├── src/
│   ├── gm-shims.js               # Extension shim layer — assembles into content.js
│   ├── content.js                # Generated — do not edit directly
│   ├── background.js             # MV3 service worker (seeds default settings)
│   ├── manifests/
│   │   ├── manifest.chrome.json  # Chrome / Edge manifest
│   │   └── manifest.firefox.json # Firefox manifest
│   ├── ui/                       # Shared popup/options UI (settings.js is generated)
│   ├── popup/                    # Toolbar popup UI
│   ├── options/                  # Full options page UI
│   └── icons/                    # SVG source icon
├── scripts/
│   ├── build.js                  # Build script (version validation, assembly, zip, AMO lint)
│   └── update-version.js         # Version bumper
├── release/                      # Build artifacts — git-ignored
│   └── <version>/
│       ├── youtube-hotkeys-blocker-v<ver>-chrome.zip
│       ├── youtube-hotkeys-blocker-v<ver>-firefox.zip
│       └── youtube-hotkeys-blocker-v<ver>-userscript.user.js
└── .github/
    └── workflows/
        └── release.yml           # Builds and publishes GitHub Release on tag push
```

### Build Commands

```bash
# Build both browsers (production — includes Firefox AMO lint)
npm run build

# Single browser
npm run build:chrome
npm run build:firefox

# Dev build — no zip, no lint, loads as unpacked extension
npm run dev
npm run dev:chrome
npm run dev:firefox

# Version management
npm run version:patch   # 5.0.0 → 5.0.1
npm run version:minor   # 5.0.0 → 5.1.0
npm run version:major   # 5.0.0 → 6.0.0

# Clean build directory
npm run clean
```

Artifacts land in `release/<version>/`. See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for the full workflow.

### Release

```bash
git add -A && git commit -m "feat: description"
npm run version:minor
git add -A && git commit -m "chore: bump version to x.y.z"
git tag vx.y.z
git push && git push --tags
```

Pushing a `v*` tag triggers GitHub Actions, which builds both extensions, runs `web-ext lint`, verifies the three artifacts, and creates a GitHub Release with them attached.

---

## Troubleshooting

**Extension not working** — verify it is enabled at `chrome://extensions/` or `about:addons`, then reload the YouTube tab.

**Hotkeys button didn't appear** — this was a first-load bug fixed in v5.0.0. If still happening, confirm you have the latest version and check the extension is enabled.

**Settings not saving** — confirm the `storage` permission is granted. Inspect storage in the browser console on a YouTube tab: `chrome.storage.sync.get(null, console.log)`.

**Userscript not working** — make sure the script is enabled in your manager's dashboard and that no other extension intercepts keyboard events first.

---

## License

Licensed under the **Apache License 2.0** — see [LICENSE.md](LICENSE.md).

## Contributing

1. [Fork the repository](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/fork)
2. Make your changes in `disable-yt-hotkeys.user.js` (hotkey logic) or `src/` (extension-specific)
3. Run `npm run build` and verify 0 errors, 0 warnings
4. [Open a pull request](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/pulls)

Bug reports and feature requests: [GitHub Issues](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues)

---

## Links

| | |
|---|---|
| Homepage | [yt-hotkeys.vkrishna04.me](https://yt-hotkeys.vkrishna04.me/) |
| GitHub | [Life-Experimentalist/Youtube-Keystrokes-Blocker](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker) |
| Releases | [GitHub Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases) |
| Greasy Fork | [Script page](https://greasyfork.org/en/scripts/563265-disable-youtube-hotkeys-with-modern-settings-page) |
| Issues | [GitHub Issues](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues) |
| Changelog | [CHANGELOG.md](CHANGELOG.md) |

---

Created and maintained by [VKrishna04](https://github.com/VKrishna04) · [Life Experimentalist](https://github.com/Life-Experimentalist)

If you find this useful, please [star the repository](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker).

---

Built by [Krishna GSVV](https://vkrishna04.me). Project page: [vkrishna04.me/projects/youtube-keystrokes-blocker](https://vkrishna04.me/projects/youtube-keystrokes-blocker).

More projects: https://vkrishna04.me/projects
