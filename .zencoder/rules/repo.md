---
description: Repository Information Overview
alwaysApply: true
---

# ShiftBuddy Information

## Summary

ShiftBuddy is a mobile application built with Expo and React Native that helps manage shifts and journeys. It provides features for authentication, booking management, journey tracking, and document handling for healthcare professionals.

## Structure

- **app/**: Main application code using Expo Router for navigation
  - **auth/**: Authentication screens (login, OTP verification)
  - **home/**: Home screen components
  - **rawPages/**: Various application screens (bookings, calendar, profile)
- **api/**: API client configuration and endpoints
- **assets/**: Images, SVGs, fonts, and other static resources
- **components/**: Reusable UI components
- **store/**: State management using Zustand
- **utils/**: Utility functions for authentication, JWT handling, and tracking

## Language & Runtime

**Language**: TypeScript
**Version**: TypeScript ~5.8.3
**Framework**: React Native 0.79.3 with Expo 53.0.11
**Build System**: Expo Application Services (EAS)
**Package Manager**: npm

## Dependencies

**Main Dependencies**:

- expo-router: ^5.1.0 (File-based routing)
- react-native: 0.79.3 (Mobile framework)
- axios: ^1.10.0 (API requests)
- zustand: ^5.0.5 (State management)
- expo-secure-store: ~14.2.3 (Secure storage)
- react-native-pdf: ^6.7.7 (PDF viewing)
- react-native-biometrics: ^3.0.1 (Biometric authentication)
- react-native-calendars: ^1.1312.1 (Calendar functionality)
- lottie-react-native: 7.2.2 (Animations)

**Development Dependencies**:

- typescript: ~5.8.3
- eslint: ^9.29.0
- eslint-config-expo: ~9.2.0
- react-native-svg-transformer: ^1.5.1

## Build & Installation

```bash
# Install dependencies
npm install

# Start development server
npx expo start

# Build for Android (preview)
npx eas build --platform android --profile preview

# Build for Android (development)
npx eas build --platform android --profile development

# Build for Android (production)
npx eas build --platform android --profile production

# Build for iOS (production)
npx eas build --platform ios --profile production
```

## Native Configuration

**Android Package**: com.jc_69.ShiftBuddy
**iOS Bundle ID**: app.jckk.shiftbuddy
**Permissions**:

- Camera
- Biometrics (Face ID/Touch ID)
- Photo Library
- Storage

## API Integration

**Base URL**: https://shift-buddy-carrier-service-main-updated.onrender.com
**Authentication**: JWT-based with token refresh
**Key Endpoints**:

- Authentication (/auth)
- Slot management (/slot)
- Document upload (/doc)
- Master data (/master)
