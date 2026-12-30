---
description: How to build and run the GoldTrack mobile app using Capacitor
---

# Capacitor Mobile App Workflow

## Prerequisites
- **JDK 21** (Eclipse Temurin, installed via `winget install EclipseAdoptium.Temurin.21.JDK`)
- **Android SDK** (command-line tools at `%LOCALAPPDATA%\Android\Sdk`)
- No Android Studio needed for building!

## Environment Variables (must be set before building)
```powershell
$env:JAVA_HOME = (Get-ChildItem "C:\Program Files\Eclipse Adoptium" -Directory -Filter "*jdk-21*" | Select-Object -First 1 -ExpandProperty FullName)
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
```

## Development Workflow

### 1. Build Web + Sync to Native
```bash
npm run cap:build
```
This runs `vite build` and then `npx cap sync` to copy web assets into the native projects.

### 2. Sync Only (after code changes, without full rebuild)
```bash
npm run cap:sync
```

### 3. Live Reload During Development
1. Find your local IP address: `ipconfig`
2. Edit `capacitor.config.ts`, uncomment the `server` block and set your IP:
   ```ts
   server: {
     url: 'http://YOUR_LOCAL_IP:3001',
     cleartext: true,
   }
   ```
3. Run `npm run dev` (Vite dev server)
4. Run `npx cap sync` then `npx cap run android`
5. **Remember to comment out the `server` block before building for production.**

## Building for Production (Release AAB for Play Store)

### Quick Command (after setting env vars above)
// turbo
```powershell
$env:JAVA_HOME = (Get-ChildItem "C:\Program Files\Eclipse Adoptium" -Directory -Filter "*jdk-21*" | Select-Object -First 1 -ExpandProperty FullName); $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"; npm run build; npx cap sync android; Set-Location android; .\gradlew.bat bundleRelease; Set-Location ..
```

### Output Location
The signed AAB is at:
```
android/app/build/outputs/bundle/release/app-release.aab
```
Upload this file to Google Play Console.

### Signing Configuration
- Keystore: `android/goldtrack-release.keystore`
- Properties: `android/keystore.properties`
- Both are in `.gitignore` — never commit them

### Bumping Version (before each release)
Edit `android/app/build.gradle`:
```groovy
versionCode 2    // Increment for each upload
versionName "1.1" // User-visible version
```

## Google Sign-In Setup
1. Web Client ID: `813856483122-u6vicf1it1ksnjlk67q8a7pu8b3d9j6l.apps.googleusercontent.com`
2. Configured in: `.env.local`, `capacitor.config.ts`, `android/app/src/main/res/values/strings.xml`
3. SHA-1 fingerprint must be added to Firebase Console → Project Settings → Android app
4. `google-services.json` must be placed at `android/app/google-services.json`

## Key Files
- `capacitor.config.ts` — Main Capacitor configuration
- `services/capacitorService.ts` — Mobile initialization (StatusBar, Keyboard, Back button)
- `services/authService.ts` — Google Sign-In (native on mobile, popup on web)
- `index.css` — Contains mobile safe-area CSS rules
- `android/` — Native Android project
- `android/keystore.properties` — Signing config (gitignored)
- `android/goldtrack-release.keystore` — Signing keystore (gitignored)

## Adding iOS (requires macOS)
```bash
npx cap add ios
npm run cap:build
npx cap open ios
```
