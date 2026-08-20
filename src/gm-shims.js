// src/gm-shims.js — GM API shim layer for the browser extension context.
//
// Build pipeline: scripts/build.js assembles this file with the userscript
// core (disable-yt-hotkeys.user.js, IIFE wrapper stripped), then closes the
// async IIFE with  })();
// The resulting content.js is packaged into each browser ZIP.
//
// Storage strategy:
//   Settings are stored as individual flat boolean keys in chrome.storage.sync,
//   matching the popup and options pages. GM_getValue("hotkeySettings", defaults)
//   reconstructs the settings object from those flat keys so the userscript core
//   works without modification. GM_setValue("hotkeySettings", settings) writes
//   back as flat keys, keeping the popup/options page in sync.
//
// First-load fix:
//   YouTube fires yt-navigate-finish / yt-page-data-updated during the
//   chrome.storage.sync.get() call, before our listeners are registered.
//   We track missed events with _earlyNavPending and process them the moment
//   storage is ready. tryInjectButton is a function declaration in the appended
//   userscript core, so it is hoisted into this IIFE scope and available here.

/* global chrome */

(async function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // Phase 1 (synchronous) — capture SPA navigation events that fire while
  // storage is loading, so we never miss the first-load injection trigger.
  // ---------------------------------------------------------------------------
  let _earlyNavPending = false;

  function _earlyNavHandler() {
    _earlyNavPending = true;
  }

  document.addEventListener("yt-navigate-finish", _earlyNavHandler);
  document.addEventListener("yt-page-data-updated", _earlyNavHandler);

  // ---------------------------------------------------------------------------
  // Phase 2 — load all settings up-front so GM_getValue stays synchronous.
  // ---------------------------------------------------------------------------
  const _store = await new Promise((resolve) =>
    chrome.storage.sync.get(null, (r) => resolve(r || {}))
  );

  // Keep _store in sync when popup or options page saves changes.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      _store[key] = newValue;
    }
  });

  // ---------------------------------------------------------------------------
  // GM API shims
  // ---------------------------------------------------------------------------
  /* eslint-disable no-unused-vars */

  /**
   * Reads a value from the pre-loaded store.
   *
   * Special case — "hotkeySettings": the extension stores settings as flat
   * boolean keys (disableNumericKeys, disableMKey, …) rather than a single
   * compound key.  We reconstruct the object from those flat keys so the
   * userscript core sees the same shape it expects.
   */
  function GM_getValue(key, defaultValue) {
    if (
      key === "hotkeySettings" &&
      defaultValue !== null &&
      typeof defaultValue === "object"
    ) {
      let hasAny = false;
      const merged = {};
      for (const k of Object.keys(defaultValue)) {
        if (k in _store) {
          merged[k] = _store[k];
          hasAny = true;
        }
      }
      return hasAny ? { ...defaultValue, ...merged } : defaultValue;
    }
    return key in _store ? _store[key] : defaultValue;
  }

  /**
   * Writes a value.  For "hotkeySettings" we spread the object as flat keys so
   * the popup and options page always see the same data.
   */
  function GM_setValue(key, value) {
    if (
      key === "hotkeySettings" &&
      value !== null &&
      typeof value === "object"
    ) {
      Object.assign(_store, value);
      chrome.storage.sync.set(value);
    } else {
      _store[key] = value;
      chrome.storage.sync.set({ [key]: value });
    }
  }

  /** Inject a <style> element into the page. */
  function GM_addStyle(css) {
    const style = document.createElement("style");
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  /** No-op: the extension popup/options page replaces GM menu commands. */
  function GM_registerMenuCommand(_name, _fn) {}

  /** Minimal stub so userscript code can read the version via GM_info. */
  const GM_info = {
    script: { version: chrome.runtime.getManifest().version },
  };

  /* eslint-enable no-unused-vars */

  // ---------------------------------------------------------------------------
  // Phase 3 — storage is ready.  Remove early handlers and process any
  // navigation event that fired while we were loading.
  // tryInjectButton is declared in the appended userscript core and is hoisted
  // into this IIFE scope, so it is safe to call here.
  // ---------------------------------------------------------------------------
  document.removeEventListener("yt-navigate-finish", _earlyNavHandler);
  document.removeEventListener("yt-page-data-updated", _earlyNavHandler);

  if (_earlyNavPending && window.location.pathname.startsWith("/watch")) {
    tryInjectButton();
  }

  // ---------------------------------------------------------------------------
  // Userscript core — injected below by scripts/build.js
  // ---------------------------------------------------------------------------
