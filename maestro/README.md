# Maestro E2E Tests for ShiftBuddy

Maestro tests for Expo managed workflow.

## Setup

1. **Install Maestro (Windows):**
   - Download from: https://github.com/mobile-dev-inc/maestro/releases
   - Extract to `C:\maestro`
   - Add `C:\maestro\bin` to PATH
   - Or see `WINDOWS_SETUP.md` for details

2. **Start Expo app:**
   ```bash
   npm start
   ```

3. **Run on device/simulator**

## Running Tests

```bash
# All tests
npm run test:e2e

# Individual flows
npm run test:e2e:auth
npm run test:e2e:booking
npm run test:e2e:journey
npm run test:e2e:smoke
```

## Test Files

- `auth-flow.yaml` - Login, OTP, authentication
- `booking-flow.yaml` - Calendar, booking details
- `journey-flow.yaml` - Journey tracking steps
- `profile-flow.yaml` - User profile management
- `chat-flow.yaml` - Chat functionality
- `document-flow.yaml` - Document upload/viewing
- `smoke-test.yaml` - Basic app functionality