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
/* global chrome */

(async function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // Load all settings up-front so GM_getValue stays synchronous.
  // ---------------------------------------------------------------------------
  const _store = await new Promise((resolve) =>
    chrome.storage.sync.get(null, (r) => resolve(r || {}))
  );

  // Keep _store in sync when popup or options page saves changes.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (newValue === undefined) delete _store[key];
      else _store[key] = newValue;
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
        if (_store[k] !== undefined) {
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
  // Userscript core — injected below by scripts/build.js
  // ---------------------------------------------------------------------------

  // === Userscript core (disable-yt-hotkeys.user.js) ===

  // --- CONFIGURATION ---
  // @shared-settings-start
  // [id, action, key, blocked by default]
  const SETTING_GROUPS = [
    [
      "Playback",
      [
        ["disableSpacebar", "Play / pause", "Space", false],
        ["disablePlayPauseK", "Play / pause", "K", false],
        ["disableRewindJ", "Rewind 10 seconds", "J", false],
        ["disableFastForwardL", "Forward 10 seconds", "L", false],
        ["disableHorizontalArrows", "Seek back / forward", "← →", false],
        ["disableNumericKeys", "Jump to a point in the video", "0-9", true],
        ["disableCtrlLeft", "Previous chapter", "Ctrl ←", true],
        ["disableCtrlRight", "Next chapter", "Ctrl →", true],
        ["disableSpeedControl", "Playback speed", "Shift < >", false],
        ["disableFrameSkip", "Frame step", ", .", false],
        ["disablePreviousVideoP", "Previous video", "Shift P", false],
        ["disableNextVideoN", "Next video", "Shift N", false],
      ],
    ],
    [
      "Sound and view",
      [
        ["disableVerticalArrows", "Volume up / down", "↑ ↓", false],
        ["disableMKey", "Mute", "M", true],
        ["disableFKey", "Fullscreen", "F", false],
        ["disableTheatreModeT", "Theatre mode", "T", false],
        ["disableMiniPlayerI", "Miniplayer", "I", false],
        ["disableCloseDialogEsc", "Close dialog", "Esc", false],
        ["disableShiftSlash", "Shortcuts help", "Shift /", false],
      ],
    ],
    [
      "Captions",
      [
        ["disableCaptionsC", "Captions on / off", "C", false],
        ["disableVKey", "Captions", "V", false],
        ["disableTextOpacityO", "Text opacity", "O", false],
        ["disableWindowOpacityW", "Window opacity", "W", false],
        ["disableFontIncrease", "Bigger text", "+", false],
        ["disableFontDecrease", "Smaller text", "-", false],
      ],
    ],
    [
      "360° video",
      [
        ["disablePanUpW", "Pan up", "W", false],
        ["disablePanLeftA", "Pan left", "A", false],
        ["disablePanDownS", "Pan down", "S", false],
        ["disablePanRightD", "Pan right", "D", false],
        ["disableZoomIn", "Zoom in", "+ ]", false],
        ["disableZoomOut", "Zoom out", "- [", false],
      ],
    ],
  ];

  const DEFAULT_SETTINGS = Object.fromEntries(
    SETTING_GROUPS.flatMap(([, items]) => items.map((i) => [i[0], i[3]])),
  );
  // @shared-settings-end

  let settings = loadSettings();

  function loadSettings() {
    const stored = GM_getValue("hotkeySettings", DEFAULT_SETTINGS);
    // Migrate legacy single-arrow toggle into split horizontal/vertical controls
    if (stored.disableArrowKeys !== undefined) {
      if (stored.disableHorizontalArrows === undefined)
        stored.disableHorizontalArrows = stored.disableArrowKeys;
      if (stored.disableVerticalArrows === undefined)
        stored.disableVerticalArrows = stored.disableArrowKeys;
    }
    return { ...DEFAULT_SETTINGS, ...stored };
  }

  function persistSettings(newSettings) {
    settings = { ...DEFAULT_SETTINGS, ...newSettings };
    GM_setValue("hotkeySettings", settings);
    return settings;
  }

  // Helper function to get fresh settings
  function getSettings() {
    return loadSettings();
  }

  // --- 1. HOTKEY BLOCKING LOGIC ---
  function handleHotkeyEvent(e) {
    const currentSettings = getSettings();
    // The real origin, even when YouTube moves the field into a shadow root.
    const target = (e.composedPath && e.composedPath()[0]) || e.target;
    const block = () => {
      e.preventDefault();
      e.stopPropagation();
    };

    // Synthetic events (our own "YouTube shortcut list" button) pass through.
    if (!e.isTrusted) return;

    // H opens or closes our panel, so it is reachable even without the button.
    const isPanelKey =
      (e.key === "h" || e.key === "H") &&
      !e.shiftKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey;

    // Keys pressed inside our panel work the panel and never reach YouTube.
    const panel = document.getElementById("yt-hk-panel");
    if (panel) {
      if (e.key === "Escape" || (isPanelKey && panel.contains(target))) {
        block();
        if (e.type === "keydown" && !e.repeat) closeSettings();
        return;
      }
      if (panel.contains(target)) {
        e.stopPropagation();
        return;
      }
    }

    const isTyping =
      target?.tagName === "INPUT" ||
      target?.tagName === "TEXTAREA" ||
      target?.tagName === "SELECT" ||
      target?.isContentEditable;

    if (isTyping) return;

    if (isPanelKey) {
      block();
      if (e.type === "keydown" && !e.repeat) {
        document.getElementById("yt-hk-panel") ? closeSettings() : openSettings();
      }
      return;
    }

    // Win + / (Cmd + / on macOS) opens YouTube's own shortcut list.
    if (e.metaKey && e.code === "Slash") {
      block();
      if (e.type === "keydown" && !e.repeat) openShortcutList();
      return;
    }

    // Leave browser and OS shortcuts (Ctrl+F, Ctrl+1, Alt+Left...) alone.
    if (e.metaKey || e.altKey) return;
    if (e.ctrlKey) {
      if (
        (currentSettings.disableCtrlLeft && e.code === "ArrowLeft") ||
        (currentSettings.disableCtrlRight && e.code === "ArrowRight")
      ) {
        block();
      }
      return;
    }

    if (currentSettings.disablePlayPauseK && (e.key === "k" || e.key === "K")) {
      block();
      return;
    }
    if (currentSettings.disableRewindJ && (e.key === "j" || e.key === "J")) {
      block();
      return;
    }
    if (
      currentSettings.disableFastForwardL &&
      (e.key === "l" || e.key === "L")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disablePreviousVideoP &&
      e.shiftKey &&
      (e.key === "p" || e.key === "P")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableNextVideoN &&
      e.shiftKey &&
      (e.key === "n" || e.key === "N")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableShiftSlash &&
      e.shiftKey &&
      (e.key === "?" || e.key === "/")
    ) {
      block();
      return;
    }
    if (currentSettings.disableNumericKeys && e.key >= "0" && e.key <= "9") {
      block();
      return;
    }
    if (
      currentSettings.disableSpacebar &&
      (e.code === "Space" ||
        e.key === " " ||
        e.key === "Spacebar" ||
        e.keyCode === 32)
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableHorizontalArrows &&
      ["ArrowLeft", "ArrowRight"].includes(e.code)
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableVerticalArrows &&
      ["ArrowUp", "ArrowDown"].includes(e.code)
    ) {
      block();
      return;
    }
    if (currentSettings.disableFKey && (e.key === "f" || e.key === "F")) {
      block();
      return;
    }
    if (currentSettings.disableMKey && (e.key === "m" || e.key === "M")) {
      block();
      return;
    }
    if (currentSettings.disableVKey && (e.key === "v" || e.key === "V")) {
      block();
      return;
    }
    if (
      currentSettings.disableTheatreModeT &&
      (e.key === "t" || e.key === "T")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableMiniPlayerI &&
      (e.key === "i" || e.key === "I")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableCloseDialogEsc &&
      (e.key === "Escape" || e.key === "Esc")
    ) {
      block();
      return;
    }
    if (currentSettings.disableCaptionsC && (e.key === "c" || e.key === "C")) {
      block();
      return;
    }
    if (
      currentSettings.disableTextOpacityO &&
      (e.key === "o" || e.key === "O")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableWindowOpacityW &&
      (e.key === "w" || e.key === "W")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableFontIncrease &&
      (e.key === "+" || e.key === "=")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableFontDecrease &&
      (e.key === "-" || e.key === "_")
    ) {
      block();
      return;
    }
    if (currentSettings.disablePanUpW && (e.key === "w" || e.key === "W")) {
      block();
      return;
    }
    if (currentSettings.disablePanLeftA && (e.key === "a" || e.key === "A")) {
      block();
      return;
    }
    if (currentSettings.disablePanDownS && (e.key === "s" || e.key === "S")) {
      block();
      return;
    }
    if (currentSettings.disablePanRightD && (e.key === "d" || e.key === "D")) {
      block();
      return;
    }
    if (
      currentSettings.disableZoomIn &&
      (e.key === "+" || e.key === "=" || e.key === "]")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableZoomOut &&
      (e.key === "-" || e.key === "_" || e.key === "[")
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableSpeedControl &&
      e.shiftKey &&
      (e.key === "<" || e.key === ">")
    ) {
      block();
      return;
    }
    if (currentSettings.disableFrameSkip && (e.key === "," || e.key === ".")) {
      block();
      return;
    }
  }

  ["keydown", "keypress", "keyup"].forEach((evt) => {
    window.addEventListener(evt, handleHotkeyEvent, true);
  });

  // --- 2. UI: SETTINGS PANEL ---
  function openShortcutList() {
    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "?",
        shiftKey: true,
        code: "Slash",
        keyCode: 191,
        bubbles: true,
        cancelable: true,
      }),
    );
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function closeSettings() {
    document.getElementById("yt-hk-panel")?.remove();
    document.getElementById("yt-hk-overlay")?.remove();
    document.querySelector(".yt-hk-pill")?.focus();
  }

  function openSettings() {
    closeSettings();

    const overlay = el("div");
    overlay.id = "yt-hk-overlay";
    overlay.onclick = closeSettings;

    const panel = el("div");
    panel.id = "yt-hk-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Blocked keys");

    const header = el("div", "yt-hk-header");
    const heading = el("div");
    heading.append(
      el("h2", "", "Blocked keys"),
      el("p", "", "Switch a key on to stop YouTube reacting to it. H opens and closes this."),
    );
    const closeBtn = el("button", "yt-hk-close", "✕");
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.onclick = closeSettings;
    header.append(heading, closeBtn);

    const list = el("div", "yt-hk-list");
    const current = getSettings();
    const inputs = [];
    SETTING_GROUPS.forEach(([title, items]) => {
      list.appendChild(el("h3", "", title));
      items.forEach(([id, action, key]) => {
        const row = el("label", "yt-hk-row");
        const input = el("input");
        input.type = "checkbox";
        input.id = id;
        input.checked = current[id];
        input.onchange = () =>
          persistSettings({ ...getSettings(), [id]: input.checked });
        inputs.push(input);
        row.append(
          el("span", "yt-hk-action", action),
          el("kbd", "", key),
          input,
        );
        list.appendChild(row);
      });
    });

    const footer = el("div", "yt-hk-footer");
    const resetBtn = el("button", "yt-hk-btn", "Reset to defaults");
    resetBtn.onclick = () => {
      persistSettings(DEFAULT_SETTINGS);
      inputs.forEach((input) => (input.checked = DEFAULT_SETTINGS[input.id]));
    };
    const shortcutsBtn = el("button", "yt-hk-btn", "YouTube shortcut list");
    shortcutsBtn.onclick = () => {
      closeSettings();
      openShortcutList();
    };
    footer.append(resetBtn, shortcutsBtn);

    panel.append(header, list, footer);
    document.body.append(overlay, panel);
    closeBtn.focus();
  }

  // --- 3. BUTTON IN THE ACTIONS BAR (BELOW VIDEO) ---

  function createButton() {
    const wrapper = el("div");
    wrapper.id = "yt-hk-action-btn";

    const btn = el("button", "yt-hk-pill");
    btn.title = "Choose which keys YouTube ignores (H)";
    btn.setAttribute("aria-label", "Hotkeys");
    btn.onclick = openSettings;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute(
      "d",
      "M20,5H4C2.9,5,2,5.9,2,7v10c0,1.1,0.9,2,2,2h16c1.1,0,2-0.9,2-2V7C22,5.9,21.1,5,20,5z M11,8h2v2h-2V8z M11,11h2v2h-2V11z M8,8h2v2H8V8z M8,11h2v2H8V11z M7,13H5v-2h2V13z M7,10H5V8h2V10z M16,17H8v-2h8V17z M16,13h-2v-2h2V13z M16,10h-2V8h2V10z M19,13h-2v-2h2V13z M19,10h-2V8h2V10z",
    );
    svg.appendChild(path);

    btn.append(svg, el("span", "", "Hotkeys"));
    wrapper.appendChild(btn);
    return wrapper;
  }

  // Safe to call at any time: adds, moves or keeps the button as needed.
  // The button sits beside YouTube's menu, not inside its button lists:
  // YouTube hides and removes unknown children of those lists on every video.
  function ensureButton() {
    const existing = document.getElementById("yt-hk-action-btn");
    if (window.location.pathname !== "/watch") return;
    // offsetParent is null when YouTube has hidden the row it sits in.
    if (existing && existing.offsetParent) return;

    const row = [
      ...document.querySelectorAll("ytd-watch-metadata #actions-inner"),
    ].find((node) => !node.closest("[hidden]"));
    if (row && existing?.parentElement !== row) {
      row.appendChild(existing || createButton());
    }
  }

  // --- 4. KEEP THE BUTTON IN PLACE ---
  // YouTube renders the page piece by piece and can redraw the actions row at
  // any time, so watch the DOM instead of relying on navigation events.
  let checkQueued = false;
  new MutationObserver(() => {
    if (checkQueued) return;
    checkQueued = true;
    setTimeout(() => {
      checkQueued = false;
      ensureButton();
    }, 100);
  }).observe(document.documentElement, { childList: true, subtree: true });
  ensureButton();

  // Fallback Tampermonkey Menu
  GM_registerMenuCommand("YouTube Hotkey Settings", openSettings);

  // --- 5. STYLES ---
  GM_addStyle(`
    ytd-watch-metadata #actions-inner { display: flex; flex-direction: row !important; justify-content: flex-end; align-items: center; }
    #yt-hk-action-btn { flex-shrink: 0; display: flex; align-items: center; margin-left: 8px; }
    .yt-hk-pill { display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 16px 0 12px; border: none; border-radius: 18px; cursor: pointer; white-space: nowrap; font: 500 14px/36px Roboto, Arial, sans-serif; background: var(--yt-spec-badge-chip-background, rgba(128,128,128,.15)); color: var(--yt-spec-text-primary, #0f0f0f); }
    html[dark] .yt-hk-pill { color: var(--yt-spec-text-primary, #f1f1f1); background: var(--yt-spec-badge-chip-background, rgba(255,255,255,.1)); }
    .yt-hk-pill:hover { background: var(--yt-spec-button-chip-background-hover, rgba(128,128,128,.3)); }
    .yt-hk-pill svg { width: 24px; height: 24px; fill: currentColor; }
    @media (max-width: 1015px) { .yt-hk-pill { width: 36px; padding: 0; justify-content: center; } .yt-hk-pill span { display: none; } }

    #yt-hk-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 9998; }
    #yt-hk-panel { --bg: #fff; --fg: #0f0f0f; --muted: #606060; --line: #e5e5e5; --hover: #f2f2f2; --off: #ccc;
      position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%); z-index: 9999; display: flex; flex-direction: column; width: min(440px, calc(100vw - 32px)); max-height: min(640px, calc(100vh - 32px)); overflow: hidden; border-radius: 16px; background: var(--bg); color: var(--fg); font: 14px/1.4 Roboto, Arial, sans-serif; box-shadow: 0 16px 48px rgba(0,0,0,.4); animation: yt-hk-in .16s ease-out; }
    html[dark] #yt-hk-panel { --bg: #212121; --fg: #f1f1f1; --muted: #aaa; --line: #383838; --hover: #2c2c2c; --off: #555; }
    @keyframes yt-hk-in { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { #yt-hk-panel { animation: none; } }
    #yt-hk-panel h2 { margin: 0; font-size: 18px; font-weight: 600; }
    #yt-hk-panel p { margin: 2px 0 0; color: var(--muted); font-size: 12px; }
    #yt-hk-panel h3 { margin: 0; padding: 16px 20px 6px; color: var(--muted); font-size: 12px; font-weight: 600; }
    .yt-hk-header { display: flex; justify-content: space-between; align-items: flex-start; padding: 16px 20px; border-bottom: 1px solid var(--line); }
    .yt-hk-close { border: none; background: none; color: var(--muted); font-size: 16px; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; }
    .yt-hk-close:hover { background: var(--hover); color: var(--fg); }
    .yt-hk-list { overflow-y: auto; overscroll-behavior: contain; padding-bottom: 8px; }
    .yt-hk-row { display: flex; align-items: center; gap: 12px; padding: 8px 20px; cursor: pointer; }
    .yt-hk-row:hover { background: var(--hover); }
    .yt-hk-action { flex: 1; }
    #yt-hk-panel kbd { padding: 2px 8px; border: 1px solid var(--line); border-bottom-width: 2px; border-radius: 6px; color: var(--muted); font: 12px/1.4 Roboto, Arial, sans-serif; white-space: nowrap; }
    .yt-hk-row input { appearance: none; position: relative; flex-shrink: 0; width: 36px; height: 20px; margin: 0; border-radius: 10px; background: var(--off); cursor: pointer; transition: background .2s; }
    .yt-hk-row input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: transform .2s; }
    .yt-hk-row input:checked { background: #e60030; }
    .yt-hk-row input:checked::after { transform: translateX(16px); }
    #yt-hk-panel :focus-visible { outline: 2px solid #3ea6ff; outline-offset: 2px; }
    .yt-hk-footer { display: flex; justify-content: space-between; gap: 8px; padding: 12px 20px; border-top: 1px solid var(--line); }
    .yt-hk-btn { padding: 8px 14px; border: 1px solid var(--line); border-radius: 18px; background: none; color: var(--fg); font: 500 13px Roboto, Arial, sans-serif; cursor: pointer; }
    .yt-hk-btn:hover { background: var(--hover); }
  `);

})();