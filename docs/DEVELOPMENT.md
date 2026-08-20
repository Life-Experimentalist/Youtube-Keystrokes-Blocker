# Development Guide

---

## Project Structure

```
Youtube-Keystrokes-Blocker/
├── disable-yt-hotkeys.user.js    # Userscript (master source for hotkey logic)
├── src/
│   ├── gm-shims.js               # Extension shim layer (assembles into content.js)
│   ├── content.js                # Generated — do not edit directly
│   ├── content.css               # Injected styles for the in-page modal
│   ├── background.js             # MV3 service worker (seeds default settings)
│   ├── icons/
│   │   └── icon.svg              # Source icon (rasterised to PNG for Chrome)
│   ├── manifests/
│   │   ├── manifest.chrome.json  # Chrome / Edge manifest
│   │   └── manifest.firefox.json # Firefox manifest
│   ├── popup/
│   │   ├── popup.html
│   │   ├── popup.js
│   │   └── popup.css
│   └── options/
│       ├── options.html
│       ├── options.js
│       └── options.css
├── scripts/
│   ├── build.js                  # Main build script
│   └── update-version.js         # Version bumper
├── release/                      # Build artifacts (git-ignored)
│   └── <version>/
│       ├── youtube-hotkeys-blocker-v<ver>-chrome.zip
│       ├── youtube-hotkeys-blocker-v<ver>-firefox.zip
│       └── youtube-hotkeys-blocker-v<ver>-userscript.user.js
└── .github/
    └── workflows/
        └── release.yml           # Builds + publishes GitHub Release on tag push
```

---

## Architecture

### Dual-distribution model

The project ships two things from one codebase:

| Distribution | File | Storage |
|---|---|---|
| Userscript | `disable-yt-hotkeys.user.js` | `GM_setValue` / `GM_getValue` |
| Browser extension | `build/<browser>/content.js` | `chrome.storage.sync` (flat keys) |

**Source of truth:** `disable-yt-hotkeys.user.js` contains all hotkey-blocking logic and the in-page settings modal. Any change to hotkey behaviour goes in this file.

### How the extension content script is assembled

`scripts/build.js` produces `src/content.js` by combining:

1. `src/gm-shims.js` — async IIFE wrapper that:
   - Registers early SPA navigation listeners (Phase 1, synchronous)
   - Loads `chrome.storage.sync` into `_store` (Phase 2, async)
   - Provides `GM_getValue`, `GM_setValue`, `GM_addStyle`, `GM_registerMenuCommand`, `GM_info` shims
   - Processes any navigation events that fired during storage load (Phase 3)

2. The body of `disable-yt-hotkeys.user.js` (IIFE wrapper stripped)

The combined file is wrapped in a single `(async function() { ... })()`.

### Storage schema

The popup, options page, and background script all use **flat keys** in `chrome.storage.sync`:

```js
{
  disableNumericKeys: true,
  disableMKey: true,
  disableCtrlLeft: true,
  // ... one key per setting
}
```

`GM_getValue("hotkeySettings", defaults)` in the shim layer reconstructs the settings object from these flat keys. `GM_setValue("hotkeySettings", settings)` writes back as flat keys. This keeps all three surfaces (content script modal, popup, options page) in sync without any message passing.

### First-load injection

YouTube is a SPA. On a direct navigation to `/watch`, it fires `yt-navigate-finish` and `yt-page-data-updated` while `chrome.storage.sync.get` is still pending in the content script. The shim layer captures these with `_earlyNavPending` (Phase 1) and calls `tryInjectButton()` the moment storage resolves (Phase 3). Function declarations in the userscript core are hoisted into the IIFE scope, making `tryInjectButton` available before its source line executes.

---

## Build System

### Requirements

- Node.js ≥ 18
- `npm install` (installs `archiver`, `sharp`, `web-ext`)

### Commands

```bash
# Build both browsers (production — runs web-ext lint on Firefox)
npm run build

# Build a single browser
npm run build:chrome
npm run build:firefox

# Dev build (no zip, no lint — load build/<browser>/ as unpacked extension)
npm run dev
npm run dev:chrome
npm run dev:firefox

# Skip lint in production if needed
node scripts/build.js --skip-lint

# Bump version across all files
npm run version:patch   # 5.0.0 → 5.0.1
npm run version:minor   # 5.0.0 → 5.1.0
npm run version:major   # 5.0.0 → 6.0.0

# Clean build directory
npm run clean
```

### What `npm run build` does

1. **Version validation** — aborts if `package.json`, `manifest.chrome.json`, `manifest.firefox.json`, and the userscript `@version` tag are out of sync
2. **Assemble `content.js`** — strips the userscript's `==UserScript==` header and IIFE wrapper, appends to `gm-shims.js`
3. **Chrome build** — generates PNG icons via `sharp`, copies all files, zips to `release/<version>/`
4. **Firefox build** — copies SVG icon, copies all files, runs `web-ext lint --warnings-as-errors`, zips to `release/<version>/`
5. **Copies userscript** to `release/<version>/` as a release artifact

---

## Loading for Development

### Chrome / Edge

1. `npm run dev:chrome`
2. Navigate to `chrome://extensions/`
3. Enable **Developer Mode**
4. Click **Load unpacked** → select `build/chrome/`

After making changes, run `npm run dev:chrome` again, then click the reload button on the extension card.

### Firefox

1. `npm run dev:firefox`
2. Navigate to `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on…** → select any file inside `build/firefox/`

After changes, run `npm run dev:firefox` again, then click Reload in `about:debugging`.

### Userscript

Edit `disable-yt-hotkeys.user.js` directly. Tampermonkey picks up changes on the next YouTube page load.

> **Important:** Any change to hotkey-blocking logic must be made in `disable-yt-hotkeys.user.js`. Run `npm run build` (or `npm run dev`) to regenerate `content.js` and `src/content.js` for the extension.

---

## Adding a New Hotkey

### 1. Add to defaults in `disable-yt-hotkeys.user.js`

```js
const DEFAULT_SETTINGS = {
  // ... existing
  disableNewKey: false,
};
```

### 2. Add blocking logic in `handleHotkeyEvent`

```js
if (currentSettings.disableNewKey && e.key === "x") {
  block();
  return;
}
```

### 3. Add to base or advanced options array

```js
const baseOptions = [
  // ...
  { id: "disableNewKey", label: 'Disable "X" Key', checked: liveSettings.disableNewKey },
];
```

### 4. Mirror the same changes in `src/popup/popup.js` and `src/options/options.js`

The popup and options page have their own copies of `DEFAULT_SETTINGS` and option arrays — keep them identical to the userscript.

### 5. Mirror in `src/background.js`

Add the new key to `DEFAULT_SETTINGS` so it's seeded on first install.

### 6. Rebuild

```bash
npm run dev:chrome   # verify in Chrome
npm run dev:firefox  # verify in Firefox
```

---

## Release Workflow

```bash
# 1. Commit all changes
git add -A && git commit -m "feat: description"

# 2. Bump version (syncs package.json, both manifests, userscript @version, README, CHANGELOG)
npm run version:minor

# 3. Review and fill in CHANGELOG.md

# 4. Commit the version bump
git add -A && git commit -m "chore: bump version to x.y.z"

# 5. Tag — this triggers GitHub Actions to build and publish the release
git tag vx.y.z
git push && git push --tags
```

GitHub Actions (`release.yml`) runs `npm run build`, verifies the artifacts, then creates a GitHub Release with the ZIP files and userscript attached.

---

## Firefox AMO Compliance

The build includes `web-ext lint --warnings-as-errors` on every production Firefox build. Current status: **0 errors, 0 warnings**.

There is one informational notice (`MISSING_DATA_COLLECTION_PERMISSIONS`) about a future Firefox Nightly requirement. It does not block submission. Once Mozilla finalises the JSON schema for that field, it will be added to `manifest.firefox.json`.

---

## Browser Compatibility

| Feature | Chrome 90+ | Firefox 112+ | Edge 90+ |
|---|---|---|---|
| MV3 service worker | ✓ | ✓ | ✓ |
| `chrome.storage.sync` | ✓ | ✓ | ✓ |
| `chrome.storage.onChanged` | ✓ | ✓ | ✓ |
| SVG extension icons | — | ✓ | — |
| PNG extension icons | ✓ | — | ✓ |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-change`
3. Make changes — run `npm run dev` and test on YouTube
4. Submit a pull request

**Pre-PR checklist:**
- [ ] `npm run build` completes with 0 errors, 0 warnings
- [ ] Button appears on first `/watch` load (no reload required)
- [ ] Settings saved in popup are immediately reflected in the page
- [ ] Settings saved in the in-page modal are reflected in the popup
- [ ] Hotkeys blocked correctly; not blocked when typing in search/comments
