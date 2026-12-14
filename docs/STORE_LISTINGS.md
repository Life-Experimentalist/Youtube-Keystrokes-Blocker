# Addon Store Listing Copy

Product page copy for Chrome Web Store, Firefox AMO, and Edge Add-ons.

---

## Chrome Web Store: fill-in sheet

Developer dashboard: <https://chrome.google.com/webstore/devconsole>

### Account page (once)

| Field | Value |
|---|---|
| Registration fee | one-time (US$5 at last knowledge) |
| 2-step verification | must be on for the Google account |
| Publisher name | `VKrishna04` |
| Contact email | your choice; verify it from the link sent to it. It cannot be changed later |
| Trader declaration, if asked | non-trader (free hobby project, nothing sold) |

### Package

Upload `build/chrome-store-5.2.0.zip`. For later versions the release workflow uploads it.

### Store listing tab

**Title and summary** come from the manifest; there is nothing to type.

**Description**

```
Disable YouTube keyboard shortcuts one by one.

Hit a number key and the video jumps. Press M and it goes silent. Keystrokes Blocker for YouTube lets you switch off each shortcut you keep pressing by accident and keep the rest.

WHAT YOU CAN BLOCK
• Number keys 0-9 (jump to a point in the video)
• Spacebar and K (play / pause)
• J and L, left and right arrows (seek)
• Up and down arrows (volume)
• Ctrl + Left / Right (chapters)
• M (mute), F (fullscreen), T (theatre mode), I (miniplayer)
• C (captions), caption text settings, Shift + < > (speed), comma and period (frame step)
• Shift + N / P (next and previous video)
• 360 degree video pan and zoom keys

Blocked from the start: number keys, M, Ctrl + Left and Ctrl + Right. Everything else is your choice.

HOW TO USE IT
• On a video page press H, or click the Hotkeys button under the video
• Or click the toolbar icon (Alt+Shift+H, Cmd+Shift+H on Mac)
• Changes apply immediately

Blocking pauses while you type in search, comments or chat.

PRIVACY
No data is collected or sent anywhere. Your settings are saved in your browser. The extension runs only on www.youtube.com.

Open source: https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker

This is an independent project, not affiliated with or endorsed by YouTube or Google. YouTube is a trademark of Google LLC.
```

| Field | Value |
|---|---|
| Category | Productivity (Tools, if shown as a sub-category) |
| Language | English |
| Store icon | `docs/store/icon128.png` |
| Screenshots | `docs/store/screenshot-1-youtube-panel.png`, `screenshot-2-all-settings.png`, `screenshot-3-popup.png` |
| Small promo tile | `docs/store/promo-440x280.png` |
| Marquee tile, video | leave empty |
| Official URL | `yt-hotkeys.vkrishna04.me`, only selectable after verifying it in Search Console |
| Homepage URL | `https://yt-hotkeys.vkrishna04.me/` |
| Support URL | `https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues` |
| Mature content | off |

### Privacy tab

**Single purpose**

```
Lets the user block selected YouTube keyboard shortcuts so they are not triggered by accident.
```

**storage justification**

```
Saves which keyboard shortcuts the user has chosen to block, and syncs that choice through the browser's own storage sync.
```

**Host permission justification** (www.youtube.com)

```
The content script has to run on YouTube to stop the chosen key events before YouTube's player handles them, and to add the settings button under the video. It runs on no other site.
```

| Field | Value |
|---|---|
| Remote code | No, I am not using remote code |
| Data usage, data types | tick none |
| Certifications | tick all three |
| Privacy policy URL | `https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/blob/main/docs/PRIVACY.md` |

### Distribution tab

Free, Public, all regions.

### Test instructions (if asked)

```
No account needed. Open any YouTube video, press 5: the video does not jump. Press H to open the settings panel, switch off "Jump to a point in the video", close it and press 5 again: now it jumps.
```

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

Numbers (0–9), Spacebar, Arrow Keys, Ctrl+Left/Right, F (fullscreen), M (mute), K (play/pause), J/L (±10s seek), T (theatre), C (captions), I (mini player), Shift+<> (speed), Period/Comma (frame skip)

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

> Edge uses the same format as Chrome Web Store. Use the Chrome description and privacy text above.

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

- **Images**: ready in `docs/store/`
- **Version**: keep in sync with `package.json` (see CHANGELOG for the current release)
- **Manifest version**: 3 (MV3) — mention this in listing if store requires it
