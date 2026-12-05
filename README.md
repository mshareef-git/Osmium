# OSMIUM

**Osmium** is an accessible daily wellness and movement app designed primarily for **elderly users**. Built with React Native and Expo, it features a warm, high-contrast interface with clear visual feedback, progress tracking, and family connectivity.

![OSMIUM Home Screen](assets/images/screenshots/home.png)

## Core Features

### Exercise (Live Camera Detection)
Real-time camera-based pose detection and posture guidance for safe, seated and standing movements (*Seated Knee Extension*, *Seated Arm Raise*, *Sit-to-Stand*).

![Today's Exercises](assets/images/screenshots/exercise.png)

### Yoga
Gentle, structured routines tailored for mobility, balance, and flexibility (*Seated Morning Stretch*, *Neck and Shoulders*, *Chair Yoga Flow*, *Standing Pose Holds*).

![Yoga Routines](assets/images/screenshots/yoga.png)

### Meditation
Short, elder-friendly guided breathing and sound-awareness sessions (*2-Minute Gentle Breathing*, *5-Minute Peaceful Mind*, *3-Minute Open-Eyes Sound Awareness*, *One Minute of Calm*) with calming nature audio and natural female voice guidance.

![Meditation Sessions](assets/images/screenshots/meditation.png)

## Getting Started

Install the locked dependencies first:

```bash
npm ci
```

### Run on Web
```bash
npm run web
```
Open the URL printed by Expo. Camera tracking requires `localhost` or `HTTPS`, and browser/WebView tracking needs network access on first use to load MediaPipe.

### Run on Mobile (Expo Go)
```bash
npx expo start --go --tunnel
```

### Run on Android (Local Build)
For Android camera tracking with the bundled model, connect an Android device with the Android SDK and JDK (Java 17) installed:
```bash
npm run android
```

### Verify Checkout
```bash
npm run lint && npx tsc --noEmit && npm test
```
