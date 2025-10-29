# ShiftBuddy 🚀

**ShiftBuddy** is a comprehensive mobile application built with React Native and Expo that streamlines shift management and journey tracking for healthcare professionals. The app provides seamless booking management, real-time journey tracking, document handling, and integrated communication features.

## ✨ Features

### 🔐 Authentication & Security

- JWT-based authentication with token refresh
- Biometric authentication (Face ID/Touch ID)
- Secure storage for sensitive data
- OTP verification system

### 📅 Shift Management

- Interactive calendar view for bookings
- Real-time slot status updates
- Booking details and medical information
- Document upload and management

### 🗺️ Journey Tracking

- Step-by-step journey progression
- Odometer photo uploads
- Destination confirmation
- Treatment progress tracking
- Real-time status updates

### 📄 Document Management

- PDF viewer with biometric protection
- Medical and compliance document storage
- Consent form handling
- Progress note creation

### 💬 Communication

- Integrated chat functionality
- Real-time notifications
- Feedback and rating system

## 🛠️ Tech Stack

| Technology       | Version | Purpose               |
| ---------------- | ------- | --------------------- |
| **React Native** | 0.79.3  | Mobile framework      |
| **Expo**         | 53.0.11 | Development platform  |
| **TypeScript**   | ~5.8.3  | Type safety           |
| **Expo Router**  | ^5.1.0  | File-based navigation |
| **Zustand**      | ^5.0.5  | State management      |
| **Axios**        | ^1.10.0 | API communication     |
| **Day.js**       | Latest  | Date manipulation     |

### Key Dependencies

- **expo-secure-store**: Secure data storage
- **react-native-biometrics**: Biometric authentication
- **react-native-pdf**: PDF document viewing
- **react-native-calendars**: Calendar functionality
- **lottie-react-native**: Smooth animations
- **react-native-gesture-handler**: Touch gestures

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or later)
- npm or yarn
- Expo CLI
- Android Studio (for Android development)
- Xcode (for iOS development)

### Installation

1. **Clone the repository**

   ```bash
   git clone [repository-url]
   cd ShiftBuddy
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   # Configure your API endpoints and keys
   ```

4. **Start the development server**
   ```bash
   npx expo start
   ```

### Development Options

- **Development build**: `expo start --dev-client`
- **Android emulator**: `expo start --android`
- **iOS simulator**: `expo start --ios`
- **Web browser**: `expo start --web`

## 🏗️ Build & Deployment

### EAS Build Commands

```bash
# Development build
eas build --platform android --profile development

# Preview build
eas build --platform android --profile preview

# Production builds
eas build --platform android --profile production
eas build --platform ios --profile production

# Submit to app stores
eas submit --platform android
eas submit --platform ios
```

### Build Profiles

- **Development**: Debug builds with dev tools
- **Preview**: Testing builds for internal distribution
- **Production**: Optimized builds for app store submission

## 📁 Project Structure

```
ShiftBuddy/
├── app/                    # Expo Router pages
│   ├── auth/              # Authentication screens
│   ├── home/              # Home screen components
│   └── rawPages/          # Application screens
├── api/                   # API client configuration
├── assets/                # Images, fonts, and static resources
├── components/            # Reusable UI components
├── store/                 # Zustand state management
├── utils/                 # Utility functions
└── android/               # Android-specific code
```

### Key Directories

- **`/app`**: File-based routing with Expo Router
- **`/components`**: Reusable UI components (modals, buttons, etc.)
- **`/store`**: Global state management with Zustand
- **`/api`**: API client and endpoint configurations
- **`/utils`**: Helper functions for auth, JWT, and tracking

## 🌐 API Integration

### Base Configuration

- **API Base URL**: `https://shift-buddy-carrier-service-main-updated.onrender.com`
- **Authentication**: JWT with automatic refresh
- **Request/Response**: JSON format with proper error handling

### Key Endpoints

| Endpoint  | Purpose                            |
| --------- | ---------------------------------- |
| `/auth`   | Authentication and user management |
| `/slot`   | Booking and shift management       |
| `/doc`    | Document upload and retrieval      |
| `/master` | Configuration and lookup data      |

## 📱 Platform Configuration

### Android

- **Package Name**: `com.jc_69.ShiftBuddy`
- **Target SDK**: Latest
- **Permissions**: Camera, Biometrics, Storage

### iOS

- **Bundle ID**: `app.jckk.shiftbuddy`
- **Deployment Target**: iOS 13+
- **Capabilities**: Face ID, Camera, Photo Library

## 🔧 Development

### Code Style

- **ESLint**: Expo configuration with custom rules
- **TypeScript**: Strict mode enabled
- **Formatting**: Consistent code formatting

### Testing

```bash
# Run linting
npm run lint

# Type checking
npx tsc --noEmit

# Run tests (if configured)
npm test
```

### Debugging

- **Flipper**: React Native debugging
- **Metro bundler**: Live reload and fast refresh
- **Console logs**: Structured logging for development

## 🚢 Deployment

### Environment Setup

1. Configure EAS credentials
2. Set up app store accounts
3. Configure signing certificates
4. Update app versions

### Release Process

1. Update version numbers
2. Test on physical devices
3. Create production builds
4. Submit to app stores
5. Monitor for issues

## 📞 Support & Documentation

### Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Native Documentation](https://reactnative.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/)

### Development Team

- **Platform**: React Native with Expo
- **State Management**: Zustand
- **Navigation**: Expo Router
- **Backend**: Node.js API integration

## � Developer Details

### 🛠️ Core Development Team

| Role               | Developer            | Expertise                                     | Contact                       |
| ------------------ | -------------------- | --------------------------------------------- | ----------------------------- |
| **Lead Developer** | Srichandan Mohapatra | React Native, TypeScript, Mobile Architecture | 📧[sdmohapatra2000@gmail.com] |

### 🎯 Project Contributors

#### **Frontend Development**

- **Mobile App Architecture**: Built with React Native 0.79.3 and Expo 53.0.11
- **Navigation System**: Implemented using Expo Router for file-based routing
- **State Management**: Zustand for lightweight and efficient state handling
- **UI Components**: Custom reusable components with consistent design system

#### **Backend Integration**

- **API Integration**: RESTful API communication with Axios
- **Authentication**: JWT-based security with biometric integration
- **Data Management**: Secure storage and real-time synchronization
- **Healthcare Compliance**: HIPAA-compliant data handling and security

#### **Mobile Platforms**

- **Android Development**: Native Android features integration
- **iOS Development**: iOS-specific capabilities and design patterns
- **Cross-Platform**: Shared business logic with platform-specific optimizations

### 💼 Technical Expertise

#### **Core Technologies**

- **Frontend**: React Native, TypeScript, Expo
- **State Management**: Zustand, React Context
- **Navigation**: Expo Router, React Navigation
- **Styling**: StyleSheet, Responsive Design, Custom Components

#### **Mobile Features**

- **Authentication**: Biometric (Face ID/Touch ID), JWT, OTP
- **Camera Integration**: Photo capture, document scanning
- **Push Notifications**: Real-time updates and alerts
- **Offline Support**: Local storage and sync capabilities

#### **Healthcare Domain**

- **Medical Data Handling**: Patient information, treatment records
- **Compliance**: Healthcare regulations and data privacy
- **Journey Tracking**: Step-by-step medical procedure tracking
- **Document Management**: Medical forms, consent documents, reports

### 🤝 Contributing

We welcome contributions from the development community! Here's how you can get involved:

#### **Development Guidelines**

1. **Fork the repository** and create your feature branch
2. **Follow TypeScript standards** and maintain code quality
3. **Write comprehensive tests** for new features
4. **Update documentation** for any API changes
5. **Submit pull requests** with detailed descriptions

#### **Code Standards**

- **ESLint Configuration**: Follow Expo ESLint rules
- **TypeScript**: Use strict typing and interfaces
- **Component Structure**: Functional components with hooks
- **File Organization**: Follow established folder structure

#### **Contact for Collaboration**

- **GitHub Issues**: Report bugs and request features
- **Email**: [dev-team@shiftbuddy.com] for partnership inquiries
- **LinkedIn**: Connect with team members for professional networking

### 🏆 Acknowledgments

#### **Special Thanks**

- **Healthcare Professionals**: For valuable feedback and requirements
- **Beta Testers**: Early adopters who helped refine the user experience
- **Open Source Community**: Libraries and frameworks that made this possible

#### **Third-Party Libraries**

- **Expo Team**: For the amazing development platform
- **React Native Community**: For continuous improvements and support
- **Zustand Creators**: For lightweight state management solution
- **Biometrics Library**: For secure authentication implementation

### 📈 Project Statistics

- **Development Started**: [Start Date]
- **Current Version**: v1.0.0
- **Lines of Code**: 50,000+
- **Components**: 30+ reusable components
- **API Endpoints**: 25+ integrated endpoints
- **Supported Platforms**: iOS 13+, Android API 21+

### 🔮 Future Development

#### **Roadmap**

- **Web Dashboard**: Admin panel for healthcare facilities
- **Advanced Analytics**: Journey tracking insights and reports
- **Multi-language Support**: Internationalization for global use
- **AI Integration**: Smart scheduling and predictive analytics

#### **Get Involved**

Interested in contributing to healthcare technology? We're always looking for passionate developers to join our mission of improving healthcare shift management.

**Contact us**: [careers@shiftbuddy.com]

## 📄 License

This project is proprietary software. All rights reserved.

---

**ShiftBuddy** - Streamlining healthcare shift management with modern mobile technology.

_Fueled by 🩸 & 💦 — The ShiftBuddy Team_
