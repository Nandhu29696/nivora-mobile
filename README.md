# Personal AI Agent: mobile app

The phone app for Personal AI Agent, a personal assistant with six agents: Task, Notification, Weather, Email, News and Travel. It uses React Native with Expo, TypeScript and Expo Router.

The API, agents and setup guides (Google, Gmail, WhatsApp) live in [personal-ai-agent-backend](https://github.com/Nandhu29696/personal-ai-agent-backend). Keep both repositories side by side:

```text
Personal AI Agent/
├── backend/    personal-ai-agent-backend
└── mobile/     this repository
```

## Layout

```text
src/app/          Screens (Expo Router): login, (app)/(tabs) for Today, Tasks, Email, News, Travel,
                  plus Dashboard, Approvals, Alerts, Weather, Settings, trip and account screens
src/core/         API client with token refresh, auth store, React Query hooks, theme
src/components/   Shared UI and form fields
eas.json          EAS build profiles: development, preview (APK), production (app bundle)
```

## Run it

Start the backend first (see its README); it listens on port 8010.

```bash
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
npm install
npx expo start
```

`.env` holds public values only (`EXPO_PUBLIC_*` is bundled into the app):

- `EXPO_PUBLIC_API_BASE_URL`: `http://10.0.2.2:8010` on the Android emulator, `http://localhost:8010` on a USB phone with `adb reverse` (below), or your PC's LAN address.
- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`: the Web OAuth client ID from Google Cloud. Leave it empty to use email and password or dev sign-in.

Notes:

- **Expo Go** works for everything except Google sign-in and push. Use **Dev sign-in** or create an email account on the login screen.
- **Google sign-in and push notifications** need a development build (below). Push also needs an EAS project ID (`npx eas-cli init`).
- Release builds refuse a non-HTTPS API address.

## Run on your phone over USB

```bash
adb devices                                   # your phone should be listed
adb reverse tcp:8010 tcp:8010                 # phone's localhost:8010 -> this PC's API
adb reverse tcp:8081 tcp:8081                 # phone -> Metro (JavaScript)
npx expo run:android --device                 # first time: builds and installs the dev app
```

After the first install, `npx expo start` is enough: the development build loads new JavaScript live. Run the two `adb reverse` commands again after reconnecting the cable.

For Google sign-in on Android, the Android OAuth client needs your build's SHA-1: run `cd android && ./gradlew signingReport` after `npx expo run:android`, or use `npx eas-cli credentials`.

### Building on Windows

The native build fails with "Filename longer than 260 characters" when the project path is long. Two fixes are needed together:

1. Build from a short path, for example a copy at `D:\nv\mobile`.
2. Use CMake 3.31.6 from the Android SDK (`sdkmanager "cmake;3.31.6"`), whose ninja 1.12 supports long paths. Add this inside `android { }` in `android/app/build.gradle`:

   ```gradle
   externalNativeBuild { cmake { version "3.31.6" } }
   ```

   Do it again after `expo prebuild`, because prebuild regenerates `android/`.

You only need to rebuild after adding a package with native code.

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

CI runs these plus `npm audit` on every push.

## Store builds

```bash
npx eas-cli@latest build --profile preview --platform android      # installable APK for testers
npx eas-cli@latest build --profile production --platform android   # app bundle for Google Play
```

Replace the placeholder API URLs in `eas.json` (`*.personal-ai-agent.example`) first, and set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` as an EAS environment variable. The full launch checklist is in the backend repository (`docs/launch-checklist.md`).
