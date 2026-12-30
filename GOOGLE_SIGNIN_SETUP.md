# Google Sign-In Setup for Capacitor (Android)

This guide covers the one-time setup needed to make Google Sign-In work on the Android mobile app.

## Prerequisites
- Firebase Console access for the GoldTrack project
- Android Studio installed
- A physical Android device or emulator

---

## Step 1: Get your Web Client ID

1. Go to [Firebase Console](https://console.firebase.google.com/) → **GoldTrack** project
2. Navigate to **Authentication** → **Sign-in method** → **Google**
3. Expand the Google provider — you'll see the **Web client ID** (looks like `XXX.apps.googleusercontent.com`)
4. Copy this value

## Step 2: Configure the Client ID (3 places)

### a) `.env.local`
Add this line to your `.env.local` file:
```
VITE_GOOGLE_CLIENT_ID=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
```

### b) `capacitor.config.ts`
Replace the placeholder in the `GoogleAuth` plugin config:
```ts
GoogleAuth: {
  scopes: ['profile', 'email'],
  serverClientId: 'YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',  // ← Replace
  forceCodeForRefreshToken: true,
},
```

### c) `android/app/src/main/res/values/strings.xml`
Replace the placeholder:
```xml
<string name="server_client_id">YOUR_WEB_CLIENT_ID.apps.googleusercontent.com</string>
```

## Step 3: Get your SHA-1 Fingerprint

Google Sign-In on Android requires the app's SHA-1 signing fingerprint to be registered in Firebase.

### For Debug builds (local testing):
Run this command in your terminal:
```bash
cd android && ./gradlew signingReport
```
Look for the `SHA1` value under the `debug` variant.

**Or** use `keytool`:
```bash
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

### For Release builds (production):
Use the SHA-1 from your release keystore (created when you generate a signed APK).

## Step 4: Register SHA-1 in Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/) → **Project Settings** (gear icon)
2. Scroll down to **Your apps** → Select the **Android app** (or add one if not present)
   - Package name: `com.goldtrack.app`
3. Click **Add fingerprint**
4. Paste your **SHA-1** fingerprint
5. Click **Save**

## Step 5: Download google-services.json

1. Still in Firebase Console → **Project Settings** → **Your apps** → **Android app**
2. Click **Download google-services.json**
3. Place the file at: `android/app/google-services.json`

> ⚠️ This file is already in `.gitignore` — never commit it to version control.

## Step 6: Build and Test

```bash
# Build web + sync to Android
npm run cap:build

# Open in Android Studio
npm run cap:android

# Run on device/emulator
# In Android Studio, click the green Run button
```

## Troubleshooting

### "Error 10: Developer console is not set up correctly"
- Double-check that the SHA-1 fingerprint is correct and registered in Firebase
- Make sure `google-services.json` is in `android/app/`
- Ensure the Web Client ID matches the one in Firebase Console

### "Error 12501: Sign in cancelled"
- The user cancelled the sign-in flow (not an error)

### "DEVELOPER_ERROR"
- The SHA-1 fingerprint doesn't match what's registered in Firebase
- Run `./gradlew signingReport` again and compare

### Google Sign-In works on web but not on Android
- The web flow uses `signInWithPopup` (different mechanism)
- Android requires native SDK setup (SHA-1 + google-services.json)
