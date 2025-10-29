# Maestro Setup for Windows

## Download and Install
```cmd
# Download Maestro
powershell -Command "Invoke-WebRequest -Uri 'https://github.com/mobile-dev-inc/maestro/releases/latest/download/maestro.zip' -OutFile 'maestro.zip'"

# Extract
powershell -Command "Expand-Archive -Path 'maestro.zip' -DestinationPath 'maestro-cli' -Force"

# Test installation
maestro-cli\maestro\bin\maestro.bat --version
```

## Development Build Setup
```cmd
# Build development APK
eas build --profile development --platform android --local

# Install on emulator (replace path with actual APK path)
adb install dist\your-app.apk

# Start Expo with dev client
npm start --dev-client
```

## Run E2E Tests
```cmd
# Basic smoke test
npm run test:e2e:smoke

# Authentication flow
npm run test:e2e:auth

# All tests
npm run test:e2e
```

## Troubleshooting
- Ensure Android emulator is running
- App must be installed and accessible
- Use `adb devices` to verify emulator connection