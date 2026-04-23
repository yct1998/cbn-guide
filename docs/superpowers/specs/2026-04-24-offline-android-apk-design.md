# Offline Android APK Design

**Goal:** Build an Android APK for `cbn-guide` that ships with a single offline dataset, initially locked to build `2026-04-23`, supports only English and Simplified Chinese, and can be rebuilt later for a different build number with minimal changes.

## Scope

This design covers:

- packaging the existing Svelte + Vite app into an Android APK
- embedding one specific game-data build inside the APK
- limiting embedded translations to `en` and `zh_CN`
- making the embedded build version configurable at one control point for future rebuilds
- publishing the offline-capable codebase to a GitHub fork without committing bundled build data

This design does not cover:

- online update flows
- multi-version in-app switching
- downloading new datasets after install
- new native Android product features beyond the shell required to host the app
- publishing copyrighted or bulky generated dataset snapshots into the forked repository

## Current State

`cbn-guide` is a web app and PWA, not an Android project. It currently loads game data from `https://data.cataclysmbn-guide.com`, with URLs derived from `src/constants.ts`.

The app expects:

- `builds.json`
- `data/{version}/all.json`
- `data/{version}/all_mods.json`
- `data/{version}/lang/{locale}.json`
- optional locale helpers such as `zh_CN_pinyin.json`
- tileset graphics under `data/{version}/gfx/...`

The app currently supports runtime version switching and remote data loading. That behavior does not match a single-build offline APK.

## Chosen Approach

Use `Capacitor` to wrap the built web app in a native Android shell and add an offline data mode that reads embedded assets instead of the production data host.

This keeps the existing UI and routing model intact while introducing a build-time switch for the data source. The Android APK will contain one prepared dataset under a stable local directory layout. Future version replacement will happen by rerunning one preparation script with a different build number.

## Alternatives Considered

### 1. TWA / website wrapper

Rejected because it does not provide a real embedded offline dataset and depends on the deployed site.

### 2. Native Android app with custom WebView resource handling

Rejected because it increases implementation and maintenance cost without adding value for the current goal.

### 3. Capacitor with embedded static data

Accepted because it gives a native APK, supports a local asset bundle, and requires the least disruption to the existing codebase.

## Product Requirements

### Offline APK behavior

- The APK must boot into the embedded local web build.
- The app must load data without network access.
- The app must use one embedded build only.
- The initial embedded build is `2026-04-23`.
- The app must not offer user-visible switching to unavailable builds.

### Language support

- The APK must include English game data.
- The APK must include Simplified Chinese game data.
- Other languages must not be packaged.
- If the UI requests a locale outside the packaged set, it must fall back safely to English or Chinese according to the existing app behavior.

### Future version replacement

- The embedded build number must be controlled from one place.
- Replacing the embedded version must not require manual edits in multiple source files.
- Replacing the embedded version should be done by rerunning a preparation command and rebuilding the APK.

### Repository publishing

- The project must be publishable from a personal GitHub fork.
- The fork must contain the offline-mode code, Android shell, and preparation scripts.
- The fork must not commit the prepared offline dataset payload for `2026-04-23` or any other build.
- Large or generated local data directories must be ignored by git.
- A fresh clone of the fork must still be able to prepare a chosen offline build by running the documented preparation command.

## Data Packaging Model

The APK will embed a local offline data tree with the same logical shape the app already expects:

```text
offline-data/
  builds.json
  data/
    2026-04-23/
      all.json
      all_mods.json
      lang/
        en.json
        zh_CN.json
      gfx/
        ...
```

`builds.json` in offline mode will contain only the embedded build entry. The embedded data tree will be copied into the web build output and then included in Android assets by Capacitor sync/copy.

## Data Source Strategy

Introduce a small data-source abstraction so the app no longer hardcodes the production host for all environments.

There will be two modes:

- `remote`: existing browser/PWA behavior using `https://data.cataclysmbn-guide.com`
- `offline`: local packaged assets for the Android APK

The selection should be build-time driven, not user-configurable in the APK.

The app should continue to use the same higher-level loader code, with URL/path generation delegated to the chosen data source.

## Version Locking Strategy

Add one build variable for the embedded version, for example:

```text
OFFLINE_BUILD_VERSION=2026-04-23
```

This value will drive:

- which files are downloaded into `offline-data/`
- which single entry is emitted into offline `builds.json`
- which version the APK exposes as available

The implementation must avoid scattering `2026-04-23` literals through the codebase.

## Android Shell

Add `Capacitor` to the project and generate an Android app container.

The Android shell responsibilities are:

- load the packaged web build
- expose a signed APK output
- keep network permission optional rather than required for core app behavior

No custom plugin work is required in the first version unless local asset loading hits an Android WebView limitation that cannot be solved in the web layer.

## UI and Behavior Changes

The APK build should present itself as a fixed offline build.

Expected UI changes:

- hide or disable version switching controls that imply multiple remote builds
- avoid surfacing remote update expectations
- keep normal search and content navigation intact

If the current UI depends on `builds.json` to populate version controls, the offline `builds.json` should be sufficient to naturally collapse the selection to one build where possible. Additional UI hiding should be added only if the single-entry data still produces confusing controls.

## Preparation Script

Add a build preparation script responsible for creating the offline bundle from a selected build number.

The script responsibilities are:

- fetch the selected build metadata
- fetch `all.json`
- fetch `all_mods.json`
- fetch `lang/en.json`
- fetch `lang/zh_CN.json`
- optionally fetch `lang/zh_CN_pinyin.json` only if runtime inspection shows it is required
- fetch the required tileset assets for the default packaged experience
- emit offline `builds.json` with one build entry
- place all files into the stable offline directory used by the app and Android packaging

The script should be the main surface for future build replacement.

The offline bundle output should live in a generated directory that is excluded from git so the repository can be pushed without shipping specific build payloads.

## Tileset Strategy

Tileset graphics can dominate APK size. The first version should package only the minimum tileset set required for the intended default experience.

This likely means:

- identify the app's default tileset behavior
- package one default tileset first
- expand later only if testing shows missing core visuals

APK size should be treated as a verification item, not an afterthought.

## Error Handling

Offline mode should fail loudly and clearly when required packaged assets are missing.

Expected behavior:

- missing `all.json` is a hard failure
- missing packaged locale files should fall back according to existing logic
- missing optional assets such as unused locale helpers should not crash if they are not required by the selected locale path

The preparation script should validate that all required files for the selected build were written before the Android build begins.

## Testing Strategy

Testing should cover:

- preparation script emits the expected offline file tree
- offline data source builds correct local asset URLs/paths
- app loads embedded `2026-04-23` data without contacting the remote host
- English and Simplified Chinese both load correctly
- offline startup works in Android emulator or device airplane mode
- generated APK installs and launches successfully

## Implementation Boundaries

Expected code areas:

- `src/constants.ts` or a nearby configuration module for data source indirection
- data-loader and build metadata loading code for offline paths
- a new offline preparation script under `scripts/`
- Capacitor config and generated Android project files
- `.gitignore` updates for generated offline assets

Expected repository work:

- fork the upstream repository on GitHub
- point local `origin` at the fork or add the fork as a writable remote
- push the offline-capable code without prepared build data

The implementation should preserve the current web deployment behavior for non-APK builds.

## Open Decisions Resolved

- Embedded build: `2026-04-23`
- Packaging model: single-version offline bundle
- Update model: no online updates
- Languages: `en`, `zh_CN`
- Version replacement model: rebuild from one configurable version input
- GitHub publishing model: fork the upstream project and push code only, excluding generated offline data

## Success Criteria

The work is successful when:

- a local command can prepare offline data for `2026-04-23`
- the project can build an Android APK from the prepared bundle
- the APK launches offline and shows guide content correctly
- only English and Simplified Chinese are packaged
- changing the embedded build number for a future rebuild requires editing one configuration value and rerunning the preparation/build flow
- the repository can be pushed to a GitHub fork without committing generated offline build data
