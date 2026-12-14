# Privacy Policy

**Keystrokes Blocker for YouTube** — browser extension and userscript
Last updated: 2026-12-15

## Summary

This extension collects nothing, transmits nothing, and contacts no server. It has
no analytics, no telemetry, no crash reporting, and no remote configuration.

## What data is stored

The only data that exists is your own settings — which YouTube keyboard shortcuts
you have chosen to block, and your preference for the on-page toggle button.

These are stored through your browser's own extension storage API
(`chrome.storage.sync` / `browser.storage.sync`). If you are signed in to your
browser and have sync enabled, your browser — not this extension — may replicate
those settings to your other devices through your Google or Mozilla account. That
transfer is handled entirely by the browser under its own privacy policy. The
extension never sees, controls, or receives a copy of that traffic.

You can erase all stored settings at any time by using **Reset to defaults** on the
options page, or by removing the extension.

## What data is *not* touched

- No browsing history, URLs or page content is logged, stored or transmitted. On
  YouTube pages the extension looks at the page layout only to place its button.
- No video titles, watch history, account details, or cookies are accessed.
- No keystrokes are recorded. The extension inspects key events only long enough to
  decide whether to stop that single event from reaching YouTube's own handler, and
  keeps nothing.
- No personal or identifying information of any kind is collected.

## Network activity

The extension makes no network requests. It contains no remote code, no external
scripts, no fonts or images loaded from third parties, and no tracking pixels.
Everything it runs ships inside the package you installed.

## Permissions and why they exist

| Permission | Why it is needed |
| --- | --- |
| `storage` | Saving your shortcut settings so they persist between sessions. |
| Access to `www.youtube.com` | Declared through the content script's `matches` pattern. The extension's code runs only on YouTube pages and nowhere else. |

No other permissions are requested. The extension cannot run on, read, or modify
any site other than `www.youtube.com`.

## Third parties

Your data is never sold, shared, or transferred to anyone, because none is
collected. There are no third-party services involved.

## Limited Use

The use of information received by this extension adheres to the Chrome Web Store
User Data Policy, including the Limited Use requirements.

## Userscript version

The Tampermonkey/Greasemonkey userscript behaves identically. It stores settings
via `GM_setValue`, which keeps them in your userscript manager's local storage on
your own machine.

## Changes

Any change to this policy will be published in this file and noted in
[CHANGELOG.md](../CHANGELOG.md).

## Contact

Questions or concerns: open an issue at
<https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues>.
