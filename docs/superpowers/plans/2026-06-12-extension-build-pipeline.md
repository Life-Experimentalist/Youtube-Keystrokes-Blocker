# Extension Build Pipeline & Bug Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate PowerShell build scripts to Node.js, fix the first-load button injection bug, fix the Firefox MV3 manifest, and add a GitHub Actions release workflow that builds and publishes ZIPs on tag push.

**Architecture:** Two Node.js scripts handle all build concerns — `scripts/build.js` assembles content.js, rasterises icons, copies files, and ZIPs the artifacts; `scripts/update-version.js` synchronises the version across all project files. GitHub Actions triggers on `v*` tag push, runs `npm ci && npm run build`, and creates a GitHub Release with the ZIPs as downloadable assets.

**Tech Stack:** Node.js 24 (ESM, built-in `fs`/`path`/`zlib`), `sharp` (SVG→PNG), `archiver` (ZIP), `actions/checkout@v6`, `actions/setup-node@v6`, `softprops/action-gh-release@v3`.

---

## File Map

| Status | File | Change |
|--------|------|--------|
| MODIFY | `src/manifests/manifest.firefox.json` | Remove conflicting `service_worker` + `type` from `background` |
| MODIFY | `disable-yt-hotkeys.user.js` | Replace sections 3 & 4 (injection/observer) with `waitForElement` approach |
| MODIFY | `package.json` | Add `"type":"module"`, `devDependencies`, updated `scripts` |
| CREATE | `scripts/build.js` | Main build script (replaces both PS build scripts) |
| CREATE | `scripts/update-version.js` | Version bumper (replaces PS version script) |
| MODIFY | `.gitignore` | Add `build/`, `node_modules/` |
| CREATE | `.github/workflows/release.yml` | GitHub Actions release workflow |

---

## Task 1: Fix Firefox Manifest

**Files:**
- Modify: `src/manifests/manifest.firefox.json`

- [ ] **Replace the `background` field**

  Open `src/manifests/manifest.firefox.json` and replace the entire `background` object with:

  ```json
  "background": {
      "scripts": [
          "background.js"
      ]
  }
  ```

  The full updated file (only this field changes — everything else stays identical):

  ```json
  {
      "manifest_version": 3,
      "name": "YouTube Keystrokes Blocker",
      "version": "5.0.0",
      "description": "Control YouTube keyboard shortcuts with fine-grained settings. Block distracting hotkeys while keeping the ones you need.",
      "author": "VKrishna04",
      "homepage_url": "https://yt-hotkeys.vkrishna04.me/",
      "incognito": "spanning",
      "icons": {
          "16": "icons/icon.svg",
          "48": "icons/icon.svg",
          "128": "icons/icon.svg"
      },
      "permissions": [
          "storage"
      ],
      "host_permissions": [
          "*://www.youtube.com/*"
      ],
      "background": {
          "scripts": [
              "background.js"
          ]
      },
      "content_scripts": [
          {
              "matches": [
                  "*://www.youtube.com/*"
              ],
              "js": [
                  "content.js"
              ],
              "css": [
                  "content.css"
              ],
              "run_at": "document_start",
              "all_frames": false
          }
      ],
      "action": {
          "default_popup": "popup/popup.html",
          "default_icon": {
              "16": "icons/icon.svg",
              "48": "icons/icon.svg",
              "128": "icons/icon.svg"
          },
          "default_title": "YouTube Keystrokes Blocker",
          "theme_icons": [
              {
                  "light": "icons/icon.svg",
                  "dark": "icons/icon.svg",
                  "size": 16
              },
              {
                  "light": "icons/icon.svg",
                  "dark": "icons/icon.svg",
                  "size": 48
              },
              {
                  "light": "icons/icon.svg",
                  "dark": "icons/icon.svg",
                  "size": 128
              }
          ]
      },
      "commands": {
          "_execute_action": {
              "suggested_key": {
                  "default": "Alt+Shift+H",
                  "mac": "Command+Shift+H"
              }
          }
      },
      "options_ui": {
          "page": "options/options.html",
          "open_in_tab": true
      },
      "web_accessible_resources": [
          {
              "resources": [
                  "icons/icon.svg"
              ],
              "matches": [
                  "*://www.youtube.com/*"
              ]
          }
      ],
      "browser_specific_settings": {
          "gecko": {
              "id": "youtube-keystrokes-blocker@VKrishna04",
              "strict_min_version": "112.0"
          },
          "gecko_android": {
              "strict_min_version": "120.0"
          }
      }
  }
  ```

- [ ] **Commit**

  ```bash
  git add src/manifests/manifest.firefox.json
  git commit -m "fix: remove invalid service_worker from Firefox MV3 manifest"
  ```

---

## Task 2: Fix First-Load Button Injection Bug

**Files:**
- Modify: `disable-yt-hotkeys.user.js` (sections 3 & 4 only — everything else unchanged)

The root cause: on a fresh page load to `/watch`, YouTube's SPA events (`yt-navigate-finish`) never fire. The old 50-attempt polling loop with `isInjecting` mutex is fragile — if one retry call is mid-loop, all observer-triggered calls are dropped. Replace with a `waitForElement` helper that uses `MutationObserver` internally.

- [ ] **Locate the injection section in `disable-yt-hotkeys.user.js`**

  Find the line that reads:
  ```
  // --- 3. INJECTION: ACTIONS BAR BUTTON (BELOW VIDEO) ---
  ```
  Everything from this line through the end of section 4 (just before `// --- 5. STYLES ---`) gets replaced.

- [ ] **Replace sections 3 & 4 with the new injection logic**

  Delete everything from `// --- 3. INJECTION` up to (not including) `// --- 5. STYLES` and insert:

  ```js
    // --- 3. INJECTION: ACTIONS BAR BUTTON (BELOW VIDEO) ---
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

    function injectActionButton() {
      if (document.getElementById("yt-hk-action-btn")) return;

      const headerMenu = document.querySelector("#header-menu");
      if (!headerMenu) return;

      const menuRenderer = headerMenu.querySelector("ytd-menu-renderer");
      if (!menuRenderer) return;

      const actionsContainer =
        menuRenderer.querySelector("#top-level-buttons-computed") ||
        menuRenderer.querySelector("#menu-top-level-buttons") ||
        menuRenderer.querySelector("#flexible-item-buttons");

      if (!actionsContainer) return;

      const wrapper = document.createElement("div");
      wrapper.id = "yt-hk-action-btn";
      wrapper.style.display = "inline-block";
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

      actionsContainer.insertBefore(wrapper, actionsContainer.firstChild);
    }

    async function tryInjectButton() {
      if (!window.location.pathname.startsWith("/watch")) return;
      if (document.getElementById("yt-hk-action-btn")) return;

      const headerMenu = await waitForElement("#header-menu", document, 15000);
      if (!headerMenu || document.getElementById("yt-hk-action-btn")) return;

      const menuRenderer = await waitForElement(
        "ytd-menu-renderer",
        headerMenu,
        10000
      );
      if (!menuRenderer || document.getElementById("yt-hk-action-btn")) return;

      const container = await waitForElement(
        "#top-level-buttons-computed, #menu-top-level-buttons, #flexible-item-buttons",
        menuRenderer,
        10000
      );
      if (!container || document.getElementById("yt-hk-action-btn")) return;

      injectActionButton();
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
  ```

- [ ] **Commit**

  ```bash
  git add disable-yt-hotkeys.user.js
  git commit -m "fix: replace polling retry loop with MutationObserver-based waitForElement for reliable first-load injection"
  ```

---

## Task 3: Update package.json

**Files:**
- Modify: `package.json`

- [ ] **Rewrite `package.json` with ESM type, new scripts, and devDependencies**

  ```json
  {
    "name": "youtube-keystrokes-blocker",
    "version": "5.0.0",
    "type": "module",
    "description": "Control YouTube keyboard shortcuts with fine-grained settings. Block distracting hotkeys while keeping the ones you need.",
    "main": "disable-yt-hotkeys.user.js",
    "scripts": {
      "build": "node scripts/build.js",
      "build:chrome": "node scripts/build.js --browser chrome",
      "build:firefox": "node scripts/build.js --browser firefox",
      "dev": "node scripts/build.js --dev",
      "dev:chrome": "node scripts/build.js --browser chrome --dev",
      "dev:firefox": "node scripts/build.js --browser firefox --dev",
      "version:patch": "node scripts/update-version.js --type patch",
      "version:minor": "node scripts/update-version.js --type minor",
      "version:major": "node scripts/update-version.js --type major",
      "clean": "node -e \"import('fs').then(({default:fs})=>fs.rmSync('build',{recursive:true,force:true}))\""
    },
    "repository": {
      "type": "git",
      "url": "https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker.git"
    },
    "keywords": [
      "youtube",
      "userscript",
      "tampermonkey",
      "greasemonkey",
      "hotkeys",
      "keyboard-shortcuts",
      "productivity",
      "accessibility"
    ],
    "author": {
      "name": "VKrishna04",
      "email": "hello@vkrishna04.me",
      "url": "https://vkrishna04.me"
    },
    "license": "Apache-2.0",
    "bugs": {
      "url": "https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/issues"
    },
    "homepage": "https://yt-hotkeys.vkrishna04.me/",
    "engines": {
      "node": ">=18.0.0"
    },
    "devDependencies": {
      "archiver": "^7.0.1",
      "sharp": "^0.34.1"
    },
    "dependencies": {}
  }
  ```

- [ ] **Install dependencies**

  ```bash
  npm install
  ```

  Expected: `node_modules/` created with `sharp` and `archiver` installed.

- [ ] **Commit**

  ```bash
  git add package.json package-lock.json
  git commit -m "chore: migrate build system to Node.js ESM, add sharp and archiver devDeps"
  ```

---

## Task 4: Create `scripts/build.js`

**Files:**
- Create: `scripts/build.js`

- [ ] **Create `scripts/build.js` with this exact content**

  ```js
  #!/usr/bin/env node
  // scripts/build.js — Build YouTube Keystrokes Blocker for Chrome/Edge and Firefox.
  // Usage: node scripts/build.js [--browser chrome|firefox|all] [--dev]
  //   --browser   Target browser (default: all)
  //   --dev       Skip ZIP, leave build/ dir for unpacked-extension testing

  import fs from "fs";
  import path from "path";
  import { fileURLToPath } from "url";

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const ROOT = path.resolve(__dirname, "..");
  const SRC = path.join(ROOT, "src");
  const MANIFESTS = path.join(SRC, "manifests");
  const RELEASE = path.join(ROOT, "release");

  // ---------------------------------------------------------------------------
  // CLI args
  // ---------------------------------------------------------------------------
  const args = process.argv.slice(2);
  const browserArg = args.includes("--browser")
    ? args[args.indexOf("--browser") + 1]
    : "all";
  const isDev = args.includes("--dev");

  if (!["chrome", "firefox", "all"].includes(browserArg)) {
    console.error(`Unknown browser: ${browserArg}. Use chrome, firefox, or all.`);
    process.exit(1);
  }

  // ---------------------------------------------------------------------------
  // Version
  // ---------------------------------------------------------------------------
  const chromeManifest = JSON.parse(
    fs.readFileSync(path.join(MANIFESTS, "manifest.chrome.json"), "utf8")
  );
  const VERSION = chromeManifest.version;
  console.log(`\n[*] Building version: v${VERSION}`);

  // ---------------------------------------------------------------------------
  // Assemble content.js from gm-shims.js + userscript core
  // ---------------------------------------------------------------------------
  function assembleContentJs() {
    console.log("[*] Assembling content.js...");

    const shims = fs.readFileSync(path.join(SRC, "gm-shims.js"), "utf8");
    let userscript = fs.readFileSync(
      path.join(ROOT, "disable-yt-hotkeys.user.js"),
      "utf8"
    );

    userscript = userscript.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

    const iifeOpen = '(function () {\n  "use strict";\n';
    const openIdx = userscript.indexOf(iifeOpen);
    if (openIdx < 0)
      throw new Error("Could not find IIFE opening in userscript.");

    let core = userscript.substring(openIdx + iifeOpen.length);

    const iifeClose = "\n})();";
    const closeIdx = core.lastIndexOf(iifeClose);
    if (closeIdx >= 0) core = core.substring(0, closeIdx);
    core = core.trimEnd();

    const contentJs =
      shims +
      "\n  // === Userscript core (disable-yt-hotkeys.user.js) ===\n" +
      core +
      "\n\n})();";

    fs.writeFileSync(path.join(SRC, "content.js"), contentJs, "utf8");
    console.log(
      `   [OK] content.js (${Math.round(contentJs.length / 1024)} KB)`
    );
  }

  // ---------------------------------------------------------------------------
  // Generate icon PNGs (Chrome/Edge only) — Firefox uses SVG directly
  // ---------------------------------------------------------------------------
  async function generateIcons(iconsDir) {
    const { default: sharp } = await import("sharp");
    const svgBuffer = fs.readFileSync(path.join(SRC, "icons", "icon.svg"));
    for (const size of [16, 48, 128]) {
      const outPath = path.join(iconsDir, `icon${size}.png`);
      await sharp(svgBuffer).resize(size, size).png().toFile(outPath);
      console.log(`   [OK] icon${size}.png`);
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function copyDir(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      if (entry.isDirectory()) copyDir(srcPath, destPath);
      else fs.copyFileSync(srcPath, destPath);
    }
  }

  async function createZip(sourceDir, zipPath) {
    const { default: archiver } = await import("archiver");
    return new Promise((resolve, reject) => {
      const output = fs.createWriteStream(zipPath);
      const archive = archiver("zip", { zlib: { level: 9 } });
      output.on("close", resolve);
      archive.on("error", reject);
      archive.pipe(output);
      archive.directory(sourceDir, false);
      archive.finalize();
    });
  }

  // ---------------------------------------------------------------------------
  // Build one browser package
  // ---------------------------------------------------------------------------
  async function buildBrowser(browser) {
    console.log(`\n[BUILD] ${browser}`);

    const buildDir = path.join(ROOT, "build", browser);
    if (fs.existsSync(buildDir)) fs.rmSync(buildDir, { recursive: true });
    fs.mkdirSync(buildDir, { recursive: true });

    // Icons
    const iconsDir = path.join(buildDir, "icons");
    fs.mkdirSync(iconsDir);
    if (browser === "firefox") {
      fs.copyFileSync(
        path.join(SRC, "icons", "icon.svg"),
        path.join(iconsDir, "icon.svg")
      );
      console.log("   [OK] icon.svg (Firefox)");
    } else {
      await generateIcons(iconsDir);
    }

    // Manifest
    const manifestFile =
      browser === "firefox"
        ? "manifest.firefox.json"
        : "manifest.chrome.json";
    fs.copyFileSync(
      path.join(MANIFESTS, manifestFile),
      path.join(buildDir, "manifest.json")
    );

    // Core files
    fs.copyFileSync(
      path.join(SRC, "content.js"),
      path.join(buildDir, "content.js")
    );
    fs.copyFileSync(
      path.join(SRC, "content.css"),
      path.join(buildDir, "content.css")
    );
    fs.copyFileSync(
      path.join(SRC, "background.js"),
      path.join(buildDir, "background.js")
    );

    // Popup & options pages
    copyDir(path.join(SRC, "popup"), path.join(buildDir, "popup"));
    copyDir(path.join(SRC, "options"), path.join(buildDir, "options"));

    if (isDev) {
      console.log(`   [DEV] Unpacked build ready at: build/${browser}/`);
      return;
    }

    // ZIP
    const zipName = `youtube-hotkeys-blocker-v${VERSION}-${browser}.zip`;
    const zipPath = path.join(RELEASE, zipName);
    if (fs.existsSync(zipPath)) fs.rmSync(zipPath);
    await createZip(buildDir, zipPath);
    console.log(`   [OK] release/${zipName}`);

    // Cleanup build dir
    fs.rmSync(buildDir, { recursive: true });
  }

  // ---------------------------------------------------------------------------
  // Entry point
  // ---------------------------------------------------------------------------
  async function main() {
    fs.mkdirSync(RELEASE, { recursive: true });

    assembleContentJs();

    const browsers =
      browserArg === "all" ? ["chrome", "firefox"] : [browserArg];
    for (const b of browsers) await buildBrowser(b);

    if (!isDev) {
      // Copy userscript artifact
      const userscriptDest = path.join(
        RELEASE,
        `youtube-hotkeys-blocker-v${VERSION}-userscript.user.js`
      );
      fs.copyFileSync(
        path.join(ROOT, "disable-yt-hotkeys.user.js"),
        userscriptDest
      );
      console.log(
        `\n   [OK] youtube-hotkeys-blocker-v${VERSION}-userscript.user.js`
      );
    }

    console.log(`\n[DONE] Artifacts in: release/\n`);
  }

  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
  ```

- [ ] **Commit**

  ```bash
  git add scripts/build.js
  git commit -m "feat: add Node.js build script (replaces PowerShell Build-Extension.ps1)"
  ```

---

## Task 5: Create `scripts/update-version.js`

**Files:**
- Create: `scripts/update-version.js`

- [ ] **Create `scripts/update-version.js` with this exact content**

  ```js
  #!/usr/bin/env node
  // scripts/update-version.js — Bump version across all project files.
  // Usage: node scripts/update-version.js --type patch|minor|major
  //        node scripts/update-version.js --version X.Y.Z

  import fs from "fs";
  import path from "path";
  import { fileURLToPath } from "url";

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const ROOT = path.resolve(__dirname, "..");

  function bumpVersion(current, type) {
    const parts = current.split(".").map(Number);
    while (parts.length < 3) parts.push(0);
    if (type === "major") return `${parts[0] + 1}.0.0`;
    if (type === "minor") return `${parts[0]}.${parts[1] + 1}.0`;
    if (type === "patch") return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
    throw new Error(`Unknown type: ${type}`);
  }

  const args = process.argv.slice(2);
  let newVersion;

  if (args.includes("--version")) {
    newVersion = args[args.indexOf("--version") + 1];
  } else if (args.includes("--type")) {
    const type = args[args.indexOf("--type") + 1];
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
    );
    newVersion = bumpVersion(pkg.version, type);
  } else {
    console.error(
      "Usage: node scripts/update-version.js --type patch|minor|major"
    );
    console.error(
      "       node scripts/update-version.js --version X.Y.Z"
    );
    process.exit(1);
  }

  if (!/^\d+\.\d+\.\d+$/.test(newVersion)) {
    console.error("Version must be X.Y.Z (e.g. 5.1.0)");
    process.exit(1);
  }

  const pkgPath = path.join(ROOT, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const oldVersion = pkg.version;

  console.log(`\nUpdating: ${oldVersion} → ${newVersion}\n`);

  // package.json
  pkg.version = newVersion;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");
  console.log("[OK] package.json");

  // manifest.chrome.json
  const chromePath = path.join(ROOT, "src", "manifests", "manifest.chrome.json");
  const cm = JSON.parse(fs.readFileSync(chromePath, "utf8"));
  cm.version = newVersion;
  fs.writeFileSync(chromePath, JSON.stringify(cm, null, 4) + "\n", "utf8");
  console.log("[OK] manifest.chrome.json");

  // manifest.firefox.json
  const ffPath = path.join(ROOT, "src", "manifests", "manifest.firefox.json");
  const fm = JSON.parse(fs.readFileSync(ffPath, "utf8"));
  fm.version = newVersion;
  fs.writeFileSync(ffPath, JSON.stringify(fm, null, 4) + "\n", "utf8");
  console.log("[OK] manifest.firefox.json");

  // MANIFEST.json (top-level, if present)
  const legacyManifestPath = path.join(ROOT, "MANIFEST.json");
  if (fs.existsSync(legacyManifestPath)) {
    const lm = JSON.parse(fs.readFileSync(legacyManifestPath, "utf8"));
    lm.version = newVersion;
    fs.writeFileSync(
      legacyManifestPath,
      JSON.stringify(lm, null, 4) + "\n",
      "utf8"
    );
    console.log("[OK] MANIFEST.json");
  }

  // disable-yt-hotkeys.user.js — @version tag
  const userscriptPath = path.join(ROOT, "disable-yt-hotkeys.user.js");
  let us = fs.readFileSync(userscriptPath, "utf8");
  us = us.replace(/@version\s+[\d.]+/, `@version      ${newVersion}`);
  fs.writeFileSync(userscriptPath, us, "utf8");
  console.log("[OK] disable-yt-hotkeys.user.js");

  // README.md — version badge URLs
  const readmePath = path.join(ROOT, "README.md");
  if (fs.existsSync(readmePath)) {
    let readme = fs.readFileSync(readmePath, "utf8");
    readme = readme.replace(/version-[\d.]+/g, `version-${newVersion}`);
    fs.writeFileSync(readmePath, readme, "utf8");
    console.log("[OK] README.md");
  }

  // CHANGELOG.md — prepend new version stub
  const changelogPath = path.join(ROOT, "CHANGELOG.md");
  if (fs.existsSync(changelogPath)) {
    let cl = fs.readFileSync(changelogPath, "utf8");
    if (!cl.includes(`[${newVersion}]`)) {
      const today = new Date().toISOString().slice(0, 10);
      const stub = `\n\n## [${newVersion}] - ${today}\n\n### Added\n-\n\n### Changed\n-\n\n### Fixed\n-`;
      // Insert after [Unreleased] if present, otherwise before first version header
      if (cl.match(/##\s+\[Unreleased\]/)) {
        cl = cl.replace(/(##\s+\[Unreleased\][^\n]*\n)/, `$1${stub}\n`);
      } else {
        cl = cl.replace(/(##\s+\[\d)/, `${stub}\n\n$1`);
      }
      fs.writeFileSync(changelogPath, cl, "utf8");
      console.log("[OK] CHANGELOG.md");
    }
  }

  console.log(`\n[DONE] ${oldVersion} → ${newVersion}\n`);
  console.log("Next steps:");
  console.log(`  1. Review CHANGELOG.md and fill in the new entries`);
  console.log(`  2. npm run build   (verify build works)`);
  console.log(`  3. git add -A && git commit -m "chore: bump version to ${newVersion}"`);
  console.log(`  4. git tag v${newVersion}`);
  console.log(`  5. git push && git push --tags   (triggers GitHub Actions release)`);
  ```

- [ ] **Commit**

  ```bash
  git add scripts/update-version.js
  git commit -m "feat: add Node.js version-bump script (replaces PowerShell Update-Version.ps1)"
  ```

---

## Task 6: Update `.gitignore`

**Files:**
- Modify: `.gitignore` (create if missing)

- [ ] **Ensure these entries are present in `.gitignore`**

  Read the current `.gitignore` (or create it) and make sure it contains at minimum:

  ```gitignore
  # Node
  node_modules/

  # Build artifacts (temp, cleaned after each build)
  build/

  # OS
  .DS_Store
  Thumbs.db
  desktop.ini
  ```

- [ ] **Commit**

  ```bash
  git add .gitignore
  git commit -m "chore: add node_modules and build/ to gitignore"
  ```

---

## Task 7: Create GitHub Actions Workflow

**Files:**
- Create: `.github/workflows/release.yml`

- [ ] **Create `.github/workflows/` directory and `release.yml`**

  ```yaml
  name: Release

  on:
    push:
      tags:
        - "v*"

  permissions:
    contents: write

  jobs:
    build-and-release:
      name: Build & Publish Release
      runs-on: ubuntu-latest

      steps:
        - name: Checkout repository
          uses: actions/checkout@v6

        - name: Set up Node.js 24
          uses: actions/setup-node@v6
          with:
            node-version: "24"
            cache: "npm"

        - name: Install dependencies
          run: npm ci

        - name: Build extensions
          run: npm run build

        - name: Create GitHub Release
          uses: softprops/action-gh-release@v3
          with:
            files: |
              release/*.zip
              release/*.user.js
            generate_release_notes: true
  ```

- [ ] **Commit**

  ```bash
  git add .github/workflows/release.yml
  git commit -m "ci: add GitHub Actions release workflow (builds Chrome+Firefox ZIPs on v* tag push)"
  ```

---

## Task 8: Run Build and Verify

**Files:** none (verification only)

- [ ] **Run the full build**

  ```bash
  npm run build
  ```

  Expected output (abbreviated):
  ```
  [*] Building version: v5.0.0
  [*] Assembling content.js...
     [OK] content.js (XX KB)

  [BUILD] chrome
     [OK] icon16.png
     [OK] icon48.png
     [OK] icon128.png
     [OK] release/youtube-hotkeys-blocker-v5.0.0-chrome.zip

  [BUILD] firefox
     [OK] icon.svg (Firefox)
     [OK] release/youtube-hotkeys-blocker-v5.0.0-firefox.zip

     [OK] youtube-hotkeys-blocker-v5.0.0-userscript.user.js

  [DONE] Artifacts in: release/
  ```

- [ ] **Verify ZIP contents for Chrome**

  Run PowerShell to inspect the ZIP:
  ```powershell
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zip = [System.IO.Compression.ZipFile]::OpenRead("release/youtube-hotkeys-blocker-v5.0.0-chrome.zip")
  $zip.Entries | Select-Object FullName
  $zip.Dispose()
  ```

  Expected entries:
  ```
  manifest.json
  content.js
  content.css
  background.js
  icons/icon16.png
  icons/icon48.png
  icons/icon128.png
  popup/popup.html
  popup/popup.js
  popup/popup.css
  options/options.html
  options/options.js
  options/options.css
  ```

- [ ] **Verify ZIP contents for Firefox**

  ```powershell
  $zip = [System.IO.Compression.ZipFile]::OpenRead("release/youtube-hotkeys-blocker-v5.0.0-firefox.zip")
  $zip.Entries | Select-Object FullName
  $zip.Dispose()
  ```

  Expected entries: same as Chrome but with `icons/icon.svg` instead of PNG files.

- [ ] **Commit the regenerated content.js and release artifacts**

  ```bash
  git add src/content.js release/
  git commit -m "build: regenerate content.js and release artifacts for v5.0.0"
  ```

---

## Task 9: Commit Everything and Push to Remote

- [ ] **Final status check**

  ```bash
  git status
  git log --oneline -8
  ```

- [ ] **Push all commits to remote**

  ```bash
  git push origin main
  ```

  Expected: all commits push cleanly to `main`.

- [ ] **(Optional) Tag v5.0.0 to trigger a test GitHub Actions release**

  Only do this if you want to verify the Actions workflow right now:
  ```bash
  git tag v5.0.0
  git push origin v5.0.0
  ```
  Then check `https://github.com/Life-Experimentalist/Youtube-Keystrokes-Blocker/actions` to watch the run.

---

## Self-Review Checklist

- [x] **Spec coverage**
  - Firefox manifest fix → Task 1
  - Injection bug fix → Task 2
  - Node.js build (replaces PS) → Tasks 3, 4
  - Version bumper → Task 5
  - .gitignore → Task 6
  - GitHub Actions (latest action versions, Node 24) → Task 7
  - Build verification → Task 8
  - Push to remote → Task 9
- [x] **No placeholders** — every step has exact file content or exact commands
- [x] **Type consistency** — `waitForElement`, `tryInjectButton`, `removeActionButton`, `injectActionButton` names are consistent between Task 2 and the rest of the codebase
- [x] **Two separate manifests confirmed** — `manifest.chrome.json` and `manifest.firefox.json` are kept as separate files; `build.js` selects the right one per browser
