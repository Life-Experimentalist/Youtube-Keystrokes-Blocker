# Release History

All releases are published to [GitHub Releases](https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/releases).

Each release includes three artifacts:
- `youtube-hotkeys-blocker-v<ver>-chrome.zip` — Chrome and Edge
- `youtube-hotkeys-blocker-v<ver>-firefox.zip` — Firefox (AMO-linted)
- `youtube-hotkeys-blocker-v<ver>-userscript.user.js` — Tampermonkey / Violentmonkey / Greasemonkey

---

## v5.0.0 — Current

**Major rewrite.** Cross-browser extension (Chrome/Edge/Firefox) alongside the existing userscript.

- **Fixed: first-load button injection** — the Hotkeys button now appears immediately on the first `/watch` page load without a manual reload. Root cause was an async storage load racing YouTube's SPA navigation events; fixed by registering early navigation listeners synchronously before the `chrome.storage.sync` await.
- **Fixed: storage schema mismatch** — popup and options page write flat keys to `chrome.storage.sync`; the shim layer now correctly reconstructs the settings object from those flat keys in `GM_getValue` and writes back as flat keys in `GM_setValue`. All three surfaces (in-page modal, popup, options) are fully in sync.
- **New: Manifest V3 browser extension** — Chrome/Edge and Firefox builds, both MV3.
- **New: Firefox AMO lint** — every production build runs `web-ext lint --warnings-as-errors` (0 errors, 0 warnings).
- **New: explicit CSP** — `script-src 'self'; object-src 'self'` in both manifests for Chrome Web Store compliance.
- **New: build system** (`scripts/build.js`) — version validation gate, assembly pipeline, icon rasterisation, zip packaging, AMO lint, `release/<version>/` artifact layout.
- **New: GitHub Actions** (`release.yml`) — tag-triggered workflow that builds, lints, verifies artifacts, and publishes a GitHub Release.
- **New: version management** (`scripts/update-version.js`) — bumps version across all four files atomically.

---

## v4.x — Legacy (userscript only)

v4.4 and earlier were userscript-only releases. See `docs/Release Notes/` for archived per-version notes.

| Version | Date | Notes |
|---|---|---|
| 4.4 | 2026-01-24 | Timing fix for button injection (partial — fully fixed in v5.0.0) |
| 4.3 | 2026-01-23 | Settings sync improvements |
| 4.2 | 2026-01-20 | UI enhancements |
| 4.1 | 2026-01 | Initial modern design |

---

## Upgrade Notes

### From v4.x (userscript) to v5.0.0 (extension)

The extension and userscript are independent installs — you can run either or both.

If switching from userscript to extension:
1. Install the extension from GitHub Releases
2. Your settings will start from defaults (extension uses `chrome.storage.sync`, not GM storage)
3. Optionally uninstall the userscript from your manager

If keeping the userscript:
- Update from Greasy Fork — it checks for updates automatically via the `@updateURL` header

### Settings compatibility

Settings in v5.0.0 use flat keys in `chrome.storage.sync`. Previous userscript versions used `GM_setValue("hotkeySettings", {...})` as a compound object. These are separate storage systems; migrating between them is a manual process (toggle your preferred settings after first install).

---

## Release Workflow

```bash
# 1. Commit changes
git add -A && git commit -m "feat: description"

# 2. Bump version (updates package.json, both manifests, userscript @version, README, CHANGELOG)
npm run version:minor   # or patch / major

# 3. Fill in CHANGELOG.md

# 4. Commit and tag
git add -A && git commit -m "chore: bump version to x.y.z"
git tag vx.y.z
git push && git push --tags
```

GitHub Actions takes it from there.

## Publishing to the Chrome Web Store automatically

Pushing a `v*` tag uploads the Chrome zip and submits it for review, once this one-time setup is done:

1. Register at the [developer dashboard](https://chrome.google.com/webstore/devconsole) (one-time fee) and turn on 2-step verification.
2. Upload the first version by hand and fill in the Store listing and Privacy tabs (copy is in `STORE_LISTINGS.md`). The API cannot create a new item.
3. In [Google Cloud Console](https://console.cloud.google.com/), enable the **Chrome Web Store API**, create a service account and download a JSON key for it.
4. In the developer dashboard under **Account**, add the service account's email.
5. Add to the GitHub repository:

```powershell
Get-Content key.json -Raw | gh secret set CWS_SERVICE_ACCOUNT
```

```powershell
gh variable set CWS_PUBLISHER_ID --body "<publisher id from the dashboard>"
```

```powershell
gh variable set CWS_EXTENSION_ID --body "<32 character item id>"
```

Delete `key.json` afterwards. Without the secret the step is skipped. Each upload needs a higher manifest version than the last.
