# EventsApp - Guida Setup Mobile (Capacitor)

Questa guida spiega come configurare l'app EventsApp per Android e iOS usando Capacitor.

## 📋 Prerequisiti

### Per Android
- Android Studio (versione recente)
- JDK 17+
- Android SDK (API Level 33+)

### Per iOS (solo macOS)
- Xcode 15+
- CocoaPods
- Account Apple Developer (per deploy su dispositivo)

---

## 🚀 Setup Iniziale

### 1. Installare Capacitor

```bash
cd frontend/events-app-angular

# Installa Capacitor core e CLI
npm install @capacitor/core @capacitor/cli

# Installa plugin necessari
npm install @capacitor/app @capacitor/haptics @capacitor/keyboard @capacitor/status-bar
npm install @capacitor/splash-screen @capacitor/push-notifications
npm install @capacitor/geolocation @capacitor/camera @capacitor/filesystem

# Inizializza Capacitor (già fatto - capacitor.config.ts presente)
npx cap init EventsApp com.eventsapp.mobile --web-dir dist/events-app-angular
```

### 2. Build dell'app Angular

```bash
# Build production
npm run build -- --configuration production

# Oppure per sviluppo
npm run build
```

### 3. Aggiungere piattaforme

```bash
# Android
npx cap add android

# iOS (solo macOS)
npx cap add ios
```

### 4. Sincronizzare il progetto

```bash
# Dopo ogni build Angular
npx cap sync
```

---

## 📱 Android

### Aprire in Android Studio

```bash
npx cap open android
```

### Configurazione Android

1. **Permessi** - Aggiungi in `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
```

2. **Icone App** - Sostituisci le icone in:
   - `android/app/src/main/res/mipmap-*`

3. **Splash Screen** - Configura in:
   - `android/app/src/main/res/drawable/splash.xml`

### Build APK/AAB

```bash
# Debug APK
cd android && ./gradlew assembleDebug

# Release AAB (per Play Store)
cd android && ./gradlew bundleRelease
```

---

## 🍎 iOS (solo macOS)

### Aprire in Xcode

```bash
npx cap open ios
```

### Configurazione iOS

1. **Info.plist** - Aggiungi descrizioni permessi:

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>Serve per mostrarti eventi vicino a te</string>
<key>NSCameraUsageDescription</key>
<string>Serve per caricare foto profilo ed eventi</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>Serve per selezionare immagini dalla galleria</string>
```

2. **Signing** - Configura il team di sviluppo in Xcode

3. **Icone App** - Sostituisci in `ios/App/App/Assets.xcassets/AppIcon.appiconset`

### Build IPA

1. Apri Xcode
2. Product → Archive
3. Distribute App

---

## 🔧 Sviluppo Live Reload

Per testare su dispositivo con hot reload:

### 1. Trova il tuo IP locale

```bash
# Windows
ipconfig

# macOS/Linux
ifconfig
```

### 2. Modifica capacitor.config.ts

```typescript
server: {
  url: 'http://TUO_IP:4200',
  cleartext: true
}
```

### 3. Avvia Angular con host

```bash
ng serve --host 0.0.0.0
```

### 4. Sincronizza e avvia

```bash
npx cap sync
npx cap run android  # o ios
```

---

## 📦 Plugin Utili Aggiuntivi

```bash
# Storage locale
npm install @capacitor/preferences

# Network status
npm install @capacitor/network

# Share nativo
npm install @capacitor/share

# Browser in-app
npm install @capacitor/browser

# Toast nativo
npm install @capacitor/toast
```

---

## 🔔 Push Notifications

### Firebase Cloud Messaging (Android)

1. Crea progetto su Firebase Console
2. Scarica `google-services.json`
3. Metti in `android/app/`
4. Configura in `build.gradle`

### Apple Push Notifications (iOS)

1. Abilita Push Notifications in Apple Developer
2. Genera certificato APNs
3. Configura in Xcode

---

## 🐛 Troubleshooting

### Android: "SDK location not found"

Crea `android/local.properties`:
```
sdk.dir=C:\\Users\\TUO_USER\\AppData\\Local\\Android\\Sdk
```

### iOS: "No signing certificate"

1. Xcode → Preferences → Accounts
2. Aggiungi Apple ID
3. Seleziona team in Signing & Capabilities

### Errore CORS in sviluppo

Usa il server proxy di Angular o configura CORS nel backend per l'IP del dispositivo.

---

## 📊 Checklist Pre-Release

- [ ] Icone app (tutte le dimensioni)
- [ ] Splash screen
- [ ] Permessi configurati
- [ ] API URL produzione
- [ ] Certificati push notifications
- [ ] Privacy policy URL
- [ ] Screenshots per store
- [ ] Descrizione app
- [ ] Test su dispositivi reali

---

*Ultimo aggiornamento: Maggio 2026*
