#!/usr/bin/env node
// scripts/build.js — Build Keystrokes Blocker for YouTube for Chrome/Edge and Firefox.
//
// Usage:
//   node scripts/build.js [--browser chrome|firefox|all] [--dev] [--skip-lint]
//
//   --browser     Target browser (default: all)
//   --dev         Skip ZIP and AMO lint; leave build/ dir for unpacked-extension testing
//   --skip-lint   Skip web-ext lint even in production builds

import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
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
const skipLint = args.includes("--skip-lint");

if (!["chrome", "firefox", "all"].includes(browserArg)) {
  console.error(`Unknown browser: ${browserArg}. Use chrome, firefox, or all.`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Structured logger
// ---------------------------------------------------------------------------
const log = {
  section: (msg) => console.log(`\n${"─".repeat(50)}\n  ${msg}\n${"─".repeat(50)}`),
  step: (msg) => console.log(`  » ${msg}`),
  ok: (msg) => console.log(`  ✓ ${msg}`),
  warn: (msg) => console.log(`  ⚠ ${msg}`),
  error: (msg) => console.error(`  ✗ ${msg}`),
  info: (msg) => console.log(`    ${msg}`),
};

// ---------------------------------------------------------------------------
// Version (source of truth: package.json)
// ---------------------------------------------------------------------------
const pkgJson = JSON.parse(
  fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
);
const VERSION = pkgJson.version;

// ---------------------------------------------------------------------------
// Version validation — all version strings must match across every file
// ---------------------------------------------------------------------------
function validateVersions() {
  log.step("Validating version consistency");

  const errors = [];

  const chromeMf = JSON.parse(
    fs.readFileSync(path.join(MANIFESTS, "manifest.chrome.json"), "utf8")
  );
  if (chromeMf.version !== VERSION) {
    errors.push(
      `manifest.chrome.json has "${chromeMf.version}", expected "${VERSION}"`
    );
  }

  const ffMf = JSON.parse(
    fs.readFileSync(path.join(MANIFESTS, "manifest.firefox.json"), "utf8")
  );
  if (ffMf.version !== VERSION) {
    errors.push(
      `manifest.firefox.json has "${ffMf.version}", expected "${VERSION}"`
    );
  }

  const userscriptPath = path.join(ROOT, "disable-yt-hotkeys.user.js");
  const userscript = fs.readFileSync(userscriptPath, "utf8");
  const versionMatch = userscript.match(/@version\s+([\d.]+)/);
  if (!versionMatch) {
    errors.push("disable-yt-hotkeys.user.js is missing a @version tag");
  } else if (versionMatch[1] !== VERSION) {
    errors.push(
      `disable-yt-hotkeys.user.js @version is "${versionMatch[1]}", expected "${VERSION}"`
    );
  }

  if (errors.length > 0) {
    log.error("Version mismatch — run `npm run version:patch` to sync:");
    errors.forEach((e) => log.error(`  • ${e}`));
    process.exit(1);
  }

  log.ok(`All files at v${VERSION}`);
}

// ---------------------------------------------------------------------------
// Assemble content.js from gm-shims.js + userscript core
// ---------------------------------------------------------------------------
function assembleContentJs() {
  log.step("Assembling content.js");

  const shims = fs.readFileSync(path.join(SRC, "gm-shims.js"), "utf8");
  let userscript = fs.readFileSync(
    path.join(ROOT, "disable-yt-hotkeys.user.js"),
    "utf8"
  );

  userscript = userscript.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // Strip userscript header (==UserScript== block)
  userscript = userscript.replace(/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\n?/, "");

  // Extract body: everything after the IIFE opening + "use strict" line
  const iifeOpen = '(function () {\n  "use strict";\n';
  const openIdx = userscript.indexOf(iifeOpen);
  if (openIdx < 0) {
    throw new Error(
      'Could not find IIFE opening in userscript. Expected: (function () {\n  "use strict";\n'
    );
  }

  let core = userscript.substring(openIdx + iifeOpen.length);

  // Strip the closing })(); from the end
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
  log.ok(`content.js (${Math.round(contentJs.length / 1024)} KB)`);
}

// ---------------------------------------------------------------------------
// Generate the popup/options setting list from the userscript (single source)
// ---------------------------------------------------------------------------
function generateSettingsJs() {
  const userscript = fs
    .readFileSync(path.join(ROOT, "disable-yt-hotkeys.user.js"), "utf8")
    .replace(/\r\n/g, "\n");
  const block = userscript.match(
    /\/\/ @shared-settings-start\n([\s\S]*?)\s*\/\/ @shared-settings-end/
  );
  if (!block) throw new Error("Shared settings block not found in userscript");
  fs.writeFileSync(
    path.join(SRC, "ui", "settings.js"),
    "// Generated by scripts/build.js from disable-yt-hotkeys.user.js. Do not edit.\n" +
      block[1].replace(/^  /gm, "") +
      "\n"
  );
  log.ok("ui/settings.js");
}

// ---------------------------------------------------------------------------
// Generate icon PNGs using sharp (Chrome/Edge only — Firefox uses SVG)
// ---------------------------------------------------------------------------
async function generateIcons(iconsDir) {
  const { default: sharp } = await import("sharp");
  const svgBuffer = fs.readFileSync(path.join(SRC, "icons", "icon.svg"));
  for (const size of [16, 48, 128]) {
    const outPath = path.join(iconsDir, `icon${size}.png`);
    await sharp(svgBuffer).resize(size, size).png().toFile(outPath);
    log.ok(`icon${size}.png`);
  }
}

// ---------------------------------------------------------------------------
// Firefox AMO lint via web-ext
// ---------------------------------------------------------------------------
function lintFirefox(buildDir) {
  log.step("Running web-ext lint (Firefox AMO compliance)");
  const result = spawnSync(
    "node",
    [
      path.join(ROOT, "node_modules", "web-ext", "bin", "web-ext"),
      "lint",
      "--source-dir", buildDir,
      "--warnings-as-errors",
    ],
    { stdio: "inherit", cwd: ROOT }
  );
  if (result.status !== 0) {
    log.error("web-ext lint failed — fix AMO issues before packaging");
    process.exit(1);
  }
  log.ok("web-ext lint passed");
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const SKIP_FILES = new Set(["desktop.ini", "Thumbs.db", ".DS_Store"]);

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP_FILES.has(entry.name)) continue;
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
  log.section(`Building ${browser}`);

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
    log.ok("icon.svg (Firefox)");
  } else {
    await generateIcons(iconsDir);
  }

  // Manifest (browser-specific → manifest.json in the build)
  const manifestFile =
    browser === "firefox" ? "manifest.firefox.json" : "manifest.chrome.json";
  fs.copyFileSync(
    path.join(MANIFESTS, manifestFile),
    path.join(buildDir, "manifest.json")
  );
  log.ok(`manifest.json (from ${manifestFile})`);

  // Core extension files
  fs.copyFileSync(path.join(SRC, "content.js"), path.join(buildDir, "content.js"));
  fs.copyFileSync(path.join(SRC, "background.js"), path.join(buildDir, "background.js"));
  log.ok("content.js, background.js");

  // Popup & options pages
  copyDir(path.join(SRC, "popup"), path.join(buildDir, "popup"));
  copyDir(path.join(SRC, "options"), path.join(buildDir, "options"));
  copyDir(path.join(SRC, "ui"), path.join(buildDir, "ui"));
  log.ok("popup/, options/, ui/");

  if (isDev) {
    log.info(`Unpacked build ready at: build/${browser}/`);
    log.info("Load this folder as an unpacked extension in your browser.");
    return;
  }

  // Firefox AMO lint (before packaging)
  if (browser === "firefox" && !skipLint) {
    lintFirefox(buildDir);
  }

  // ZIP → release/VERSION/
  const releaseVersionDir = path.join(RELEASE, VERSION);
  fs.mkdirSync(releaseVersionDir, { recursive: true });

  const zipName = `youtube-hotkeys-blocker-v${VERSION}-${browser}.zip`;
  const zipPath = path.join(releaseVersionDir, zipName);
  if (fs.existsSync(zipPath)) fs.rmSync(zipPath);
  await createZip(buildDir, zipPath);
  log.ok(`release/${VERSION}/${zipName}`);

  // Cleanup temp build dir
  fs.rmSync(buildDir, { recursive: true });
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
async function main() {
  log.section(`Keystrokes Blocker for YouTube — Build v${VERSION}`);

  validateVersions();
  assembleContentJs();
  generateSettingsJs();

  const browsers = browserArg === "all" ? ["chrome", "firefox"] : [browserArg];
  for (const b of browsers) await buildBrowser(b);

  if (!isDev) {
    const releaseVersionDir = path.join(RELEASE, VERSION);

    // Copy userscript as a release artifact
    const userscriptName = `youtube-hotkeys-blocker-v${VERSION}-userscript.user.js`;
    fs.copyFileSync(
      path.join(ROOT, "disable-yt-hotkeys.user.js"),
      path.join(releaseVersionDir, userscriptName)
    );
    log.ok(`release/${VERSION}/${userscriptName}`);

    log.section("Build complete");
    log.info(`All artifacts in: release/${VERSION}/`);
  } else {
    log.section("Dev build complete");
    log.info("Load build/<browser>/ as an unpacked extension.");
  }
}

main().catch((err) => {
  log.error(err.message);
  if (process.env.DEBUG) console.error(err.stack);
  process.exit(1);
});
