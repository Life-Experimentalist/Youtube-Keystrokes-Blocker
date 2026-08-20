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

  // === Userscript core (disable-yt-hotkeys.user.js) ===

  // --- CONFIGURATION ---
  const DEFAULT_SETTINGS = {
    disableNumericKeys: true,
    disableMKey: true,
    disableCtrlLeft: true,
    disableCtrlRight: true,
    disableSpacebar: false,
    disableHorizontalArrows: false,
    disableVerticalArrows: false,
    disablePlayPauseK: false,
    disableRewindJ: false,
    disableFastForwardL: false,
    disablePreviousVideoP: false,
    disableNextVideoN: false,
    disableFKey: false,
    disableVKey: false,
    disableTheatreModeT: false,
    disableMiniPlayerI: false,
    disableCloseDialogEsc: false,
    disableCaptionsC: false,
    disableTextOpacityO: false,
    disableWindowOpacityW: false,
    disableFontIncrease: false,
    disableFontDecrease: false,
    disablePanUpW: false,
    disablePanLeftA: false,
    disablePanDownS: false,
    disablePanRightD: false,
    disableZoomIn: false,
    disableZoomOut: false,
    disableShiftSlash: false,
    disableSpeedControl: false,
    disableFrameSkip: false,
  };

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
    const target = e.target;
    const isTyping =
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable;

    if (isTyping) return;

    const block = () => {
      e.preventDefault();
      e.stopPropagation();
      // e.stopImmediatePropagation();
    };

    if (
      currentSettings.disableCtrlLeft &&
      e.ctrlKey &&
      e.code === "ArrowLeft"
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableCtrlRight &&
      e.ctrlKey &&
      e.code === "ArrowRight"
    ) {
      block();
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
      !e.ctrlKey &&
      ["ArrowLeft", "ArrowRight"].includes(e.code)
    ) {
      block();
      return;
    }
    if (
      currentSettings.disableVerticalArrows &&
      !e.ctrlKey &&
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

  // --- 2. UI: SETTINGS MODAL ---
  function openSettings() {
    document.getElementById("yt-hotkey-settings-modal")?.remove();
    document.getElementById("yt-hotkey-settings-overlay")?.remove();

    let overlay = document.createElement("div");
    overlay.id = "yt-hotkey-settings-overlay";
    overlay.className = "yt-hk-overlay";

    let modal = document.createElement("div");
    modal.id = "yt-hotkey-settings-modal";
    modal.className = "yt-hk-modal";

    // Header
    let header = document.createElement("div");
    header.className = "yt-hk-header";

    let titleContainer = document.createElement("div");
    titleContainer.style.display = "flex";
    titleContainer.style.alignItems = "baseline";
    titleContainer.style.gap = "10px";

    let title = document.createElement("h2");
    title.textContent = "Hotkey Settings";
    titleContainer.appendChild(title);

    let versionSpan = document.createElement("span");
    versionSpan.textContent = `v${GM_info.script.version}`;
    versionSpan.style.fontSize = "11px";
    versionSpan.style.color = "#aaa";
    titleContainer.appendChild(versionSpan);

    let closeIcon = document.createElement("div");
    closeIcon.className = "yt-hk-close";
    closeIcon.textContent = "❎";

    header.append(titleContainer, closeIcon);
    modal.appendChild(header);

    // Content
    let content = document.createElement("div");
    content.className = "yt-hk-content";

    const liveSettings = getSettings();

    const resetSettings = () => {
      settings = persistSettings(DEFAULT_SETTINGS);
      [
        ...document.querySelectorAll(".yt-hk-row input[type='checkbox']"),
      ].forEach((checkbox) => {
        if (checkbox.id in DEFAULT_SETTINGS) {
          checkbox.checked = DEFAULT_SETTINGS[checkbox.id];
        }
      });
    };

    const baseOptions = [
      {
        id: "disableNumericKeys",
        label: "Disable Numbers (0-9)",
        checked: liveSettings.disableNumericKeys,
      },
      {
        id: "disableSpacebar",
        label: "Disable Spacebar",
        checked: liveSettings.disableSpacebar,
      },
      {
        id: "disableHorizontalArrows",
        label: "Disable Progress Forward / Rewind (← →)",
        checked: liveSettings.disableHorizontalArrows,
      },
      {
        id: "disableVerticalArrows",
        label: "Disable Volume Up / Down (↑ ↓)",
        checked: liveSettings.disableVerticalArrows,
      },
      {
        id: "disableCtrlLeft",
        label: "Disable (Ctrl + Left)",
        checked: liveSettings.disableCtrlLeft,
      },
      {
        id: "disableCtrlRight",
        label: "Disable Ctrl + Right",
        checked: liveSettings.disableCtrlRight,
      },
      {
        id: "disableFKey",
        label: 'Disable "F" (Fullscreen)',
        checked: liveSettings.disableFKey,
      },
      {
        id: "disableMKey",
        label: 'Disable "M" (Mute)',
        checked: liveSettings.disableMKey,
      },
      {
        id: "disableVKey",
        label: 'Disable "V" (Captions toggle)',
        checked: liveSettings.disableVKey,
      },
      {
        id: "disableSpeedControl",
        label: "Disable Speed (Shift+<>)",
        checked: liveSettings.disableSpeedControl,
      },
      {
        id: "disableFrameSkip",
        label: "Disable Frame Skip (./,)",
        checked: liveSettings.disableFrameSkip,
      },
    ];

    const advancedOptions = [
      {
        id: "disablePlayPauseK",
        label: "Play/Pause (k)",
        checked: liveSettings.disablePlayPauseK,
      },
      {
        id: "disableRewindJ",
        label: "Rewind (j)",
        checked: liveSettings.disableRewindJ,
      },
      {
        id: "disableFastForwardL",
        label: "Fast Forward (l)",
        checked: liveSettings.disableFastForwardL,
      },
      {
        id: "disablePreviousVideoP",
        label: "Previous Video (Shift+p)",
        checked: liveSettings.disablePreviousVideoP,
      },
      {
        id: "disableNextVideoN",
        label: "Next Video (Shift+n)",
        checked: liveSettings.disableNextVideoN,
      },
      {
        id: "disableTheatreModeT",
        label: "Theatre Mode (t)",
        checked: liveSettings.disableTheatreModeT,
      },
      {
        id: "disableMiniPlayerI",
        label: "Miniplayer (i)",
        checked: liveSettings.disableMiniPlayerI,
      },
      {
        id: "disableCloseDialogEsc",
        label: "Escape (close dialog)",
        checked: liveSettings.disableCloseDialogEsc,
      },
      {
        id: "disableCaptionsC",
        label: "Captions (c)",
        checked: liveSettings.disableCaptionsC,
      },
      {
        id: "disableTextOpacityO",
        label: "Text Opacity (o)",
        checked: liveSettings.disableTextOpacityO,
      },
      {
        id: "disableWindowOpacityW",
        label: "Window Opacity (w)",
        checked: liveSettings.disableWindowOpacityW,
      },
      {
        id: "disableFontIncrease",
        label: "Font Size + (+)",
        checked: liveSettings.disableFontIncrease,
      },
      {
        id: "disableFontDecrease",
        label: "Font Size - (-)",
        checked: liveSettings.disableFontDecrease,
      },
      {
        id: "disablePanUpW",
        label: "Pan Up (w)",
        checked: liveSettings.disablePanUpW,
      },
      {
        id: "disablePanLeftA",
        label: "Pan Left (a)",
        checked: liveSettings.disablePanLeftA,
      },
      {
        id: "disablePanDownS",
        label: "Pan Down (s)",
        checked: liveSettings.disablePanDownS,
      },
      {
        id: "disablePanRightD",
        label: "Pan Right (d)",
        checked: liveSettings.disablePanRightD,
      },
      {
        id: "disableZoomIn",
        label: "Zoom In (+ or ])",
        checked: liveSettings.disableZoomIn,
      },
      {
        id: "disableZoomOut",
        label: "Zoom Out (- or [)",
        checked: liveSettings.disableZoomOut,
      },
      {
        id: "disableShiftSlash",
        label: "Keyboard Shortcuts (Shift+/)",
        checked: liveSettings.disableShiftSlash,
      },
    ];

    const buildRows = (opts, container) => {
      opts.forEach((opt) => {
        let row = document.createElement("div");
        row.className = "yt-hk-row";
        let label = document.createElement("span");
        label.textContent = opt.label;
        let labelSwitch = document.createElement("label");
        labelSwitch.className = "yt-hk-switch";
        let input = document.createElement("input");
        input.type = "checkbox";
        input.id = opt.id;
        input.checked = opt.checked;
        let slider = document.createElement("span");
        slider.className = "yt-hk-slider";
        labelSwitch.append(input, slider);
        row.append(label, labelSwitch);
        container.appendChild(row);
      });
    };

    buildRows(baseOptions, content);

    const advancedToggle = document.createElement("button");
    advancedToggle.className = "yt-hk-advanced-toggle";
    advancedToggle.textContent = "Show more controls";

    const advancedContainer = document.createElement("div");
    advancedContainer.className = "yt-hk-advanced";

    buildRows(advancedOptions, advancedContainer);

    advancedToggle.onclick = () => {
      const isOpen = advancedContainer.classList.toggle("open");
      advancedToggle.textContent = isOpen
        ? "Hide extra controls"
        : "Show more controls";
    };

    content.appendChild(advancedToggle);
    content.appendChild(advancedContainer);
    modal.appendChild(content);

    // Footer
    let footer = document.createElement("div");
    footer.className = "yt-hk-footer";

    let resetBtn = document.createElement("button");
    resetBtn.className = "yt-hk-reset-btn";
    resetBtn.textContent = "Reset to defaults";

    let shortcutsBtn = document.createElement("button");
    shortcutsBtn.className = "yt-hk-shortcuts-btn";
    shortcutsBtn.textContent = "Show Keyboard Shortcuts";
    shortcutsBtn.title = "Open YouTube's keyboard shortcuts help (Shift+?)";

    let footerActions = document.createElement("div");
    footerActions.className = "yt-hk-footer-actions";

    let saveBtn = document.createElement("button");
    saveBtn.className = "yt-hk-save-btn";
    saveBtn.textContent = "Save";

    footer.append(resetBtn, shortcutsBtn, footerActions);
    footerActions.appendChild(saveBtn);
    modal.appendChild(footer);

    document.body.append(overlay, modal);

    const close = () => {
      modal.style.opacity = "0";
      overlay.style.opacity = "0";
      setTimeout(() => {
        modal.remove();
        overlay.remove();
      }, 200);
    };
    closeIcon.onclick = overlay.onclick = close;
    resetBtn.onclick = () => {
      resetSettings();
      resetBtn.textContent = "Reset ✓";
      setTimeout(() => {
        resetBtn.textContent = "Reset to defaults";
      }, 1200);
    };
    shortcutsBtn.onclick = () => {
      const evt = new KeyboardEvent("keydown", {
        key: "?",
        shiftKey: true,
        code: "Slash",
        keyCode: 191,
        bubbles: true,
        cancelable: true,
      });
      document.dispatchEvent(evt);
      close();
    };
    saveBtn.onclick = () => {
      const newSettings = {};
      [...baseOptions, ...advancedOptions].forEach((opt) => {
        const el = document.getElementById(opt.id);
        newSettings[opt.id] = el ? el.checked : DEFAULT_SETTINGS[opt.id];
      });

      const mergedSettings = persistSettings({
        ...liveSettings,
        ...newSettings,
      });
      settings = mergedSettings;

      saveBtn.textContent = "Saved!";
      saveBtn.style.backgroundColor = "#00cc00";

      setTimeout(() => {
        saveBtn.textContent = "Save";
        saveBtn.style.backgroundColor = "";
      }, 1000);

      setTimeout(close, 500);
    };

    requestAnimationFrame(() => {
      modal.style.opacity = "1";
      overlay.style.opacity = "1";
    });
  }

  // --- 3. INJECTION: ACTIONS BAR BUTTON (BELOW VIDEO) ---

  // Resolves with the first matching element once it appears under root, or null on timeout.
  function waitForElement(selector, root, timeoutMs) {
    return new Promise((resolve) => {
      const found = root.querySelector(selector);
      if (found) return resolve(found);
      let done = false;
      const obs = new MutationObserver(() => {
        const el = root.querySelector(selector);
        if (el && !done) {
          done = true;
          obs.disconnect();
          resolve(el);
        }
      });
      obs.observe(root, { childList: true, subtree: true });
      setTimeout(() => {
        if (!done) {
          done = true;
          obs.disconnect();
          resolve(null);
        }
      }, timeoutMs);
    });
  }

  function injectActionButton(actionsContainer) {
    if (document.getElementById("yt-hk-action-btn")) return;
    if (!actionsContainer || !actionsContainer.isConnected) return;

    const wrapper = document.createElement("div");
    wrapper.id = "yt-hk-action-btn";
    wrapper.style.display = "flex";
    wrapper.style.alignItems = "center";
    wrapper.style.marginLeft = "8px";

    const btn = document.createElement("button");
    btn.className = "yt-hk-native-pill-btn";
    btn.setAttribute("aria-label", "Hotkey Settings");

    const iconSpan = document.createElement("span");
    iconSpan.className = "yt-hk-icon-wrapper";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("height", "24");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "24");
    svg.style.fill = "currentColor";

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute(
      "d",
      "M20,5H4C2.9,5,2,5.9,2,7v10c0,1.1,0.9,2,2,2h16c1.1,0,2-0.9,2-2V7C22,5.9,21.1,5,20,5z M11,8h2v2h-2V8z M11,11h2v2h-2V11z M8,8h2v2H8V8z M8,11h2v2H8V11z M7,13H5v-2h2V13z M7,10H5V8h2V10z M16,17H8v-2h8V17z M16,13h-2v-2h2V13z M16,10h-2V8h2V10z M19,13h-2v-2h2V13z M19,10h-2V8h2V10z",
    );
    svg.appendChild(path);
    iconSpan.appendChild(svg);

    const textSpan = document.createElement("span");
    textSpan.textContent = "Hotkeys";
    textSpan.style.marginLeft = "6px";
    textSpan.style.fontWeight = "500";
    textSpan.style.fontFamily = "Roboto, Arial, sans-serif";
    textSpan.style.fontSize = "14px";

    btn.append(iconSpan, textSpan);
    btn.onclick = openSettings;
    wrapper.appendChild(btn);

    actionsContainer.appendChild(wrapper);
  }

  // Current watch layout: the actions row (like/share/…) lives inside
  // ytd-watch-metadata > #actions > ytd-menu-renderer. Older layouts used
  // #menu-top-level-buttons, kept as a fallback.
  const ACTIONS_CONTAINER_SELECTOR = [
    "#actions ytd-menu-renderer #top-level-buttons-computed",
    "#actions ytd-menu-renderer #flexible-item-buttons",
    "#actions ytd-menu-renderer #menu-top-level-buttons",
  ].join(", ");

  async function tryInjectButton() {
    if (!window.location.pathname.startsWith("/watch")) return;
    if (document.getElementById("yt-hk-action-btn")) return;

    const metadata = await waitForElement("ytd-watch-metadata", document, 20000);
    if (!metadata || document.getElementById("yt-hk-action-btn")) return;

    const container = await waitForElement(
      ACTIONS_CONTAINER_SELECTOR,
      metadata,
      15000
    );
    if (!container || document.getElementById("yt-hk-action-btn")) return;

    injectActionButton(container);
  }

  function removeActionButton() {
    document.getElementById("yt-hk-action-btn")?.remove();
  }

  // --- 4. NAVIGATION & INITIAL INJECTION ---

  // SPA navigation: clear old button immediately, inject after navigation completes
  document.addEventListener("yt-navigate-start", removeActionButton);
  document.addEventListener("yt-navigate-finish", tryInjectButton);
  document.addEventListener("yt-page-data-updated", () => {
    if (!document.getElementById("yt-hk-action-btn")) tryInjectButton();
  });

  // Initial injection for direct page loads to /watch
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () =>
      setTimeout(tryInjectButton, 100)
    );
  } else {
    setTimeout(tryInjectButton, 100);
  }

  // Fallback Tampermonkey Menu
  GM_registerMenuCommand("YouTube Hotkey Settings", openSettings);

  // --- 5. STYLES ---
  GM_addStyle(`
        /* Modal Styles */
        .yt-hk-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5); z-index: 9999; opacity: 0; transition: opacity 0.2s; }
        .yt-hk-modal { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 420px; background: #212121; color: #eee; border-radius: 12px; z-index: 10000; font-family: 'Roboto', sans-serif; box-shadow: 0 12px 24px rgba(0,0,0,0.6); border: 1px solid #333; opacity: 0; transition: opacity 0.2s; }
        .yt-hk-header { padding: 16px 20px; border-bottom: 1px solid #3d3d3d; display: flex; justify-content: space-between; align-items: center; }
        .yt-hk-header h2 { margin: 0; font-size: 18px; font-weight: 500; color: #fff; }
        .yt-hk-close { cursor: pointer; font-size: 28px; color: #aaa; }
        .yt-hk-close:hover { color: #fff; }
        .yt-hk-content { padding: 10px 0; max-height: 60vh; overflow-y: auto; overflow-x: hidden; }
        .yt-hk-row { padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #2a2a2a; font-size: 15px; }
        .yt-hk-row:hover { background: #2a2a2a; }
        .yt-hk-switch { position: relative; width: 40px; height: 20px; display: inline-block; }
        .yt-hk-switch input { opacity: 0; width: 0; height: 0; }
        .yt-hk-slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #4d4d4d; transition: .3s; border-radius: 20px; }
        .yt-hk-slider:before { position: absolute; content: ""; height: 14px; width: 14px; left: 3px; bottom: 3px; background-color: white; transition: .3s; border-radius: 50%; }
        input:checked + .yt-hk-slider { background-color: #ff0033; }
        input:checked + .yt-hk-slider:before { transform: translateX(20px); }
        .yt-hk-advanced-toggle { width: calc(100% - 40px); margin: 10px 20px; padding: 10px 12px; background: #2a2a2a; border: 1px solid #3d3d3d; color: #eee; border-radius: 8px; cursor: pointer; text-align: left; }
        .yt-hk-advanced-toggle:hover { background: #333; }
        .yt-hk-advanced { display: none; padding-top: 6px; }
        .yt-hk-advanced.open { display: block; }
        .yt-hk-footer { padding: 12px 20px; border-top: 1px solid #3d3d3d; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .yt-hk-footer-actions { display: flex; gap: 10px; }
        .yt-hk-save-btn { background: #ff0033; border: none; padding: 10px 18px; color: #fff; font-weight: 500; border-radius: 8px; cursor: pointer; text-transform: uppercase; font-size: 15px; transition: background-color 0.2s; }
        .yt-hk-save-btn:hover { background: #CC0000; }
        .yt-hk-reset-btn { background: transparent; border: 1px solid #555; color: #eee; padding: 9px 14px; border-radius: 8px; cursor: pointer; font-size: 14px; transition: all 0.2s; }
        .yt-hk-reset-btn:hover { background: #2a2a2a; border-color: #777; }
        .yt-hk-shortcuts-btn { background: #2a2a2a; border: 1px solid #444; color: #eee; padding: 9px 14px; border-radius: 8px; cursor: pointer; font-size: 14px; transition: all 0.2s; white-space: nowrap; }
        .yt-hk-shortcuts-btn:hover { background: #333; border-color: #666; }

        /* NATIVE BUTTON STYLES (MATCHING SHARE BUTTON) */
        .yt-hk-native-pill-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 36px;
            padding: 0 16px;
            border-radius: 18px;
            border: none;
            cursor: pointer;

            /* The magic variables that make it match Light/Dark mode automatically */
            background-color: var(--yt-spec-badge-chip-background, rgba(255, 255, 255, 0.1));
            color: var(--yt-spec-text-primary, #fff);

            transition: background-color 0.2s;
        }

        .yt-hk-native-pill-btn:hover {
            background-color: var(--yt-spec-brand-button-background-hover, rgba(255, 255, 255, 0.2));
        }

        .yt-hk-icon-wrapper {
            display: flex;
            align-items: center;
            width: 24px;
            height: 24px;
        }
    `);

})();