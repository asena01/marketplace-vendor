# Mobile App Setup

This repo now has a paired Ionic mobile app for the hotel Smart Key flow.

Projects:
- Web app: `/Users/dawit/Desktop/marketplace-vendor2`
- Mobile app: `/Users/dawit/Desktop/marketplace-vendor2-mobile`

## Current State

- Angular web app generates a native deep link:
  - `marketplacevendor://smart-key?bookingId=...&token=...`
- Ionic app can:
  - receive that deep link
  - load booking Smart Key data
  - display the active door PIN
  - use a configurable backend API base URL
- Android platform is already added and synced
- iOS platform is already added and synced

## Android Run Flow

From the mobile app folder:

```bash
cd /Users/dawit/Desktop/marketplace-vendor2-mobile
npm run build
npx cap sync android
npx cap open android
```

Then in Android Studio:

1. Run the app on an emulator or physical device.
2. Open the in-app `Settings` screen.
3. Set `Backend API Base URL` to your machine's LAN IP, not `localhost`.

Example:

```text
http://192.168.1.23:5001
```

Why:
- `localhost:5001` works only on the same machine.
- on a phone, `localhost` points to the phone itself, not your laptop.

## Internal APK Distribution Path

The web app now expects the internal Android download here:

```text
/downloads/marketplace-smart-key-debug.apk
```

In this repo, publish that file into:

```text
/Users/dawit/Desktop/marketplace-vendor2/public/downloads/marketplace-smart-key-debug.apk
```

Expected native build output after a successful debug build:

```text
/Users/dawit/Desktop/marketplace-vendor2-mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

Copy it into the web app `public/downloads` folder and rename it to:

```text
marketplace-smart-key-debug.apk
```

Then the customer dashboard `Download App` action will start a real APK download instead of falling back to the setup page.

## Local Backend Requirements

Make sure these are running on your machine:

```bash
cd /Users/dawit/Desktop/marketplace-vendor2
npm start
```

And the backend:

```bash
cd /Users/dawit/Desktop/marketplace-vendor2/backend1/functions
npm start
```

Use your actual backend start command if it differs.

## Deep Link Testing

Native scheme:

```text
marketplacevendor://smart-key?bookingId=BOOKING_ID&token=ACCESS_TOKEN
```

The Ionic app also includes a `Simulate Deep Link` field, so you can paste the link manually while testing.

## Booking ID Notes

The mobile app must receive a valid MongoDB booking id:
- 24 hex characters

If the backend responds with:

```text
Invalid booking ID
```

the handoff payload is wrong and should be fixed at the source.

## Current Guest Access Policy

Reliable path today:
- use the 10-digit door PIN shown on the Smart Key screen

The native app is centered on that same guest PIN flow.

## Optional iOS Setup

The iOS platform is already created in the parent mobile app.

From the mobile app folder:

```bash
cd /Users/dawit/Desktop/marketplace-vendor2-mobile
npx cap sync ios
npx cap open ios
```

Use Xcode to continue simulator or device builds.

If a different machine is missing iOS tooling, native iOS work will fail until:
- Xcode is installed
- Command Line Tools are selected
- CocoaPods or Swift Package support is available in the local environment

## Files Worth Knowing

Web app:
- `src/app/pages/customer/customer-hotel-bookings/customer-hotel-bookings.component.ts`
- `src/app/pages/mobile-app/mobile-app.component.ts`

Mobile app:
- `src/app/app.component.ts`
- `src/app/home/home.page.ts`
- `src/app/settings/settings.page.ts`
- `src/app/services/smart-key.service.ts`
- `android/app/src/main/AndroidManifest.xml`
- `capacitor.config.ts`
