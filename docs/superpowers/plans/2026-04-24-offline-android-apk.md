# Offline Android APK Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an offline Android APK build for `cbn-guide` that embeds a single selectable build, starts with `2026-04-23`, supports only `en` and `zh_CN`, and can be pushed to a GitHub fork without committing generated data.

**Architecture:** Keep the existing Svelte app as the product surface, add a build-time data-source abstraction for `remote` vs `offline`, generate an offline asset tree outside git, and wrap the built app in a Capacitor Android shell. The selected build version must come from one configuration input that drives data preparation, app behavior, and Android packaging.

**Tech Stack:** Svelte 5, Vite 7, TypeScript, Node.js 24, pnpm 10, Capacitor Android, Gradle

---

## File Map

- Modify: `src/constants.ts`
- Modify: `src/data-loader.ts`
- Modify: `src/builds.svelte.ts`
- Modify: `src/preferences.svelte.ts` or the UI module that exposes build switching
- Modify: `vite.config.ts`
- Modify: `.gitignore`
- Create: `src/offline-config.ts`
- Create: `scripts/prepare-offline-build.ts`
- Create: `scripts/offline-build-config.ts`
- Create: `offline-data/.gitkeep` or an equivalent placeholder only if needed
- Create: `capacitor.config.ts`
- Create: `android/` via Capacitor
- Create: `docs/offline-android.md`
- Test: `src/data-loader.test.ts`
- Test: `src/routing.test.ts` or a nearby build-selection test file

### Task 1: Add offline configuration and data-source abstraction

**Files:**
- Create: `src/offline-config.ts`
- Modify: `src/constants.ts`
- Modify: `src/data-loader.ts`
- Test: `src/data-loader.test.ts`

- [ ] **Step 1: Add a new offline configuration module**

Create a module that exposes:

```ts
export const DATA_MODE = import.meta.env.VITE_DATA_MODE ?? "remote";
export const OFFLINE_BUILD_VERSION =
  import.meta.env.VITE_OFFLINE_BUILD_VERSION ?? "";
export const OFFLINE_DATA_BASE = "/offline-data";
export const IS_OFFLINE_MODE = DATA_MODE === "offline";
```

- [ ] **Step 2: Refactor URL builders to support remote and offline**

Update the data URL helpers so they return:

- remote mode: `https://data.cataclysmbn-guide.com/...`
- offline mode: `/offline-data/...`

The helpers must keep the same call shape used by the rest of the app.

- [ ] **Step 3: Ensure build metadata loading respects offline mode**

Make the `builds.json` loader use the same abstraction instead of hardcoding the production host.

- [ ] **Step 4: Add focused tests for offline path generation**

Add tests that verify:

- `builds.json` resolves to `/offline-data/builds.json` in offline mode
- `all.json` resolves to `/offline-data/data/2026-04-23/all.json`
- `lang/en.json` and `lang/zh_CN.json` resolve correctly

- [ ] **Step 5: Run targeted tests**

Run: `pnpm vitest run src/data-loader.test.ts`

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/offline-config.ts src/constants.ts src/data-loader.ts src/data-loader.test.ts docs/superpowers/specs/2026-04-24-offline-android-apk-design.md docs/superpowers/plans/2026-04-24-offline-android-apk.md
git commit -m "feat: add offline data source configuration"
```

### Task 2: Lock APK behavior to one embedded build

**Files:**
- Modify: `src/builds.svelte.ts`
- Modify: `src/preferences.svelte.ts` or the build/version UI owner
- Test: `src/routing.test.ts` or nearby tests covering build availability

- [ ] **Step 1: Identify the build-selection owner**

Inspect the code that:

- fetches `builds.json`
- resolves aliases like `stable` and `nightly`
- renders build/version switching UI

Use the plan assumption that `src/builds.svelte.ts` is the main owner unless nearby code shows a different owner.

- [ ] **Step 2: Constrain offline mode to one build**

In offline mode:

- treat the embedded build as the only available build
- resolve any route alias to `OFFLINE_BUILD_VERSION`
- avoid exposing remote build discovery behavior

- [ ] **Step 3: Collapse or hide confusing version controls**

If a single-entry `builds.json` is not enough to produce a clear UI, hide or disable version-switching controls in offline mode.

- [ ] **Step 4: Add tests**

Add tests that verify:

- offline mode exposes exactly one build
- alias resolution lands on `2026-04-23`
- unavailable build switching is not offered

- [ ] **Step 5: Run targeted tests**

Run: `pnpm vitest run src/routing.test.ts src/builds.svelte.test.ts`

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/builds.svelte.ts src/preferences.svelte.ts src/routing.test.ts src/builds.svelte.test.ts
git commit -m "feat: lock offline mode to a single embedded build"
```

### Task 3: Add the offline data preparation pipeline

**Files:**
- Create: `scripts/offline-build-config.ts`
- Create: `scripts/prepare-offline-build.ts`
- Modify: `package.json`
- Modify: `.gitignore`
- Create: `docs/offline-android.md`

- [ ] **Step 1: Add a single source of truth for the selected offline build**

Create a small script config module like:

```ts
export const OFFLINE_BUILD_VERSION = "2026-04-23";
export const OFFLINE_LANGS = ["en", "zh_CN"] as const;
```

The rest of the preparation script must import from this file instead of repeating literals.

- [ ] **Step 2: Implement offline bundle generation**

Create `scripts/prepare-offline-build.ts` that:

- fetches live `builds.json`
- finds the configured build
- writes a one-entry `offline-data/builds.json`
- downloads:
  - `all.json`
  - `all_mods.json`
  - `lang/en.json`
  - `lang/zh_CN.json`
- writes them under:

```text
offline-data/data/<build>/
```

- [ ] **Step 3: Keep generated offline data out of git**

Update `.gitignore` to exclude:

```text
offline-data/builds.json
offline-data/data/
dist/
android/app/src/main/assets/public/
```

Adjust the exact Android asset path if Capacitor uses a different generated directory.

- [ ] **Step 4: Add npm scripts**

Add scripts such as:

```json
"prepare:offline": "tsx scripts/prepare-offline-build.ts"
```

- [ ] **Step 5: Document the regeneration flow**

Document:

- where to change the build version
- how to regenerate offline data
- how to confirm only `en` and `zh_CN` are included

- [ ] **Step 6: Run the preparation script**

Run: `pnpm prepare:offline`

Expected:

- `offline-data/builds.json` exists
- `offline-data/data/2026-04-23/all.json` exists
- `offline-data/data/2026-04-23/lang/en.json` exists
- `offline-data/data/2026-04-23/lang/zh_CN.json` exists

- [ ] **Step 7: Commit**

```bash
git add scripts/offline-build-config.ts scripts/prepare-offline-build.ts package.json .gitignore docs/offline-android.md
git commit -m "feat: add offline build preparation pipeline"
```

### Task 4: Make the web build include offline assets

**Files:**
- Modify: `vite.config.ts`
- Possibly modify: a copy/build hook file if needed

- [ ] **Step 1: Choose the asset inclusion strategy**

Preferred strategy:

- copy `offline-data/` into the built web output only for offline builds

Fallback:

- place the generated data tree under `public/offline-data/` during APK packaging if Vite static copying is simpler

- [ ] **Step 2: Wire build-time offline env values**

Ensure the offline Android build runs Vite with:

```text
VITE_DATA_MODE=offline
VITE_OFFLINE_BUILD_VERSION=2026-04-23
```

- [ ] **Step 3: Build the web app in offline mode**

Run:

```bash
$env:VITE_DATA_MODE='offline'
$env:VITE_OFFLINE_BUILD_VERSION='2026-04-23'
pnpm build
```

Expected:

- `dist/` exists
- `dist/offline-data/builds.json` exists
- `dist/offline-data/data/2026-04-23/all.json` exists

- [ ] **Step 4: Smoke-check built asset references**

Verify that the built app references `/offline-data/...` rather than `https://data.cataclysmbn-guide.com/...` for the offline build.

- [ ] **Step 5: Commit**

```bash
git add vite.config.ts
git commit -m "feat: include offline assets in offline web builds"
```

### Task 5: Add the Capacitor Android shell

**Files:**
- Create: `capacitor.config.ts`
- Create: `android/` via Capacitor
- Modify: `package.json`

- [ ] **Step 1: Add Capacitor dependencies**

Add the required packages for:

- `@capacitor/core`
- `@capacitor/cli`
- `@capacitor/android`

- [ ] **Step 2: Create Capacitor config**

Configure:

- app id
- app name
- `webDir` pointing at `dist`

- [ ] **Step 3: Initialize Android**

Run:

```bash
pnpm exec cap add android
```

Expected:

- `android/` exists
- Capacitor Android project is generated

- [ ] **Step 4: Sync the offline build into Android**

Run:

```bash
pnpm exec cap sync android
```

Expected:

- Android asset directory contains the built web files

- [ ] **Step 5: Build a debug APK**

Run:

```bash
cd android
./gradlew assembleDebug
```

On Windows use `gradlew.bat assembleDebug`.

Expected:

- debug APK exists under the standard Gradle output directory

- [ ] **Step 6: Commit**

```bash
git add capacitor.config.ts android package.json
git commit -m "feat: add capacitor android shell"
```

### Task 6: Verify offline behavior end-to-end

**Files:**
- Test outputs only

- [ ] **Step 1: Run core web checks**

Run:

```bash
pnpm check:types
pnpm vitest run src/data-loader.test.ts src/routing.test.ts src/builds.svelte.test.ts
```

Expected: PASS

- [ ] **Step 2: Run offline web build again from a clean state**

Run:

```bash
Remove-Item -LiteralPath '.\\dist' -Recurse -Force
$env:VITE_DATA_MODE='offline'
$env:VITE_OFFLINE_BUILD_VERSION='2026-04-23'
pnpm build
```

Expected: PASS

- [ ] **Step 3: Verify generated data boundaries**

Confirm:

- only `en.json` and `zh_CN.json` are present under `offline-data/data/2026-04-23/lang/`
- no additional locale payloads are bundled unless `zh_CN_pinyin.json` is proven necessary

- [ ] **Step 4: Verify Android launch behavior**

Open the debug APK in emulator or device and confirm:

- first launch succeeds
- search works
- content pages open
- airplane mode still works after install

- [ ] **Step 5: Record the APK location**

Document the actual output path in `docs/offline-android.md`.

- [ ] **Step 6: Commit**

```bash
git add docs/offline-android.md
git commit -m "docs: record offline android build verification"
```

### Task 7: Publish code to a GitHub fork without generated data

**Files:**
- Modify: `.gitignore` if verification reveals more generated paths
- Remote configuration only

- [ ] **Step 1: Confirm the worktree is clean except for intended source changes**

Run:

```bash
git status --short
```

Expected:

- no generated `offline-data/data/...` files staged for commit

- [ ] **Step 2: Fork the upstream repository**

Use GitHub to create a personal fork of:

```text
https://github.com/ushkinaz/cbn-guide
```

- [ ] **Step 3: Attach the fork as a writable remote**

Run one of:

```bash
git remote rename origin upstream
git remote add origin <your-fork-url>
```

or:

```bash
git remote add fork <your-fork-url>
```

- [ ] **Step 4: Push the branch**

Run:

```bash
git push -u origin <branch-name>
```

Expected:

- source changes are published
- generated offline data is absent from the remote repository

- [ ] **Step 5: Verify repository usability from a fresh clone**

In a fresh clone of the fork:

- install dependencies
- run `pnpm prepare:offline`
- run the offline web build

Expected: the project can regenerate local offline data without any committed dataset payload.

- [ ] **Step 6: Commit**

No additional commit required unless `.gitignore` needs one final adjustment.
