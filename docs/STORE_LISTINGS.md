# Addon Store Listing Copy

Product page copy for Chrome Web Store, Firefox AMO, and Edge Add-ons.

---

## Chrome Web Store

### Name (max 45 chars)
```
Keystrokes Blocker for YouTube
```

### Short Description (max 132 chars)
```
Block distracting YouTube keyboard shortcuts individually. Disable only the hotkeys you don't want — keep the ones you need.
```

### Detailed Description

```
Take full control of YouTube's keyboard shortcuts.

Keystrokes Blocker for YouTube lets you individually enable or disable each of YouTube's hotkeys. Accidentally triggering shortcuts while scrolling or chatting? Block only the ones that cause problems — keep the rest working exactly as you expect.

── KEY FEATURES ──

✅ 30+ independent hotkey toggles — control each key individually
✅ Settings open instantly with Alt+Shift+H or via the toolbar icon
✅ Smart input detection — won't block keys while typing in search, comments, or chat
✅ Settings persist across YouTube's SPA navigation
✅ Zero data collection — all settings stored locally in your browser
✅ Fully open-source on GitHub

── HOTKEYS YOU CAN CONTROL ──

• Numbers (0–9) — Jump to video position
• Spacebar — Play/Pause
• Arrow Keys — Timeline and volume navigation
• Ctrl + Left/Right — Chapter navigation
• F — Fullscreen toggle
• M — Mute/Unmute
• K — Play/Pause (alternative)
• J / L — Seek ±10 seconds
• T — Theatre mode toggle
• C — Captions toggle
• I — Mini player toggle
• Shift + < / > — Playback speed
• Period / Comma — Frame-by-frame navigation
• Home / End — Jump to start/end

── KEYBOARD SHORTCUT ──

Press Alt+Shift+H (Windows/Linux) or Cmd+Shift+H (Mac) on any YouTube page to instantly open the settings popup.

── PRIVACY ──

This extension only runs on youtube.com. It collects absolutely no data. All settings are stored locally using chrome.storage.sync and never leave your device.

── PERMISSIONS ──

• storage — save your hotkey preferences locally
• www.youtube.com — the extension's code runs only on YouTube pages and nowhere else

── OPEN SOURCE ──

Full source code: https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker

Also available as a userscript for Tampermonkey/Violentmonkey:
https://greasyfork.org/en/scripts/563265-disable-youtube-hotkeys-with-modern-settings-page
```

### Category
`Productivity`

### Language
`English`

### Tags / Keywords
```
youtube, youtube shortcuts, keyboard shortcuts, hotkeys, youtube hotkeys, keyboard blocker, youtube customizer, hotkey disable, youtube productivity
```

### Developer Website
`https://yt-hotkeys.vkrishna04.me/`

### Support URL
`https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues`

---

## Firefox Add-ons (AMO)

### Name
```
Keystrokes Blocker for YouTube
```

### Summary (max 250 chars)
```
Block and fine-tune each YouTube keyboard shortcut individually. Disable only the hotkeys you don't want — keep the ones you need. Smart input detection, no data collected, open-source.
```

### Description

```
Take full control of YouTube's keyboard shortcuts.

Keystrokes Blocker for YouTube lets you individually enable or disable each of YouTube's hotkeys. Accidentally triggering shortcuts while scrolling? Block only the problematic ones and keep the rest.

KEY FEATURES

• 30+ independent hotkey toggles — control each key individually
• Open settings with Alt+Shift+H or click the toolbar icon
• Smart input detection — keys work normally in search, comments, and chat
• Settings persist across YouTube's client-side navigation
• Zero data collection — settings stored locally only
• Fully open-source

HOTKEYS YOU CAN CONTROL

Numbers (0–9), Spacebar, Arrow Keys, Ctrl+Left/Right, F (fullscreen), M (mute), K (play/pause), J/L (±10s seek), T (theatre), C (captions), I (mini player), Shift+<> (speed), Period/Comma (frame skip), Home/End

KEYBOARD SHORTCUT

Alt+Shift+H (Windows/Linux) or Cmd+Shift+H (Mac) opens the settings popup from any YouTube page.

PRIVACY

Only runs on youtube.com. No data collected. No external servers. All settings stored locally via browser storage.

OPEN SOURCE

https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker

Also available as a userscript:
https://greasyfork.org/en/scripts/563265-disable-youtube-hotkeys-with-modern-settings-page
```

### Homepage URL
`https://yt-hotkeys.vkrishna04.me/`

### Support URL
`https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues`

### Privacy Policy URL
`https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/blob/main/docs/PRIVACY.md`

> Chrome Web Store also requires the Privacy practices tab to be filled in.
> Declare **no** data collection for every category, and check the three
> certifications (no unrelated selling, no unrelated use, no creditworthiness use).
> Single purpose: *"Blocks selected YouTube keyboard shortcuts on youtube.com."*

### License
`Apache License 2.0`

### Categories
`Recommended: Productivity / Other`

---

## Microsoft Edge Add-ons

> Edge uses the same format as Chrome Web Store. Use the Chrome listing copy above.

### Notes specific to Edge submission
- Upload the `youtube-hotkeys-blocker-vX.X.X-chrome.zip` artifact (Chrome build works on Edge)
- Category: `Productivity`
- Age rating: `All ages`
- Privacy policy: `https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/blob/main/docs/PRIVACY.md`

---

## Greasy Fork (Userscript Listing)

> The userscript is already published. These notes are for updating the existing listing.

### Script Name
```
Disable YouTube Hotkeys — with Modern Settings Page
```

### Description
```
Block distracting YouTube keyboard shortcuts with fine-grained, per-key control. 30+ individual toggles. Smart input detection (won't block keys while typing). Settings persist across page navigations. Modern settings UI built into the YouTube player. Also available as a native browser extension for Chrome, Firefox, and Edge.
```

### Additional Info URL
`https://yt-hotkeys.vkrishna04.me/`

---

## Notes for All Stores

- **Screenshots needed**: settings popup open on YouTube, options page, before/after comparison
- **Promotional tile** (Chrome): 440×280 px
- **Small tile** (Chrome): 96×96 px
- **Store icon**: use `icons/icon128.png` from the built extension
- **Version**: keep in sync with `package.json` (see CHANGELOG for the current release)
- **Manifest version**: 3 (MV3) — mention this in listing if store requires it
