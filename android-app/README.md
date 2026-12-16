# Sinop Android app

A thin Capacitor shell around the Sinop web app. It opens your hosted site (so web updates reach every phone instantly) and adds Bluetooth receipt printing and new-order notifications. Two flavours from the same code:

| Mode | Opens | App name | Use |
|---|---|---|---|
| `pos` (default) | `/pos` | Sinop Register | counter tablet |
| `owner` | `/app` | Sinop Owner | owner's phone |

## Build a test APK (PowerShell, from this folder)

```powershell
npm install                                   # pnpm install
$env:SINOP_APP_URL  = "https://app.sinop.ph"  # where the web app is deployed (https only)
$env:SINOP_APP_MODE = "pos"                   # or "owner"
$env:JAVA_HOME      = "C:\Program Files\Android\Android Studio\jbr"
npx cap sync android                          # pnpm exec cap sync android
cd android; .\gradlew.bat assembleDebug
# APK: android\app\build\outputs\apk\debug\app-debug.apk
```

Local testing on the emulator: `SINOP_APP_URL=http://10.0.2.2:3006` (plain http is refused for anything but local addresses). Install with `adb install -r app-debug.apk`.

## Bluetooth printer
Open the register, tap **Printer** in the top bar (only shows inside the app), pick 58 or 80 mm, search, tap your printer. A test page prints. Receipts and kitchen tickets then print over Bluetooth; if the printer is off, the normal print dialog opens instead so the customer still gets a receipt. Works with ESC/POS thermal printers (most 58/80 mm ones).

## Push notifications (needs your Firebase project, one-time)
1. Firebase console → new project → add an Android app with package `ph.sinop.owner` (and `ph.sinop.register`).
2. Download `google-services.json` into `android-app/android/app/` (git-ignored).
3. Project settings → Service accounts → generate a key. Put the JSON on one line in the server environment as `SINOP_FCM_SERVICE_ACCOUNT`.
4. Rebuild the app. The owner phone asks for notification permission on first open; a new online order then buzzes it.

Without these steps everything else works; the owner just doesn't get a phone alert (the Online page still beeps and shows a count in the tab while it's open).

## Release build (Play Store)
Make a signing key once and **back it up** (losing it means you can never update the app):
`keytool -genkeypair -v -keystore sinop.jks -alias sinop -keyalg RSA -keysize 2048 -validity 10000`
Keep `*.jks` / `*.keystore` out of git (already in `.gitignore`). Then `gradlew.bat bundleRelease` and sign with Android Studio → Build → Generate Signed Bundle.
