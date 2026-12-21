# Hosting the Sankofa mobile app

Two ways to get Sankofa in front of people. Both run from your Mac, in `apps/mobile`, after a one-time setup.

## One-time setup

```bash
npm install -g eas-cli
cd apps/mobile
eas login          # your Expo account (create one free at expo.dev)
eas init           # links this project to your Expo account; say yes
eas update:configure   # turns on over-the-air updates for testers
```

## 1. Live web version (a link anyone can open)

```bash
pnpm deploy:web
```

The first run asks you to pick a subdomain, for example `sankofa`, which gives
`https://sankofa.expo.app`. Run the same command again after each change.

## 2. Testers' phones (Android APK)

```bash
pnpm build:testers
```

This builds in Expo's cloud (about 10–20 minutes). It ends with a link and a QR code.
Send the link to Cobbold and testers; they open it on an Android phone and install.

After the first APK, small changes (screens, text, styling) can be pushed to
installed phones without a rebuild:

```bash
pnpm update:testers
```

A rebuild is only needed when native packages or `app.json` change.

## iPhone testers

iPhone installs need a paid Apple Developer account ($99/year). Until then,
iPhone testers can use the web link.

## API address

The app currently points at `http://10.0.2.2:3000/api/v1` (a local emulator
address). Once the backend is live, set `EXPO_PUBLIC_API_BASE_URL` to its URL
before building or deploying.
