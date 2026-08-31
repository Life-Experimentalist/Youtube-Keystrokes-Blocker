# Usage Guide

---

## Quick Start

1. Install the extension or userscript — see [INSTALLATION.md](INSTALLATION.md)
2. Open any YouTube video
3. Click the **Hotkeys** button (⌨) in the actions bar below the video
4. Toggle switches on or off, then click **Save**

---

## Accessing Settings

There are three ways to reach the settings:

### 1. In-page button (recommended)

The **Hotkeys** button appears in the YouTube actions bar below the video — next to Like, Dislike, Share, and Clip. Click it to open the settings panel.

### 2. Extension popup

Click the extension icon in your browser toolbar for a compact panel with all toggles. Changes take effect immediately in any open YouTube tab.

### 3. Full options page

Click the ⚙ gear icon in the popup (or go to your browser's extension settings → Keystrokes Blocker for YouTube → Options) for a full-page view organised into labelled sections.

> The in-page button and the extension popup/options page are fully in sync — any change in one is reflected in the others immediately.

---

## Understanding Toggles

| Toggle state | Meaning |
|---|---|
| **ON** (coloured) | That key is **blocked** — pressing it does nothing on YouTube |
| **OFF** (grey) | That key **works normally** |

---

## Hotkey Reference

### Basic Controls (shown by default)

| Setting | Key(s) | YouTube action | Default |
|---|---|---|---|
| Disable Numbers | 0–9 | Jump to timeline % | **Blocked** |
| Disable Spacebar | Space | Play / Pause | Allowed |
| Disable ← → (seek) | Arrow Left / Right | Seek ±5 s | Allowed |
| Disable ↑ ↓ (volume) | Arrow Up / Down | Volume ±5% | Allowed |
| Disable Ctrl + ← | Ctrl + Left | Previous chapter | **Blocked** |
| Disable Ctrl + → | Ctrl + Right | Next chapter | **Blocked** |
| Disable F | F | Toggle fullscreen | Allowed |
| Disable M | M | Toggle mute | **Blocked** |
| Disable V | V | Toggle captions | Allowed |
| Disable Speed | Shift + < / > | Playback speed | Allowed |
| Disable Frame Skip | , / . | Frame-by-frame (paused) | Allowed |

### Playback & Navigation (advanced)

| Setting | Key(s) | YouTube action |
|---|---|---|
| Play/Pause (k) | K | Alternative play/pause |
| Rewind 10 s (j) | J | Seek back 10 s |
| Fast Forward 10 s (l) | L | Seek forward 10 s |
| Previous Video (Shift+P) | Shift + P | Go to previous video |
| Next Video (Shift+N) | Shift + N | Go to next video |
| Shortcuts Help (Shift+/) | Shift + / | Open YouTube shortcuts overlay |

### Captions & Accessibility

| Setting | Key(s) | YouTube action |
|---|---|---|
| Captions (c) | C | Toggle closed captions |
| Text Opacity (o) | O | Cycle subtitle text opacity |
| Window Opacity (w) | W | Cycle subtitle background opacity |
| Font Size + | + | Increase caption font size |
| Font Size − | − | Decrease caption font size |

### View Modes & UI

| Setting | Key(s) | YouTube action |
|---|---|---|
| Theatre Mode (t) | T | Toggle theatre / default view |
| Miniplayer (i) | I | Toggle picture-in-picture |
| Escape (close dialog) | Esc | Close dialogs / exit fullscreen |

### Spherical / 360° Video

| Setting | Key(s) | YouTube action |
|---|---|---|
| Pan Up (w) | W | Pan camera up |
| Pan Down (s) | S | Pan camera down |
| Pan Left (a) | A | Pan camera left |
| Pan Right (d) | D | Pan camera right |
| Zoom In | + / ] | Zoom into spherical view |
| Zoom Out | − / [ | Zoom out of spherical view |

---

## Common Configurations

### Minimal (default)
Block only the most accidentally-triggered keys: numbers, M (mute), Ctrl+Left/Right.

```
Numbers (0–9):    ON
M (mute):         ON
Ctrl + ← / →:    ON
Everything else:  OFF
```

### Focus mode — mouse only
Block everything; use mouse controls for all playback.

```
Numbers:          ON    Spacebar:      ON
Arrow keys:       ON    Ctrl+←/→:     ON
F / M / V / K:   ON    J / L / T:    ON
Speed / Frame:   ON
```

### Background listening
Keep spacebar and volume arrows; block seek keys to avoid skipping tracks.

```
Numbers:          ON
← → (seek):       ON
J / L:            ON
Spacebar:         OFF   (play/pause still works)
↑ ↓ (volume):    OFF   (volume control still works)
```

---

## Smart Text Detection

Hotkey blocking is automatically disabled whenever you are typing:

- YouTube search bar
- Comments section
- Live chat
- Any `<input>`, `<textarea>`, or `contentEditable` field

You can type freely in these areas without any key being intercepted.

---

## Settings Storage

Settings are stored in `chrome.storage.sync` (extension) or the userscript manager's storage (userscript). They are:

- Local to your browser profile (not sent anywhere)
- Synced across devices if you are signed into Chrome/Edge sync or Firefox Sync
- Preserved across browser restarts and YouTube navigations

### Resetting to defaults

Click the **Reset to defaults** button in the in-page modal, or the **Reset** button in the popup or options page. This restores the factory defaults shown in the table above.

---

## Troubleshooting

**A key is still working even though the toggle is ON**
Make sure you clicked **Save**. Changes in the in-page modal are not live until saved. Changes in the popup and options page save immediately when you click the Save button.

**The Hotkeys button didn't appear when I opened a video**
This is fixed in v5.0.0. If it still happens: check you are on a `/watch` page, wait for the page to fully load, and confirm the extension is enabled.

**The popup shows different settings from the in-page modal**
This shouldn't happen in v5.0.0+. If it does, click Save in whichever panel has your intended settings to sync the state.

**Nothing is working on YouTube**
Check the extension is enabled in your browser's extension manager and that it has permission to run on `youtube.com`. Try refreshing the YouTube tab.
