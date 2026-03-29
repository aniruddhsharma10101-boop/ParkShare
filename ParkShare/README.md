# ParkShare — Complete Build & Deployment Guide

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Prerequisites](#2-prerequisites)
3. [Project Structure](#3-project-structure)
4. [Step-by-Step Setup](#4-step-by-step-setup)
5. [Firebase Configuration](#5-firebase-configuration)
6. [Google Maps Setup](#6-google-maps-setup)
7. [Payment Gateway Setup](#7-payment-gateway-setup)
8. [Cloud Functions Deployment](#8-cloud-functions-deployment)
9. [Building the APK](#9-building-the-apk)
10. [Environment Variables Reference](#10-environment-variables-reference)
11. [Firebase Security Rules](#11-firebase-security-rules)
12. [Testing Guide](#12-testing-guide)
13. [Production Checklist](#13-production-checklist)
14. [Troubleshooting](#14-troubleshooting)

---

## 1. Project Overview

**ParkShare** is a full-stack React Native (Expo) app for peer-to-peer parking space rentals.

### Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React Native + Expo SDK 51 |
| State Management | Zustand |
| Forms | React Hook Form + Zod |
| Backend | Firebase (Auth, Firestore, Storage, Functions) |
| Maps | Google Maps via `react-native-maps` |
| Payments (India) | Razorpay |
| Payments (Global) | Stripe Connect |
| Push Notifications | Expo Push Notifications |
| Chat | GiftedChat + Firestore |
| Build | EAS Build (Expo Application Services) |

---

## 2. Prerequisites

Install these tools before starting:

```bash
# Node.js v20+ (use nvm)
nvm install 20 && nvm use 20

# Expo CLI & EAS CLI
npm install -g expo-cli eas-cli

# Firebase CLI
npm install -g firebase-tools

# Verify installations
node --version    # v20.x.x
expo --version    # 0.18.x+
eas --version     # 9.x.x+
firebase --version # 13.x.x+
```

You also need:
- **Android Studio** (for Android emulator / local builds)
- **Xcode 15+** (for iOS simulator, macOS only)
- A **Firebase project** (free Spark or paid Blaze plan — Blaze required for Cloud Functions)
- A **Google Cloud project** with Maps SDK enabled
- A **Stripe account** and/or **Razorpay account**

---

## 3. Project Structure

```
ParkShare/
├── App.tsx                        # Root component
├── app.json                       # Expo config
├── eas.json                       # EAS build profiles
├── firebase.json                  # Firebase project config
├── firestore.rules                # Firestore security rules
├── firestore.indexes.json         # Firestore composite indexes
├── storage.rules                  # Firebase Storage rules
├── .env.example                   # Environment variable template
├── babel.config.js
├── tsconfig.json
│
├── src/
│   ├── types/index.ts             # All TypeScript types
│   ├── constants/index.ts         # Colors, spacing, config constants
│   ├── store/index.ts             # Zustand global stores
│   ├── utils/index.ts             # Helper functions
│   │
│   ├── services/
│   │   ├── firebase.ts            # Firebase initialization
│   │   ├── authService.ts         # Auth (email + Google)
│   │   ├── spaceService.ts        # Parking space CRUD + search
│   │   ├── bookingService.ts      # Booking lifecycle
│   │   ├── paymentService.ts      # Stripe + Razorpay
│   │   ├── chatService.ts         # Real-time messaging
│   │   ├── reviewService.ts       # Reviews + ratings
│   │   └── notificationService.ts # Push notifications
│   │
│   ├── navigation/index.tsx       # React Navigation setup
│   │
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── SignupScreen.tsx
│   │   │   └── ForgotPasswordScreen.tsx
│   │   ├── main/
│   │   │   ├── MapSearchScreen.tsx     # Map + list search
│   │   │   ├── BookingsScreen.tsx      # Booking history
│   │   │   ├── AddListingScreen.tsx    # Create listing
│   │   │   ├── MessagesScreen.tsx      # Conversation list
│   │   │   └── ProfileScreen.tsx       # User profile
│   │   └── details/
│   │       ├── SpaceDetailScreen.tsx   # Space detail + reviews
│   │       ├── BookingFlowScreen.tsx   # 3-step booking + payment
│   │       ├── BookingDetailScreen.tsx # Booking + QR code
│   │       ├── EditListingScreen.tsx   # Edit/delete listing
│   │       ├── ChatScreen.tsx          # Real-time chat
│   │       ├── ReviewScreen.tsx        # Leave review
│   │       ├── PaymentMethodsScreen.tsx
│   │       └── SettingsScreen.tsx
│   │
│   ├── components/
│   │   └── SpaceCard.tsx          # Reusable parking space card
│   │
│   └── hooks/index.ts             # useLocation, useDebounce, etc.
│
└── functions/
    ├── package.json
    ├── tsconfig.json
    └── src/
        └── index.ts               # All Cloud Functions
```

---

## 4. Step-by-Step Setup

### Step 1 — Clone and install dependencies

```bash
# Clone or create the project directory
cd ParkShare

# Install frontend dependencies
npm install

# Install Cloud Functions dependencies
cd functions && npm install && cd ..
```

### Step 2 — Copy environment file

```bash
cp .env.example .env
# Now edit .env and fill in all values (see Section 10)
```

---

## 5. Firebase Configuration

### Step 1 — Create Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it `parkshare`
3. Enable **Google Analytics** (optional)
4. Click **Create project**

### Step 2 — Enable Firebase services

In the Firebase Console, enable:
- **Authentication** → Sign-in methods → Email/Password ✓ and Google ✓
- **Firestore Database** → Create database → Start in **production mode**
- **Storage** → Get started → Start in **production mode**
- **Functions** → Get started (requires Blaze billing plan)

### Step 3 — Add Android app

1. In Firebase Console → Project Settings → Add app → Android
2. Android package name: `com.parkshare.app`
3. Download `google-services.json`
4. Place it in the root of the project: `ParkShare/google-services.json`

### Step 4 — Add iOS app (optional)

1. iOS bundle ID: `com.parkshare.app`
2. Download `GoogleService-Info.plist`
3. Place in `ParkShare/GoogleService-Info.plist`

### Step 5 — Get Firebase web config

1. Firebase Console → Project Settings → Your apps → Web app → Add app
2. Copy the `firebaseConfig` object values into your `.env` file

### Step 6 — Deploy Firestore rules and indexes

```bash
# Login to Firebase
firebase login

# Link project
firebase use --add
# Select your project, give alias "default"

# Deploy security rules
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
firebase deploy --only storage
```

---

## 6. Google Maps Setup

### Step 1 — Enable APIs in Google Cloud Console

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Select your project → **APIs & Services** → **Enable APIs**
3. Enable all of these:
   - **Maps SDK for Android**
   - **Maps SDK for iOS**
   - **Places API**
   - **Geocoding API**
   - **Directions API**

### Step 2 — Create API keys

1. **APIs & Services** → **Credentials** → **Create Credentials** → **API Key**
2. Create **3 separate keys** (best practice):
   - Android key (restrict to Android apps → com.parkshare.app)
   - iOS key (restrict to iOS apps → com.parkshare.app)
   - Web/Server key (restrict to your Cloud Functions IP or unrestricted for dev)

### Step 3 — Add keys to config

```bash
# .env
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=AIza...   # Web/general key
GOOGLE_MAPS_ANDROID_API_KEY=AIza...       # Android-specific key
GOOGLE_MAPS_IOS_API_KEY=AIza...           # iOS-specific key
```

### Step 4 — Configure Google Sign-In

1. In Firebase Console → Authentication → Sign-in method → Google → enable
2. In Google Cloud Console → OAuth consent screen → configure
3. **APIs & Services** → **Credentials** → Find the auto-created OAuth client IDs
4. Copy the **Web client ID** and **iOS client ID** into `.env`

```bash
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=123456789-abc.apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=123456789-xyz.apps.googleusercontent.com
```

---

## 7. Payment Gateway Setup

### Option A — Razorpay (Recommended for India)

1. Create account at [razorpay.com](https://razorpay.com)
2. Dashboard → Settings → API Keys → Generate Key
3. For testing, use **Test Mode** keys (prefix: `rzp_test_`)
4. For production, complete KYC and switch to **Live Mode** keys

```bash
# .env
EXPO_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx   # Backend only!
```

5. Install the Razorpay React Native SDK:
```bash
npm install react-native-razorpay
npx expo prebuild  # Required for native modules
```

### Option B — Stripe (Global / International)

1. Create account at [stripe.com](https://stripe.com)
2. Dashboard → Developers → API Keys
3. Copy **Publishable key** and **Secret key**
4. For Stripe Connect (host payouts): Stripe Dashboard → Connect → Settings → enable

```bash
# .env
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...           # Backend only!
STRIPE_WEBHOOK_SECRET=whsec_...        # From webhook setup
```

5. Set up webhook (for production):
   - Stripe Dashboard → Developers → Webhooks → Add endpoint
   - URL: `https://us-central1-YOUR_PROJECT.cloudfunctions.net/stripeWebhook`
   - Events: `payment_intent.payment_failed`, `payment_intent.succeeded`

### Configure Cloud Functions environment

```bash
# Set secrets for Firebase Functions
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
firebase functions:secrets:set RAZORPAY_KEY_ID
firebase functions:secrets:set RAZORPAY_KEY_SECRET
```

---

## 8. Cloud Functions Deployment

```bash
cd functions

# Install dependencies
npm install

# Build TypeScript
npm run build

# Deploy all functions
firebase deploy --only functions

# Or deploy a single function
firebase deploy --only functions:createRazorpayOrder
```

### Test with local emulator first

```bash
# From project root
firebase emulators:start

# The emulator UI will be at http://localhost:4000
# Functions run at http://localhost:5001
# Firestore at http://localhost:8080
```

---

## 9. Building the APK

### Method A — EAS Build (Cloud, Recommended)

This builds in the cloud — no local Android Studio required.

```bash
# Step 1: Login to Expo account (create free at expo.dev)
eas login

# Step 2: Configure EAS project
eas build:configure
# This creates/updates eas.json

# Step 3: Build a preview APK (internal testing)
eas build --platform android --profile preview

# Step 4: The build runs in the cloud (~10–20 min)
# Download the APK from the URL shown or from expo.dev/accounts

# For production AAB (Google Play Store):
eas build --platform android --profile production
```

### Method B — Local APK Build

Requires Android Studio and Java 17+.

```bash
# Step 1: Generate native code
npx expo prebuild --platform android

# Step 2: Build debug APK
cd android
./gradlew assembleDebug

# APK location:
# android/app/build/outputs/apk/debug/app-debug.apk

# Step 3: Build release APK (requires keystore)
./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

### Method C — Development Build (for testing)

```bash
# Install Expo Go or create development build
eas build --platform android --profile development

# Or start development server (needs Expo Go or dev build on device)
npx expo start
# Scan QR code with Expo Go app
```

### Keystore Setup (for signed APK)

```bash
# EAS handles this automatically when you build the first time.
# For manual local builds, generate a keystore:
keytool -genkey -v -keystore parkshare.keystore \
  -alias parkshare -keyalg RSA -keysize 2048 -validity 10000

# Add to android/gradle.properties:
MYAPP_UPLOAD_STORE_FILE=parkshare.keystore
MYAPP_UPLOAD_KEY_ALIAS=parkshare
MYAPP_UPLOAD_STORE_PASSWORD=your_password
MYAPP_UPLOAD_KEY_PASSWORD=your_password
```

---

## 10. Environment Variables Reference

```bash
# ── Firebase (from Firebase Console → Project Settings) ──────────────────
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# ── Google Maps (from Google Cloud Console → Credentials) ────────────────
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=
GOOGLE_MAPS_ANDROID_API_KEY=
GOOGLE_MAPS_IOS_API_KEY=

# ── Google Sign-In OAuth (from Google Cloud Console → OAuth) ─────────────
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=

# ── Stripe (from stripe.com → Developers → API Keys) ─────────────────────
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...          # Cloud Functions only
STRIPE_WEBHOOK_SECRET=whsec_...       # Cloud Functions only

# ── Razorpay (from razorpay.com → Settings → API Keys) ───────────────────
EXPO_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...               # Cloud Functions only

# ── EAS / Expo ────────────────────────────────────────────────────────────
EXPO_ACCESS_TOKEN=                    # From expo.dev → Account → Access Tokens

# ── App ───────────────────────────────────────────────────────────────────
EXPO_PUBLIC_APP_ENV=development
EXPO_PUBLIC_API_BASE_URL=https://us-central1-YOUR_PROJECT.cloudfunctions.net
```

---

## 11. Firebase Security Rules Summary

### Firestore (`firestore.rules`)
| Collection | Read | Write |
|---|---|---|
| `users` | Any authenticated user | Own user only (protected fields via Cloud Functions) |
| `parking_spaces` | Any authenticated user | Host only (own spaces) |
| `bookings` | Renter or host of that booking | Renter creates; payment fields via Cloud Functions only |
| `reviews` | Any authenticated user | Reviewer creates once |
| `conversations` | Participants only | Participants only |
| `messages` | Conversation participants | Sender only |
| `transactions` | Own transactions only | Cloud Functions only |

### Storage (`storage.rules`)
| Path | Read | Write |
|---|---|---|
| `users/{uid}/avatar.jpg` | Authenticated | Own user, <5MB, image/* |
| `spaces/{spaceId}/*` | Authenticated | Authenticated, <10MB, image/* |

---

## 12. Testing Guide

### Unit Tests

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test -- src/utils/index.test.ts
```

### Manual Testing Checklist

**Authentication**
- [ ] Email/password signup → profile created in Firestore
- [ ] Email/password login
- [ ] Google Sign-In
- [ ] Forgot password email received
- [ ] Logout clears state

**Listings (Host)**
- [ ] Create listing with photos, location pin, pricing
- [ ] Photos upload to Firebase Storage
- [ ] Listing appears on map
- [ ] Edit listing → changes saved
- [ ] Toggle active/inactive → disappears from search
- [ ] Delete listing → photos removed from Storage

**Search (Renter)**
- [ ] Map shows nearby spaces
- [ ] Markers show price labels
- [ ] Tap marker → preview card appears
- [ ] Filters work (radius, type, price)
- [ ] List view shows sorted results

**Booking Flow**
- [ ] Select date → select time → confirm
- [ ] Price calculates correctly
- [ ] Razorpay payment sheet opens
- [ ] Successful payment → booking confirmed
- [ ] QR code generated
- [ ] Host receives push notification
- [ ] Cancel booking → refund initiated

**Chat**
- [ ] Open chat from space detail
- [ ] Messages send and receive in real-time
- [ ] Unread badge appears in tab bar
- [ ] Mark as read clears badge

**Reviews**
- [ ] After completed booking, review prompt appears
- [ ] Submit review → space rating updates
- [ ] Reviews visible on space detail

### Testing Payments in Sandbox

**Razorpay Test Cards:**
```
Card: 4111 1111 1111 1111
Expiry: Any future date
CVV: Any 3 digits
OTP: 1234 (for 3D secure)
```

**Stripe Test Cards:**
```
Success: 4242 4242 4242 4242
Decline: 4000 0000 0000 0002
Auth required: 4000 0025 0000 3155
Expiry: Any future date, CVV: Any 3 digits
```

### Firebase Emulator Testing

```bash
# Start all emulators
firebase emulators:start

# Emulator UI: http://localhost:4000
# In your app, connect to emulators by adding to firebase.ts:
if (__DEV__) {
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectAuthEmulator(auth, 'http://localhost:9099');
  connectStorageEmulator(storage, 'localhost', 9199);
  connectFunctionsEmulator(functions, 'localhost', 5001);
}
```

---

## 13. Production Checklist

### Before Launch

**Security**
- [ ] All `.env` secrets removed from codebase
- [ ] Firebase API keys restricted in Google Cloud Console
- [ ] Firestore rules tested and deployed
- [ ] Storage rules deployed
- [ ] Stripe/Razorpay switched to **live** mode keys
- [ ] Stripe webhook signature verification enabled
- [ ] Remove Firebase emulator connections from code

**Firebase**
- [ ] Firestore indexes deployed (`firebase deploy --only firestore:indexes`)
- [ ] Backup strategy configured (Firestore scheduled exports)
- [ ] Firebase budget alerts set up

**App**
- [ ] `app.json` version and versionCode updated
- [ ] Splash screen and app icon finalized (replace placeholder assets)
- [ ] Privacy policy URL added
- [ ] Terms of service URL added
- [ ] `EXPO_PUBLIC_APP_ENV=production` set

**Payments**
- [ ] Razorpay business KYC completed
- [ ] Stripe business verification completed
- [ ] Platform fee percentage confirmed in Cloud Functions
- [ ] Test payouts to host account working

**Performance**
- [ ] Large image uploads compressed (quality 0.8 ✓ in code)
- [ ] Firestore queries use indexes
- [ ] Pagination added to long lists (optional enhancement)

### Deployment Commands

```bash
# Deploy everything
firebase deploy

# Or deploy individually
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
firebase deploy --only storage
firebase deploy --only functions

# Build production AAB for Play Store
eas build --platform android --profile production

# Submit to Play Store (after setting up store listing)
eas submit --platform android
```

---

## 14. Troubleshooting

### "google-services.json not found"
→ Download from Firebase Console → Project Settings → Android app → Download `google-services.json` and place in project root.

### "Metro bundler can't resolve module"
```bash
npx expo start --clear   # Clear Metro cache
```

### Maps not showing (blank screen)
- Check `GOOGLE_MAPS_ANDROID_API_KEY` is set in `.env`
- Verify Maps SDK for Android is enabled in Google Cloud Console
- Check API key restrictions aren't blocking the app

### Google Sign-In fails ("DEVELOPER_ERROR")
- Verify SHA-1 fingerprint is added in Firebase Console → Project Settings → Android app
```bash
# Get debug SHA-1
cd android && ./gradlew signingReport
```
- Add the SHA-1 to Firebase Console

### Razorpay not opening
```bash
# Razorpay needs prebuild (native module)
npx expo prebuild
```

### Cloud Functions deploy fails
```bash
# Check Node version in functions/package.json matches
# Ensure billing is enabled (Blaze plan required for outbound network)
firebase deploy --only functions --debug
```

### Build fails with "task ':app:compileReleaseJavaWithJavac' FAILED"
```bash
# Clear Android build cache
cd android && ./gradlew clean && cd ..
npx expo prebuild --clean
```

### Expo push notifications not working on Android
- Ensure `google-services.json` is present
- Check FCM is enabled in Firebase Console
- Physical device required (not emulator)

### "FirebaseError: Missing or insufficient permissions"
- Check Firestore rules are deployed: `firebase deploy --only firestore:rules`
- Check user is authenticated before calling Firestore
- Review the specific rule for that collection in `firestore.rules`

---

## API Keys Summary Table

| Key | Where to Get | Used In |
|---|---|---|
| Firebase API Key | Firebase Console → Project Settings | Frontend |
| Google Maps Android Key | Google Cloud → Credentials | Frontend (Android) |
| Google Maps iOS Key | Google Cloud → Credentials | Frontend (iOS) |
| Google Web Client ID | Google Cloud → OAuth Clients | Frontend (Google Sign-In) |
| Razorpay Key ID | Razorpay Dashboard → API Keys | Frontend + Backend |
| Razorpay Key Secret | Razorpay Dashboard → API Keys | Backend (Functions) ONLY |
| Stripe Publishable Key | Stripe Dashboard → API Keys | Frontend |
| Stripe Secret Key | Stripe Dashboard → API Keys | Backend (Functions) ONLY |
| Stripe Webhook Secret | Stripe Dashboard → Webhooks | Backend (Functions) ONLY |

> ⚠️ **Never expose secret keys in the frontend.** Keys marked "Backend only" must only be used in Firebase Cloud Functions and set via `firebase functions:secrets:set`.
