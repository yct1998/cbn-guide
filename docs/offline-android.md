# Offline Android Build

This repository can build a single-version offline Android APK for `cbn-guide`.

## Current offline target

- Build version: `2026-04-23`
- Languages: English base content + `zh_CN`
- Extra locale helper: `zh_CN_pinyin`
- Default packaged tileset: `undead_people`

## Important repository rule

Generated offline data is **not committed**.

The following paths are local build outputs only:

- `offline-data/builds.json`
- `offline-data/data/`
- `dist/`
- `android/app/src/main/assets/public/`
- `android/local.properties`

## Change the embedded version

Edit:

- `scripts/offline-build-config.ts`

Update:

- `OFFLINE_BUILD_VERSION`

If you also want to change bundled locales or tilesets, adjust:

- `OFFLINE_LANGS`
- `OFFLINE_AUX_LANGS`
- `OFFLINE_TILESETS`

## Prepare offline data

From the repo root:

```powershell
corepack pnpm install
corepack pnpm prepare:offline
```

This downloads the selected build into `offline-data/`.

## Build the offline web bundle

```powershell
$env:VITE_DATA_MODE='offline'
$env:VITE_OFFLINE_BUILD_VERSION='2026-04-23'
.\node_modules\.bin\vite.cmd build
```

This copies `offline-data/` into `dist/offline-data/`.

## Android prerequisites

- Android SDK installed
- `android/local.properties` pointing to the SDK
- JDK 21+ available for the Android build

Example local properties:

```properties
sdk.dir=C\:\\Users\\yct\\AppData\\Local\\Android\\Sdk
```

Example PowerShell JDK override:

```powershell
$env:JAVA_HOME='C:\Program Files\Eclipse Adoptium\jdk-25.0.2.10-hotspot'
$env:PATH='C:\Program Files\Eclipse Adoptium\jdk-25.0.2.10-hotspot\bin;' + $env:PATH
```

## Generate and sync Android

First-time setup:

```powershell
.\node_modules\.bin\cap.cmd add android
```

After rebuilding web assets:

```powershell
.\node_modules\.bin\cap.cmd sync android
```

## Build debug APK

```powershell
cd android
.\gradlew.bat assembleDebug
```

Current debug APK output:

- `android/app/build/outputs/apk/debug/app-debug.apk`

## Verified locally

The following were verified in this worktree:

- `prepare:offline` completed successfully for `2026-04-23`
- offline web build completed successfully
- Android debug build completed successfully

No emulator/device runtime validation was completed in this session.
