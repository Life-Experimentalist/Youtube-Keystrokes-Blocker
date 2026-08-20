# Developer Quick Reference

---

## Version Management

```bash
# Bump version across all files (package.json, both manifests, userscript @version, README, CHANGELOG)
npm run version:patch   # 5.0.0 → 5.0.1
npm run version:minor   # 5.0.0 → 5.1.0
npm run version:major   # 5.0.0 → 6.0.0
```

---

## Build Commands

```bash
# Production build — both browsers + Firefox AMO lint
npm run build

# Single browser
npm run build:chrome
npm run build:firefox

# Dev (no zip, no lint — loads as unpacked extension)
npm run dev
npm run dev:chrome
npm run dev:firefox

# Skip AMO lint in production
node scripts/build.js --skip-lint

# Remove the build/ directory
npm run clean
```

Artifacts land in `release/<version>/`.

---

## Full Release Workflow

```bash
# 1. Commit your changes
git add -A && git commit -m "feat: describe the change"

# 2. Bump version
npm run version:minor

# 3. Fill in CHANGELOG.md (the bumper adds a stub)

# 4. Commit version bump
git add -A && git commit -m "chore: bump version to x.y.z"

# 5. Tag — this triggers GitHub Actions to build and publish
git tag vx.y.z
git push && git push --tags
```

GitHub Actions runs `npm run build`, verifies the three artifacts, then creates a GitHub Release with them attached.

---

## Loading for Testing

### Chrome / Edge

```bash
npm run dev:chrome
# Open chrome://extensions/ → Enable Developer Mode → Load unpacked → build/chrome/
```

### Firefox

```bash
npm run dev:firefox
# Open about:debugging#/runtime/this-firefox → Load Temporary Add-on → any file in build/firefox/
```

### Userscript

Edit `disable-yt-hotkeys.user.js` directly. Tampermonkey picks up changes on the next page load.

---

## Files Updated by `npm run version:*`

| File | What changes |
|---|---|
| `package.json` | `"version"` field |
| `src/manifests/manifest.chrome.json` | `"version"` field |
| `src/manifests/manifest.firefox.json` | `"version"` field |
| `disable-yt-hotkeys.user.js` | `@version` tag |
| `README.md` | Version badge URLs |
| `CHANGELOG.md` | New version stub prepended |

---

## Release Checklist

- [ ] All changes committed
- [ ] `npm run build` passes (0 errors, 0 warnings)
- [ ] Button appears on first YouTube `/watch` load
- [ ] Popup settings sync to in-page modal and vice versa
- [ ] CHANGELOG.md entry filled in
- [ ] Working tree clean (`git status`)

---

## Debugging

```bash
# Check assembled content.js structure
head -50 src/content.js

# Check release artifacts
ls release/$(node -p "require('./package.json').version")/

# Inspect extension storage in browser console (YouTube tab)
chrome.storage.sync.get(null, console.log)
```

---

## Links

- Repository: https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker
- Greasy Fork: https://greasyfork.org/en/scripts/563265
- Issues: https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues
