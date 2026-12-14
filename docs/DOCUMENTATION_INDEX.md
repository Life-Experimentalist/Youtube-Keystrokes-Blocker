# Documentation Index

---

## For Users

| Document | Purpose |
|---|---|
| [README.md](../README.md) | Overview, features, installation, usage, troubleshooting |
| [docs/INSTALLATION.md](INSTALLATION.md) | Detailed install steps for extension and userscript |
| [docs/USAGE.md](USAGE.md) | Settings reference, access methods, common configs |
| [docs/FAQ.md](FAQ.md) | Answers to common questions |

---

## For Developers

| Document | Purpose |
|---|---|
| [docs/DEVELOPMENT.md](DEVELOPMENT.md) | Architecture, build system, adding hotkeys, release workflow |
| [docs/QUICK_REFERENCE.md](QUICK_REFERENCE.md) | Build commands, release checklist, debugging one-liners |
| [CHANGELOG.md](../CHANGELOG.md) | Version history |

---

## Repository Structure

```
Youtube-Keystrokes-Blocker/
├── disable-yt-hotkeys.user.js    # Userscript — master source for all hotkey logic
├── src/
│   ├── gm-shims.js               # Extension shim layer (assembled into content.js)
│   ├── content.js                # Generated — do not edit directly
│   ├── background.js             # MV3 service worker
│   ├── manifests/
│   │   ├── manifest.chrome.json  # Chrome / Edge
│   │   └── manifest.firefox.json # Firefox
│   ├── ui/                       # Shared popup/options UI (settings.js is generated)
│   ├── popup/                    # Toolbar popup (popup.html/js/css)
│   ├── options/                  # Full options page (options.html/js/css)
│   └── icons/                    # SVG source icon
├── scripts/
│   ├── build.js                  # Build, lint, zip, version validation
│   └── update-version.js         # Bumps version in all files
├── docs/                         # Extended documentation (this directory)
├── release/                      # Build artifacts — git-ignored
│   └── <version>/
│       ├── *-chrome.zip
│       ├── *-firefox.zip
│       └── *-userscript.user.js
└── .github/
    └── workflows/
        └── release.yml           # Tag-triggered GitHub Release workflow
```

---

## Key Concepts

**Dual distribution** — one codebase ships two things: the `disable-yt-hotkeys.user.js` userscript (self-contained) and the browser extension (assembled from `gm-shims.js` + userscript core by `scripts/build.js`).

**Master source** — `disable-yt-hotkeys.user.js` contains all hotkey logic. Run `npm run build` or `npm run dev` after any change to regenerate the extension's `content.js`.

**Storage schema** — the extension uses flat keys in `chrome.storage.sync` (e.g. `disableNumbers: true`). `GM_getValue("hotkeySettings", defaults)` in the shim reconstructs the settings object; `GM_setValue` writes back as flat keys. All surfaces (popup, options, in-page modal) share the same schema.

**First-load fix** — YouTube is a SPA. The shim registers navigation listeners synchronously before the async storage load, so button injection fires correctly on the first `/watch` load without a page reload.

**Version consistency** — `scripts/build.js` validates that `package.json`, both manifests, and the userscript `@version` all match before building. Any mismatch aborts the build.

---

## Files Updated by `npm run version:*`

| File | What changes |
|---|---|
| `package.json` | `version` field |
| `src/manifests/manifest.chrome.json` | `version` field |
| `src/manifests/manifest.firefox.json` | `version` field |
| `disable-yt-hotkeys.user.js` | `@version` tag |
| `README.md` | Version badge URL |
| `CHANGELOG.md` | New version stub prepended |
